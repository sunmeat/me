import { verify, createSign } from "node:crypto";
const certificateUrl = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
let cached = null;
const projectFor = env => env.ALEX_NEWS_FIREBASE_PROJECT_ID || "sunmeat-news";
let webCache = null;
function normalizeConfig(config, project) {
  if (config?.projectId !== project || config.authDomain !== project + ".firebaseapp.com" ||
    typeof config.apiKey !== "string" || !config.apiKey || typeof config.appId !== "string" || !config.appId) return null;
  const { apiKey, authDomain, projectId, appId } = config;
  return { apiKey, authDomain, projectId, appId };
}
// A dedicated public web SDK config; never reuse the portfolio's Firebase credentials.
export async function firebaseWebConfig(env = process.env, fetcher = fetch) {
  const project = projectFor(env);
  if (!/^[a-z][a-z0-9-]{4,29}$/.test(project)) return null;
  try {
    if (env.ALEX_NEWS_FIREBASE_CONFIG) return normalizeConfig(JSON.parse(env.ALEX_NEWS_FIREBASE_CONFIG), project);
  } catch { return null; }
  if (webCache?.project === project && webCache.fetcher === fetcher && webCache.until > Date.now()) return webCache.config;
  const remember = config => {
    if (config) webCache = { project, fetcher, config, until: Date.now()+3600000 };
    return config;
  };
  const request = async (url, options = {}) => {
    const r = await fetcher(url, { ...options, redirect: "error", signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw Error("firebase_config");
    return r.json();
  };
  try {
    const config = normalizeConfig(await request("https://"+project+".firebaseapp.com/__/firebase/init.json"),project);
    if (config) return remember(config);
  } catch { /* Hosting may not have a public SDK config. */ }
  try {
    // The existing news service identity is used only for a read-only config lookup.
    const identity = JSON.parse(env.NEWS_FIRESTORE_SERVICE_ACCOUNT || "{}");
    if (identity.project_id !== project || !identity.client_email || !identity.private_key) return null;
    const endpoint = "https://oauth2.googleapis.com/token";
    const now = Math.floor(Date.now()/1000);
    const enc = value => Buffer.from(JSON.stringify(value)).toString("base64url");
    const jwt = enc({alg:"RS256",typ:"JWT"})+"."+enc({iss:identity.client_email,aud:endpoint,iat:now,exp:now+300,scope:"https://www.googleapis.com/auth/firebase.readonly"});
    const sig = createSign("RSA-SHA256").update(jwt).sign(identity.private_key,"base64url");
    const token = await request(endpoint,{method:"POST",body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:jwt+"."+sig})});
    if (typeof token.access_token !== "string" || !token.access_token) return null;
    const root = "https://firebase.googleapis.com/v1beta1/projects/"+project+"/webApps";
    const headers = {Authorization:"Bearer "+token.access_token};
    const list = await request(root,{headers});
    const app = (list.apps || []).find(a=>/alex.news|sunmeat.news/i.test(a.displayName || "")) || list.apps?.[0];
    if (typeof app?.appId !== "string" || !/^1:\d+:web:[a-z0-9]+$/i.test(app.appId)) return null;
    return remember(normalizeConfig(await request(root+"/"+encodeURIComponent(app.appId)+"/config",{headers}),project));
  } catch { return null; }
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
    const project = projectFor(env);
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
