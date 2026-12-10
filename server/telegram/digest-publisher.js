import { createAggregator, newsCacheKey } from "../news/aggregate.js";
import { getTopic } from "../news/topics.js";
import { equivalent, publicationTopic, rankArticles, rotatingTopics } from "./ranking.js";
import { formatDigest } from "./digest-formatter.js";

export const primarySource = article => article.official === true || ["official-rss", "github"].includes(article.providerId);
const trustedMedia = /(?:^|\.)(?:reuters\.com|apnews\.com|techcrunch\.com|theverge\.com|arstechnica\.com|wired\.com|venturebeat\.com|theregister\.com|spectrum\.ieee\.org|zdnet\.com|technologyreview\.com)$/i;
export function editorialSelection(items, previous, edition, config, rejected = {}, { allowMedia = false } = {}) {
    const since = edition.at - edition.windowHours * 3600000;
    const ranked = rankArticles(items, { ...config, allowCredits: true, maxAge: edition.windowHours * 3600000 }, edition.at, rejected)
        .filter(a => {
            const reason = Date.parse(a.publishedAt) < since || Date.parse(a.publishedAt) > edition.at ? "outside_window" :
                edition.format === "digest" && !primarySource(a) && !(allowMedia && trustedMedia.test(new URL(a.canonicalUrl).hostname)) ? "not_primary_source" :
                /(^|\.)sunmeat\.dev$/i.test(new URL(a.canonicalUrl).hostname) ? "self_promotion" : null;
            if (reason) rejected[reason] = (rejected[reason] || 0) + 1;
            return !reason;
        });
    let duplicates = 0;
    const unique = [];
    for (const item of ranked) {
        if ([...previous, ...unique].some(other => equivalent(item, other))) duplicates++;
        else unique.push(item);
    }
    const max = edition.format === "weekly" ? 15 : 10;
    const chosen = [], used = new Map();
    while (unique.length && chosen.length < max) {
        unique.sort((a,b) => (b.score - 17 * (used.get(publicationTopic(b)) || 0)) -
            (a.score - 17 * (used.get(publicationTopic(a)) || 0)));
        const a = unique.shift(), topic = publicationTopic(a);
        chosen.push(a);
        used.set(topic, (used.get(topic) || 0) + 1);
    }
    return { chosen, duplicates };
}
// Keep the original editorial window whenever it yields a viable edition.
export function selectEdition(items, history, edition, config, rejected = {}) {
    const strict = editorialSelection(items, history, edition, config, rejected);
    if (edition.format !== "digest" || strict.chosen.length >= 3) return { ...strict, windowHours: edition.windowHours, mode: "primary" };
    const freshMedia = editorialSelection(items, history, edition, config, {}, { allowMedia: true });
    if (freshMedia.chosen.length >= 3) {
        for (const key of Object.keys(rejected)) delete rejected[key];
        return { ...editorialSelection(items, history, edition, config, rejected, { allowMedia: true }), windowHours: edition.windowHours, mode: "trusted_media" };
    }
    for (const key of Object.keys(rejected)) delete rejected[key];
    const wider = { ...edition, windowHours: Math.max(24, edition.windowHours) };
    return { ...editorialSelection(items, history, wider, config, rejected, { allowMedia: true }), windowHours: wider.windowHours, mode: "extended" };
}
export async function readTopicCache(store, names = rotatingTopics) {
    const values = await Promise.all(names.map(name => store.read(newsCacheKey(getTopic(name, "en-US")))));
    return values.flatMap(({ value }) => value?.items || []);
}
export async function collectEdition({ edition, state, repository, store, aggregator = createAggregator({ store }), config, now, log }) {
    const history = (state.editionHistory || []).filter(e => e.format === edition.format)
        .flatMap(e => e.events || []);
    let items = [...await repository.archive(now()), ...await readTopicCache(store)];
    const rejected = {};
    let result = selectEdition(items, history, edition, config, rejected);
    let failures = 0, advance = 0;
    const deadline = now() + 16000;
    const target = edition.format === "weekly" ? 15 : 8;
    if (!config.dryRun) {
        if (result.chosen.length < target && now() < deadline) {
            advance = 3;
            // The aggregator's shared admission, quota and per-topic lease checks
            // remain in force; only independent topic refreshes run concurrently.
            const batches = await Promise.all(Array.from({ length: advance }, async (_, offset) => {
                const topic = getTopic(rotatingTopics[(state.cursor + offset) % rotatingTopics.length], "en-US");
                try {
                    const data = await aggregator(topic, { refresh: true, allowCredits: false,
                        signal: AbortSignal.timeout(Math.min(10000, Math.max(1, deadline - now()))) });
                    if (data.unavailable && !data.quota && !data.pending) failures++;
                    log("edition_refresh", { topic: topic.name, found: data.items.length, unavailable: Boolean(data.unavailable) });
                    return data.items;
                } catch {
                    failures++;
                    log("edition_refresh_error", { topic: topic.name });
                    return [];
                }
            }));
            items.push(...batches.flat());
        }
        await repository.saveArchive(items, now(), config);
    }
    const finalRejected = {};
    result = selectEdition(items, history, edition, config, finalRejected);
    log("edition_screened", { found: items.length, rejected: finalRejected, duplicates: result.duplicates, candidates: result.chosen.length, refreshFailures: failures, windowHours: result.windowHours, mode: result.mode });
    return { ...result, advance, failures, items };
}
export async function prepareDigest(context) {
    const result = await collectEdition(context);
    return { ...result, prepared: formatDigest(result.chosen, context.edition) };
}
