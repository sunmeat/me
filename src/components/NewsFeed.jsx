import { useLanguage, withTranslation } from "../i18n.jsx";
import { useState, useEffect, useRef, useCallback } from "react";
import { DEFAULT_TOPIC, TOPIC_GROUPS, newsLocale, newsPageSize } from "../shared/news-topics.js";
import { useNews } from "../hooks/useNews.js";
import { NewsCard } from "./news/NewsCard.jsx";
import { getTopicColor } from "./news/topic-color.js";

const mobileQuery = "(max-width: 720px)";
const readLabels = {
    uk: "Читати повну статтю", fr: "Lire l’article complet", "pt-BR": "Ler o artigo completo",
    es: "Leer el artículo completo", zh: "阅读全文", "ko-KP": "기사 전문 읽기", ar: "اقرأ المقال كاملاً",
    sa: "सम्पूर्णं लेखं पठतु", de: "Ganzen Artikel lesen", ja: "記事全文を読む",
    hv: "Sȳrī sȳz gīmigon", qya: "Henta i quetta quanta",
};

const illustrationLabels = {
    uk: "Ілюстрація", fr: "Illustration", "pt-BR": "Ilustração", es: "Ilustración", zh: "示意图",
    "ko-KP": "삽화", ar: "رسم توضيحي", sa: "चित्रम्", de: "Illustration", ja: "イメージ画像",
};

function NewsFeed({ mobile = window.matchMedia(mobileQuery).matches }) {
    const { language } = useLanguage();
    const locale = newsLocale(language);
    const readLabel = readLabels[language] || "Read full article";
    const [activeTopic, setActiveTopic] = useState(DEFAULT_TOPIC);
    const [isMobile, setIsMobile] = useState(mobile);
    const [index, setIndex] = useState(0);
    const { items: allItems, loading, error } = useNews(activeTopic, locale);
    const items = allItems.slice(0, newsPageSize(isMobile));
    const currentIndex = Math.min(index, Math.max(0, items.length - 1));
    const currentItem = items[currentIndex];
    const activeGroup = TOPIC_GROUPS.find(group => group.tags.includes(activeTopic));
    const swipe = useRef(null);

    function selectTopic(topic) {
        if (topic === activeTopic) return;
        setIndex(0);
        setActiveTopic(topic);
    }

    useEffect(() => {
        const media = window.matchMedia(mobileQuery);
        const sync = () => {
            setIsMobile(media.matches);
            if (media.matches) setIndex(value => Math.min(value, newsPageSize(true) - 1));
        };
        sync();
        media.addEventListener("change", sync);
        return () => media.removeEventListener("change", sync);
    }, []);

    const goNext = useCallback(() => {
        if (items.length) setIndex(value => Math.min(value + 1, items.length - 1));
    }, [items.length]);
    const goPrev = useCallback(() => setIndex(value => Math.max(0, Math.min(value, items.length - 1) - 1)), [items.length]);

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
                                onClick={() => { if (activeGroup !== group) selectTopic(group.tags[0]); }}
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
                                style={activeTopic === t ? { borderColor: getTopicColor(t), color: getTopicColor(t) } : {}}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="news__gallery" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onTouchCancel={() => { swipe.current = null; }}>
                    <button className="news__arrow news__arrow--prev" onClick={goPrev} aria-label="Previous article" disabled={currentIndex === 0}>←</button>

                    <div className="news__stage">
                        {currentItem && <NewsCard key={currentItem.id} article={currentItem}
                            topic={activeTopic} locale={locale} label={readLabel} illustrationLabel={illustrationLabels[language] || "Illustration"} />}
                        {loading && !currentItem && (
                            <div className="news__skeleton" role="status">
                                <div className="news__skeleton-title" aria-hidden="true" />
                                <p>Loading news...</p>
                            </div>
                        )}
                        {!currentItem && !loading && (
                            <div className="news__empty" role="status">
                                {error ? <p>Failed to load news.</p> : <p><span>No articles for</span> “{activeTopic}”</p>}
                            </div>
                        )}
                    </div>

                    <button className="news__arrow news__arrow--next" onClick={goNext} aria-label="Next article" disabled={currentIndex >= items.length - 1}>→</button>
                </div>

                {items.length > 0 && (
                    <div className="news__pager">
                        {items.map((_, idx) => (
                            <button
                                key={idx}
                                className={`news__pager-btn ${idx === currentIndex ? "is-active" : ""}`}
                                aria-current={idx === currentIndex ? "page" : undefined}
                                aria-label={`Article ${idx + 1}`}
                                onClick={() => setIndex(idx)}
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
