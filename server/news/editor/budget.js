import { randomUUID } from "node:crypto";
import { publicationDay } from "../../telegram/config.js";
import { update } from "../store.js";
import { chat, selection, noFreeModel, reserveGatewayRequest } from "../../deploy.js";
export const control = "editor:control";
export const rates = { input: 0, output: 0, cached: 0 }; // Kilo free
const paidCost = (input, output) => Math.ceil((input * 100 + output * 350) / 1000); // micro-USD, no cache discount
const money = (n) => Math.floor(Number(n) * 1e6);
export function settings(env = process.env, state = {}) {
  const limits = [money(env.AI_NEWS_DAILY_BUDGET_USD ?? 0.2), money(env.AI_NEWS_MONTHLY_BUDGET_USD ?? 6)];
  const mode = state.mode ?? env.AI_NEWS_MODE ?? "auto";
  const reason = !["auto", "ai"].includes(mode)
    ? "classic"
    : state.stop || env.AI_NEWS_EDITOR_ENABLED === "false"
      ? "disabled"
      : !env.DEPLOY_API_KEY
        ? "missing_key"
        : env.AI_NEWS_THINKING_ENABLED === "true"
          ? "unverified_tariff"
          : state.until > Date.now()
            ? state.reason
            : "";
  return {
    mode,
    reason,
    daily: Math.min(limits[0], state.daily ?? Infinity),
    monthly: Math.min(limits[1], state.monthly ?? Infinity),
  };
}
export const cost = (input, output, cached = 0) =>
  Math.ceil(((input - cached) * rates.input + output * rates.output + cached * rates.cached) / 1000);
