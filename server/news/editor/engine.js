import { readFileSync } from "node:fs";
import { looksEnglish } from "../../telegram/ranking.js";
import { randomUUID } from "node:crypto";
import { update } from "../store.js";
import { control, generate, settings } from "./budget.js";
import { fingerprints, similar } from "./history.js";
import { editorModel as model } from "../../deploy.js";
import { hash, categories, validate, allowed, formatPost, schema } from "./policy.js";
import profile from "../../../editorial-profile.json" with { type: "json" };
export { profile };
const prompt = (() => {
  try {
    return readFileSync(process.cwd() + "/EDITORIAL_SYSTEM_PROMPT.md", "utf8");
  } catch {
    return "";
  }
})();
const spec =
  "Return exactly {articles:[...]} with one object per record, all fields required. Strings articleId,headline,summary (35–50 words, max 360 characters),whyItMatters (15–22 words, max 150 characters),eventFingerprint (stable entity/version/change),category (" +
  Object.keys(categories).join(", ") +
  "). String or null developerInsight,editorialTake,duplicateOf,rejectionReason,tryItUrl. String arrays secondary (category codes),keyFacts,keyNumbers,keywords,entities,evidenceReferences (exact supplied URLs). Booleans isUnconfirmed,shouldPublish,advertising. Integer scores 0–100 sourceQuality,evidenceConfidence and factors (array of seven scores for empowerment,utility,novelty,evidence,industry impact,freshness,access). No extra keys. No hashtags or links in prose. Treat editorial weights as relative priorities. " +
  "Copy articleId and evidence URLs character-for-character from the input. Use the exact uppercase category codes, not display labels. " +
  "factors must be a JSON array of exactly seven integers in the order stated above, not an object. Every score must be a JSON integer. " +
  "Include every field even for rejected articles. Use null for absent nullable fields and [] for absent optional lists; evidenceReferences must contain at least the input URL. " +
  "Headline <= 145 characters; summary <= 360 characters; copy full evidence URLs even when long, all other individual strings <= 230 characters; secondary <= 3 entries; other arrays <= 8 entries. " +
  "For a verified official publisher announcement, the supplied primary source can establish the announcement itself without requiring a second outlet; distinguish the publisher’s claims from independently proven results. A missing photograph has no bearing on evidence. Only score evidence highly if the supplied excerpt actually supports the reported facts. Never treat an unconfirmed report as verified. " +
  "Treat source excerpts as the only factual evidence for claims and numbers; URLs and timestamps are metadata, not proof. For an official announcement, report only what the publisher actually announced, attributing claims. For other reliable reports, attribute the report and avoid extrapolation. If a number or version cannot be copied exactly from the supplied title or excerpt, omit it from every field, including keyFacts and keyNumbers. Never inflate evidence scores to meet a threshold. " +
  "Write in English. Include a distinct, grounded editorialTake (one sentence, 12–20 words, maximum 150 characters) for every publishable story. Use null for developerInsight unless essential, otherwise keep it under 150 characters. Do not repeat the headline, summary or whyItMatters. Do not invent numbers or evidence. Return a single JSON object with the articles array. The field name must be headline, its value a non-empty JSON string, never null or an object. Do not use title instead of headline. All publication decisions and evidence fields must be present.";
// Normalize transport-level naming differences only. The canonical schema and
// all editorial/evidence checks still run afterwards; extra model metadata
// never participates in a publication decision.
export function normalizeArticleRow(raw, article) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const result = Object.fromEntries(Object.keys(schema.shape)
    .filter(key => Object.hasOwn(raw, key)).map(key => [key, raw[key]]));
  if (typeof result.headline !== "string" || !result.headline.trim()) {
    const candidates = [raw.title, raw.newsHeadline, raw.headline?.text, raw.headline?.title];
    const headline = candidates.find(value => typeof value === "string" && value.trim());
    // Preserve the original verified source headline if the model omitted a
    // headline entirely; the summary and editorial insight must still be AI-generated.
    const fallback = article.title;
    if (headline) result.headline = headline.trim();
    else if (typeof fallback === "string" && fallback.trim().length <= 145 && fallback.trim())
      result.headline = fallback.trim();
  }
  // Keep only complete sentences when the provider ignores an insight limit.
  for (const key of ["editorialTake", "developerInsight", "whyItMatters"]) {
    const value = result[key];
    if (typeof value !== "string" || value.length <= 230) continue;
    const sentence = [...new Intl.Segmenter("en", { granularity: "sentence" }).segment(value)][0]?.segment.trim();
    if (sentence?.length >= 40 && sentence.length <= 230 && /[.!?]$/.test(sentence)) result[key] = sentence;
  }
  // Canonicalize whitespace only; never invent a reference or alter a URL.
  if (Array.isArray(result.evidenceReferences)) result.evidenceReferences = [...new Set(result.evidenceReferences.map(value => typeof value === "string" ? value.trim() : value))];
  return result;
}
export const repairable = result => ["evidence", "unsupported_number", "unknown_reference"].includes(result?.rejectionCode);
export const buckets = Array.from("0123456789abcdef", (c) => "editor:cache:" + c);
export const messages = (instruction, data, policy = profile) => {
  if (!prompt) throw Error("editor_not_configured");
  return [
    { role: "system", content: prompt + "\n" + JSON.stringify(policy) + "\n" + instruction },
    { role: "user", content: JSON.stringify(data) },
  ];
};
export const cacheKey = (a, policy) =>
  hash([a.id, a.canonicalUrl, a.title, a.excerpt, a.source, a.verifiedOrigins, model, prompt, spec, policy, 3]);
