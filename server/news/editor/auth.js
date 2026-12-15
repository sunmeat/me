import { verify } from "node:crypto";
const certificateUrl = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
let cached = null;
export function firebaseWebConfig(env = process.env) {
  const { VITE_FIREBASE_API_KEY: apiKey, VITE_FIREBASE_AUTH_DOMAIN: authDomain,
    VITE_FIREBASE_PROJECT_ID: projectId, VITE_FIREBASE_APP_ID: appId } = env;
  return apiKey && authDomain && projectId && appId ? { apiKey, authDomain, projectId, appId } : null;
}
async function certificates(fetcher) {
  if (cached && cached.fetcher === fetcher && cached.expires > Date.now()) return cached.keys;
  const response = await fetcher(certificateUrl, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw Error("certificates");
  const keys = await response.json();
  const age = Number(/max-age=(\d+)/i.exec(response.headers.get("cache-control") || "")?.[1] || 0);
  cached = { keys, fetcher, expires: Date.now() + Math.min(age, 3600) * 1000 };
  return keys;
}
export async function authorizedGoogle(header, env = process.env, fetcher = fetch, now = Date.now()) {
  try {
    const project = env.VITE_FIREBASE_PROJECT_ID;
    const email = env.ALEX_NEWS_ADMIN_EMAIL?.trim().toLowerCase();
    if (!project || !email || typeof header !== "string" || !/^Bearer [\w.-]+$/.test(header) || header.length > 8192) return false;
    const [h, p, s, extra] = header.slice(7).split(".");
    if (!h || !p || !s || extra !== undefined) return false;
    const meta = JSON.parse(Buffer.from(h, "base64url").toString("utf8"));
    const claims = JSON.parse(Buffer.from(p, "base64url").toString("utf8"));
    const seconds = Math.floor(now / 1000);
    if (meta.alg !== "RS256" || typeof meta.kid !== "string" ||
      claims.aud !== project || claims.iss !== "https://securetoken.google.com/" + project ||
      typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 128 ||
      !Number.isInteger(claims.exp) || claims.exp <= seconds ||
      !Number.isInteger(claims.iat) || claims.iat > seconds ||
      !Number.isInteger(claims.auth_time) || claims.auth_time > seconds ||
      claims.email_verified !== true || typeof claims.email !== "string" ||
      claims.email.toLowerCase() !== email || claims.firebase?.sign_in_provider !== "google.com") return false;
    const keys = await certificates(fetcher);
    const cert = Object.hasOwn(keys, meta.kid) && keys[meta.kid];
    return typeof cert === "string" && verify("RSA-SHA256", Buffer.from(h + "." + p), cert, Buffer.from(s, "base64url"));
  } catch { return false; }
}
