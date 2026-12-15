import { createPublicKey, verify } from "node:crypto";

const issuer = "https://token.actions.githubusercontent.com";
const keyUrl = issuer + "/.well-known/jwks";
const repository = "sunmeat/me";
const workflowRef = repository + "/.github/workflows/telegram-scheduler.yml@refs/heads/master";
let cache = { until: 0, keys: [] };

export async function verifySchedulerToken(token, route, { fetcher = fetch, now = Date.now, useCache = true } = {}) {
    if (typeof token !== "string" || token.length > 8100 || !["publish", "prepare"].includes(route)) return false;
    const parts = token.split(".");
    if (parts.length !== 3 || parts.some(p => !/^[A-Za-z0-9_-]+$/.test(p))) return false;
    try {
        const [encodedHeader, encodedClaims, encodedSignature] = parts;
        const header = JSON.parse(Buffer.from(encodedHeader, "base64url").toString("utf8"));
        const claims = JSON.parse(Buffer.from(encodedClaims, "base64url").toString("utf8"));
        const seconds = Math.floor(now() / 1000);
        if (header.alg !== "RS256" || typeof header.kid !== "string" || header.kid.length > 200 ||
            claims.iss !== issuer || claims.aud !== "https://sunmeat.dev/api/telegram/" + route ||
            claims.repository !== repository || claims.repository_id !== "1405371445" || claims.repository_owner_id !== "7753892" ||
            claims.ref !== "refs/heads/master" || claims.workflow_ref !== workflowRef ||
            !["schedule", "workflow_dispatch", ...(route === "prepare" ? ["push"] : [])].includes(claims.event_name) ||
            !["repo:sunmeat/me:ref:refs/heads/master", "repo:sunmeat@7753892/me@1405371445:ref:refs/heads/master"].includes(claims.sub) ||
            !Number.isSafeInteger(claims.exp) || claims.exp <= seconds || claims.exp > seconds + 600 ||
            !Number.isSafeInteger(claims.iat) || claims.iat > seconds + 30 || claims.iat < seconds - 600 ||
            !Number.isSafeInteger(claims.nbf) || claims.nbf > seconds + 30) return false;
        let keys = useCache && cache.until > now() ? cache.keys : [];
        if (!keys.some(k => k.kid === header.kid)) {
            const res = await fetcher(keyUrl, { signal: AbortSignal.timeout(4500), redirect: "error" });
            if (!res.ok) return false;
            const data = await res.json();
            if (!Array.isArray(data.keys)) return false;
            keys = data.keys;
            if (useCache) cache = { keys, until: now() + 600000 };
        }
        const jwk = keys.find(k => k.kid === header.kid && k.kty === "RSA" && (!k.alg || k.alg === "RS256") && (!k.use || k.use === "sig"));
        if (!jwk) return false;
        return verify("RSA-SHA256", Buffer.from(encodedHeader + "." + encodedClaims), createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(encodedSignature, "base64url"));
    } catch {
        return false;
    }
}
