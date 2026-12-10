import { useEffect, useState } from "react";
import { newsKey } from "../shared/news-topics.js";
import { cachedNews, enrichFirst, fetchNews, fresh, memoryNews, saveNews, usable } from "./news-cache.js";

const display = (key, entry, issue) => ({
    key, items: usable(entry) ? entry.items : [],
    loading: !usable(entry) && !issue,
    error: usable(entry) && entry.items.length ? null : issue,
    saved: usable(entry) && Boolean(entry.items.length) && (!fresh(entry) || entry.stale || Boolean(issue)),
});

export function useNews(topic, locale) {
    const key = newsKey(topic, locale);
    const [state, setState] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        let timer;
        let entry = memoryNews(topic, locale);
        const show = (value, issue) => { if (!signal.aborted) setState(display(key, value, issue)); };

        async function load(refresh, retried = false) {
            try {
                entry = await fetchNews(topic, locale, { signal, refresh });
                show(entry);
                if (entry.stale && !refresh) {
                    void load(true);
                } else if (entry.enrichId && !signal.aborted) {
                    void enrichFirst(topic, locale, entry, signal).then(show).catch(() => {});
                }
            } catch (error) {
                if (signal.aborted) return;
                if (!retried && error.kind === "loading" && error.retry > 0 && error.retry <= 3) {
                    timer = setTimeout(() => { void load(refresh, true); }, error.retry * 1000);
                    return;
                }
                if (usable(entry) && entry.items.length) {
                    entry = { ...entry, stale: true, retryAt: Date.now() + 60000 };
                    void saveNews(topic, locale, entry);
                }
                show(entry, error.kind || "error");
            }
        }

        async function start() {
            if (!usable(entry)) {
                // An unavailable browser database cannot postpone a foreground request.
                let diskTimer;
                const lookup = cachedNews(topic, locale);
                void lookup.then(value => {
                    if (signal.aborted || !usable(value) || usable(entry)) return;
                    entry = value;
                    show(value);
                });
                try {
                    const result = await Promise.race([
                        lookup, new Promise(resolve => { diskTimer = setTimeout(resolve, 750); }),
                    ]);
                    if (usable(result)) entry = result;
                } finally {
                    clearTimeout(diskTimer);
                }
            }
            if (signal.aborted) return;
            show(entry);
            if (!fresh(entry)) void load(Boolean(usable(entry) && entry.items.length));
        }
        void start();
        return () => { controller.abort(); clearTimeout(timer); };
    }, [key, locale, topic]);

    return state?.key === key ? state : display(key, memoryNews(topic, locale));
}
