import { randomUUID } from "node:crypto";
import { deduplicate, normalizeArticle } from "./articles.js";
import { afterRequest, providerStateKey, reserveOperation, reserveProvider } from "./quota.js";
import { firestoreStore, memoryStore, update } from "./store.js";
import { selectProviders } from "./provider-registry.js";

const minute = 60000;
const staleWindow = 7 * 86400000;
const budget = 8500;
const target = 12;
export const newsCacheKey = topic => `feed:${topic.locale}:${topic.name}`;
const stale = (entry, now) => entry?.items?.length && entry.savedAt + staleWindow > now ? entry : null;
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
        for (const provider of select(topic)) {
            const remaining = deadline - now();
            if (signal.aborted || remaining < 250 || attempted >= 5 || items.length >= target) break;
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
                const results = await provider.load(topic, context);
                signal.throwIfAborted();
                const useful = results.slice(0, 65).map(raw => normalizeArticle(raw, topic, provider, now())).filter(Boolean);
                found += useful.length;
                items = deduplicate([...items, ...useful]);
                successes++;
            } catch (failure) {
                if (signal.aborted) break;
                error = failure;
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
        log({ topic: topic.name, found, duplicates, fallbacks: Math.max(0, attempted - 1), cacheHitRatio: metrics.cacheHits / metrics.requests });
        return { items, successes };
    }

    async function fill(activeStore, key, topic, previous, signal, deadline, allowCredits) {
        const owner = randomUUID();
        const lease = await update(activeStore, key, value => {
            if (signal.aborted || value?.expiresAt > now() || value?.leaseUntil > now()) return null;
            return { ...value, owner, leaseUntil: now() + 12000 };
        });
        if (!lease) {
            if (stale(previous, now())) return { ...previous, stale: true };
            for (let attempt = 0; attempt < 4 && !signal.aborted; attempt++) {
                await sleep(250 + attempt * 200);
                const { value } = await activeStore.read(key);
                if (value?.items && value.expiresAt > now()) return value;
            }
            return { items: [], expiresAt: now(), pending: true };
        }

        try {
            const gate = await update(activeStore, "refresh-admission", value =>
                reserveOperation(value, { cost: 0, rpm: 50 }, now()));
            const { items, successes } = gate
                ? await collect(activeStore, topic, signal, deadline, allowCredits) : { items: [], successes: 0 };
            const retained = stale(lease, now());
            if (signal.aborted) return retained ? { ...retained, stale: true } : { items: [], expiresAt: now() };
            const keptStale = !items.length && retained;
            const payload = {
                items: keptStale ? retained.items : items,
                expiresAt: now() + (items.length ? topic.ttl : successes ? 12 * minute : minute),
                savedAt: keptStale ? retained.savedAt : now(),
                stale: Boolean(keptStale),
                unavailable: !successes && !items.length && !keptStale,
            };
            const committed = await update(activeStore, key, value => value?.owner === owner ? payload : null).catch(() => null);
            if (committed && activeStore !== local) await update(local, key, () => payload);
            return payload;
        } finally {
            await update(activeStore, key, value => value?.owner === owner
                ? { ...value, owner: null, leaseUntil: 0 } : null).catch(() => null);
        }
    }

    async function cached(activeStore, key, topic, refresh, signal, deadline, allowCredits) {
        const { value } = await activeStore.read(key);
        if (value?.expiresAt > now()) {
            metrics.cacheHits++;
            return value;
        }
        if (!refresh && stale(value, now())) {
            metrics.cacheHits++;
            return { ...value, stale: true };
        }
        return fill(activeStore, key, topic, value, signal, deadline, allowCredits);
    }

    function getNews(topic, { refresh = false, signal, allowCredits = true } = {}) {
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
                        return await cached(store, key, topic, refresh, controller.signal, deadline, allowCredits);
                    } catch {
                        storageRetryAt = now() + minute;
                    }
                }
                return cached(local, key, topic, refresh, controller.signal, deadline, allowCredits);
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
        return value.items?.find(article => article.id === id) || null;
    };
    return getNews;
}
