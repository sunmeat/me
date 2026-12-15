import { useCallback, useEffect, useRef } from "react";
import { prefetchNews } from "./news-cache.js";
import { adjacentNewsTopic } from "../shared/news-topics.js";

export function useNewsPrefetch(topic, locale, group, ready) {
    const hover = useRef();
    const started = useRef(false);
    useEffect(() => {
        if (ready) started.current = true;
    }, [ready]);

    useEffect(() => {
        if (!ready) return;
        let cancelled = false;
        let idle;
        let timer;
        const neighbors = [...new Set([adjacentNewsTopic(topic, 1), adjacentNewsTopic(topic, -1)])]
            .filter(tag => tag && tag !== topic).slice(0, 4);
        const load = async () => {
            for (const tag of neighbors) {
                if (cancelled) return;
                await prefetchNews(tag, locale);
            }
        };
        // Keep the first render and user interaction ahead of speculative work.
        timer = setTimeout(() => {
            if (globalThis.requestIdleCallback) idle = requestIdleCallback(() => { void load(); }, { timeout: 2200 });
            else void load();
        }, 1500);
        return () => {
            cancelled = true;
            clearTimeout(timer);
            if (idle !== undefined) cancelIdleCallback(idle);
        };
    }, [topic, locale, group, ready]);

    const stopHover = useCallback(() => clearTimeout(hover.current), []);
    useEffect(() => stopHover, [locale, stopHover]);

    const hoverTopic = useCallback(tag => {
        clearTimeout(hover.current);
        if (!started.current || tag === topic) return;
        hover.current = setTimeout(() => { void prefetchNews(tag, locale); }, 200);
    }, [topic, locale]);

    return { hoverTopic, stopHover };
}
