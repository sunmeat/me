import { createHash } from "node:crypto";
import { update } from "../store.js";
import { publicationDay } from "../../telegram/config.js";
export function fingerprints(article) {
  const text =
    (article.title + " " + (article.excerpt || ""))
      .normalize("NFKC")
      .toLowerCase()
      .match(/[\p{L}\d]+/gu) || [];
  const counts = new Int16Array(64);
  for (const token of new Set(text)) {
    const bytes = createHash("sha256").update(token).digest();
    for (let i = 0; i < 64; i++) counts[i] += bytes[i >> 3] & (1 << (i % 8)) ? 1 : -1;
  }
  const sim = Array.from(counts, (n) => Number(n > 0)).join("");
  return {
    sim: BigInt("0b" + sim).toString(16),
    content: createHash("sha256").update(text.join(" ")).digest("hex"),
  };
}
export function similar(a, b) {
  if (!a?.sim || !b?.sim) return false;
  return (BigInt("0x" + a.sim) ^ BigInt("0x" + b.sim)).toString(2).replaceAll("0", "").length <= 3;
}
export const publicKey = "editor:published";
export async function recordPublic(store, entry, now) {
  const a = entry.article;
  if (!entry.copy || entry.manual || entry.status !== "published") return;
  const expires = Math.min(now + 48 * 3600000, (a.firstSavedAt || Date.parse(a.fetchedAt) || now) + 14 * 86400000);
  await update(store, publicKey, (s) => {
    const latest = Object.entries(s || {})
      .filter(([, v]) => v.expires > now)
      .slice(-249);
    return { ...Object.fromEntries(latest), [entry.id]: { ...entry.copy, expires } };
  });
}
export async function logCycle(store, result, now) {
  const key = "editor:metrics:" + publicationDay(now).slice(0, 7);
  if (!result.slot) return;
  return update(store, key, (s) => {
    const previous = s?.[result.slot];
    if (previous?.posts) return null;
    return {
      ...s,
      [result.slot]: {
        at: now,
        status: result.status,
        posts: result.posts || 0,
        received: result.collected || 0,
        duplicates: result.duplicates || 0,
        rejected: Object.values(result.rejected || {}).reduce((n, v) => n + Number(v), 0),
        ms: result.durationMs || 0,
        format: result.format,
      },
    };
  });
}
export function summarize(rows) {
  const counters = { received: 0, duplicates: 0, rejected: 0, posts: 0, ms: 0 };
  for (const row of rows) for (const key in counters) counters[key] += row[key] || 0;
  return { ...counters, averageMs: rows.length ? Math.round(counters.ms / rows.length) : null };
}