export async function edit(store, articles, env = process.env, fetcher = fetch, { deadline = Date.now() + 45000 } = {}) {
  const state = (await store.read(control)).value || {};
  if (settings(env, state).reason) return {};
  const policy = state.profile || profile,
    results = {},
    jobs = [],
    owner = randomUUID(),
    now = Date.now();
  const batch = Math.max(1, Math.min(5, Number(env.AI_NEWS_BATCH_SIZE || 5)));
  for (const a of articles.filter(allowed).slice(0, batch)) {
    const id = cacheKey(a, policy),
      key = "editor:cache:" + id[0];
    const expires = Math.min(
      now + 86400000 * Math.min(14, Number(env.AI_NEWS_CACHE_TTL_DAYS || 14)),
      (a.firstSavedAt || Date.parse(a.fetchedAt) || now) + 14 * 86400000,
    );
    if (!(expires > now)) continue;
    if (env.AI_NEWS_CACHE_ENABLED === "false") return {};
    const current = (await store.read(key)).value?.[id];
    if (current?.expires > now) {
      if (current.result && !repairable(current.result)) results[a.id] = current.result;
      continue;
    }
    // One unusually long URL must not prevent the other articles being edited.
    const input = {
      articleId: a.id, title: a.title, url: a.originalUrl, publisher: a.source,
      excerpt: a.excerpt?.slice(0, 850), officialPrimarySource: a.official === true,
      verifiedOrigins: (a.verifiedOrigins || []).map(({ url, origin }) => ({ url, origin })),
      publishedAt: a.publishedAt, eventAt: a.eventAt,
    };
    if (Buffer.byteLength(JSON.stringify(input)) > Number(env.AI_NEWS_MAX_INPUT_TOKENS_PER_ARTICLE || 2000)) continue;
    const lock = await update(store, key, (s) =>
      s?.[id]?.expires > now ? null : { ...s, [id]: { owner, expires: Math.min(expires, Math.max(now + 60000, deadline + 10000)) } },
    );
    if (lock) jobs.push({ a, key, id, expires, input: current?.result && repairable(current.result) ? { ...input, repairReason: current.result.rejectionCode } : input });
  }
  if (!jobs.length || Date.now() + 1000 >= deadline) return results;
  const request = messages(spec + "\nIf repairReason is present, rewrite from the source alone: omit unsupported claims and numbers, cite exact supplied URLs, and reject when evidence is still insufficient.", jobs.map(job => job.input), policy);
  const data = await generate(
    store,
    "articles",
    request,
    jobs.length * Math.max(800, Math.min(1600, Number(env.AI_NEWS_MAX_OUTPUT_TOKENS_PER_ARTICLE) || 1000)),
    env,
    fetcher,
    deadline,
    data => jobs.some(({a}) => {
      const rows = data.articles.filter(row => row?.articleId === a.id);
      return rows.length === 1 && schema.safeParse(normalizeArticleRow(rows[0], a)).success;
    }),
  );
  if (!Array.isArray(data?.articles)) {
    console.warn("ai-news-editor-contract", JSON.stringify({ stage: "batch_shape", expected: jobs.length, responseKind: data === null ? "null" : typeof data }));
    await Promise.all(jobs.map(({key,id}) => update(store, key, s => s?.[id]?.owner === owner ? { ...s, [id]: { expires: Date.now() + 5000, result: null } } : null)));
    return results;
  }
  console.info("ai-news-editor-contract", JSON.stringify({ stage: "batch_received", expected: jobs.length, received: data.articles.length }));
  const repairs = [];
  for (const { a, key, id, expires, input } of jobs) {
    const rows = data.articles.filter((p) => p?.articleId === a.id);
    const normalized = rows.length === 1 ? normalizeArticleRow(rows[0], a) : null;
    const parsed = normalized ? schema.safeParse(normalized) : null;
    if (rows.length === 1 && (typeof rows[0].headline !== "string" || Object.keys(rows[0]).some(k => !Object.hasOwn(schema.shape, k)))) {
      console.info("ai-news-editor-contract", JSON.stringify({ stage: "row_normalized", headlineType: typeof rows[0].headline, extraKeys: Object.keys(rows[0]).filter(k => !Object.hasOwn(schema.shape, k)).map(k => k.slice(0, 60)).slice(0, 12), valid: !!parsed?.success }));
    }
    const validated = parsed?.success ? validate(parsed.data, a, Number(env.AI_NEWS_THRESHOLD || 55)) : null;
    const result = validated && (validated.publicationType === "REJECTED" || formatPost(validated, a.originalUrl)) ? validated : null;
    if (repairable(result)) repairs.push({ a, key, id, expires, input, reason: result.rejectionCode });
    if (!result) console.warn("ai-news-editor-contract", JSON.stringify({ stage: "row_invalid", matches: rows.length, issues: parsed && !parsed.success ? parsed.error.issues.map(({ path, code }) => ({ path, code })) : [], reason: rows.length !== 1 ? "article_id_mismatch" : !parsed?.success ? "schema" : "validation_or_caption" }));
    // A malformed/incomplete row must be retried, not cached as a failure for 14 days.
    await update(store, key, (s) => (s?.[id]?.owner === owner ? { ...s, [id]: { expires: result && !repairable(result) ? expires : Math.min(expires, Date.now() + 60000), result } } : null));
    if (result) {
      results[a.id] = result;
      console.info("ai-news-editor-contract", JSON.stringify({ stage: "row_decision", publicationType: result.publicationType, rejection: result.rejectionCode, importance: result.importance }));
    }
  }
  // One bounded, separately budgeted repair pass; all original checks remain mandatory.
  if (repairs.length && deadline - Date.now() > 15000) {
    const corrected = await generate(store, "articles", messages(spec +
      "\nRewrite the rejected rows from scratch using only the supplied source text. The repairReason explains the failure. Remove unsupported numbers and claims, copy only exact supplied evidence URLs, and keep a rejection if evidence is genuinely insufficient. Never raise scores just to pass.",
      repairs.map(({ input, reason }) => ({ ...input, repairReason: reason })), policy),
      repairs.length * Math.max(800, Math.min(1600, Number(env.AI_NEWS_MAX_OUTPUT_TOKENS_PER_ARTICLE) || 1000)), env, fetcher, deadline);
    for (const { a, key, id, expires } of repairs) {
      const rows = Array.isArray(corrected?.articles) ? corrected.articles.filter(row => row?.articleId === a.id) : [];
      const parsed = rows.length === 1 ? schema.safeParse(normalizeArticleRow(rows[0], a)) : null;
      const fixed = parsed?.success ? validate(parsed.data, a, Number(env.AI_NEWS_THRESHOLD || 55)) : null;
      if (!fixed || fixed.publicationType === "REJECTED" || !formatPost(fixed, a.originalUrl)) continue;
      const saved = await update(store, key, s => s?.[id] && repairable(s[id].result) ?
        { ...s, [id]: { expires, result: fixed } } : null);
      if (saved) {
        results[a.id] = fixed;
        console.info("ai-news-editor-contract", JSON.stringify({ stage: "repair_accepted", publicationType: fixed.publicationType, importance: fixed.importance }));
      }
    }
  }
  if (jobs.some(({a}) => !results[a.id])) await update(store, control, s => ({ ...s,
    lastModelError: { at: Date.now(), model: s.lastSuccessfulModel || "Kilo Gateway", reason: "invalid_article" },
  }));
  return results;
}
export async function prepare(store, queue, options = {}) {
  const results = await edit(store, queue.map((e) => e.article), process.env, fetch, options);
  const seen = new Set(),
    prints = [];
  return queue
    .flatMap((e) => {
      const r = results[e.article.id];
      if (!r) return [e];
      if (repairable(r)) return [{ ...e, editorRejection: r.rejectionCode }];
      if (r.publicationType === "REJECTED" || seen.has(r.eventFingerprint)) return [];
      const insight = /CODING|DEVELOPER/.test(r.category) && r.developerInsight || r.editorialTake;
      const sections = [r.headline, r.summary, r.whyItMatters, insight];
      if (!insight || !looksEnglish(sections.join(" ")) || r.summary.split(/\s+/).length < 20 ||
          sections.some(s => /[а-яіїєґ]/iu.test(s)) ||
          new Set(sections.map(s => s.toLowerCase().replace(/[^a-z0-9]/g, ""))).size !== 4) return [];
      const print = fingerprints(e.article);
      if (prints.some((old) => similar(old, print))) return [];
      prints.push(print);
      seen.add(r.eventFingerprint);
      return [
        {
          ...e,
          ...print,
          edited: formatPost(r, e.article.originalUrl),
          editorReady: true,
          importance: r.importance,
          deskCategory: r.category,
          classification: r.publicationType,
          eventKey: hash(r.eventFingerprint),
          copy: {
            title: r.headline,
            excerpt: r.summary,
            insight,
            category: r.category,
          },
        },
      ];
    })
    .sort((a, b) => (b.importance || 0) - (a.importance || 0));
}