export const estimate = (body) => Buffer.byteLength(JSON.stringify(body)) + 512;
const count = (n) => Number.isSafeInteger(n) && n >= 0;
export async function reserve(store, env, body, type, now = Date.now(), executionMs = 45000, paid = false) {
  // Fail closed: historical paid reservations may be settled, but never created.
  if (paid) return null;
  const day = publicationDay(now),
    id = randomUUID();
  const input = estimate(body),
    output = body.max_completion_tokens;
  const amount = cost(input, output);
  if (
    !store.shared ||
    !count(output) ||
    !output ||
    !count(amount) ||
    publicationDay(now + executionMs) !== day
  )
    return null;
  const saved = await update(store, control, (old) => {
    const s = old || {},
      cfg = settings(env, s);
    if (cfg.reason || !count(cfg.daily) || !count(cfg.monthly)) return null;
    const days = Object.fromEntries(
      Object.entries(s.days || {}).filter(([k]) => k >= publicationDay(now - 62 * 86400000)),
    );
    const today = days[day] || { spent: 0, held: 0, requests: 0, input: 0, output: 0, cached: 0, operations: {} };
    // Old paid charges/holds remain historical; explicit zero ceilings still disable calls.
    if (cfg.monthly <= 0 || cfg.daily <= 0)
      return { ...s, lastFallback: "budget", denied: id };
    days[day] = { ...today, held: today.held + amount, requests: today.requests + 1 };
    return { ...s, days, holds: { ...s.holds, [id]: { day, amount, type, input, output, at: now } } };
  });
  return saved?.holds?.[id] ? { id, day, input, output, amount, type, items: 0 } : null;
}
export async function settle(store, r, usage, status, usable = false, retrying = false, actualModel = null) {
  return update(store, control, (s) => {
    if (!s?.holds?.[r.id] || !s.days[r.day]) return null;
    const d = s.days[r.day],
      holds = { ...s.holds };
    const i = usage?.prompt_tokens,
      o = usage?.completion_tokens,
      c = usage?.prompt_tokens_details?.cached_tokens ?? 0;
    const valid = [i, o, c].every(count) && c <= i && i <= r.input && o <= r.output && i > 0;
    const amount = r.amount > 0 && valid ? paidCost(i, o) : 0;
    // Missing usage keeps the full reservation; a usable response is not a generation failure.
    const failed = status !== 200 || (!valid && !usable),
      failures = failed ? (s.failures || 0) + 1 : 0;
    // The request is free even if usage metadata is absent; never retain a zero-cost hold.
    const free = r.amount === 0;
    if (valid || free) delete holds[r.id];
    else holds[r.id] = { ...holds[r.id], unknown: true };
    const reason =
      status === 402 ? "balance" : status === 429 ? "rate_limit" : "provider";
    const delay = retrying ? 0 : [401, 402, 403].includes(status)
      ? 3600000
      : failures >= 3 || (status === 200 && !valid && !usable)
        ? 900000
        : 0;
    const articles = r.type === "articles" && status === 200 && usable ? r.items || 0 : 0;
    const days = {
      ...s.days,
      [r.day]: {
        ...d,
        spent: d.spent + amount,
        articles: (d.articles || 0) + articles,
        held: d.held - (valid || free ? r.amount : 0),
        input: d.input + (valid ? i : 0),
        output: d.output + (valid ? o : 0),
        cached: d.cached + (valid ? c : 0),
        operations: { ...d.operations, [r.type]: (d.operations[r.type] || 0) + amount },
      },
    };
    return {
      ...s,
      days,
      holds,
      failures,
      reason,
      until: Math.max(s.until || 0, delay ? Date.now() + delay : 0),
      lastFallback: failed ? reason : null,
      ...(usable && actualModel && free && { lastSuccessfulModel: actualModel }),
      ...(!free && !usable && { paidUntil: Date.now() + ([401, 402, 403].includes(status) ? 3600000 : 60000) }),
      ...(usage && !valid && !free && { stop: true }),
    };
  });
}
export function parseEditorResponse(data, type) {
  const choice = data?.choices?.[0];
  if (!choice || ["length", "content_filter", "tool_calls"].includes(choice.finish_reason)) return null;
  const message = choice.message;
  let content = message?.content;
  if (Array.isArray(content)) {
    if (!content.every(part => ["text", "output_text"].includes(part?.type) && typeof part.text === "string")) return null;
    content = content.map(part => part.text).join("");
  }
  let value = message?.parsed ?? content;
  if (typeof value === "string") {
    value = JSON.parse(value.trim().replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/, ""));
  }
  if (["articles","translation"].includes(type) && Array.isArray(value)) value = { articles: value };
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
export async function generate(store, type, messages, output, env = process.env, fetcher = fetch, deadline = Date.now() + 42000, accepts = () => true) {
  const body = {
    messages,
    max_completion_tokens: output,
    temperature: 0.2,
    reasoning_effort: "none",
    stream: false,
    ...(["articles", "digest", "author", "translation"].includes(type) && { response_format: { type: "json_object" } }),
  };
  // Generation is allowed to use the editorial phase; delivery can happen in a later cycle.
  const end = Math.min(deadline, Date.now() + 75000);
  const session = selection();
  session.editor = ["articles", "digest", "author", "translation"].includes(type);
  const health = (await store.read(control)).value || {};
  session.preferred = type === "translation" ? "upstage/solar-mini-4-5-free" : health.lastSuccessfulModel;
  session.recentFailure = health.lastModelError?.at > Date.now() - 300000 && !(type === "translation" && health.lastModelError.model === session.preferred) ? health.lastModelError.model : null;
  const retries = Math.max(0, Math.min(5, Number(env.AI_NEWS_MAX_RETRIES ?? (session.editor ? 4 : 2)) || 0));
  const freeEnd = end;
  const freeRetries = retries;
  for (let n = 0; n <= freeRetries && env.DEPLOY_API_KEY; n++) {
    if (Date.now() + 1000 > freeEnd) break;
    const r = await reserve(store, env, body, type, Date.now(), Math.max(45000, end - Date.now()));
    if (!r) return null;
    let allowed = false;
    try { allowed = await reserveGatewayRequest(store, "news"); } catch { /* fail closed */ }
    if (!allowed) { await settle(store, r, null, 429, false); break; }
    if (type === "articles") {
      try {
        const batch = JSON.parse(messages.at(-1)?.content);
        if (Array.isArray(batch)) Object.assign(r, { items: batch.length });
      } catch {
        /* no article count */
      }
    }
    let response, data, parsed, usable = false;
    const started = Date.now();
    let transportError = null;
    try {
      const remaining = freeEnd - Date.now();
      const attemptMs = type === "translation" ? Math.min(18000, remaining) : session.editor && n < retries ? Math.min(12000, Math.max(3500, Math.floor(remaining / Math.min(3, retries - n + 1)))) : 25000;
      response = await chat(env.DEPLOY_API_KEY, body, AbortSignal.timeout(Math.max(1, Math.min(attemptMs, remaining))), fetcher, session);
      data = await response.json();
    } catch (error) {
      /* An interrupted free request still consumes a request quota. */
      transportError = error?.name === "TimeoutError" || error?.name === "AbortError" ? "timeout" : "transport_or_json";
    }
    if (response?.ok) {
      try {
        parsed = parseEditorResponse(data, type);
        if (parsed) {
          usable = parsed !== null && typeof parsed === "object" && !Array.isArray(parsed);
          if (usable && type === "articles") usable = Array.isArray(parsed.articles) && parsed.articles.length > 0;
          if (usable && type === "digest") usable = typeof parsed.perspective === "string" && !!parsed.perspective.trim();
          if (usable && type === "author") usable = ["headline","summary","editorialTake"].every(k => typeof parsed[k] === "string" && !!parsed[k].trim());
          if (usable) usable = accepts(parsed);
        }
      } catch { /* Invalid model content is not publishable. */ }
    }
    const unavailable = noFreeModel(response);
    const status = unavailable ? 503 : response?.ok && !usable ? 502 : response?.status;
    const retryable = !unavailable && (!status || status >= 500 || [400,402,403,404,405,408,410,429].includes(status));
    const ledger = await settle(store, r, data?.usage, status, usable, retryable && n < retries, session.lastModel);
    if (!usable) await update(store, control, s => ({ ...s, lastModelError: {
      at: Date.now(), model: session.lastModel || "Kilo Gateway", reason: unavailable ? "no_free_model" : transportError || (response?.ok ? "invalid_json" : "HTTP " + status),
    }}));
    console.info("ai-news-editor", JSON.stringify({ type, model: session.lastModel, status: response?.status ?? null, elapsedMs: Date.now() - started, transportError, usable, usagePresent: data?.usage != null, chargeConfirmed: !!ledger && !ledger.holds?.[r.id] }));
    if (!ledger || ledger.stop && !usable) return null;
    // Missing usage must not discard validated content; the request was free.
    if (response?.ok && usable) return parsed;
    // Every attempt consumes its own shared request quota.
    if (!retryable || n >= freeRetries) break;
    const wait = Math.max(
      Number(response?.headers.get("retry-after") || 0) * 1000,
      250 * 2 ** n + Math.random() * 200,
    );
    if (!Number.isFinite(wait) || Date.now() + wait >= freeEnd) break;
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  return null;
}
