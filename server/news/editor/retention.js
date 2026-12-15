import { TOPICS, NEWS_LOCALES } from "../../../src/shared/news-topics.js";
import { feedCatalog } from "../feed-catalog.js";
import { publicationDay } from "../../telegram/config.js";
import { kyivClock } from "../../telegram/publication-scheduler.js";
import { update } from "../store.js";
import { publicKey } from "./history.js";
import { buckets } from "./engine.js";
export const day = 86400000;
const ttl = Math.min(14, Math.max(1, Number(process.env.AI_NEWS_ARTICLE_RETENTION_DAYS) || 14)) * day;
export const first = (item, saved) =>
  item.firstSavedAt || Date.parse(item.fetchedAt) || saved || Date.parse(item.publishedAt);
export const fresh = (item, saved, now) => first(item, saved) + ttl > now;
export const keys = [
  publicKey,
  ...Object.keys(NEWS_LOCALES).flatMap((locale) => TOPICS.map((name) => "feed:" + locale + ":" + name)),
  ...new Set(feedCatalog.map((f) => "raw-feed:" + f.url)),
  ...buckets,
  ...Array.from({ length: 9 }, (_, i) => "telegram:v2:archive:" + i),
];
export async function cleanup(store, now, apply = false, targets = keys) {
  const report = { at: now, apply, expired: 0, articles: 0, cache: 0, removed: 0, conflicts: 0, oldest: null };
  async function inspect(key) {
    const { value: v, version } = await store.read(key);
    if (!v || v.until > now || v.leaseUntil > now) return;
    let next,
      n = 0;
    if (key === publicKey || key.startsWith("editor:cache:")) {
      report.cache += Buffer.byteLength(JSON.stringify(v));
      next = Object.fromEntries(Object.entries(v).filter(([, entry]) => entry.expires > now));
      n = Object.keys(v).length - Object.keys(next).length;
    } else if (/^(feed:|raw-feed:|telegram:v2:archive:)/.test(key) && Array.isArray(v.items)) {
      const items = v.items.filter((a) => {
        const date = first(a, v.savedAt || v.expiresAt || v.day * day);
        if (key.startsWith("feed:")) {
          report.articles++;
          if (date && (!report.oldest || date < report.oldest)) report.oldest = date;
        }
        return !date || date + ttl > now;
      });
      n = v.items.length - items.length;
      next = { ...v, items, cleanedAt: now };
    }
    report.expired += n;
    if (apply && n) {
      if (await store.write(key, next, version)) report.removed += n;
      else report.conflicts++;
    }
  }
  for (let i = 0; i < targets.length; i += 12) await Promise.all(targets.slice(i, i + 12).map(inspect));
  return report;
}
export async function sweep(store, now, force = false, permit = true) {
  const env = process.env;
  const { hour, minute } = kyivClock(now);
  const [h, m] = (env.AI_NEWS_CLEANUP_TIME || "03:15").split(":").map(Number);
  if (!force && (env.AI_NEWS_CLEANUP_ENABLED === "false" || hour * 60 + minute < h * 60 + m)) return;
  const day = publicationDay(now),
    key = "editor:cleanup";
  const run = await update(store, key, (s) =>
    s?.until > now || (!force && s?.day === day) ? null : { ...s, until: now + 90000 },
  );
  if (!run) return;
  const report = await cleanup(store, now, Boolean(permit && run.preview && (force || run.approved)));
  await update(store, key, (s) => ({
    ...s,
    day,
    until: 0,
    ...(report.apply ? { last: report, approved: true } : { preview: report }),
  }));
  return report;
}
