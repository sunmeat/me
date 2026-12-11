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
        let entry = memoryNews(topic, locale);
        const show = (value, issue) => { if (!signal.aborted) setState(display(key, value, issue)); };

        async function load() {
            try {
                const next = await fetchNews(topic, locale, { signal });
                if (!usable(entry) || next.items.length) entry = next;
                show(entry);
                if (entry.enrichId && !signal.aborted) {
                    void enrichFirst(topic, locale, entry, signal).then(show).catch(() => {});
                }
            } catch (error) {
                if (signal.aborted) return;
                if (usable(entry) && entry.items.length) {
                    entry = { ...entry, stale: true, retryAt: Date.now() + 60000 };
                    void saveNews(topic, locale, entry);
                }
                show(entry, error.kind || "error");
            }
        }

        let diskTimer;
        const lookup = usable(entry) ? Promise.resolve(entry) : cachedNews(topic, locale);
        void lookup.then(value => {
            if (!signal.aborted && value?.items.length && !entry?.items.length) {
                entry = value;
                show(entry);
            }
        });
        // Give the browser cache a short head start without delaying a cold request.
        void Promise.race([lookup, new Promise(resolve => { diskTimer = setTimeout(resolve, 180); })]).then(() => {
            clearTimeout(diskTimer);
            if (signal.aborted) return;
            show(entry);
            if (!fresh(entry)) void load();
        });
        return () => controller.abort();
    }, [key, locale, topic]);

    return state?.key === key ? state : display(key, memoryNews(topic, locale));
}
