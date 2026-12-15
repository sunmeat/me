import {publicKey} from "../server/news/editor/history.js"
import { editorialImage } from "../src/shared/news-images.js";
import { DEFAULT_TOPIC, NEWS_LOCALES, TOPICS } from "../src/shared/news-topics.js";
import { createAggregator } from "../server/news/aggregate.js";
import { cachedNewsLoader } from "../server/news/collection.js";
import { enrich, mayEnrich } from "../server/news/metadata.js";
import { creditedProviders } from "../server/news/provider-registry.js";
import { firestoreStore } from "../server/news/store.js";
import { getTopic } from "../server/news/topics.js";

const store = firestoreStore();
export function siteLoader(saved, refresh) {
    const load = async (topic, options) => {
        const cache = await saved(topic, options).catch(() => null);
        if (cache?.items?.length && !cache.stale && !options.refresh) return cache;
        const fresh = await refresh(topic, { ...options, refresh: true, allowCredits: false })
            .catch(() => null);
        if (fresh?.items?.length) return fresh;
        return cache?.items?.length ? cache : fresh || cache || { unavailable: true };
    };
    load.lookup = async (topic, id) => await saved.lookup(topic, id).catch(() => null)
        || refresh.lookup(topic, id);
    return load;
}
const getNews = siteLoader(cachedNewsLoader(store), createAggregator({ store }));
let nextCopyRead=0, published
function publishedCopies(){
    if(!store||!process.env.AI_NEWS_VERIFIED_MODEL)return null
    if(Date.now()>=nextCopyRead){
        nextCopyRead=Date.now()+30000
        published=store.read(publicKey).then(r=>r.value).catch(()=>null)
    }
    return published
}
const allowed = new Set(TOPICS);
const ipWindows = new Map();
const accepted = new Set(["locale", "topic", "refresh", "article", "prefetch", "v"]);
let loggedRuntime = false;

function limited(ip, now) {
    const existing = ipWindows.get(ip);
    if (existing?.until > now) return ++existing.count > 35;
    if (ipWindows.size >= 1024) {
        for (const [key, value] of ipWindows) if (value.until <= now) ipWindows.delete(key);
        if (ipWindows.size >= 1024) ipWindows.delete(ipWindows.keys().next().value);
    }
    ipWindows.set(ip, { count: 1, until: now + 60000 });
    return false;
}

export function createNewsHandler({ load = getNews, loadMetadata = enrich } = {}) {
    return async function handler(req, res) {
        res.setHeader("Cache-Control", "no-store");
        if (req.method !== "GET") {
            res.setHeader("Allow", "GET");
            return res.status(405).json({ status: "error" });
        }
        const { topic = DEFAULT_TOPIC, locale = "en-US", refresh, article, prefetch, v } = req.query || {};
        if (!allowed.has(topic) || typeof locale !== "string" || !Object.hasOwn(NEWS_LOCALES, locale) ||
            Object.keys(req.query || {}).some(key => !accepted.has(key)) ||
            (refresh !== undefined && refresh !== "1") || (v !== undefined && !["3", "4", "5", "6"].includes(v)) ||
            (prefetch !== undefined && (prefetch !== "1" || Boolean(article))) ||
            (article !== undefined && (typeof article !== "string" || !/^[a-f0-9]{32}$/.test(article) || refresh))) {
            return res.status(400).json({ status: "error" });
        }
        const ip = req.headers?.["x-vercel-forwarded-for"] || req.socket?.remoteAddress || "local";
        if (limited(ip, Date.now())) {
            res.setHeader("Retry-After", "60");
            return res.status(429).json({ status: "error" });
        }
        const controller = new AbortController();
        const close = () => { if (!res.writableEnded) controller.abort(); };
        res.once?.("close", close);
        try {
            const spec = getTopic(topic, locale);
            if (!loggedRuntime && process.env.VERCEL_ENV === "production") {
                loggedRuntime = true;
                console.info("news-runtime", JSON.stringify({
                    configuredProviderCount: creditedProviders.filter(provider => Boolean(process.env[provider.env])).length,
                    sharedCacheConfigured: Boolean(store),
                    zeroCost: process.env.NEWS_ZERO_COST_MODE !== "false",
                }));
            }
            if (article) {
                const cached = await load.lookup(spec, article);
                const metadata = mayEnrich(cached) && !controller.signal.aborted
                    ? await loadMetadata(cached, store || undefined) : {};
                res.setHeader("Vercel-CDN-Cache-Control", "public, s-maxage=900");
                return res.status(200).json({ status: "ok", metadata });
            }
            const entry = await load(spec, { refresh: refresh === "1", signal: controller.signal, allowCredits: prefetch !== "1", prefetch: prefetch === "1" });
            if (controller.signal.aborted) return;
            if (entry.pending || entry.unavailable) {
                res.setHeader("Retry-After", entry.pending ? "3" : "60");
                return res.status(503).json({ status: "unavailable", contentState: entry.pending ? "loading" : entry.quota ? "quota" : "source_unavailable", items: [] });
            }
            if (!refresh && (entry.items.length || !prefetch)) {
                const maxAge = Math.max(0, Math.min(300, Math.floor((entry.expiresAt - Date.now()) / 1000)));
                res.setHeader("Vercel-CDN-Cache-Control", entry.stale ? "public, s-maxage=15"
                    : `public, s-maxage=${maxAge}, stale-while-revalidate=30, stale-if-error=86400`);
            }
            const copies=load===getNews&&locale==="en-US"?await publishedCopies():null
            return res.status(200).json({
                status: "ok", contentState: entry.stale ? "saved" : entry.items.length ? "ready" : "empty", expiresAt: entry.expiresAt, stale: Boolean(entry.stale), savedAt: entry.savedAt,
                items: entry.items.map(item => {
                    const copy=copies?.[item.id]
                    return { ...item,...(copy?.expires>Date.now()?{title:copy.title,excerpt:copy.excerpt,description:copy.excerpt,editorialInsight:copy.insight,editorialCategory:copy.category}:{}),imageUrl: editorialImage(item.imageUrl) }
                }),
                enrichId: entry.items[0] && mayEnrich(entry.items[0]) ? entry.items[0].id : null,
            });
        } catch {
            if (!controller.signal.aborted) return res.status(503).json({ status: "unavailable", items: [] });
        } finally {
            res.removeListener?.("close", close);
        }
    };
}

export default createNewsHandler();
