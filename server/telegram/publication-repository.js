import { randomUUID } from "node:crypto";
import { update } from "../news/store.js";
import { rankArticles } from "./ranking.js";

const stateKey = "telegram:v1:queue";
const receiptKey = hash => `telegram:v1:receipt:${hash}`;
const titleKey = hash => `telegram:v1:title:${hash}`;
const retention = Math.max(14, Number(process.env.AI_NEWS_DEDUP_RETENTION_DAYS)||180)*86400000
const retained=(doc,now)=>doc&&(!doc.expires||doc.expires>now||["uncertain","reserved"].includes(doc.status))?doc:null
const week = 7 * 86400000;
const receipt = ({content,sim,eventKey,hash,storyHash,status,attempts,updatedAt,nextAttemptAt,messageId,sentAt}) =>
    ({content,sim,eventKey,hash,storyHash,status,attempts,updatedAt,nextAttemptAt,messageId,sentAt,expires:updatedAt+retention});
const initial = () => ({ cursor: 0, entries: [], dailyCount: 0 });
const dayMs = 86400000;
const archiveKey = day => "telegram:v2:archive:" + (day % 9);
export const eventIdentity = article => ({
    hash: article.hash, storyHash: article.storyHash, title: article.title,
    normalizedTitle: article.normalizedTitle, canonicalUrl: article.canonicalUrl,
    ...(article.eventAt && { eventAt: article.eventAt }),
    publishedAt: article.publishedAt, tags: article.tags, source: article.source,
    ...(article.modelVersions?.length && { modelVersions: article.modelVersions }),
});
const archiveArticle = article => ({
    ...eventIdentity(article), id: article.id || article.hash, originalUrl: article.originalUrl || article.canonicalUrl,
    excerpt: String(article.excerpt || article.description || "").slice(0, 560),
    official: article.official, language: article.language, providerId: article.providerId || "",
    provider: article.provider || "", relevanceScore: article.relevanceScore || 0, category: article.category || "",
});

export function publicationRepository(store) {
    return {
        async state() {
            return (await store.read(stateKey)).value || initial();
        },
        async archive(now) {
            const day = Math.floor(now / dayMs);
            const records = await Promise.all(Array.from({ length: 8 }, (_, i) => store.read(archiveKey(day - i))));
            return records.flatMap(({ value }, i) => value?.day === day - i ? value.items : []);
        },
        async saveArchive(items, now, config, reviewed = null) {
            const day = Math.floor(now / dayMs);
            const ranked = reviewed || rankArticles(items, { ...config, maxAge: week, allowCredits: true }, now);
            if (!ranked.length) return;
            const written = await update(store, archiveKey(day), old => {
                const map = new Map((old?.day === day ? old.items : []).map(item => [item.hash, item]));
                for (const item of ranked) {
                    if (Date.parse(item.publishedAt) >= (day - 7) * dayMs) map.set(item.hash, archiveArticle(item));
                }
                // Ring buckets bound storage; keep a wide and recent set of source articles.
                const items = [...map.values()].sort((a,b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 180);
                return { day, items };
            });
            if (!written) throw Error("archive_write_conflict");
        },
        change(owner, now, mutate) {
            return update(store, stateKey, value => value?.owner === owner && value.leaseUntil > now ? mutate(value) : null);
        },
        async acquire(now, day, leaseMs = 90000) {
            const owner = randomUUID();
            return update(store, stateKey, current => {
                const value = current || initial();
                if (value.leaseUntil > now || value.lastRunAt + 60000 > now) return null;
                const entries = value.entries.filter(item => (item.manual && item.status==="pending") || item.updatedAt + week > now).map(item => item.status === "processing" ? { ...item, status: "pending" } : item.status === "reserved"
                    ? { ...item, status: "uncertain", error: "expired_reservation", updatedAt: now } : item);
                // The live queue is one Firestore string (1 MiB document).
                // Preserve active work, ambiguous sends and the entire freshness
                // window. Exact and headline receipts outlive the rolling history.
                if (Buffer.byteLength(JSON.stringify(entries)) > 710000) {
                    for (let i = entries.length - 1; i >= 0; i--) {
                        const item = entries[i];
                        if (["published","failed","rejected"].includes(item.status) &&
                            item.updatedAt < now - 2 * dayMs) entries.splice(i, 1);
                    }
                }
                const oldEditions = value.editionHistory || [];
                const abandoned = value.entries.some(item => item.status === "reserved") || oldEditions.some(item => item.status === "reserved");
                const editionHistory = oldEditions.filter(e => e.at + 9 * dayMs > now)
                    .map(e => e.status === "reserved" ? { ...e, status: "uncertain", sentAt: now } : e);
                return { ...value, entries, editionHistory, owner, leaseUntil: now + leaseMs,
                    previousRunAt: value.lastRunAt ?? now, lastRunAt: now, day,
                    recoveryHoldAt: abandoned ? Math.max(value.recoveryHoldAt || 0, value.leaseUntil || 0, (value.lastAttemptAt || now) + 90000) : value.recoveryHoldAt || 0,
                    dailyCount: day === value.day ? value.dailyCount : 0 };
            });
        },
        release(owner) {
            return update(store, stateKey, value => value?.owner === owner
                ? { ...value, owner: null, leaseUntil: 0 } : null);
        },
        async known(article, now=Date.now()) {
            return retained((await store.read(receiptKey(article.hash))).value,now) || retained((await store.read(titleKey(article.storyHash))).value,now);
        },
        async protect(record, now) {
            const exact = await update(store, receiptKey(record.hash), old => {
                if (retained(old,now) && (old.status !== "pending" || old.nextAttemptAt > now)) return null;
                return receipt(record);
            });
            if (!exact) return false;
            const headline = await update(store, titleKey(record.storyHash), old => retained(old,now) && old.hash !== record.hash
                ? null : { hash: record.hash, firstReservedAt: old?.firstReservedAt || now,expires:now+retention });
            return Boolean(headline);
        },
        writeOutcome(record) {
            return update(store, receiptKey(record.hash), old => old?.status === "reserved" && old.attempts === record.attempts
                ? receipt(record) : null);
        },
    };
}
