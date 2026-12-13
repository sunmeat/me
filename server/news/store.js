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
    constructor(operation, status, reason = "http_error") {
        super(`News cache ${operation} failed`);
        this.operation = operation;
        this.status = status;
        this.reason = reason;
    }
}

// Only the background publisher opts into longer network budgets.
export function firestoreStore(env = process.env, fetcher = fetch, { resilient = false } = {}) {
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
    const transient = new Set([408, 500, 502, 503, 504]);
    const reasonFor = status => status === 429 ? "quota_or_rate_limit" :
        status === 401 ? "unauthorized" : status === 403 ? "permission_denied" :
        transient.has(status) ? "upstream_unavailable" : "http_error";
    async function request(url, options, operation, timeout, safeToRetry = false) {
        const attempts = resilient && safeToRetry ? 2 : 1;
        for (let i = 0; i < attempts; i++) {
            let response;
            try {
                response = await fetcher(url, { ...options, signal: AbortSignal.timeout(timeout) });
            } catch (error) {
                const reason = ["TimeoutError", "AbortError"].includes(error?.name) ? "timeout" : "network_error";
                if (i + 1 === attempts) throw new FirestoreError(operation, undefined, reason);
            }
            if (response && (!transient.has(response.status) || i + 1 === attempts)) return response;
            // Never retry quota/permission errors or a write with an unknown outcome.
            if (response?.body) await response.body.cancel().catch(() => {});
            await new Promise(resolve => setTimeout(resolve, 200));
        }
    }
    async function parse(response, operation) {
        try { return await response.json(); }
        catch { throw new FirestoreError(operation, response.status, "invalid_response"); }
    }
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
            let signature;
            try { signature = createSign("RSA-SHA256").update(message).sign(identity.private_key, "base64url"); }
            catch { throw new FirestoreError("authentication", undefined, "invalid_service_account_key"); }
            const response = await request(endpoint, {
                method: "POST", redirect: "error",
                body: new URLSearchParams({
                    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${message}.${signature}`,
                }),
            }, "authentication", resilient ? 5000 : 900, true);
            if (!response.ok) throw new FirestoreError("authentication", response.status, reasonFor(response.status));
            const data = await parse(response, "authentication");
            if (!data.access_token || !data.expires_in) throw new FirestoreError("authentication", response.status, "invalid_response");
            token = { value: data.access_token, expires: Date.now() + (data.expires_in - 120) * 1000 };
            return token.value;
        })().finally(() => { pending = null; });
        return pending;
    }

    async function call(key, options = {}, query = "") {
        const read = options.method !== "PATCH";
        const timeout = resilient ? 5000 : key.startsWith("telegram:v2:archive:") ? 3000 : 900;
        const send = async () => request(`${root}/${hash(key)}${query}`, {
            ...options, redirect: "error",
            headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
        }, read ? "read" : "write", timeout, read);
        let result = await send();
        if (result.status === 401) {
            token = null;
            // A rejected read is safe to replay after renewing credentials.
            if (resilient && read) {
                if (result.body) await result.body.cancel().catch(() => {});
                result = await send();
                if (result.status === 401) token = null;
            }
        }
        return result;
    }
    return {
        shared: true,
        async read(key) {
            const response = await call(key);
            if (response.status === 404) return { value: null, version: null };
            if (!response.ok) throw new FirestoreError("read", response.status, reasonFor(response.status));
            const document = await parse(response, "read");
            try {
                if (!document.updateTime) throw Error();
                return { value: JSON.parse(document.fields.payload.stringValue), version: document.updateTime };
            } catch { throw new FirestoreError("read", response.status, "invalid_document"); }
        },
        async write(key, value, version) {
            const query = version
                ? `?currentDocument.updateTime=${encodeURIComponent(version)}` : "?currentDocument.exists=false";
            const response = await call(key, {
                method: "PATCH", body: JSON.stringify({ fields: { payload: { stringValue: JSON.stringify(value) } } }),
            }, query);
            if ([404, 409, 412].includes(response.status)) return false;
            if (!response.ok) throw new FirestoreError("write", response.status, reasonFor(response.status));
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
