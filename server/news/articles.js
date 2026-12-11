import { createHash } from "node:crypto";
import { editorialImage } from "../../src/shared/news-images.js";
import { plainText } from "./rss.js";
import { editorialExcerpt, editorialImpact, editorialIssue, sourceTier } from "./quality.js";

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

const termPatterns = new Map();
function contains(text, phrase, japanese) {
    const key = japanese ? `ja:${phrase}` : phrase;
    const saved = termPatterns.get(key);
    if (saved) return saved.test(text);
    const word = normalized(phrase);
    if (!word) return false;
    // Treat dotted/hyphenated product variants as normalized words. Latin terms in Japanese can touch kana.
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const edge = japanese ? "[a-z0-9+#]" : "[\\p{L}\\p{N}+#]";
    const pattern = new RegExp(`(?<!${edge})${escaped}s?(?!${edge})`, "u");
    termPatterns.set(key, pattern);
    return pattern.test(text);
}

function scoreFor(topic, title, description, official) {
    if (incidental.test(title)) return 0;
    const headline = normalized(title);
    const body = normalized(`${title} ${description}`);
    const has = (text, term) => contains(text, term, topic.language === "ja");
    if (topic.exclude?.some(word => has(headline, word))) return 0;
    const ambiguous = new Set((topic.ambiguous || []).map(normalized));
    const context = official || topic.contextTerms?.some(term => has(body, term));
    const matches = text => topic.aliases.some(term => has(text, term) &&
        (!ambiguous.has(normalized(term)) || context));
    if (matches(headline)) return official ? 76 : 62;
    if (matches(body)) return official ? 61 : 47;
    return official ? 58 : 0;
}

export function normalizeArticle(raw, topic, provider, now) {
    const title = plainText(raw.title).slice(0, 300);
    const relevanceScore = scoreFor(topic, title, plainText(raw.description).slice(0, 650),
        provider.trustedTopic);
    if (relevanceScore < 23) return null;
    const originalUrl = publicUrl(raw.link, raw.base);
    const canonicalUrl = canonicalize(raw.canonical || originalUrl, raw.base);
    const published = dateOf(raw.publishedAt, now);
    const age = Math.max(0, now - published);
    if (!title || !originalUrl || !canonicalUrl || !Number.isFinite(published) || published > now + 3600000 || age >= (topic.maxAgeDays || 31) * day) return null;
    if (editorialIssue({ title, excerpt: raw.description, source: raw.source, providerId: provider.id, provider: provider.label, originalUrl, canonicalUrl })) return null;
    const official = Boolean(provider.official);
    const description = editorialExcerpt(title, raw.description, { official, trusted: sourceTier({ originalUrl }) > 0 });
    const source = plainText(raw.source).slice(0, 90) || new URL(originalUrl).hostname.replace(/^www\./, "");
    return {
        id: createHash("sha256").update(canonicalUrl).digest("hex").slice(0, 32),
        title, description, excerpt: description, official,
        imageUrl: editorialImage(raw.image, raw.base), imageKind: raw.imageKind || "provider", originalUrl, canonicalUrl,
        source, providerId: provider.id, provider: provider.label, author: plainText(raw.author).slice(0, 100),
        publishedAt: new Date(published).toISOString(), fetchedAt: new Date(now).toISOString(),
        language: provider.language || topic.language, category: topic.category, tags: [topic.name], relevanceScore,
    };
}

function words(title) {
    return new Set(normalized(title).split(/\s+/).filter(word => word.length > 2));
}

const versionedModel = /\b(?:gemini|claude|gpt|llama|grok|qwen|deepseek|mistral)(?:[ -][a-z]+){0,3}[ -]v?\d+(?:[.-]\d+)*\b/gi;
const modelLaunch = /\b(?:launch\w*|releas\w*|introduc\w*|unveil\w*|debut\w*)\b/i;
export function releasedModels(article) {
    if (article.modelVersions) return article.modelVersions;
    const title = String(article.title || "").toLowerCase();
    const text = `${title} ${article.excerpt || ""}`.toLowerCase();
    if (!modelLaunch.test(text)) return [];
    return (title.match(versionedModel) || text.match(versionedModel) || [])
        .map(model => model.replaceAll("-", " ").replace(/\s+v(?=\d)/, " "))
        .filter(model => title.includes(model.split(" ")[0]));
}

export function sameStory(left, right) {
    if (left.canonicalUrl === right.canonicalUrl) return true;
    const distance = Math.abs(Date.parse(left.publishedAt) - Date.parse(right.publishedAt));
    if (!(distance <= 3 * day)) return false;
    if (normalized(left.title) === normalized(right.title)) return true;
    if (distance < day && left.source !== right.source) {
        const models = releasedModels(left);
        if (models.length && releasedModels(right).some(model => models.includes(model))) return true;
    }
    const a = words(left.title);
    const b = words(right.title);
    const common = [...a].filter(word => b.has(word)).length;
    return common >= 4 && common / (a.size + b.size - common) >= (left.source === right.source ? 0.68 : 0.76);
}

export function deduplicate(articles, now = Date.now()) {
    const results = [];
    const merit = article => (article.relevanceScore || 0) + editorialImpact(article) * 1.5 + sourceTier(article) * 8;
    const ranked = [...articles].sort((left, right) => merit(right) - merit(left)
        || Date.parse(right.publishedAt) - Date.parse(left.publishedAt));
    for (const article of ranked) if (!results.some(other => sameStory(article, other))) results.push(article);
    const bucket = article => {
        const age = now - Date.parse(article.publishedAt);
        return age <= day ? 0 : age <= 7 * day ? 1 : age <= 30 * day ? 2 : 3;
    };
    return results.sort((left, right) => bucket(left) - bucket(right) || merit(right) - merit(left)
        || Date.parse(right.publishedAt) - Date.parse(left.publishedAt));
}
