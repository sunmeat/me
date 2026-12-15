import { authorizedGoogle, firebaseWebConfig } from "../server/news/editor/auth.js";
import { z } from "zod";
import { firestoreStore, update } from "../server/news/store.js";
import { publicUrl } from "../server/news/articles.js";
import { readPublicResource } from "../server/news/public-resource.js";
import { extractMetadata } from "../server/news/metadata.js";
import { feedCatalog } from "../server/news/feed-catalog.js";
import { publicationDay } from "../server/telegram/config.js";
import { utcSlot, HALF_HOUR } from "../server/telegram/publication-scheduler.js";
import { editorModel } from "../server/deploy.js";
import { settings, control, generate } from "../server/news/editor/budget.js";
import { messages, profile, edit } from "../server/news/editor/engine.js";
import { draft, saveDraft, approve, decide, queueKey, reasons } from "../server/news/editor/desk.js";
import { categories, formats, formatPost } from "../server/news/editor/policy.js";
import { summarize } from "../server/news/editor/history.js";
import { sweep, cleanup, day } from "../server/news/editor/retention.js";
const switches = z.strictObject({
  mode: z.enum(["classic", "auto", "ai"]),
  stop: z.boolean(),
  paused: z.boolean(),
  daily: z.int().nonnegative(),
  monthly: z.int().nonnegative(),
});
const weights = z.strictObject(
  Object.fromEntries(Object.keys(profile.editorialWeights).map((k) => [k, z.int().min(0).max(100)])),
);
async function read(store, key) {
  return (await store.read(key)).value || {};
}
async function overview(store) {
  const [state, q, authors, decisions, storage] = await Promise.all(
    [control, queueKey, "author:index", "editor:decisions", "editor:cleanup"].map((k) => read(store, k)),
  );
  const cfg = settings(process.env, state);
  const now = Date.now(),
    today = publicationDay(now);
  const days = state.days || {},
    d = days[today] || {};
  const sum = (from, field) => Object.entries(days).reduce((n, [k, v]) => n + (k >= from ? v[field] || 0 : 0), 0);
  const month = sum(today.slice(0, 7), "spent");
  const elapsed = Number(today.slice(-2)),
    monthDays = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0)).getUTCDate();
  const events = decisions.events || [];
  const rejectionCounts = {};
  for (const e of events) if (e.reason) rejectionCounts[e.reason] = (rejectionCounts[e.reason] || 0) + 1;
  const entries = q.entries || [];
  const rows = Object.values(await read(store, "editor:metrics:" + today.slice(0, 7)));
  const published = entries.filter((e) => e.status === "published");
  const scored = published.filter((e) => e.importance != null);
  const counts = (key) =>
    Object.fromEntries(
      [...new Set(published.map((e) => e[key]).filter(Boolean))].map((k) => [
        k,
        published.filter((e) => e[key] === k).length,
      ]),
    );
  const articles = Object.values(days).reduce((n, d) => n + (d.articles || 0), 0);
  const spent = Object.values(days).reduce((n, d) => n + (d.operations?.articles || 0), 0);
  return {
    settings: { ...cfg, effectiveMode: cfg.reason && cfg.mode !== "classic" ? "waiting" : cfg.mode, model: editorModel, lastFallback: state.lastFallback || null, stop: !!state.stop, paused: !!state.paused },
    budget: {
      averageArticleUSD: articles ? spent / articles / 1e6 : null,
      perThousandUSD: articles ? spent / articles / 1000 : null,
      projection: Math.round((month * monthDays) / elapsed),
      today: d.spent || 0,
      week: sum(publicationDay(now - 6 * day), "spent"),
      month,
      held: d.held || 0,
      unknown: Object.values(state.holds || {})
        .filter((h) => h.unknown || h.at < now - 60000)
        .reduce((n, h) => n + h.amount, 0),
      remainingToday: cfg.daily - (d.spent || 0) - (d.held || 0),
      remainingMonth: cfg.monthly - month - sum(today.slice(0, 7), "held"),
      todayUsage: d,
      days,
    },
    profile: state.profile || profile,
    versions: state.versions || [],
    categories,
    formats,
    reasons,
    authors,
    storage,
    queue: entries.filter((e) => ["pending","processing","ready"].includes(e.status)),
    health: {
      lastRun: q.lastRunAt,
      lastDelivery: q.lastSuccessAt,
      lastModelError: state.lastModelError || null,
      counts: Object.fromEntries(["pending","processing","ready","published","failed"].map(key =>
        [key, entries.filter(e => e.status === key).length])),
      editionReady: q.preparedEdition?.editorReady ? q.preparedEdition.id : null,
      nextSlot: utcSlot(now) + HALF_HOUR,
      blocked: q.blocked,
      retryAt: q.retryAt,
      collection: q.lastCollection,
    },
    analytics: {
      month: summarize(rows),
      recentSlots: rows.slice(-48),
      categories: counts("deskCategory"),
      topics: counts("topic"),
      formats: counts("classification"),
      aiPublished: scored.length,
      averageImportance: scored.length ? scored.reduce((n, e) => n + e.importance, 0) / scored.length : null,
      articleSpendMicroUsd: spent,
      published: entries.filter((e) => e.status === "published").length,
      authors: entries.filter((e) => e.manual && e.status === "published").length,
      uncertain: entries.filter((e) => e.status === "uncertain").length,
      rejectionCounts,
      decisions: events.length,
      suggestions: Object.entries(rejectionCounts)
        .filter(([, n]) => n >= 3)
        .map(([r]) =>
          r === "Weak evidence"
            ? "Raise accuracy priority"
            : r === "Too much hype"
              ? "Reduce hype tolerance"
              : "Review selection for " + r,
        ),
    },
    sources: feedCatalog.map((f) => f.url),
  };
}
export async function command(store, b) {
  const { action, id, revision, at } = b;
  if (action === "overview") return overview(store);
  if (action === "settings") {
    const values = switches.parse(b.values);
    return Boolean(await update(store, control, (s) => ({ ...s, ...values })));
  }
  if (action === "profile" && b.confirm === true) {
    const editorialWeights = weights.parse(b.values);
    return Boolean(
      await update(store, control, (s) => ({
        ...s,
        profile: { ...profile, profileVersion: String(Date.now()), editorialWeights },
        versions: [s?.profile || profile, ...(s?.versions || [])].slice(0, 50),
      })),
    );
  }
  if (action === "archive" && /^\d{4}-\d{2}$/.test(b.month)) return read(store, "edition:" + b.month);
  if (action === "previewCleanup") return sweep(store, Date.now(), true, false);
  if (action === "cleanup" && b.confirm === true) return sweep(store, Date.now(), true);
  if (action === "scan") return cleanup(store, Date.now());
  if (action === "load" && /^[a-f0-9-]{36}$/.test(id)) return read(store, "author:" + id);
  if (action === "authors") {
    const ids = Object.keys(await read(store, "author:index"));
    const docs = [];
    for (let i = 0; i < ids.length; i += 10)
      docs.push(...(await Promise.all(ids.slice(i, i + 10).map((key) => read(store, "author:" + key)))));
    return docs;
  }
  if (process.env.AI_NEWS_MANUAL_EDITOR_ENABLED === "false") throw Error();
  if (action === "save") return saveDraft(store, b.data, id, revision);
  if (action === "approve" && b.confirm === true) return Boolean(await approve(store, id, revision, at));
  if (["reject", "accept", "revise"].includes(action)) return Boolean(await decide(store, b));
  if (action === "extract") {
    const url = publicUrl(b.url);
    if (!url) throw Error();
    const { body, url: target } = await readPublicResource(url, {
      hosts: new Set([new URL(url).hostname]),
      signal: AbortSignal.timeout(4500),
      accepts: "text/html",
      types: new Set(["text/html"]),
      maxBytes: 500000,
    });
    return extractMetadata(body.toString("utf8"), target, "");
  }
  if (action === "preview" && b.confirm === true) {
    const q = await read(store, queueKey);
    const a = q.entries?.find((e) => e.id === id && !e.manual && ["pending","processing","ready"].includes(e.status))?.article;
    if (!a) throw Error();
    const result = (await edit(store, [a]))[id];
    return result ? { result, message: formatPost(result, a.originalUrl) } : { unavailable: true };
  }
  if (action === "rewrite" && b.confirm === true) {
    const input = draft.parse(b.data);
    const state = await read(store, control);
    const response = await generate(
      store,
      "author",
      messages(
        "Turn the supplied author draft into English. JSON keys headline, summary, editorialTake only. Never add personal experience. Preserve facts. Maximum lengths 145, 600 and 190 characters.",
        input,
        state.profile,
      ),
      400,
    );
    if (!response) return null;
    return draft.parse({
      ...input,
      headline: response.headline,
      summary: response.summary,
      editorialTake: response.editorialTake,
    });
  }
  throw Error();
}
export function handler(store, authorize = authorizedGoogle, env = process.env) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    if (req.method === "GET") {
      const config = await firebaseWebConfig(env);
      return config ? res.status(200).json(config) : res.status(503).json({ error: "auth_unavailable" });
    }
    if (req.method !== "POST" || !req.headers?.["content-type"]?.startsWith("application/json"))
      return res.status(405).json({ error: "method" });
    if (!(typeof authorize === "function" && await authorize(req.headers?.authorization, env)))
      return res.status(401).json({ error: "unauthorized" });
    if (!store?.shared) return res.status(503).json({ error: "storage" });
    try {
      const result = await command(store, req.body);
      return result ? res.status(200).json(result) : res.status(409).json({ error: "unavailable" });
    } catch {
      return res.status(400).json({ error: "invalid_or_unavailable" });
    }
  };
}
export default handler(firestoreStore(process.env, fetch, { resilient: true }));
