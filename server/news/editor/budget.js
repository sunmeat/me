import { randomUUID } from "node:crypto";
import { publicationDay } from "../../telegram/config.js";
import { update } from "../store.js";
import { editorModel as model, model as backup, chat } from "../../deploy.js";
export const control = "editor:control";
export const rates = { input: 100, output: 350, cached: 3 }; // nano-USD per token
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
        : env.AI_NEWS_VERIFIED_MODEL !== model || env.AI_NEWS_THINKING_ENABLED === "true"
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
export async function reserve(store, env, body, type, now = Date.now(), executionMs = 45000) {
  const day = publicationDay(now),
    month = day.slice(0, 7),
    id = randomUUID();
  const input = estimate(body),
    output = body.max_completion_tokens;
  const amount = cost(input, output);
  if (
    !store.shared ||
    !count(output) ||
    !output ||
    !count(amount) ||
    !amount ||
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
    const monthly = Object.entries(days).reduce(
      (sum, [k, d]) => sum + (k.startsWith(month) ? d.spent + d.held : 0),
      0,
    );
    if (monthly + amount > cfg.monthly || today.spent + today.held + amount > cfg.daily)
      return { ...s, lastFallback: "budget", denied: id };
    days[day] = { ...today, held: today.held + amount, requests: today.requests + 1 };
    return { ...s, days, holds: { ...s.holds, [id]: { day, amount, type, input, output, at: now } } };
  });
  return saved?.holds?.[id] ? { id, day, input, output, amount, type, items: 0 } : null;
}
export async function settle(store, r, usage, status, usable = false) {
  return update(store, control, (s) => {
    if (!s?.holds?.[r.id] || !s.days[r.day]) return null;
    const d = s.days[r.day],
      holds = { ...s.holds };
    const i = usage?.prompt_tokens,
      o = usage?.completion_tokens,
      c = usage?.prompt_tokens_details?.cached_tokens ?? 0;
    const valid = [i, o, c].every(count) && c <= i && i <= r.input && o <= r.output && i > 0;
    const amount = valid ? cost(i, o, c) : 0;
    // Missing usage keeps the full reservation; a usable response is not a generation failure.
    const failed = status !== 200 || (!valid && !usable),
      failures = failed ? (s.failures || 0) + 1 : 0;
    if (valid) delete holds[r.id];
    else holds[r.id] = { ...holds[r.id], unknown: true };
    const reason =
      status === 402 ? "balance" : status === 429 ? "rate_limit" : !valid ? "unknown_charge" : "provider";
    const delay = [401, 402, 403].includes(status)
      ? 3600000
      : failures >= 3 || (status === 200 && !valid && !usable)
        ? 900000
        : 0;
    const articles = r.type === "articles" && status === 200 && (valid || usable) ? r.items || 0 : 0;
    const days = {
      ...s.days,
      [r.day]: {
        ...d,
        spent: d.spent + amount,
        articles: (d.articles || 0) + articles,
        held: d.held - (valid ? r.amount : 0),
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
      ...(usage && !valid && { stop: true }),
    };
  });
}
export async function generate(store, type, messages, output, env = process.env, fetcher = fetch, deadline = Date.now() + 42000) {
  const body = {
    model,
    messages,
    max_completion_tokens: output,
    temperature: 0.2,
    reasoning_effort: "none",
    stream: false,
  };
  // Generation is allowed to use the editorial phase; delivery can happen in a later cycle.
  const end = Math.min(deadline, Date.now() + 75000);
  for (let n = 0; n <= Math.min(2, Number(env.AI_NEWS_MAX_RETRIES ?? 2)); n++) {
    if (Date.now() + 1000 > end) return null;
    body.model = n ? backup : model;
    const r = await reserve(store, env, body, type, Date.now(), Math.max(45000, end - Date.now()));
    if (!r) return null;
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
      response = await chat(env.DEPLOY_API_KEY, body, AbortSignal.timeout(Math.max(1, Math.min(35000, end - Date.now()))), fetcher);
      data = await response.json();
    } catch (error) {
      /* A lost response may still be billable. */
      transportError = error?.name === "TimeoutError" || error?.name === "AbortError" ? "timeout" : "transport_or_json";
    }
    if (response?.ok) {
      try {
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === "string") {
          parsed = JSON.parse(content.trim().replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/, ""));
          usable = parsed !== null && typeof parsed === "object" && !Array.isArray(parsed);
          if (usable && type === "articles") usable = Array.isArray(parsed.articles) && parsed.articles.length > 0;
          if (usable && type === "digest") usable = typeof parsed.perspective === "string" && !!parsed.perspective.trim();
        }
      } catch { /* Invalid model content is not publishable. */ }
    }
    const status = response?.ok && !usable ? 502 : response?.status;
    const ledger = await settle(store, r, data?.usage, status, usable);
    if (!usable) await update(store, control, s => ({ ...s, lastModelError: {
      at: Date.now(), model: body.model, reason: transportError || (response?.ok ? "invalid_json" : "HTTP " + status),
    }}));
    console.info("ai-news-editor", JSON.stringify({ type, model: body.model, status: response?.status ?? null, elapsedMs: Date.now() - started, transportError, usable, usagePresent: data?.usage != null, chargeConfirmed: !!ledger && !ledger.holds?.[r.id] }));
    if (!ledger || ledger.stop && !usable) return null;
    // A missing/invalid usage record must never discard valid content. The hold
    // remains charged against both limits; an out-of-bounds usage still trips stop.
    if (response?.ok && usable) return parsed;
    // Every attempt has its own reservation, including lost responses.
    if (status && ![404,408,429].includes(status) && status < 500) return null;
    if (n >= Math.min(2, Number(env.AI_NEWS_MAX_RETRIES ?? 2))) return null;
    const wait = Math.max(
      Number(response?.headers.get("retry-after") || 0) * 1000,
      250 * 2 ** n + Math.random() * 200,
    );
    if (!Number.isFinite(wait) || Date.now() + wait >= end) return null;
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  return null;
}
