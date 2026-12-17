// Kilo Gateway; legacy filename and DEPLOY_API_KEY retained for migration.
// Preferred while free, never a pin. Legacy environment overrides are ignored.
export const model = "upstage/solar-mini-4-5-free";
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
export function isFreeModel(entry, now = Date.now()) {
  const p = entry?.pricing, id = entry?.id;
  if (typeof id !== "string" || !/^[\w.-]+\/[\w.:-]+(?:-free|:free)$/i.test(id)) return false;
  if (/^(?:nvidia|kilo-auto)\//i.test(id) || entry.autoRouting ||
      entry.inference_provider_ids?.some?.(provider => /nvidia/i.test(provider)) ||
      entry.productionAllowed === false || entry.production_allowed === false ||
      entry.trialOnly === true || entry.trial_only === true ||
      /trial[ -]+(?:use[ -]+)?only|not\s+(?:suitable|intended|allowed|permitted)\s+for\s+production|not\s+for\s+production|non[- ]production|production\s+(?:use\s+)?(?:is\s+)?prohibited|research\s+only/i.test(entry.description || "")) return false;
  if (entry.expiration_date != null && !(Date.parse(entry.expiration_date) > now)) return false;
  return entry.isFree === true && p && p.prompt != null && p.completion != null &&
    Object.values(p).every(v => (typeof v === "string" && v.trim() !== "" || typeof v === "number") && Number(v) === 0) &&
    entry.architecture?.output_modalities?.includes("text") &&
    (!entry.architecture?.input_modalities || entry.architecture.input_modalities.includes("text")) &&
    entry.supported_parameters?.includes("max_tokens");
}
export const selection = () => ({ attempted: new Set(), blocked: new Set(), lastModel: null });
export const noFreeModel = response => response?.headers.get("x-kilo-no-free-model") === "1";
export async function chat(key, body, signal, fetcher = fetch, session = selection()) {
  if (!key) return new Response("{}", { status: 401 });
  session.lastModel = null;
  // Check public catalog before each inference; never trust stale prices or auto routing.
  const catalog = await fetcher(gatewayBase + "/models", { method: "GET", redirect: "error", cache: "no-store", signal });
  if (!catalog.ok) return new Response("{}", { status: 503 });
  const list = await catalog.json();
  if (!Array.isArray(list?.data)) return new Response("{}", { status: 503 });
  const maxTokens = body.max_tokens ?? body.max_completion_tokens;
  const candidates = list.data.filter(entry => isFreeModel(entry) && !session.blocked.has(entry.id) &&
    (!entry.top_provider?.max_completion_tokens || entry.top_provider.max_completion_tokens >= maxTokens))
    .sort((a, b) => (session.editor ? Number(a.id === session.recentFailure) - Number(b.id === session.recentFailure) || Number(b.id === session.preferred) - Number(a.id === session.preferred) || Number(b.supported_parameters.includes("response_format")) - Number(a.supported_parameters.includes("response_format")) : 0) ||
      Number(b.id === model) - Number(a.id === model) ||
      Number(b.supported_parameters.includes("response_format")) - Number(a.supported_parameters.includes("response_format")) ||
      (a.preferredIndex ?? Infinity) - (b.preferredIndex ?? Infinity));
  const chosen = candidates.find(entry => !session.attempted.has(entry.id)) || candidates[0];
  if (!chosen) return new Response("{}", { status: 403, headers: { "x-kilo-no-free-model": "1" } });
  session.lastModel = chosen.id;
  session.attempted.add(chosen.id);
  const { model: ignored, max_completion_tokens, reasoning_effort, reasoning, temperature, response_format, ...rest } = body;
  const request = { ...rest, model: chosen.id, max_tokens: maxTokens };
  if (!session.editor && (!session.advisorCompatible || chosen.id === model) && chosen.supported_parameters.includes("reasoning")) Object.assign(request, { reasoning: { enabled: false, effort: "none" } });
  if (!session.editor && (!session.advisorCompatible || chosen.id === model) && temperature != null && chosen.supported_parameters.includes("temperature")) Object.assign(request, { temperature });
  if (response_format && chosen.supported_parameters.includes("response_format") && !session.minimal?.has(chosen.id)) Object.assign(request, { response_format });
  const response = await fetcher(gatewayBase + "/chat/completions", {
    method: "POST", redirect: "error", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(request), signal,
  });
  if (response.status === 400 && session.editor && request.response_format) {
    // Try another advertised free model first; a later retry can use plain JSON instructions.
    session.minimal ??= new Set();
    session.minimal.add(chosen.id);
  } else if ([400, 402, 403, 404, 405, 410].includes(response.status)) session.blocked.add(chosen.id);
  return response;
}
