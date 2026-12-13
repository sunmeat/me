import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { firestoreStore, FirestoreError } from "../server/news/store.js";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const env = { NEWS_FIRESTORE_SPARK: "true", NEWS_FIRESTORE_SERVICE_ACCOUNT: JSON.stringify({
    private_key: privateKey.export({ format: "pem", type: "pkcs8" }),
    project_id: "mock-project", client_email: "local@example.invalid",
}) };
const token = () => Response.json({ access_token: "mock", expires_in: 3600 });
const missing = () => new Response(null, { status: 404 });
const isAuth = url => new URL(url).hostname === "oauth2.googleapis.com";
const make = fetcher => firestoreStore(env, fetcher, { resilient: true });

test("publisher retries transient OAuth and read failures", async () => {
    let auth = 0, reads = 0;
    const client = make(async url => {
        if (isAuth(url)) return ++auth === 1 ? new Response(null, { status: 503 }) : token();
        if (++reads === 1) throw new DOMException("timeout", "TimeoutError");
        return missing();
    });
    assert.deepEqual(await client.read("queue"), { value: null, version: null });
    assert.equal(auth, 2);
    assert.equal(reads, 2);
});

test("quota and permission errors are not retried and are classified", async () => {
    for (const [status, reason] of [[429, "quota_or_rate_limit"], [403, "permission_denied"]]) {
        let reads = 0;
        const client = make(async url => {
            if (isAuth(url)) return token();
            reads++;
            return new Response(null, { status });
        });
        await assert.rejects(client.read("queue"), e => e instanceof FirestoreError && e.status === status && e.reason === reason);
        assert.equal(reads, 1);
    }
});

test("ambiguous writes are never replayed", async () => {
    let writes = 0;
    const client = make(async url => {
        if (isAuth(url)) return token();
        writes++;
        throw new DOMException("timeout", "TimeoutError");
    });
    await assert.rejects(client.write("queue", {}, "v1"), e => e.operation === "write" && e.reason === "timeout");
    assert.equal(writes, 1);
});

test("read refreshes rejected OAuth token once", async () => {
    let auth = 0, reads = 0;
    const client = make(async url => {
        if (isAuth(url)) { auth++; return token(); }
        return ++reads === 1 ? new Response(null, { status: 401 }) : missing();
    });
    await client.read("queue");
    assert.equal(auth, 2);
    assert.equal(reads, 2);
});
