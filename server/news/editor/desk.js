import { randomUUID } from "node:crypto";
import { z } from "zod";
import { update } from "../store.js";
import { publicUrl, canonicalize } from "../articles.js";
import { hash, formatPost, formats, categories } from "./policy.js";
export const queueKey = "telegram:v1:queue";
export const reasons = [
  "Clickbait",
  "Low practical value",
  "Duplicate story",
  "Too much hype",
  "Weak evidence",
  "Outdated information",
  "Advertising",
  "Excessive technical complexity",
  "Wrong editorial tone",
  "Irrelevant to the audience",
];
const link = z
  .string()
  .refine((s) => !s || (Boolean(publicUrl(s)) && !/[?&](aff|ref|affiliate|redirect)=/i.test(s)));
const text = z.string().trim();
export const draft = z.strictObject({
  headline: text.min(1).max(145),
  summary: text.min(1).max(600),
  editorialTake: text.max(190),
  category: z.enum([...formats, ...Object.keys(categories)]),
  url: link,
  imageUrl: link,
  notes: text.max(4000),
  priority: z.number().int().min(0).max(100),
  kind: z.enum([
    "Article",
    "Quick Thought",
    "Submit URL",
    "Tool",
    "Minor correction",
    "Material correction",
    "Major correction",
    "Retraction",
  ]),
  originalId: z.number().int().nonnegative(),
  tool: z.partialRecord(
    z.enum(["purpose", "interest", "advantages", "limitations", "free", "price", "audience", "experience"]),
    text.max(500),
  ),
});
export async function saveDraft(store, input, id = randomUUID(), revision = 0) {
  const data = draft.parse(input);
  if (!formatPost(data, data.url)) throw Error("caption");
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error();
  const saved = await update(store, "author:" + id, (old) =>
    (old?.revision || 0) === revision && !old?.approved
      ? { id, revision: revision + 1, data, updated: Date.now() }
      : null,
  );
  if (!saved) throw Error("conflict");
  if (!(await update(store, "author:index", (s) => ({ ...s, [id]: saved.updated })))) throw Error("index");
  return saved;
}
export async function approve(store, id, revision, at, now = Date.now()) {
  if (!Number.isSafeInteger(at) || at < 0 || !/^[a-f0-9-]{36}$/.test(id)) throw Error();
  const latest = (await store.read("author:" + id)).value;
  if (
    !latest ||
    latest.revision !== revision ||
    /[а-яїєіґ]/iu.test(latest.data.headline + " " + latest.data.summary + " " + latest.data.editorialTake) ||
    !formatPost(latest.data, latest.data.url) ||
    (/correction|Retraction/.test(latest.data.kind) && !latest.data.originalId)
  )
    throw Error();
  const doc = await update(store, "author:" + id, (s) =>
    s?.revision === revision ? { ...s, approved: s.approved || now, at: s.at ?? at } : null,
  );
  if (!doc) throw Error("revision");
  const a = doc.data;
  const correction = /correction|Retraction/.test(a.kind);
  if (correction && !a.originalId) throw Error();
  const message = formatPost(
    { ...a, publicationType: correction && a.kind !== "Minor correction" ? a.kind + " · " + a.originalId : null },
    a.url,
  );
  if (!message) throw Error("caption");
  const key = hash(["author", id]),
    article = {
      id,
      ...(["Minor correction", "Material correction"].includes(a.kind) && { editId: a.originalId }),
      hash: key,
      storyHash: hash(["author", a.headline, correction ? id : ""]),
      normalizedTitle: a.headline.toLowerCase(),
      title: a.headline,
      excerpt: a.summary,
      originalUrl: a.url,
      canonicalUrl: canonicalize(a.url),
      imageUrl: a.imageUrl,
      tags: ["AI Tools"],
      publishedAt: new Date(now).toISOString(),
      source: "Alex News",
      score: a.priority,
      authorFormat: formats.indexOf(a.category),
    };
  if ((await store.read("telegram:v1:receipt:" + key)).value) throw Error("already reserved");
  return update(store, queueKey, (s) => {
    if (
      s?.leaseUntil > now ||
      s?.entries.some((e) => e.hash === key) ||
      s?.entries.filter((e) => e.manual && e.status === "pending").length >= 20
    )
      return null;
    const item = {
      ...article,
      article,
      manual: true,
      priority: a.priority,
      message,
      status: "pending",
      nextAttemptAt: doc.at,
      attempts: 0,
      updatedAt: now,
      preparedAt: now,
    };
    return { cursor: 0, dailyCount: 0, ...s, entries: [item, ...(s?.entries || [])] };
  });
}
export async function decide(store, { id, action, reason, data, at }, now = Date.now()) {
  if (action === "reject" && !reasons.includes(reason)) throw Error();
  if (action === "accept" && (!Number.isSafeInteger(at) || at < 0)) throw Error();
  const patch = action === "revise" ? draft.parse(data) : null;
  if (patch && !formatPost(patch, patch.url)) throw Error();
  const result = await update(store, queueKey, (s) => {
    if (!s || s.leaseUntil > now || !s.entries.some((e) => e.id === id && ["pending","ready"].includes(e.status) && !e.manual))
      return null;
    return {
      ...s,
      entries: s.entries.map((e) => {
        if (e.id !== id || !["pending","ready"].includes(e.status)) return e;
        if (action === "reject") return { ...e, status: "rejected", updatedAt: now };
        if (patch) return { ...e, review: patch, held: true };
        if (
          action === "accept" &&
          Number.isSafeInteger(at) &&
          !/[а-яїєіґ]/iu.test(
            (e.review?.headline || "") + " " + (e.review?.summary || "") + " " + (e.review?.editorialTake || ""),
          )
        )
          return {
            ...e,
            held: false,
            reviewed: true,
            priority: e.review?.priority ?? 100,
            nextAttemptAt: Math.max(at, e.nextAttemptAt),
          };
        return e;
      }),
    };
  });
  if (result)
    await update(store, "editor:decisions", (s) => ({
      events: [
        {
          at: now,
          id: hash(id),
          action,
          reason: action === "reject" ? reason : null,
          category: patch?.category,
          priority: patch?.priority,
        },
        ...(s?.events || []),
      ].slice(0, 2000),
    }));
  return result;
}
