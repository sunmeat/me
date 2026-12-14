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
        ...(Number.isFinite(Date.parse(raw.eventAt)) && Date.parse(raw.eventAt) <= now && { eventAt: raw.eventAt }),
        publishedAt: new Date(published).toISOString(), fetchedAt: new Date(now).toISOString(),
        language: provider.language || topic.language, category: topic.category, tags: [topic.name], relevanceScore,
    };
}

function words(title) {
    return new Set(normalized(title).split(/\s+/).filter(word => word.length > 2));
}

const versionedModel = /\b(?:gemini|claude|gpt|llama|grok|qwen|deepseek|mistral)(?:[ -][a-z]+){0,3}[ -]v?\d+(?:[.-]\d+)*\b/gi;
const modelText = text => String(text || "").toLowerCase().replace(/[‐‑‒–—−]/g, "-");
const modelLaunch = /\b(?:launch\w*|releas\w*|introduc\w*|unveil\w*|debut\w*)\b/i;
export function releasedModels(article) {
    if (article.modelVersions?.length) return article.modelVersions;
    const title = modelText(article.title);
    const text = modelText(`${title} ${article.excerpt || ""}`);
    if (!modelLaunch.test(text)) return [];
    return (title.match(versionedModel) || text.match(versionedModel) || [])
        .map(model => model.replaceAll("-", " ").replace(/\s+v(?=\d)/, " "))
        .filter(model => title.includes(model.split(" ")[0]));
}

export function distinctChanges(left, right) {
    const change = title => [
        /\b(?:price|pricing|subscription|tariff|rates?|cheaper|fees?)s?\b/i,
        /\b(?:general availability|public access|available to all|opens access)\b/i,
        /\b(?:private beta|closed preview|early access)\b/i,
        /\b(?:lawsuit|sues?|court)\b/i,
        /\b(?:outage|down|restored)\b/i,
    ].findIndex(pattern => pattern.test(title));
    const a = change(left.title), b = change(right.title);
    if (a !== b && [left, right].some(item => /\b(?:cuts?|reduces?|raises?|doubles?|changes?) (?:the |its )?(?:price|cost|subscription)|general availability|closed preview|opens access|public access|available to all\b/i.test(item.title))) return true;
    const versions = item => (modelText(item.title).match(versionedModel) || []).map(v => v.replaceAll("-", " "));
    const x = versions(left), y = versions(right);
    return (a !== b && (a >= 0 && b >= 0 || ![left, right].every(i => releasedModels(i).length))) ||
        (x.length && y.length && !x.some(v => y.includes(v)));
}

// Internal models often have only a number. Require both the same organization
// and the same type of development before grouping differently worded coverage.
function riskAssessment(title) {
    if (!/\b(?:risk|risks|safety|warning threshold)\b/i.test(title)) return "";
    const company = title.match(/\b(?:Anthropic|OpenAI|DeepMind|Google|Meta|Microsoft|xAI|Mistral|DeepSeek|Alibaba)\b/i);
    const model = modelText(title).match(/\bmodel[ -]v?(\d+(?:\.\d+)*)\b/);
    return company && model ? company[0].toLowerCase() + "/" + model[1] : "";
}

export function sameStory(left, right) {
    if (left.canonicalUrl && left.canonicalUrl === right.canonicalUrl) return true;
    const distance = Math.abs(Date.parse(left.publishedAt) - Date.parse(right.publishedAt));
    if (!(distance <= 3 * day)) return false;
    if (normalized(left.title) === normalized(right.title)) return true;
    if (distinctChanges(left, right)) return false;
    const assessment = riskAssessment(left.title);
    if (assessment && distance < 2 * day && assessment === riskAssessment(right.title)) return true;
    const models = releasedModels(left);
    if (models.length && releasedModels(right).some(model => models.includes(model))) return true;
    const launches = [left, right].every(item => modelLaunch.test(item.title));
    if (launches) {
        const products = item => modelText(item.title).match(/\b[a-z]{3,}[ -]v?\d+(?:\.\d+)+\b/g)?.map(name => name.replace("-", " ")) || [];
        if (products(left).some(name => products(right).includes(name))) return true;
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
    for (const article of ranked) {
        const duplicate = results.findIndex(other => sameStory(article, other));
        if (duplicate === -1) results.push(article);
        else if (article.canonicalUrl && article.canonicalUrl === results[duplicate].canonicalUrl &&
            !results[duplicate].imageUrl && editorialImage(article.imageUrl)) {
            results[duplicate] = { ...results[duplicate], imageUrl: article.imageUrl, imageKind: article.imageKind };
        }
    }
    const bucket = article => {
        const age = now - Date.parse(article.publishedAt);
        return age <= day ? 0 : age <= 7 * day ? 1 : age <= 30 * day ? 2 : 3;
    };
    return results.sort((left, right) => bucket(left) - bucket(right) || merit(right) - merit(left)
        || Date.parse(right.publishedAt) - Date.parse(left.publishedAt));
}
