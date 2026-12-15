import { TOPICS } from "../../src/shared/news-topics.js";
import { deduplicate, normalizeArticle } from "./articles.js";
import { newsCacheKey } from "./aggregate.js";
import { feedCatalog } from "./feed-catalog.js";
import { request } from "./http.js";
import { googleNews, officialSources } from "./public-providers.js";
import { articleQuality, editorialImpact, editorialIssue, editorialExcerpt, sourceTier } from "./quality.js";
import { parseFeed, plainText } from "./rss.js";
import { getTopic } from "./topics.js";
import { rotate, recordSource, discover } from "./rotation.js";
import { mayEnrich, enrich } from "./metadata.js";

const day = 86400000;
const halfHour = 1800000;
const primary = "en-US";
const topics = TOPICS.map(name => getTopic(name, primary));
const aiTopics = topics.filter(t => (t.category === "Companies" && t.name !== "SpaceX") ||
    t.category.startsWith("AI") || t.category === "Generative AI");
const officialFeeds = feedCatalog.filter(feed => feed.official);
const editorialFeeds = feedCatalog.filter(feed => !feed.official);
const feeds = Array.from({ length: Math.max(officialFeeds.length, editorialFeeds.length) },
    (_, index) => [officialFeeds[index], editorialFeeds[index]]).flat().filter(Boolean);
const specs = new Map();
const topicSpec = (name, locale) => {
    const key = locale + ":" + name;
    if (!specs.has(key)) specs.set(key, getTopic(name, locale));
    return specs.get(key);
};

export const siteArticle = item => articleQuality(item) ||
    (item?.title?.length >= 20 && !editorialIssue(item) &&
        (item.official && item.providerId === "official-rss" ||
            item.providerId === "google-news" && sourceTier({ originalUrl: item.publisherUrl || item.originalUrl }) > 0));

function current(entry, now) {
    if (!entry?.items?.length) return [];
    return entry.items.filter(item => {
        const date = Date.parse(item.publishedAt);
        return (item.firstSavedAt || Date.parse(item.fetchedAt) || entry.savedAt || date) > now - 14 * day && date > now - 30 * day && date <= now + 3600000 && siteArticle(item);
    });
}

export function cachedNewsLoader(store, now = Date.now) {
    const reads = new Map();
    async function read(topic) {
        if (!store) return null;
        const key = newsCacheKey(topic);
        let cached = reads.get(key);
        if (!cached || cached.until <= now()) {
            if (reads.size >= 256) reads.delete(reads.keys().next().value);
            const next = { until: now() + 30000, value: cached?.value };
            next.promise = store.read(key).then(({ value }) => {
                if (value?.items?.length || value?.cleanedAt || !next.value) next.value = value;
                return next.value;
            }).catch(error => {
                if (!next.value) throw error;
                next.until = now() + 15000;
                return next.value;
            });
            cached = next;
            reads.set(key, cached);
        }
        try {
            return await cached.promise;
        } catch {
            if (reads.get(key) === cached) reads.delete(key);
            throw new Error("News cache read failed");
        }
    }

    const load = async (topic, _options = {}) => {
        const at = now();
        let entry = await read(topic);
        let items = current(entry, at);
        if (!items.length && topic.locale !== primary) {
            entry = await read(topicSpec(topic.name, primary));
            items = current(entry, at);
        }
        return {
            items, savedAt: entry?.savedAt, expiresAt: at + 120000,
            stale: Boolean(items.length && entry.savedAt < at - 2 * halfHour),
            pending: !entry,
        };
    };
    load.lookup = async (topic, id) => (await load(topic)).items.find(item => item.id === id) || null;
    return load;
}

