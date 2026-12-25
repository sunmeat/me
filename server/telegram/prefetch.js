import { resolveNewsImages } from "../../src/shared/news-images.js";
import { editorialIssue } from "../news/quality.js";
import { readTopicCache, selectEdition } from "./digest-publisher.js";
import { formatDigest } from "./digest-formatter.js";
import { formatWeekly } from "./weekly-formatter.js";
import { formatPublication } from "./message-formatter.js";
import { publicationSchedule, HALF_HOUR } from "./publication-scheduler.js";
import { equivalent, rankArticles } from "./ranking.js";
import { eventIdentity } from "./publication-repository.js";

const hour = 3600000;
const age = (a, now) => now - Math.min(Date.parse(a.publishedAt), Date.parse(a.article?.eventAt || a.eventAt) || Infinity);
const bucket = (a, now) => [3, 6, 12, 24, 48].findIndex(n => age(a, now) <= n * hour);
export const orderQueue = now => (a, b) => bucket(a, now) - bucket(b, now) || b.article.score - a.article.score;
export const active = e => ["pending","processing","ready"].includes(e.status);
const history = state => [
    ...state.entries.filter(e => !active(e)),
    ...(state.editionHistory || []).filter(e => ["published", "uncertain"].includes(e.status)).flatMap(e => e.events || []),
];

export function readyQueue(state, config, now, rejected) {
    const previous = history(state);
    const ready = [];
    for (const item of state.entries) {
        if (!active(item)) continue;
        if(item.manual){ready.push(item);continue}
        const reason = !(age(item, now) >= -300000 && age(item, now) < config.maxAge) ? "expired" :
            !item.article || editorialIssue(item.article) ? "invalid" :
            previous.some(other => equivalent(item, other)) || ready.some(other => equivalent(item, other)) ? "duplicate" : "";
        if (reason) {
            rejected[reason] = (rejected[reason] || 0) + 1;
            continue;
        }
        if (item.message && item.preparedAt) ready.push(item);
        else {
            // Upgrade legacy pending records on read, preserving retry metadata.
            const [article] = rankArticles([item.article], { ...config, allowCredits: true }, now, rejected);
            if (article) ready.push({ ...item, ...prepare(article, now, config.chatId) });
        }
    }
    return ready.sort(orderQueue(now));
}

function prepare(article, now, channel) {
    const image = resolveNewsImages(article, { format: "png" }).find(option => !option.original)?.src;
    return { ...eventIdentity(article), id: article.id, article, message: formatPublication(article, now, channel),
        illustration: image || null, channel, preparedAt: now, discoveredAt: Date.parse(article.fetchedAt) || now };
}

export async function buildEdition(edition, state, repository, items, config, now) {
    if (edition.format === "breaking") return null;
    const previous = (state.editionHistory || []).filter(e => e.format === edition.format).flatMap(e => e.events || []);
    const distinct = new Map();
    for (const item of [...await repository.archive(now).catch(() => []), ...items]) distinct.set(item.canonicalUrl || item.originalUrl, item);
    const { chosen } = selectEdition([...distinct.values()], previous, edition, config);
    const formatted = (edition.format === "weekly" ? formatWeekly : formatDigest)(chosen, edition);
    return formatted && { id: edition.id, message: formatted.message, articles: formatted.articles.map(eventIdentity) };
}

