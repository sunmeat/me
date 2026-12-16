import { useLanguage, withTranslation } from "../i18n.jsx";
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { TOPIC_GROUPS, newsLocale, newsPageSize, randomNewsTopic, newsStep } from "../shared/news-topics.js";
import { useNewsPrefetch } from "../hooks/useNewsPrefetch.js";
import { useNews } from "../hooks/useNews.js";
import { NewsCard } from "./news/NewsCard.jsx";
import { getTopicColor } from "./news/topic-color.js";
import "./news/news-transition.css";

const mobileQuery = "(max-width: 720px)";
const readLabels = { it: "Leggi l’articolo completo",
    uk: "Читати повну статтю", fr: "Lire l’article complet", "pt-BR": "Ler o artigo completo",
    es: "Leer el artículo completo", zh: "阅读全文", "ko-KP": "기사 전문 읽기", ar: "اقرأ المقال كاملاً",
    sa: "सम्पूर्णं लेखं पठतु", de: "Ganzen Artikel lesen", ja: "記事全文を読む",
    hv: "Sȳrī sȳz gīmigon", qya: "Henta i quetta quanta",
};

function NewsFeed({ mobile = window.matchMedia(mobileQuery).matches }) {
    const { language } = useLanguage();
    const locale = newsLocale(language);
    const readLabel = readLabels[language] || "Read full article";
    const [activeTopic, setActiveTopic] = useState(() => randomNewsTopic());
    const [isMobile, setIsMobile] = useState(mobile);
    const [navigation, setNavigation] = useState({ index: 0, from: null, direction: "next" });
    const categoryChoices = useRef(null);
    if (!categoryChoices.current) categoryChoices.current = new Map(TOPIC_GROUPS.map(group => [group.name, randomNewsTopic(group)]));
    const { items: allItems, loading, error, saved } = useNews(activeTopic, locale);
    const items = allItems.slice(0, newsPageSize(isMobile));
    const currentIndex = Math.min(navigation.index, Math.max(0, items.length - 1));
    const currentItem = items[currentIndex];
    const activeGroup = TOPIC_GROUPS.find(group => group.tags.includes(activeTopic));
    const { hoverTopic, stopHover } = useNewsPrefetch(activeTopic, locale, activeGroup, Boolean(allItems.length));
    const swipe = useRef(null);
    const stage = useRef(null);
    const outgoing = navigation.from && navigation.from.id !== currentItem?.id && currentItem
        ? navigation.from : null;

    useLayoutEffect(() => {
        const frame = stage.current;
        if (!outgoing || !frame?.animate) return;
        const previous = frame.querySelector(".news__slide--out")?.offsetHeight;
        const next = frame.querySelector(".news__slide--current")?.offsetHeight;
        if (!previous || !next || previous === next) return;
        const animation = frame.animate([{ height: `${previous}px` }, { height: `${next}px` }], {
            duration: 320, easing: "cubic-bezier(.22,.75,.25,1)",
        });
        return () => animation.cancel();
    }, [currentItem, outgoing]);

    useEffect(() => {
        if (!navigation.from) return;
        const timer = window.setTimeout(() => {
            setNavigation(value => value === navigation ? { ...value, from: null } : value);
        }, 340);
        return () => window.clearTimeout(timer);
    }, [navigation]);

    useEffect(() => {
        setNavigation(value => value.from ? { ...value, from: null } : value);
    }, [activeTopic, locale]);

    function selectTopic(topic) {
        if (topic === activeTopic) return;
        setNavigation({ index: 0, from: null, direction: "next" });
        setActiveTopic(topic);
    }
    function selectCategory(group) {
        if (activeGroup === group) return;
        selectTopic(categoryChoices.current.get(group.name));
        categoryChoices.current.set(group.name, randomNewsTopic(group));
    }

    useEffect(() => {
        const media = window.matchMedia(mobileQuery);
        const sync = () => {
            setIsMobile(media.matches);
            setNavigation(value => ({ ...value, index: value.index === Infinity ? Infinity : media.matches ? Math.min(value.index, newsPageSize(true) - 1) : value.index, from: null }));
        };
        sync();
        media.addEventListener("change", sync);
        return () => media.removeEventListener("change", sync);
    }, []);

    const navigate = useCallback(target => {
        setNavigation(value => {
            const max = Math.max(0, items.length - 1);
            const current = Math.min(value.index, max);
            const next = Math.max(0, Math.min(typeof target === "function" ? target(current) : target, max));
            if (current === next) return value;
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            return { index: next, from: reduced ? null : items[current], direction: next > current ? "next" : "prev" };
        });
    }, [items]);
    const step = useCallback(direction => {
        // Do not skip a topic just because its first request is still in flight.
        if (loading && !items.length) return;
        const next = newsStep(activeTopic, currentIndex, items.length, direction);
        if (next.topic === activeTopic) { navigate(next.index); return; }
        setNavigation({ index: next.index, from: null, direction: direction > 0 ? "next" : "prev" });
        setActiveTopic(next.topic);
    }, [activeTopic, currentIndex, items.length, loading, navigate]);
    const goNext = useCallback(() => step(1), [step]);
    const goPrev = useCallback(() => step(-1), [step]);

    const onTouchStart = event => {
        swipe.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };
    const onTouchEnd = event => {
        const from = swipe.current;
        swipe.current = null;
        if (!from) return;
        const dx = from.x - event.changedTouches[0].clientX;
        const dy = from.y - event.changedTouches[0].clientY;
        if (Math.abs(dx) <= 50 || Math.abs(dy) > Math.abs(dx)) return;
        if (dx > 0) goNext();
        else goPrev();
    };

    useEffect(() => {
        const onKey = event => {
            if (event.defaultPrevented || event.metaKey || event.altKey || event.ctrlKey ||
                event.target.closest?.("input, textarea, select, [contenteditable]")) return;
            if (event.key === "ArrowRight") goNext();
            if (event.key === "ArrowLeft") goPrev();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [goNext, goPrev]);

    return (
        <section className="section section--alt" id="news">
            <div className="section__inner">
                <span className="eyebrow">$ ls news/ --fresh</span>
                <h2 className="section__title">Developer News Feed</h2>
                <p className="section__sub">Swipe or use arrow keys.</p>

                <div className="news__topics-wrap">
                    <div className="news__topics news__categories" role="group" aria-label="News categories">
                        {TOPIC_GROUPS.map(group => (
                            <button
                                key={group.name}
                                type="button"
                                className={`news__topic${activeGroup === group ? " is-active" : ""}`}
                                aria-pressed={activeGroup === group}
                                onClick={() => selectCategory(group)}
                                onPointerEnter={event => { if (event.pointerType === "mouse") hoverTopic(categoryChoices.current.get(group.name)); }}
                                onPointerLeave={stopHover}
                            >
                                {group.name}
                            </button>
                        ))}
                    </div>
                    <div className="news__topics" role="group" aria-label="News topics">
                        {activeGroup.tags.map(t => (
                            <button
                                key={t}
                                type="button"
                                aria-pressed={activeTopic === t}
                                className={`news__topic${activeTopic === t ? " is-active" : ""}`}
                                onClick={() => selectTopic(t)}
                                onPointerEnter={event => { if (event.pointerType === "mouse") hoverTopic(t); }}
                                onPointerLeave={stopHover}
                                style={activeTopic === t ? { borderColor: getTopicColor(t), color: getTopicColor(t) } : {}}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="news__gallery" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onTouchCancel={() => { swipe.current = null; }}>
                    <button className="news__arrow news__arrow--prev" onClick={goPrev} aria-label="Previous article" disabled={loading && !items.length}>←</button>

                    <div className="news__stage" ref={stage}>
                        {currentItem && [
                            { article: currentItem, leaving: false },
                            ...(outgoing ? [{ article: outgoing, leaving: true }] : []),
                        ].map(({ article, leaving }) => (
                            <div key={article.id}
                                className={`news__slide ${leaving ? "news__slide--out" : "news__slide--current"} ${outgoing ? `news__slide--${navigation.direction}` : ""}`}
                                aria-hidden={leaving ? true : undefined} inert={leaving ? true : undefined}>
                                <NewsCard translate="no" article={article} topic={activeTopic} locale={locale} label={readLabel} />
                            </div>
                        ))}
                        {loading && !currentItem && (
                            <div className="news__skeleton" role="status">
                                <div className="news__skeleton-media" aria-hidden="true" />
                                <div><div className="news__skeleton-title" aria-hidden="true" />
                                    <div className="news__skeleton-excerpt" aria-hidden="true" /></div>
                                <p>Loading news...</p>
                            </div>
                        )}
                        {!currentItem && !loading && (
                            <div className="news__empty" role="status">
                                {error ? <p>{error === "quota" ? "News request limit reached. Try again shortly." :
                                    error === "source_unavailable" ? "News sources are temporarily unavailable." : "Failed to load news."}</p> : <p><span>No articles for</span> “{activeTopic}”</p>}
                            </div>
                        )}
                    </div>

                    <button className="news__arrow news__arrow--next" onClick={goNext} aria-label="Next article" disabled={loading && !items.length}>→</button>
                </div>

                {saved && <p className="news__counter" role="status">Showing saved news</p>}

                {items.length > 0 && (
                    <div className="news__pager">
                        {items.map((_, idx) => (
                            <button
                                key={idx}
                                className={`news__pager-btn ${idx === currentIndex ? "is-active" : ""}`}
                                aria-current={idx === currentIndex ? "page" : undefined}
                                aria-label={`Article ${idx + 1}`}
                                onClick={() => navigate(idx)}
                            >
                                {idx + 1}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default withTranslation(NewsFeed);