export async function collectNews(store, { at = Date.now(), fetcher = fetch, log = (..._args) => {},
    slot: cycle = at, mode = "empty", continuation = false, budgetMs = 21000, allowCredits = false, env = process.env } = {}) {
    const started = Date.now();
    const healthKey = "news:v3:source-health";
    const health = await store.read(healthKey).catch(() => null);
    const stats = health?.value || {};
    const deadline = started + Math.min(budgetMs, 21000);
    const stop = AbortSignal.timeout(Math.max(1, deadline - started));
    const active = () => !stop.aborted && Date.now() < deadline;
    let unchanged = 0, extractions = 0;
    const seen = new Set();
    const englishCache = new Map(await Promise.all(topics.map(async topic => {
        const key = newsCacheKey(topic);
        const record = await store.read(key).catch(() => null);
        return /** @type {const} */ ([key, { record, items: current(record?.value, at) }]);
    })));

    const batches = new Map();
    const rejected = {};
    const failed = {};
    const empty = [];
    let working = 0, received = 0, accepted = 0, duplicates = 0, searches = 0;
    let searchLimited = false;
    const reject = reason => { rejected[reason] = (rejected[reason] || 0) + 1; };

    async function source(label, load, targets, provider) {
        const signal = AbortSignal.any([stop, AbortSignal.timeout(provider.id === "google-news" ? 3300 : 4000)]);
        const before = Date.now();
        const previous = stats[label] || {};
        const result = { received: 0, accepted: 0, rejected: 0, fresh: 0, duplicates: 0, updated: 0 };
        let rows;
        try {
            rows = await load({ fetch: fetcher, signal, validators: result });
            if (result.unchanged) {
                unchanged++;
                working++;
                stats[label] = recordSource(previous, { ...result, ms: Date.now() - before }, at);
                return;
            }
        } catch (error) {
            failed[label] = error.status || (signal.aborted ? "timeout" : error.message === "Invalid news feed" ? "parsing_error" : "network_or_format");
            if (provider.feed) stats[label] = recordSource(previous, { error }, at);
            if (provider.id === "google-news" && error.status === 429 && !searchLimited) {
                searchLimited = true;
                stats.google = recordSource(stats.google, { error }, at);
                expandFeeds();
            }
            return;
        }
        if (!rows.length) empty.push(label);
        else working++;
        received += rows.length;
        result.received = rows.length;
        for (const row of rows) {
            if (!active()) {
                // Re-fetch an interrupted feed rather than committing its validators.
                delete stats[label];
                return;
            }
            const date = Date.parse(row.publishedAt);
            if (date <= at) result.updated = Math.max(date, result.updated);
            if (row.content && plainText(row.description).length < 75 && row.content.length > 75)
                row.description = row.content;
            const issue = editorialIssue({ ...row, originalUrl: row.link, canonicalUrl: row.canonical, providerId: provider.id });
            if (issue || !row.link || !row.title) { reject(issue || "invalid"); continue; }
            if (!row.publishedAt) { reject("missing_original_date"); continue; }
            if (provider.id === "google-news" && row.publisherUrl &&
                (editorialIssue({ originalUrl: row.publisherUrl }) || !sourceTier({ originalUrl: row.publisherUrl }))) {
                reject("unverified_publisher");
                continue;
            }
            if (extractions < 5 && at - date <= 2 * day && plainText(row.description).length < 52 &&
                mayEnrich({ originalUrl: row.link }) && deadline - Date.now() > 5000) {
                extractions++;
                const metadata = await enrich({ originalUrl: row.link, canonicalUrl: row.link }, store).catch(() => ({}));
                if (metadata.excerpt) row.description = metadata.excerpt;
                if (metadata.imageUrl && !row.image) { row.image = metadata.imageUrl; row.imageKind = "metadata"; }
                if (metadata.canonicalUrl) row.canonical = metadata.canonicalUrl;
            }
            let matched = false;
            let usable = false;
            for (const topic of targets) {
                const item = normalizeArticle(row, topic, {
                    ...provider, trustedTopic: provider.trusted?.has(topic.name),
                }, at);
                if (!item) continue;
                matched = true;
                if (row.publisherUrl) Object.assign(item, {publisherUrl:row.publisherUrl});
                if (!siteArticle(item)) continue;
                // Use the same publisher's full RSS lead instead of a short teaser.
                // Do not combine evidence from merely similar events.
                if (row.content && row.content.length > item.excerpt.length) {
                    const lead = editorialExcerpt(item.title, row.content, {
                        official: item.official, trusted: sourceTier(item) > 0,
                    });
                    if (lead.length > item.excerpt.length) item.description = item.excerpt = lead;
                }
                usable = true;
                const key = newsCacheKey(topic);
                if (!batches.has(key)) batches.set(key, []);
                batches.get(key).push(item);
            }
            if (usable) {
                accepted++;
                result.accepted++;
                if (seen.has(row.link)) result.duplicates++;
                else if (date > at - 2 * day && date > (previous.updated || 0)) result.fresh++;
                seen.add(row.link);
            }
            else reject(matched ? "insufficient_editorial_content" : "irrelevant_or_invalid_date");
        }
        if (provider.feed) stats[label] = recordSource(previous, { ...result, ms: Date.now() - before,
            rejected: rows.length - result.accepted }, at);
    }

    const feedQueue = continuation ?
        rotate(feeds.filter(f => stats[f.label]?.checked < cycle - 300000 || !stats[f.label]), stats, at, "normal").slice(0, 10) :
        rotate(feeds, stats, at, mode);
    const planned = feedQueue.length;
    const selectedFeeds = new Set(feedQueue);
    let alternatives = 0;
    function expandFeeds() {
        if (continuation || alternatives) return;
        const extra = rotate(feeds.filter(f => !selectedFeeds.has(f)), stats, at, "normal").slice(0, 8);
        feedQueue.push(...extra);
        alternatives = extra.length;
    }
    if (stats.google?.retryAt > at) expandFeeds();
    const rssWorkers = Array.from({ length: 12 }, async () => {
        while (active() && feedQueue.length) {
            const feed = feedQueue.shift();
            const targets = feed.official ? topics.filter(topic => feed.topics.includes(topic.name)) : topics;
            const trusted = new Set(targets.filter(topic =>
                officialSources(topic).some(p => p.label === feed.label && p.trustedTopic)).map(topic => topic.name));
            if (feed.official && feed.topics.length === 1) trusted.add(feed.topics[0]);
            await source(feed.label, async context => {
                const prior = stats[feed.label] || {};
                const headers = {
                    ...(prior.etag && { "If-None-Match": prior.etag }),
                    ...(prior.modified && { "If-Modified-Since": prior.modified }),
                };
                const xml = await request(context, feed.url, { xml: true, headers });
                return context.validators.unchanged ? [] : parseFeed(xml, { source: feed.label, base: feed.url });
            }, targets, { feed: true,
                id: feed.official ? "official-rss" : "editorial-rss", label: feed.label, official: feed.official, trusted, language: "en",
            });
        }
    });

    // Search gaps first, then rotate through the remaining English topics.
    // The two localized editions can use the English cache while they fill.
    const slot = Math.floor(cycle / halfHour);
    const english = aiTopics.filter((_, index) => index % 3 === slot % 3);
    const offset = Math.floor(slot / 3) % english.length;
    const missing = aiTopics.filter(topic => !englishCache.get(newsCacheKey(topic)).items.length);
    const gapOffset = missing.length ? slot % missing.length : 0;
    const priority = [...new Set([
        ...missing.slice(gapOffset), ...missing.slice(0, gapOffset),
        ...english.slice(offset), ...english.slice(0, offset),
    ])].slice(0, Math.ceil(topics.length / 3));
    const searchTopics = continuation ? [] : [
        ...priority.slice(0, { normal: 3, deficit: 5, critical: 8, empty: 12 }[mode]),
        ...["fr-FR", "ja-JP"].flatMap(locale => aiTopics.filter((_, index) => index % 16 === slot % 16)
            .map(topic => topicSpec(topic.name, locale))),
    ];
    // Prioritize fixed feeds and share the search work across a small number of workers.
    if (stats.google?.retryAt > at) searchLimited = true;
    const searchWorkers = Array.from({ length: 3 }, async () => {
        while (active() && !searchLimited && searchTopics.length) {
            const topic = searchTopics.shift();
            const items = batches.get(newsCacheKey(topic)) || [];
            if (items.length >= 15 && items.filter(item => at - Date.parse(item.publishedAt) < 2 * day).length >= 8) continue;
            searches++;
            await source("Google News/" + topic.locale + "/" + topic.name,
                context => googleNews({ ...topic, googleQuery: topic.expandedGoogleQuery }, context), [topic],
                { id: "google-news", label: "Google News" });
        }
    });
    const api = discover({ store, slot, mode, topics: aiTopics,
        source, allowCredits, env, stop }).catch(() => ({ storageErrors: 1 }));
    const [apiReport] = await Promise.all([api, ...rssWorkers, ...searchWorkers]);

    const cached = new Map();
    const keys = new Set([...topics.map(newsCacheKey), ...batches.keys()]);
    const writes = await Promise.allSettled([...keys].map(async key => {
        const incoming = batches.get(key) || [];
        const articles = deduplicate(incoming, at);
        duplicates += incoming.length - articles.length;
        cached.set(key, articles);
        const cachedEnglish = englishCache.get(key);
        const { value, version } = cachedEnglish?.record || await store.read(key);
        const previous = cachedEnglish?.record ? cachedEnglish.items : current(value, at);
        const earlier = new Map(previous.map(item => [item.canonicalUrl, item.publishedAt]));
        const dates = new Map(previous.map(a=>[a.canonicalUrl,a.firstSavedAt||Date.parse(a.fetchedAt)||value?.savedAt||at]))
        const updated = articles.map(item => {
            item={...item,firstSavedAt:dates.get(item.canonicalUrl)||at}
            const publishedAt = earlier.get(item.canonicalUrl);
            return publishedAt && Date.parse(publishedAt) < Date.parse(item.publishedAt) ? { ...item, publishedAt } : item;
        });
        const items = deduplicate([...updated, ...previous], at).slice(0, 24);
        cached.set(key, items);
        if (!articles.length || JSON.stringify(items) === JSON.stringify(previous)) return;
        if (!await store.write(key, { items, savedAt: at, expiresAt: at + halfHour }, version)) {
            // Another collector filled this topic between the read and the write.
            const latest = (await store.read(key)).value;
            cached.set(key, deduplicate([...items, ...current(latest, at)], at));
        }
    }));
    if (searches && !searchLimited) delete stats.google;
    // Only acknowledge validators after topic writes, so a failed cache
    // update cannot hide a new article behind a subsequent HTTP 304.
    const healthSaved = health && !writes.some(w => w.status === "rejected") &&
        await store.write(healthKey, stats, health.version).catch(() => false);
    const all = topics.flatMap(topic => cached.get(newsCacheKey(topic)) || []);
    // Keep the tags from the matching topics when collapsing cross-topic copies.
    const byUrl = new Map();
    for (const item of all) {
        if (item.providerId === "google-news" && !sourceTier(item)) continue;
        const prior = byUrl.get(item.canonicalUrl);
        if (prior) {
            const preferred = editorialImpact(item) + item.relevanceScore > editorialImpact(prior) + prior.relevanceScore ? item : prior;
            byUrl.set(item.canonicalUrl, { ...preferred, tags: [...new Set([...prior.tags, ...item.tags])] });
        } else {
            byUrl.set(item.canonicalUrl, item);
        }
    }
    log({
        ...apiReport, timedOut: !active(), continuation, mode, unchanged, extractions, alternatives, checkedSources: planned + alternatives - feedQueue.length + searches + ("apiCalls" in apiReport ? apiReport.apiCalls : 0),
        workingSources: working, emptySources: empty.length, empty, rssSources: feedCatalog.length, searches, searchLimited,
        skippedRss: feedQueue.length, skippedSearches: searchTopics.length, failed, received, accepted,
        rejected, duplicates, topicsReady: topics.filter(topic => cached.get(newsCacheKey(topic))?.length).length,
        storageErrors: Number(!healthSaved) + ("storageErrors" in apiReport ? apiReport.storageErrors : 0) + writes.filter(result => result.status === "rejected").length,
        durationMs: Date.now() - started,
    });
    return [...byUrl.values()];
}
