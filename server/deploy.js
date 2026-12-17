// Kilo Gateway; legacy filename and DEPLOY_API_KEY retained for migration.
// Use a concrete free model, not the auto router (which can select trial-only endpoints).
export const model = process.env.KILO_FREE_MODEL?.trim() || "upstage/solar-mini-4-5-free";
export const editorModel = model;
export const gatewayBase = "https://ai-gateway.kilo.ai/api/v1";
export const quotaKey = "gateway:kilo:hourly";
const HOUR = 3600000;
export async function reserveGatewayRequest(store, purpose, now = Date.now()) {
  if (!store?.shared || !["news", "advisor"].includes(purpose)) return false;
  for (let attempt = 0; attempt < 6; attempt++) {
    const { value, version } = await store.read(quotaKey);
    const old = value?.entries ?? [];
    if (!Array.isArray(old) || old.some(e => !Number.isFinite(e?.at) || !["news", "advisor"].includes(e?.purpose))) return false;
    const entries = old.filter(e => e.at > now - HOUR);
    if (entries.length >= 180 || entries.filter(e => e.purpose === purpose).length >= (purpose === "news" ? 120 : 60)) return false;
    if (await store.write(quotaKey, { entries: [...entries, { at: now, purpose }] }, version)) return true;
  }
  return false;
}
export function isFreeModel(entry) {
  const p = entry?.pricing;
  return entry?.id === model && /(?::free|-free)$/.test(model) && !model.startsWith("nvidia/") &&
    entry.isFree === true && p && p.prompt != null && p.completion != null &&
    Object.values(p).every(v => (typeof v === "string" && v.trim() !== "" || typeof v === "number") && Number(v) === 0) &&
    entry.architecture?.output_modalities?.includes("text") &&
    entry.supported_parameters?.includes("max_tokens");
}
export async function chat(key, body, signal, fetcher = fetch) {
  if (!key || body.model !== model) return new Response("{}", { status: 403 });
  // Public catalog is checked before each authenticated inference call. No key is sent to the catalog.
  const catalog = await fetcher(gatewayBase + "/models", { method: "GET", redirect: "error", signal });
  if (!catalog.ok) return new Response("{}", { status: 503 });
  const list = await catalog.json();
  if (!Array.isArray(list?.data) || !list.data.some(isFreeModel)) return new Response("{}", { status: 403 });
  const { max_completion_tokens, reasoning_effort, ...rest } = body;
  const request = { ...rest, max_tokens: body.max_tokens ?? max_completion_tokens, reasoning: { enabled: false, effort: "none" } };
  return fetcher(gatewayBase + "/chat/completions", {
    method: "POST",
    redirect: "error",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
}
