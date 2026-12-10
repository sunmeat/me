import { createHash } from "node:crypto";
import { editorialImage } from "../../src/shared/news-images.js";
import { plainText } from "./rss.js";

const day = 86400000;
const incidental = /\b(?:match highlights|player transfer|box office|celebrity gossip|election polling|campaign rally|sports scores)\b/i;
const tracking = /^(?:utm_.+|fbclid|gclid|mc_cid|mc_eid|igshid|ref|spm)$/i;
const normalized = value => value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}+#./]+/gu, " ").trim();

export function publicUrl(value, base) {
    if (typeof value !== "string" || !value || value.length > 2300) return "";
    try {
        const url = new URL(value, base);
        if (url.protocol !== "https:" || url.username || url.password || url.port ||
            !url.hostname.includes(".") || /^(?:\d+\.){3}\d+$/.test(url.hostname) ||
            /\.(?:local|test|localhost|internal|invalid)$/i.test(url.hostname)) return "";
        return url.toString();
    } catch {
        return "";
    }
}

export function canonicalize(value, base) {
    const validated = publicUrl(value, base);
    if (!validated) return "";
    const url = new URL(validated);
    url.hash = "";
    if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/+$/, "");
    for (const key of [...url.searchParams.keys()]) if (tracking.test(key)) url.searchParams.delete(key);
    url.searchParams.sort();
    return url.toString();
}

function dateOf(value, now) {
    if (typeof value !== "string") return NaN;
    const relative = value.match(/^(\d+) (minute|hour|day|week)s? ago$/i);
    const unit = { minute: 60000, hour: 3600000, day, week: 7 * day };
    return relative ? now - Number(relative[1]) * unit[relative[2].toLowerCase()] : Date.parse(value);
}

function scoreFor(topic, title, description, official, age) {
    if (incidental.test(title)) return 0;
    const headline = ` ${normalized(title)} `;
    const body = ` ${normalized(`${title} ${description}`)} `;
    const keywords = topic.aliases.map(normalized).filter(Boolean);
    const japaneseMatch = text => topic.language === "ja" && keywords.some(keyword => {
        const index = text.indexOf(keyword);
        return index >= 0 && !/[a-z0-9]/i.test(text[index - 1] || "") &&
            !/[a-z0-9]/i.test(text[index + keyword.length] || "");
    });
    const match = japaneseMatch(headline) || keywords.some(keyword => headline.includes(` ${keyword} `) || new RegExp(
        ` ${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s `, "u",
    ).test(headline));
    const partial = japaneseMatch(body) || keywords.some(keyword => body.includes(` ${keyword} `));
    if (!match && !partial && !official) return 0;
    return Math.round((official ? 40 : 0) + (match ? 35 : partial ? 18 : 0) + (1 - age / (31 * day)) * 25);
}

export function normalizeArticle(raw, topic, provider, now) {
    const title = plainText(raw.title).slice(0, 300);
    const originalUrl = publicUrl(raw.link, raw.base);
    const canonicalUrl = canonicalize(raw.canonical || originalUrl, raw.base);
    const published = dateOf(raw.publishedAt, now);
    const age = Math.max(0, now - published);
    if (!title || !originalUrl || !canonicalUrl || !Number.isFinite(published) || published > now + 3600000 || age >= 31 * day) return null;
    const description = plainText(raw.description).slice(0, 420);
    const official = provider.official && (provider.id === "github" || topic.category === "Companies");
    const relevanceScore = scoreFor(topic, title, description, official, age);
    if (relevanceScore < 23) return null;
    const source = plainText(raw.source).slice(0, 90) || new URL(originalUrl).hostname.replace(/^www\./, "");
    return {
        id: createHash("sha256").update(canonicalUrl).digest("hex").slice(0, 32),
        title, description, excerpt: description && description.toLowerCase() !== title.toLowerCase() ? description : "",
        imageUrl: editorialImage(raw.image, raw.base), imageKind: raw.imageKind || "provider", originalUrl, canonicalUrl,
        source, providerId: provider.id, provider: provider.label, author: plainText(raw.author).slice(0, 100),
        publishedAt: new Date(published).toISOString(), fetchedAt: new Date(now).toISOString(),
        language: topic.language, category: topic.category, tags: [topic.name], relevanceScore,
    };
}

function words(title) {
    return new Set(normalized(title).split(/\s+/).filter(word => word.length > 2));
}

export function sameStory(left, right) {
    if (left.canonicalUrl === right.canonicalUrl) return true;
    const sameDate = Math.abs(Date.parse(left.publishedAt) - Date.parse(right.publishedAt)) <= 3 * day;
    if (!sameDate) return false;
    if (normalized(left.title) === normalized(right.title)) return true;
    const a = words(left.title);
    const b = words(right.title);
    const common = [...a].filter(word => b.has(word)).length;
    return common >= 4 && common / (a.size + b.size - common) >= (left.source === right.source ? 0.68 : 0.76);
}

export function deduplicate(articles) {
    const results = [];
    const ranked = [...articles].sort((left, right) => right.relevanceScore - left.relevanceScore
        || Date.parse(right.publishedAt) - Date.parse(left.publishedAt));
    for (const article of ranked) if (!results.some(other => sameStory(article, other))) results.push(article);
    return results;
}