export async function replenish({ store, repository, state, collect, config, slot, now, deadline, log, stats, overflow = [], continuation = false }) {
    const start = now();
    const queue = readyQueue(state, config, start, {});
    const idle = start - (state.lastSuccessAt || 0);
    const mode = !queue.length || idle > 2 * hour ? "empty" : queue.length < 5 || idle > hour ? "critical" :
        queue.length < 10 ? "deficit" : "normal";
    const report = {};
    let items = [];
    try {
        items = await collect(store, { at: start, slot, mode, continuation, allowCredits: config.allowCredits,
            budgetMs: Math.max(0, Math.min(continuation ? 4500 : 19000, deadline - start)), log: data => { Object.assign(report, data); log("collection", data); } });
    } catch {
        report.unavailable = true;
        log("collection_failed", { level: "error" });
        items = await readTopicCache(store).catch(() => []);
    }
    const rejected = {};
    const previous = history(state);
    const ranked = rankArticles(items, { ...config, allowCredits: true }, now(), rejected);
    // Refresh pending entries from the exact same article, never a similar story.
    const byUrl = new Map(ranked.filter(a => a.canonicalUrl && a.imageUrl).map(a => [a.canonicalUrl, a]));
    for (const item of queue) {
        const newer = byUrl.get(item.article.canonicalUrl);
        if (newer && !item.article.imageUrl) item.article = { ...item.article, imageUrl: newer.imageUrl, imageKind: newer.imageKind };
    }
    const additions = [];
    let duplicates = 0;
    for (const article of ranked) {
        if (previous.some(e => equivalent(article, e)) || queue.some(e => equivalent(article, e)) ||
            additions.some(e => equivalent(article, e))) {
            duplicates++;
            continue;
        }
        const entry = prepare(article, now(), state.channel || config.chatId);
        if (entry.message) additions.push({ ...entry, status: "pending", attempts: 0, updatedAt: now(), nextAttemptAt: 0, error: null });
    }
    // Keep existing ready items. Overflow remains in the shared topic cache.
    additions.sort(orderQueue(now()));
    if (config.newsEditor) {
        // Prefer originals the Telegram raster validator can actually process.
        const priority = ({ article: a }) => !a.imageUrl ? 0 :
            /\.(?:webp|avif|gif)(?:[?#]|$)/i.test(a.imageUrl) ? 1 : 2;
        additions.sort((a,b) => priority(b) - priority(a));
    }
    const urgent = additions.filter(a => bucket(a, now()) === 0 && a.article.score > (queue.at(-1)?.article.score || 0)).length;
    const queueTarget = config.economySchedule ? 12 : config.publicationLanguage === "ru" ? Math.max(45,(config.reserveTarget || 25)*2) : 20;
    const room = Math.max(0, queueTarget - queue.length, queue.length >= queueTarget ? Math.min(urgent, queueTarget+3 - queue.length) : 0);
    queue.push(...additions.slice(0, room));
    // The rest already live in topic caches. Admit them in small batches
    // after screening, without running a second collection.
    overflow.push(...additions.slice(room));
    queue.sort(orderQueue(now()));
    const next = publicationSchedule(slot + HALF_HOUR, state);
    let preparedEdition;
    try {
        await repository.saveArchive(items, now(), config, ranked);
    } catch (error) {
        report.storageErrors = (report.storageErrors || 0) + 1;
        log("archive_error", { level: "error", operation: error.operation || "archive_write",
            httpStatus: error.status, timeout: error.name === "TimeoutError" });
    }
    try {
        preparedEdition = await buildEdition(next, state, repository, [...items, ...queue.filter(e=>!e.manual).map(e => e.article)], config, now());
    } catch {
        report.storageErrors = (report.storageErrors || 0) + 1;
        log("edition_preparation_error", { level: "error" });
    }
    const success = !report.unavailable && (report.workingSources !== 0 || report.emptySources > 0 && !Object.keys(report.failed || {}).length);
    const reason = report.storageErrors ? "storage_error" : report.timedOut ? "collection_timeout" :
        !success ? report.quotaExhausted ? "quota_exhausted" : "sources_unavailable" :
        !ranked.length && (items.length || report.received) ? "editorial_rejection" :
        duplicates && !additions.length ? "all_duplicates" : !items.length ? "no_eligible_unpublished_material" : null;
    const earlier = continuation ? { ...stats } : {};
    Object.assign(stats, { mode, collected: (earlier.collected || 0) + (report.received ?? items.length),
        workingSources: (earlier.workingSources || 0) + (report.workingSources || 0),
        failedSources: (earlier.failedSources || 0) + Object.keys(report.failed || {}).length,
        duplicates, rejected, ranked: ranked.length, uniqueEvents: additions.length,
        apiCalls: (earlier.apiCalls || 0) + (report.apiCalls || 0),
        checkedSources: (earlier.checkedSources || 0) + (report.checkedSources || 0),
        prepared: (earlier.prepared || 0) + Math.min(room, additions.length), collectionReason: reason,
        collectionMs: (earlier.collectionMs || 0) + now() - start,
        freshestAgeMs: queue.length ? Math.min(...queue.map(e => age(e, now()))) : null, nextEdition: preparedEdition?.id || null });
    if (idle > 2 * hour) log("idle_diagnostics", {
        idleMs: state.lastSuccessAt ? idle : null, slot, previousSlot: state.lastSlot, blocked: Boolean(state.blocked),
        reason, sourceRejections: report.rejected, rejected, quotaExhausted: report.quotaExhausted,
        lastCollectionAt: state.lastCollectionAt, previousReason: state.lastCollection?.collectionReason,
    });
    const saved = await repository.change(state.owner, now(), latest => ({
        ...latest, entries: [...latest.entries.filter(e => !active(e)), ...queue],
        preparedEdition: latest.preparedEdition?.id === next.id && latest.preparedEdition.editorReady ? latest.preparedEdition : preparedEdition || null, lastCollectionAt: success ? now() : latest.lastCollectionAt || 0,
        collectedSlot: success && !report.storageErrors ? slot : latest.collectedSlot ?? null,
        lastCollection: { ...stats, idleMs: idle, sourceRejections: report.rejected || {} },
    }));
    if (!saved) throw Error("queue_write");
    log("queue_saved", { ...stats, queued: queue.length });
    return saved;
}
