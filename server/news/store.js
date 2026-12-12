import { createHash, createSign } from "node:crypto";

const hash = key => createHash("sha256").update(key).digest("hex");

export function memoryStore() {
    const records = new Map();
    return {
        shared: false,
        async read(key) { return records.get(key) || { value: null, version: null }; },
        async write(key, value, version) {
            if ((records.get(key)?.version ?? null) !== version) return false;
            if (!records.has(key) && records.size >= 400) records.delete(records.keys().next().value);
            records.set(key, { value, version: (version || 0) + 1 });
            return true;
        },
    };
}

export class FirestoreError extends Error {
    constructor(operation, status) {
        super(`News cache ${operation} failed`);
        this.operation = operation;
        this.status = status;
    }
}

export function firestoreStore(env = process.env, fetcher = fetch) {
    if (env.NEWS_FIRESTORE_SPARK !== "true" || !env.NEWS_FIRESTORE_SERVICE_ACCOUNT) return null;
    let identity;
    try {
        identity = JSON.parse(env.NEWS_FIRESTORE_SERVICE_ACCOUNT);
    } catch {
        return null;
    }
    if (!/^[a-z][a-z0-9-]{4,29}$/.test(identity?.project_id || "") || !identity.client_email || !identity.private_key) return null;
    const root = `https://firestore.googleapis.com/v1/projects/${identity.project_id}/databases/(default)/documents/newsCacheV2`;
    let token;
    let pending;
    const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
    async function accessToken() {
        if (token?.expires > Date.now()) return token.value;
        if (pending) return pending;
        pending = (async () => {
            const endpoint = "https://oauth2.googleapis.com/token";
            const now = Math.floor(Date.now() / 1000);
            const message = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
                iss: identity.client_email, aud: endpoint, iat: now, exp: now + 3600,
                scope: "https://www.googleapis.com/auth/datastore",
            })}`;
            const signature = createSign("RSA-SHA256").update(message).sign(identity.private_key, "base64url");
            const response = await fetcher(endpoint, {
                method: "POST", signal: AbortSignal.timeout(900), redirect: "error",
                body: new URLSearchParams({
                    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${message}.${signature}`,
                }),
            });
            if (!response.ok) throw new FirestoreError("authentication", response.status);
            const data = await response.json();
            if (!data.access_token || !data.expires_in) throw new Error("Invalid news cache token");
            token = { value: data.access_token, expires: Date.now() + (data.expires_in - 120) * 1000 };
            return token.value;
        })().finally(() => { pending = null; });
        return pending;
    }

    async function call(key, options = {}, query = "") {
        const authorization = `Bearer ${await accessToken()}`;
        const result = await fetcher(`${root}/${hash(key)}${query}`, {
            ...options, redirect: "error", signal: AbortSignal.timeout(key.startsWith("telegram:v2:archive:") ? 3000 : 900),
            headers: { Authorization: authorization, "Content-Type": "application/json" },
        });
        if (result.status === 401) token = null;
        return result;
    }
    return {
        shared: true,
        async read(key) {
            const response = await call(key);
            if (response.status === 404) return { value: null, version: null };
            if (!response.ok) throw new FirestoreError("read", response.status);
            const document = await response.json();
            return { value: JSON.parse(document.fields.payload.stringValue), version: document.updateTime };
        },
        async write(key, value, version) {
            const query = version
                ? `?currentDocument.updateTime=${encodeURIComponent(version)}` : "?currentDocument.exists=false";
            const response = await call(key, {
                method: "PATCH", body: JSON.stringify({ fields: { payload: { stringValue: JSON.stringify(value) } } }),
            }, query);
            if ([404, 409, 412].includes(response.status)) return false;
            if (!response.ok) throw new FirestoreError("write", response.status);
            return true;
        },
    };
}

export async function update(store, key, change) {
    for (let attempt = 0; attempt < 3; attempt++) {
        const { value, version } = await store.read(key);
        const next = change(value);
        if (!next || await store.write(key, next, version)) return next;
    }
    return null;
}
