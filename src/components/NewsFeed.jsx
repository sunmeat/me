import {useLanguage, withTranslation} from "../i18n.jsx";
import {arabizeVisibleText} from "../arabic-localization.js";
import React, { useState, useEffect, useRef, useCallback } from "react";

const TOPIC_GROUPS = [
    {
        "name": "Companies",
        "tags": [
            "OpenAI",
            "Anthropic",
            "Google AI & DeepMind",
            "Microsoft AI",
            "xAI",
            "Meta AI",
            "NVIDIA",
            "Mistral AI",
            "DeepSeek",
            "Alibaba Qwen",
            "Hugging Face",
            "SpaceX"
        ]
    },
    {
        "name": "AI Models",
        "tags": [
            "Large Language Models",
            "Reasoning Models",
            "Multimodal AI",
            "Open-Weight Models",
            "Local AI & LLMs",
            "AI Inference",
            "AI Training & Fine-Tuning",
            "AI Benchmarks",
            "AI Hardware",
            "AI Research",
            "AI Safety & Alignment",
            "AI APIs & SDKs"
        ]
    },
    {
        "name": "AI Agents",
        "tags": [
            "AI Agents",
            "Harness Engineering",
            "Agentic Coding",
            "Model Context Protocol (MCP)",
            "Multi-Agent Systems & A2A",
            "RAG & Vector Search",
            "AI Workflows & Automation",
            "Context Engineering",
            "Computer Use",
            "AI Observability & Evals"
        ]
    },
    {
        "name": "Generative AI",
        "tags": [
            "AI Image Generation",
            "AI Video Generation",
            "AI Music Generation",
            "AI Voice & Speech",
            "AI Avatars",
            "AI 3D Generation",
            "World Models",
            "AI Creative Tools"
        ]
    },
    {
        "name": "Mobile",
        "tags": [
            "Android Development",
            "Kotlin & Multiplatform",
            "Jetpack Compose",
            "iOS & SwiftUI",
            "Flutter",
            "React Native",
            "On-Device AI"
        ]
    },
    {
        "name": "Frontend",
        "tags": [
            "JavaScript & TypeScript",
            "React & Next.js",
            "Vue & Nuxt",
            "Web Platform & PWA",
            "UI/UX & Design Systems"
        ]
    },
    {
        "name": "Backend",
        "tags": [
            "Python & Django & FastAPI",
            "Node.js & Bun",
            "Java & Spring Boot",
            ".NET & C#",
            "Databases & PostgreSQL",
            "API & Software Architecture"
        ]
    },
    {
        "name": "Cloud",
        "tags": [
            "Firebase & Supabase",
            "Cloud & Serverless",
            "DevOps & CI/CD",
            "Cybersecurity"
        ]
    }
];
const TOPICS = TOPIC_GROUPS.flatMap(group => group.tags);
const TOPIC_QUERIES = {
    "OpenAI": "OpenAI (ChatGPT OR GPT OR Codex OR API OR model OR agents)",
    "Anthropic": "Anthropic (Claude OR model OR API OR agents)",
    "Google AI & DeepMind": "(\"Google AI\" OR DeepMind OR Gemini) (model OR AI OR release OR research)",
    "Microsoft AI": "(\"Microsoft AI\" OR Copilot OR \"Azure AI\") (model OR release OR developer OR agents)",
    "xAI": "xAI (Grok OR model OR API OR agents)",
    "Meta AI": "(\"Meta AI\" OR Llama) (model OR AI OR research OR release)",
    "NVIDIA": "NVIDIA (AI OR GPU OR CUDA OR inference OR robotics)",
    "Alibaba Qwen": "Qwen (AI OR model OR LLM)",
    "SpaceX": "SpaceX (Starship OR Falcon OR Starlink OR launch OR satellite OR technology) -politics -election",
    "Large Language Models": "(\"large language model\" OR LLM) AI",
    "Open-Weight Models": "(\"open-weight model\" OR \"open source LLM\")",
    "Local AI & LLMs": "(\"local LLM\" OR \"local AI\" OR Ollama OR llama.cpp OR \"LM Studio\")",
    "AI Training & Fine-Tuning": "AI (\"model training\" OR \"fine-tuning\" OR LoRA)",
    "AI Safety & Alignment": "AI (\"AI safety\" OR \"AI alignment\")",
    "AI APIs & SDKs": "AI (API OR SDK) developer",
    "Harness Engineering": "(\"harness engineering\" OR \"agent harness\" OR \"coding agent harness\") AI",
    "Agentic Coding": "(\"agentic coding\" OR \"AI coding\" OR Codex OR \"Claude Code\" OR OpenCode OR Cursor)",
    "Model Context Protocol (MCP)": "(\"Model Context Protocol\" OR \"MCP server\") AI",
    "Multi-Agent Systems & A2A": "(\"multi-agent systems\" OR \"agent-to-agent\" OR \"A2A protocol\") AI",
    "RAG & Vector Search": "(\"retrieval augmented generation\" OR RAG OR \"vector search\") AI",
    "AI Workflows & Automation": "AI (workflow OR automation) agents",
    "Computer Use": "(\"computer use\" OR \"browser agent\" OR \"GUI agent\") AI",
    "AI Observability & Evals": "AI (observability OR evals OR \"agent evaluation\")",
    "AI Image Generation": "(\"AI image generation\" OR Midjourney OR \"GPT Image\" OR FLUX OR Ideogram)",
    "AI Video Generation": "(\"AI video generation\" OR Veo OR Sora OR Kling OR Seedance OR Runway OR Wan)",
    "AI Music Generation": "(\"AI music generation\" OR Suno OR Udio OR \"ACE Studio\")",
    "AI Voice & Speech": "(\"AI voice\" OR \"speech synthesis\" OR ElevenLabs OR Whisper)",
    "AI Avatars": "(\"AI avatar\" OR HeyGen OR Synthesia)",
    "AI 3D Generation": "(\"AI 3D generation\" OR Meshy OR Hunyuan3D OR Tripo)",
    "World Models": "(\"world model\" OR \"world models\" OR \"spatial AI\") AI",
    "AI Creative Tools": "(\"generative AI\" OR \"AI creative tools\") (design OR creative OR art)",
    "Android Development": "Android (developer OR SDK OR Jetpack OR Kotlin)",
    "Kotlin & Multiplatform": "(Kotlin OR \"Kotlin Multiplatform\" OR \"Compose Multiplatform\")",
    "iOS & SwiftUI": "(SwiftUI OR \"iOS development\" OR Swift) Apple",
    "Flutter": "Flutter (Dart OR SDK OR developer)",
    "On-Device AI": "(\"on-device AI\" OR \"edge AI\" OR \"ML Kit\" OR \"Gemini Nano\")",
    "JavaScript & TypeScript": "(JavaScript OR TypeScript) developer",
    "React & Next.js": "(React OR Next.js) frontend",
    "Vue & Nuxt": "(Vue.js OR Nuxt) frontend",
    "Web Platform & PWA": "(\"web platform\" OR PWA OR \"progressive web app\") developer",
    "UI/UX & Design Systems": "(\"UI design\" OR \"UX design\" OR \"design system\") developer",
    "Python & Django & FastAPI": "(Python OR Django OR FastAPI) developer",
    "Node.js & Bun": "(Node.js OR \"Bun runtime\") JavaScript",
    "Java & Spring Boot": "(Java OR \"Spring Boot\") developer",
    ".NET & C#": "(.NET OR C# OR dotnet) developer",
    "Databases & PostgreSQL": "(PostgreSQL OR database) developer",
    "API & Software Architecture": "(\"software architecture\" OR \"REST API\" OR GraphQL OR gRPC) developer",
    "Firebase & Supabase": "(Firebase OR Supabase) developer",
    "Cloud & Serverless": "(\"cloud computing\" OR serverless OR Vercel OR \"Google Cloud\" OR AWS) developer",
    "DevOps & CI/CD": "(DevOps OR \"CI/CD\" OR \"GitHub Actions\" OR Kubernetes)",
    "Cybersecurity": "cybersecurity (software OR developer OR vulnerability OR patch)"
};
const DESKTOP_ITEMS = 15;
const MOBILE_ITEMS = 7;
const MOBILE_QUERY = "(max-width: 720px)";
const CACHE_TTL = 10 * 60 * 1000;

function stripHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
}

function truncateText(text, maxLen = 850) {
    if (text.length <= maxLen) return text;
    const cut = text.lastIndexOf(" ", maxLen);
    return text.slice(0, cut > 0 ? cut : maxLen) + "...";
}

function formatDate(dateStr, language = "en") {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return language === "ja" ? "たった今" : "just now";
    if (language === "qya") {
        const months = ["Narvinyë", "Nénimë", "Súlimë", "Víressë", "Lótessë", "Nárië", "Cermië", "Urimë", "Yavannië", "Narquelië", "Hísimë", "Ringarë"];
        if (mins < 60) return `${mins} min. nó`;
        if (hours < 24) return `${hours} lú nó`;
        if (days < 7) return `${days} ré nó`;
        return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    }
    if (mins < 60) return language === "ja" ? `${mins}分前` : `${mins}m ago`;
    if (hours < 24) return language === "ja" ? `${hours}時間前` : `${hours}h ago`;
    if (days < 7) return language === "ja" ? `${days}日前` : `${days}d ago`;
    return d.toLocaleDateString(language === "fr" ? "fr-FR" : language === "ja" ? "ja-JP" : "en-US", { month: "short", day: "numeric", year: "numeric" });
}

function cleanTitle(title) {
    return title.replace(/\s*[-—]\s*.+$/, "").trim();
}

