import { newsKey } from "../shared/news-topics.js";

const memory = new Map();
const flights = new Map();
const requested = new Set();
const version = "3";
const keyFor = (topic, locale) => `v${version}:${newsKey(topic, locale)}`;
const maxAge = 7 * 86400000;
let database;
let background;

function openCache() {
    if (!globalThis.indexedDB) return Promise.resolve(null);
    database ||= new Promise(resolve => {
        const resource = indexedDB.open("sunmeat-news", 1);
        resource.onupgradeneeded = () => resource.result.createObjectStore("feeds");
        resource.onsuccess = () => resolve(resource.result);
        resource.onerror = resource.onblocked = () => resolve(null);
    });
    return database;
}

export const usable = entry => Boolean(entry && entry.savedAt + maxAge > Date.now());
export const fresh = entry => usable(entry) && (!entry.stale && entry.expiresAt > Date.now() || entry.retryAt > Date.now());

export function memoryNews(topic, locale) {
    return memory.get(keyFor(topic, locale));
}

export async function cachedNews(topic, locale) {
    const key = keyFor(topic, locale);
    if (memory.has(key)) return memory.get(key);
    try {
        const db = await openCache();
        if (!db) return null;
        const entry = await new Promise(resolve => {
            const resource = db.transaction("feeds").objectStore("feeds").get(key);
            resource.onsuccess = () => resolve(resource.result);
            resource.onerror = () => resolve(null);
        });
        if (usable(entry) && !memory.has(key)) memory.set(key, entry);
        return memory.get(key);
    } catch {
        return null;
    }
}

export async function saveNews(topic, locale, entry) {
    const key = keyFor(topic, locale);
    const prior = memory.get(key);
    if (usable(prior) && prior.items.length && !entry.items.length) return prior;
    memory.set(key, entry);
    try {
        const db = await openCache();
        db?.transaction("feeds", "readwrite").objectStore("feeds").put(entry, key);
    } catch {
        // The memory entry remains available.
    }
    return entry;
}

const urlFor = (topic, locale) => `/api/news?${new URLSearchParams({ topic, locale, v: version })}`;
async function getJson(url, signal) {
    const response = await fetch(url, { signal });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.status !== "ok") {
        throw Object.assign(new Error("News request failed"), {
            retry: Number(response.headers.get("Retry-After")),
            kind: response.status === 429 ? "quota" : data.contentState || "error",
        });
    }
    return data;
}

export function fetchNews(topic, locale, { signal, refresh = false, prefetch = false } = {}) {
    const key = keyFor(topic, locale);
    let flight = flights.get(key);
    if (flight?.controller.signal.aborted) flight = null;
    if (!flight) {
        const controller = new AbortController();
        const params = (refresh ? "&refresh=1" : "") + (prefetch ? "&prefetch=1" : "");
        flight = { controller, leases: 0 };
        const current = flight;
        current.promise = getJson(urlFor(topic, locale) + params, AbortSignal.any([controller.signal, AbortSignal.timeout(11000)]))
            .then(async data => {
                if (!Array.isArray(data.items)) throw new Error("Malformed news response");
                if (prefetch && (!data.items.length || data.stale)) return data;
                return await saveNews(topic, locale, {
                    ...data, savedAt: data.savedAt || Date.now(),
                    retryAt: refresh && data.stale ? Date.now() + 60000 : 0,
                });
            }).finally(() => {
                if (flights.get(key) === current) flights.delete(key);
            });
        flights.set(key, flight);
    }

    flight.leases++;
    return new Promise((resolve, reject) => {
        const cleanup = () => {
            flight.leases--;
            signal?.removeEventListener("abort", abort);
        };
        const abort = () => {
            cleanup();
            if (flight.leases === 0) flight.controller.abort();
            reject(signal.reason);
        };
        if (signal?.aborted) abort();
        else signal?.addEventListener("abort", abort, { once: true });
        flight.promise.then(value => {
            if (!signal?.aborted) { cleanup(); resolve(value); }
        }, error => {
            if (!signal?.aborted) { cleanup(); reject(error); }
        });
    });
}

export async function enrichFirst(topic, locale, entry, signal) {
    const first = entry?.items[0];
    if (!first || entry.stale || first.id !== entry.enrichId) return entry;
    const result = await getJson(`${urlFor(topic, locale)}&article=${first.id}`,
        AbortSignal.any([signal, AbortSignal.timeout(4000)]));
    if (signal.aborted) return entry;
    const metadata = result.metadata || {};
    const updated = { ...first, imageUrl: metadata.imageUrl || first.imageUrl,
        canonicalUrl: metadata.canonicalUrl || first.canonicalUrl };
    return saveNews(topic, locale, { ...entry, enrichId: null, items: [updated, ...entry.items.slice(1)] });
}

function canPrefetch() {
    const connection = globalThis.navigator?.connection;
    return !document.hidden && !connection?.saveData && !["slow-2g", "2g", "3g"].includes(connection?.effectiveType);
}

export async function prefetchNews(topic, locale) {
    const key = keyFor(topic, locale);
    if (!canPrefetch() || background || requested.has(key) || requested.size >= 4) return;
    const controller = new AbortController();
    const stopWhenHidden = () => { if (!canPrefetch()) controller.abort(); };
    document.addEventListener("visibilitychange", stopWhenHidden);
    navigator.connection?.addEventListener?.("change", stopWhenHidden);
    background = controller;
    try {
        const entry = await cachedNews(topic, locale);
        if (fresh(entry) || !canPrefetch() || controller.signal.aborted) return;
        if (flights.has(key)) return;
        requested.add(key);
        await fetchNews(topic, locale, { prefetch: true, refresh: usable(entry), signal: controller.signal });
    } catch {
        // An idle request may be cancelled or rejected by server admission.
    } finally {
        document.removeEventListener("visibilitychange", stopWhenHidden);
        navigator.connection?.removeEventListener?.("change", stopWhenHidden);
        if (background === controller) background = null;
    }
}
