import { randomUUID } from "node:crypto";
import { enrich, mayEnrich } from "./metadata.js";
import { articleQuality, editorialExcerpt, editorialIssue, editorialImpact, sourceTier } from "./quality.js";
import { deduplicate, normalizeArticle } from "./articles.js";
import { afterRequest, providerStateKey, reserveOperation, reserveProvider } from "./quota.js";
import { firestoreStore, memoryStore, update } from "./store.js";
import { loadProvider } from "./raw-feed-cache.js";
import { selectProviders } from "./provider-registry.js";

const minute = 60000;
const staleWindow = 7 * 86400000;
const budget = 8500;
const target = 12;
const qualityVersion = 6;
export const newsCacheKey = topic => `feed:${topic.locale}:${topic.name}`;
const stale = (entry, now) => entry?.items?.length && entry.savedAt + staleWindow > now ? entry : null;
const removeLowQuality = (entry, topic, now) => {
    if (!entry?.items) return entry;
    const items = deduplicate(entry.items.filter(item => articleQuality(item) && Date.parse(item.publishedAt) >= now - (topic.maxAgeDays || 30) * 86400000 && Date.parse(item.publishedAt) <= now + 3600000).map(item => {
        const excerpt = editorialExcerpt(item.title, item.excerpt || item.description, { official: item.official === true || item.providerId === "official-rss" });
        return { ...item, excerpt, description: excerpt };
    }), now);
    const valid = items.length || (!entry.items.length && entry.qualityVersion === qualityVersion);
    return { ...entry, items, expiresAt: valid ? entry.expiresAt : 0 };
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export function createAggregator({
    store = firestoreStore(), local = memoryStore(), select = selectProviders, fetcher = fetch,
    env = process.env, now = Date.now, log = data => console.info("news", JSON.stringify(data)),
} = {}) {
    const flights = new Map();
    const metrics = { requests: 0, cacheHits: 0 };
    let storageRetryAt = 0;

    async function collect(activeStore, topic, signal, deadline, allowCredits) {
        let items = [];
        let found = 0;
        let successes = 0;
        let attempted = 0;
        let credited = 0;
        let metadataAttempts = 0;
        let quotaFailures = 0;
        const rejected = {};
        for (const provider of select(topic)) {
            const remaining = deadline - now();
            if (signal.aborted || remaining < 250 || attempted >= 5) break;
            const distinct = new Set(items.map(item => item.source)).size;
            const substantial = items.filter(item => editorialImpact(item) >= 18 && sourceTier(item) > 0).length;
            if (attempted >= 3 && items.length >= target && distinct >= 2 && substantial >= 6) break;
            if (provider.env && (!allowCredits || !env[provider.env] || credited >= 2)) continue;
            const reserved = await reserveProvider(activeStore, provider, now())
                ?.catch(() => null);
            if (!reserved || signal.aborted || deadline - now() < 150) continue;
            attempted++;
            if (provider.env) credited++;
            const started = now();
            const timeout = Math.round(Math.min(deadline - started, 2400, Math.max(1050, (reserved.averageMs || provider.averageMs) * 2)));
            const context = {
                fetch: fetcher, key: env[provider.env],
                signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
            };
            let error;
            try {
                const results = await loadProvider(provider, activeStore, topic, context, now);
                signal.throwIfAborted();
                const candidates = results.slice(0, 65).flatMap(raw => {
                    const issue = editorialIssue({ title: raw.title, excerpt: raw.description, source: raw.source, originalUrl: raw.link, canonicalUrl: raw.canonical, providerId: provider.id, provider: provider.label });
                    const item = issue ? null : normalizeArticle(raw, topic, provider, now());
                    if (!item) { const reason = issue || "irrelevant_or_invalid"; rejected[reason] = (rejected[reason] || 0) + 1; }
                    return item ? [item] : [];
                });
                const useful = candidates.filter(articleQuality);
                if (allowCredits && useful.length + items.length < 4) {
                    for (const item of candidates) {
                        if (metadataAttempts >= 2 || deadline - now() < 2600 || signal.aborted) break;
                        if (articleQuality(item) || !mayEnrich(item)) continue;
                        metadataAttempts++;
                        const details = await enrich(item, activeStore);
                        const excerpt = editorialExcerpt(item.title, details.excerpt, { official: item.official });
                        const enriched = { ...item, excerpt, description: excerpt, imageUrl: details.imageUrl || item.imageUrl };
                        if (articleQuality(enriched)) useful.push(enriched);
                    }
                }
                found += useful.length;
                items = deduplicate([...items, ...useful], now());
                successes++;
            } catch (failure) {
                if (signal.aborted) break;
                error = failure;
                if (failure?.status === 429 || ["day", "month", "balance"].includes(failure?.reason)) quotaFailures++;
            }
            const state = await update(activeStore, providerStateKey(provider), value => afterRequest(value, {
                error, duration: now() - started, now: now(), exhausted: context.exhausted,
            })).catch(() => null);
            log({
                provider: provider.id, duration: now() - started, requests: reserved.requests, credits: reserved.credits,
                creditsToday: reserved.creditsToday, creditsThisMonth: reserved.creditsThisMonth,
                averageMs: state?.averageMs, lastSuccess: state?.lastSuccess,
                errors: state?.errors || 0, circuit: state?.blocked ? "disabled" : state?.retryAt ? "open" : "closed",
                dailyRemaining: provider.daily ? Math.max(0, Math.floor(provider.daily * 0.82) - reserved.creditsToday) : null,
                monthlyRemaining: provider.monthly ? Math.max(0, Math.floor(provider.monthly * 0.82) - reserved.creditsThisMonth) : null,
                estimatedUsd: 0,
            });
        }
        const duplicates = found - items.length;
        items = items.slice(0, 15);
        log({ topic: topic.name, found, duplicates, rejected, sources: [...new Set(items.map(item => item.source))], fallbacks: Math.max(0, attempted - 1), cacheHitRatio: metrics.cacheHits / metrics.requests });
        return { items, successes, quota: attempted > 0 && attempted === quotaFailures };
    }

    async function fill(activeStore, key, topic, previous, signal, deadline, allowCredits, prefetch) {
        const owner = randomUUID();
        const lease = await update(activeStore, key, value => {
            if (signal.aborted || removeLowQuality(value, topic, now())?.expiresAt > now() || value?.leaseUntil > now()) return null;
            return { ...removeLowQuality(value, topic, now()), owner, leaseUntil: now() + 12000 };
        });
        if (!lease) {
            if (stale(previous, now())) return { ...previous, stale: true };
            for (let attempt = 0; attempt < 4 && !signal.aborted; attempt++) {
                await sleep(250 + attempt * 200);
                const value = removeLowQuality((await activeStore.read(key)).value, topic, now());
                if (value?.items && value.expiresAt > now()) return value;
            }
            return { items: [], expiresAt: now(), pending: true };
        }

        try {
            const reserveAdmission = (key, rpm) => update(activeStore, key, value =>
                reserveOperation(value, { cost: 0, rpm }, now()));
            const background = !prefetch || await reserveAdmission("prefetch-admission", 7);
            const gate = background && await reserveAdmission("refresh-admission", 50);
            const { items, successes, quota } = gate
                ? await collect(activeStore, topic, signal, deadline, allowCredits) : { items: [], successes: 0, quota: true };
            const retained = stale(lease, now());
            if (signal.aborted && !items.length) return retained ? { ...retained, stale: true } : { items: [], expiresAt: now(), unavailable: true };
            const keptStale = !items.length && retained;
            const payload = {
                items: keptStale ? retained.items : items,
                expiresAt: now() + (items.length ? topic.ttl : successes && allowCredits ? 4 * minute : minute),
                savedAt: keptStale ? retained.savedAt : now(),
                stale: Boolean(keptStale),
                unavailable: !successes && !items.length && !keptStale,
                quota: Boolean(quota), qualityVersion,
            };
            if (!allowCredits && !items.length && !keptStale) return payload;
            const committed = await update(activeStore, key, value => value?.owner === owner ? payload : null).catch(() => null);
            if (committed && activeStore !== local) await update(local, key, () => payload);
            return payload;
        } finally {
            await update(activeStore, key, value => value?.owner === owner
                ? { ...value, owner: null, leaseUntil: 0 } : null).catch(() => null);
        }
    }

    async function cached(activeStore, key, topic, refresh, signal, deadline, allowCredits, prefetch) {
        const value = removeLowQuality((await activeStore.read(key)).value, topic, now());
        if (value?.expiresAt > now()) {
            metrics.cacheHits++;
            return value;
        }
        if (!refresh && stale(value, now())) {
            metrics.cacheHits++;
            return { ...value, stale: true };
        }
        return fill(activeStore, key, topic, value, signal, deadline, allowCredits, prefetch);
    }

    function getNews(topic, { refresh = false, signal=undefined, allowCredits = true, prefetch = false } = {}) {
        const key = newsCacheKey(topic);
        metrics.requests++;
        const flightKey = `${key}:${refresh}:${allowCredits}`;
        if (!flights.has(flightKey)) {
            const controller = new AbortController();
            const deadline = now() + budget;
            const timeout = setTimeout(() => controller.abort(), budget);
            const flight = { active: 0, controller };
            flight.promise = (async () => {
                if (store && now() >= storageRetryAt) {
                    try {
                        return await cached(store, key, topic, refresh, controller.signal, deadline, allowCredits, prefetch);
                    } catch {
                        storageRetryAt = now() + minute;
                    }
                }
                return cached(local, key, topic, refresh, controller.signal, deadline, allowCredits, prefetch);
            })().finally(() => {
                clearTimeout(timeout);
                if (flights.get(flightKey) === flight) flights.delete(flightKey);
            });
            flights.set(flightKey, flight);
        }
        const flight = flights.get(flightKey);
        flight.active++;
        return new Promise((resolve, reject) => {
            const detach = () => {
                flight.active--;
                signal?.removeEventListener("abort", abort);
            };
            const abort = () => {
                detach();
                if (flight.active === 0 && flights.get(flightKey) === flight) {
                    flights.delete(flightKey);
                    flight.controller.abort();
                }
                reject(signal.reason);
            };
            if (signal?.aborted) abort();
            else signal?.addEventListener("abort", abort, { once: true });
            flight.promise.then(result => {
                if (!signal?.aborted) { detach(); resolve(result); }
            }, error => {
                if (!signal?.aborted) { detach(); reject(error); }
            });
        });
    };
    getNews.lookup = async (topic, id) => {
        const key = newsCacheKey(topic);
        const shared = store && await store.read(key).catch(() => null);
        const { value } = shared?.value ? shared : await local.read(key);
        if (!value || value.savedAt + staleWindow <= now()) return null;
        return removeLowQuality(value, topic, now())?.items?.find(article => article.id === id) || null;
    };
    return getNews;
}