function getTopicColor(topic) {
    const hash = topic.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const colors = ["#3ddc84", "#f3b73b", "#58a6ff", "#ff7b72", "#d2a8ff", "#79c0ff", "#56d364", "#ffa657", "#7ee787", "#a5d6ff"];
    return colors[hash % colors.length];
}

function getSource(it) {
    if (it.author && it.author.trim().length > 3) return it.author.trim();

    let title = it.title || "";
    const lastDash = title.lastIndexOf(" - ");
    if (lastDash > 10) {
        const possible = title.slice(lastDash + 3).trim();
        if (possible.length > 3) return possible;
    }
    return "News Source";
}

function cleanContent(rawHtml, title) {
    let text = stripHtml(rawHtml || "");

    // Убираем повтор заголовка в начале
    const titleClean = cleanTitle(title).toLowerCase();
    if (text.toLowerCase().startsWith(titleClean)) {
        text = text.slice(titleClean.length).trim();
    }

    // Убираем источник из конца
    text = text.replace(/\s*[-—]\s*[A-Za-z0-9\s.,&|]+$/i, "").trim();

    // Убираем лишние пробелы и короткие строки
    text = text.replace(/\s+/g, " ").trim();

    return text.length > 50 ? text : "Read the full article for more details.";
}

function NewsFeed() {
    const { language } = useLanguage();
    const isJapanese = language === "ja";
    const isArabic = language === "ar";
    const [allNews, setItems] = useState([]);
    const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches);
    const items = allNews.slice(0, isMobile ? MOBILE_ITEMS : DESKTOP_ITEMS);
    const [loading, setLoading] = useState(false);
    const [activeTopic, setActiveTopic] = useState("OpenAI");
    const [feedError, setFeedError] = useState(null);
    const [currentIndex, setCurrentIndex] = useState(0);

    const activeGroup = TOPIC_GROUPS.find(group => group.tags.includes(activeTopic)) || TOPIC_GROUPS[0];

    useEffect(() => {
        const media = window.matchMedia(MOBILE_QUERY);
        const sync = () => {
            setIsMobile(media.matches);
            if (media.matches) setCurrentIndex(index => Math.min(index, MOBILE_ITEMS - 1));
        };
        sync();
        media.addEventListener("change", sync);
        return () => media.removeEventListener("change", sync);
    }, []);

    const cache = useRef(new Map());
    const abortRef = useRef(null);

    const getNextTopicIndex = useCallback((current) => {
        const idx = TOPICS.indexOf(current);
        return idx >= 0 && idx < TOPICS.length - 1 ? TOPICS[idx + 1] : TOPICS[0];
    }, []);

    const isCacheValid = (entry) => entry && Date.now() - entry.timestamp < CACHE_TTL;

    const fetchNews = useCallback(async (topic) => {
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        let timedOut = false;
        const timeoutId = window.setTimeout(() => {
            timedOut = true;
            controller.abort();
        }, 12000);

        setLoading(true);
        setFeedError(null);

        const cacheKey = `${language}:${topic}`;
        const cached = cache.current.get(cacheKey);
        if (isCacheValid(cached)) {
            setItems(cached.items);
            setCurrentIndex(0);
            setLoading(false);
            window.clearTimeout(timeoutId);
            return;
        }

        const locale = language === "fr" ? "fr-FR" : language === "ja" ? "ja-JP" : "en-US";
        const url = `/api/news?topic=${encodeURIComponent(TOPIC_QUERIES[topic] || topic)}&locale=${locale}`;

        try {
            const res = await fetch(url, { signal: controller.signal });
            if (abortRef.current !== controller) return;

            if (!res.ok) {
                if (res.status >= 500) {
                    const details = await res.json().catch(() => null);
                    throw new Error(details?.message || `News API returned HTTP ${res.status}`);
                }
                if (res.status === 429) {
                    setFeedError("Rate limit exceeded. Please wait a few minutes.");
                    if (cached?.items?.length) setItems(cached.items);
                    setLoading(false);
                    return;
                }
                throw new Error(`HTTP ${res.status}`);
            }

            const data = await res.json();
            if (abortRef.current !== controller || (controller.signal.aborted && !timedOut)) return;
            if (timedOut) throw new Error("News request timed out");
            if (data.status !== "ok" || !Array.isArray(data.items)) {
                throw new Error(data.message || "Invalid news API response");
            }

            const allItems = (data.items || [])
                .map((it) => ({
                    id: it.guid || it.link,
                    title: cleanTitle(it.title),
                    link: it.link,
                    date: it.pubDate,
                    formattedDate: formatDate(it.pubDate, language),
                    topic,
                    content: truncateText(cleanContent(it.content || it.description || "", it.title)),
                    source: getSource(it),
                }))
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .slice(0, DESKTOP_ITEMS);

            cache.current.set(cacheKey, { items: allItems, timestamp: Date.now() });
            setItems(allItems);
            setCurrentIndex(0);
        } catch (err) {
            if (abortRef.current !== controller) return;
            if (err.name === "AbortError" && !timedOut) return;
            console.error(err);
            setFeedError(timedOut ? "News request timed out. Please try again." : "Failed to load news.");
        } finally {
            window.clearTimeout(timeoutId);
            if (abortRef.current === controller) setLoading(false);
        }
    }, [language]);

    useEffect(() => {
        setCurrentIndex(0);
        setItems([]);
        fetchNews(activeTopic);
        return () => abortRef.current?.abort();
    }, [activeTopic, fetchNews]);

    const goNext = useCallback(() => {
        if (loading) return;
        if (feedError) {
            setFeedError(null);
            setActiveTopic(getNextTopicIndex(activeTopic));
            return;
        }
        if (currentIndex < items.length - 1) {
            setCurrentIndex(i => i + 1);
        } else {
            setActiveTopic(getNextTopicIndex(activeTopic));
        }
    }, [loading, feedError, currentIndex, items.length, activeTopic, getNextTopicIndex]);

    const goPrev = useCallback(() => currentIndex > 0 && setCurrentIndex(i => i - 1), [currentIndex]);

    const [touchStart, setTouchStart] = useState(null);
    const [touchEnd, setTouchEnd] = useState(null);

    const onTouchStart = (e) => setTouchStart(e.targetTouches[0].clientX);
    const onTouchMove = (e) => setTouchEnd(e.targetTouches[0].clientX);
    const onTouchEnd = () => {
        if (!touchStart || !touchEnd) return;
        const diff = touchStart - touchEnd;
        if (diff > 50) goNext();
        else if (diff < -50) goPrev();
        setTouchStart(null);
        setTouchEnd(null);
    };

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "ArrowRight") goNext();
            if (e.key === "ArrowLeft") goPrev();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [goNext, goPrev]);

    const currentItem = items[currentIndex] || null;

    const openArticle = () => currentItem?.link && window.open(currentItem.link, "_blank", "noopener,noreferrer");

    return (
        <section className="section section--alt" id="news">
            <div className="section__inner">
                <span className="eyebrow">$ ls news/ --fresh</span>
                <h2 className="section__title">Developer News Feed</h2>
                <p className="section__sub">Curated headlines from Google News. Swipe or use arrow keys.</p>

                <div className="news__topics-wrap">
                    <div className="news__topics" role="group" aria-label="News categories" style={{ paddingBottom: 14, borderBottom: "1px solid var(--border)", marginBottom: 14 }}>
                        {TOPIC_GROUPS.map(group => (
                            <button
                                key={group.name}
                                type="button"
                                className={`news__topic${activeGroup === group ? " is-active" : ""}`}
                                aria-pressed={activeGroup === group}
                                onClick={() => { if (activeGroup !== group) setActiveTopic(group.tags[0]); }}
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
                                onClick={() => setActiveTopic(t)}
                                style={activeTopic === t ? { borderColor: getTopicColor(t), color: getTopicColor(t) } : {}}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="news__gallery" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
                    <button className="news__arrow news__arrow--prev" onClick={goPrev} disabled={currentIndex === 0}>←</button>

                    <div className="news__stage">
                        {feedError && <div className="news__empty"><p>{feedError}</p></div>}

                        {!feedError && items.length === 0 && !loading && (
                            <div className="news__empty"><p>No articles for "{activeTopic}"</p></div>
                        )}

                        {currentItem && (
                            <article className="news__card" onClick={openArticle}>
                                <div className="news__card-top">
                                    <span className="news__card-tag" style={{ color: getTopicColor(currentItem.topic) }}>
                                        {currentItem.topic}
                                    </span>
                                    <span className="news__card-date">{currentItem.formattedDate}</span>
                                </div>

                                <h3 className="news__card-title" translate="no">{isJapanese ? `「${currentItem.topic}」に関する最新ニュース` : isArabic ? `آخر الأخبار عن ${arabizeVisibleText(currentItem.topic)}` : currentItem.title}</h3>
                                <p className="news__card-excerpt">{isJapanese ? "カードを選択すると、配信元の記事全文を開きます。" : "Click this card to read full article."}</p>

                                <div className="news__card-footer">
                                    <div className="news__divider"></div>
                                    <div className="news__source">
                                        <span className="news__source-label">{isJapanese ? "情報提供元" : "SOURCE"}</span>
                                        <span className="news__source-name" translate="no">{isJapanese ? "外部ニュース配信元" : isArabic ? "مصدر إخباري خارجي" : currentItem.source}</span>
                                    </div>
                                </div>
                            </article>
                        )}

                        {loading && <div className="news__skeleton">{isJapanese ? "ニュースを読み込み中…" : "Loading news..."}</div>}
                    </div>

                    <button className="news__arrow news__arrow--next" onClick={goNext} disabled={loading}>→</button>
                </div>

                {items.length > 0 && (
                    <div className="news__pager">
                        {items.map((_, idx) => (
                            <button
                                key={idx}
                                className={`news__pager-btn ${idx === currentIndex ? "is-active" : ""}`}
                                aria-current={idx === currentIndex ? "page" : undefined}
                                aria-label={`Article ${idx + 1}`}
                                onClick={() => setCurrentIndex(idx)}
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
