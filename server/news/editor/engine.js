import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { update } from "../store.js";
import { control, generate, settings } from "./budget.js";
import { fingerprints, similar } from "./history.js";
import { editorModel as model } from "../../deploy.js";
import { hash, categories, validate, allowed, formatPost } from "./policy.js";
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
  "Return exactly {articles:[...]} with one object per record, all fields required. Strings articleId,headline,summary (35–65 words),whyItMatters (15–30 words),eventFingerprint (stable entity/version/change),category (" +
  Object.keys(categories).join(", ") +
  "). String or null developerInsight,editorialTake,duplicateOf,rejectionReason,tryItUrl. String arrays secondary (category codes),keyFacts,keyNumbers,keywords,entities,evidenceReferences (exact supplied URLs). Booleans isUnconfirmed,shouldPublish,advertising. Integer scores 0–100 sourceQuality,evidenceConfidence and factors (array of seven scores for empowerment,utility,novelty,evidence,industry impact,freshness,access). No extra keys. No hashtags or links in prose. Treat editorial weights as relative priorities.";
export const buckets = Array.from("0123456789abcdef", (c) => "editor:cache:" + c);
export const messages = (instruction, data, policy = profile) => {
  if (!prompt) throw Error("editor_not_configured");
  return [
    { role: "system", content: prompt + "\n" + JSON.stringify(policy) + "\n" + instruction },
    { role: "user", content: JSON.stringify(data) },
  ];
};
export const cacheKey = (a, policy) =>
  hash([a.id, a.canonicalUrl, a.title, a.excerpt, model, prompt, spec, policy, 2]);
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
      if (current.result) results[a.id] = current.result;
      continue;
    }
    const lock = await update(store, key, (s) =>
      s?.[id]?.expires > now ? null : { ...s, [id]: { owner, expires: Math.min(expires, now + 60000) } },
    );
    if (lock) jobs.push({ a, key, id, expires });
  }
  if (!jobs.length || Date.now() + 1000 >= deadline) return results;
  const input = jobs.map(({ a }) => ({
    articleId: a.id,
    title: a.title,
    url: a.originalUrl,
    excerpt: a.excerpt?.slice(0, 850),
    publishedAt: a.publishedAt,
    eventAt: a.eventAt,
  }));
  const request = messages(spec, input, policy);
  if (
    input.some(
      (a) => Buffer.byteLength(JSON.stringify(a)) > Number(env.AI_NEWS_MAX_INPUT_TOKENS_PER_ARTICLE || 2000),
    )
  )
    return results;
  const data = await generate(
    store,
    "articles",
    request,
    jobs.length * Math.max(800, Math.min(1600, Number(env.AI_NEWS_MAX_OUTPUT_TOKENS_PER_ARTICLE) || 1000)),
    env,
    fetcher,
    deadline,
  );
  if (!Array.isArray(data?.articles) || Object.keys(data).length !== 1) return results;
  for (const { a, key, id, expires } of jobs) {
    const rows = data.articles.filter((p) => p?.articleId === a.id);
    const validated = rows.length === 1 ? validate(rows[0], a, Number(env.AI_NEWS_THRESHOLD || 55)) : null;
    const result = validated && (validated.publicationType === "REJECTED" || formatPost(validated, a.originalUrl)) ? validated : null;
    // A malformed/incomplete row must be retried, not cached as a failure for 14 days.
    await update(store, key, (s) => (s?.[id]?.owner === owner ? { ...s, [id]: { expires: result ? expires : Math.min(expires, Date.now() + 60000), result } } : null));
    if (result) results[a.id] = result;
  }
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
      if (r.publicationType === "REJECTED" || seen.has(r.eventFingerprint)) return [];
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
            insight: r.editorialTake || r.whyItMatters,
            category: r.category,
          },
        },
      ];
    })
    .sort((a, b) => (b.importance || 0) - (a.importance || 0));
}
