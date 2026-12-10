import { useEffect, useState } from "react";
import { newsKey } from "../shared/news-topics.js";

const memory = new Map();
const maxAge = 7 * 86400000;
const staleRetry = 60000;
let database;

function openCache() {
    if (!globalThis.indexedDB) return Promise.resolve(null);
    database ||= new Promise(resolve => {
        const request = indexedDB.open("sunmeat-news", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("feeds");
        request.onsuccess = () => resolve(request.result);
        request.onerror = request.onblocked = () => resolve(null);
    });
    return database;
}

async function diskRead(key) {
    try {
        const db = await openCache();
        if (!db) return null;
        return await new Promise(resolve => {
            const request = db.transaction("feeds").objectStore("feeds").get(key);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => resolve(null);
        });
    } catch {
        return null;
    }
}

async function save(key, entry) {
    memory.set(key, entry);
    try {
        const db = await openCache();
        db?.transaction("feeds", "readwrite").objectStore("feeds").put(entry, key);
    } catch {
        // Memory remains available when storage is disabled.
    }
}

const usable = entry => entry && entry.savedAt + maxAge > Date.now();
const fresh = entry => usable(entry) && (!entry.stale && entry.expiresAt > Date.now() || entry.retryAt > Date.now());

async function fetchJson(url, signal) {
    const response = await fetch(url, { signal });
    if (!response.ok) {
        const retry = Number(response.headers.get("Retry-After"));
        throw Object.assign(new Error("News unavailable"), { retry });
    }
    const data = await response.json();
    if (data.status !== "ok") throw new Error("News unavailable");
    return data;
}

export function useNews(topic, locale) {
    const key = newsKey(topic, locale);
    const [state, setState] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        const params = new URLSearchParams({ topic, locale });
        const route = `/api/news?${params}`;
        let entry = memory.get(key);
        let retryTimer;
        let staleTimer;

        const show = (value, error = false) => {
            if (!signal.aborted) setState({ key, items: value?.items || [], loading: !value && !error, error });
        };

        const fetchFeed = async (refresh = false, retried = false) => {
            if (signal.aborted) return;
            let data;
            try {
                data = await fetchJson(refresh ? `${route}&refresh=1` : route,
                    AbortSignal.any([signal, AbortSignal.timeout(11000)]));
                if (!Array.isArray(data.items)) throw new Error("Invalid news response");
            } catch (error) {
                if (signal.aborted) return;
                if (!retried && error.retry > 0 && error.retry <= 3) {
                    retryTimer = setTimeout(() => { void fetchFeed(refresh, true); }, error.retry * 1000);
                    return;
                }
                if (usable(entry)) {
                    entry = { ...entry, retryAt: Date.now() + staleRetry };
                    void save(key, entry);
                    show(entry);
                } else show(null, true);
                return;
            }
            if (signal.aborted) return;
            entry = { ...data, retryAt: refresh && data.stale ? Date.now() + staleRetry : 0 };
            show(entry);
            void save(key, entry);
            if (data.stale && !refresh && !retried) {
                staleTimer = setTimeout(() => { void fetchFeed(true); }, 300);
            }
            if (!data.stale && data.enrichId && data.items[0]?.id === data.enrichId) {
                try {
                    const { metadata } = await fetchJson(`${route}&article=${data.enrichId}`,
                        AbortSignal.any([signal, AbortSignal.timeout(5000)]));
                    if (signal.aborted || entry.items[0]?.id !== data.enrichId) return;
                    const [first, ...rest] = entry.items;
                    entry = {
                        ...entry, items: [{
                            ...first, imageUrl: metadata.imageUrl || first.imageUrl,
                            excerpt: first.excerpt || metadata.excerpt, canonicalUrl: metadata.canonicalUrl || first.canonicalUrl,
                        }, ...rest],
                    };
                    show(entry);
                    void save(key, entry);
                } catch {
                    // The supplied metadata is already visible.
                }
            }
        };

        show(usable(entry) ? entry : null);
        if (!usable(entry)) {
            void diskRead(key).then(value => {
                if (!signal.aborted && !usable(entry) && usable(value)) {
                    entry = value;
                    memory.set(key, value);
                    show(value);
                }
            });
        }
        const timer = setTimeout(() => {
            if (!fresh(entry)) void fetchFeed(Boolean(usable(entry) && entry.items.length));
        }, 300);
        return () => {
            controller.abort();
            clearTimeout(timer);
            clearTimeout(retryTimer);
            clearTimeout(staleTimer);
        };
    }, [key, locale, topic]);

    if (state?.key === key) return state;
    const cached = memory.get(key);
    return { items: usable(cached) ? cached.items : [], loading: !usable(cached), error: false };
}
