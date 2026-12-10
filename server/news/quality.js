import { plainText } from "./rss.js";

const version = /^(?:v(?:ersion)?\s*)?\d+(?:\.\d+){1,4}(?:[-+][\w.-]+)?$/i;
const noise = /(?:^click here|^read more|^view (?:full )?changelog|^no release notes|^full changelog|^subscribe|^sign in|^loading\b|^advertisement|^all rights reserved)/i;
const boilerplate = /\b(?:full changelog|all rights reserved|sign in to continue|click here to read more|this article originally appeared)\b/gi;
export function cleanNewsText(value) {
    return String(value || "")
        .replace(/<\s*\/(?:p|li|blockquote|div)\s*>|<br\s*\/?>/gi, "\n")
        .replace(/!?\[([^\]]*)\]\([^\n)]*\)/g, "$1")
        .replace(/^\s{0,3}#{1,6}\s+/gm, "")
        .replace(/(?:^|\n)\s*(?:[-*+]|\d+[.)])\s+/g, "\n• ")
        .replace(/\*\*([^*\n]+)\*\*|__([^_\n]+)__/g, (_, a, b) => a || b)
        .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,;:!?)]|$)/g, "$1$2")
        .replace(/`+([^`]+)`+/g, "$1")
        .replace(/\s+\*\s+(?=\w)/g, " • ")
        .split(/\n+/).map(line => plainText(line)).filter(Boolean).join("\n");
}
const compact = text => cleanNewsText(text).replace(boilerplate, "").trim();
export function isGitHubReleaseUrl(value) {
    try {
        const url = new URL(value);
        return /^(?:www\.)?github\.com$/i.test(url.hostname) && /^\/[^/]+\/[^/]+\/releases(?:[/.]|$)/i.test(url.pathname)
            || url.hostname === "api.github.com" && /^\/repos\/[^/]+\/[^/]+\/releases(?:\/|$)/i.test(url.pathname);
    } catch { return false; }
}
export function isGitHubRelease(article) {
    return article?.providerId === "github" || /github releases|sdk releases|claude code releases/i.test(article?.provider || "")
        || isGitHubReleaseUrl(article?.originalUrl) || isGitHubReleaseUrl(article?.canonicalUrl);
}
// Repository pages and community threads are primary evidence, not editorial articles.
export function isDiscussionUrl(value) {
    try {
        const url = new URL(value);
        const host = url.hostname.toLowerCase().replace(/^www\./, "");
        const path = decodeURIComponent(url.pathname);
        return ["github.com", "api.github.com", "gist.github.com", "raw.githubusercontent.com", "news.ycombinator.com", "hn.algolia.com"].includes(host)
            || /(?:^|\.)reddit\.com$/.test(host) && /\/(?:comments|r\/[^/]+\/s)\//i.test(path)
            || /(?:^|\.)(?:stackoverflow\.com|stackexchange\.com|superuser\.com|serverfault\.com)$/.test(host) && /^\/questions(?:\/|$)/i.test(path);
    } catch { return false; }
}
const communityTitle = /^(?:(?:show|ask|tell|launch|who is hiring|who wants to be hired)\s+HN\s*[:—–-]|(?:discussion|question|help wanted|feedback wanted|request for feedback|looking for feedback|seeking advice)\s*[:—–-]|\[(?:question|discussion|help|feedback|showcase)\])/i;
const personalOpening = /^(?:hi|hey|hello)(?:\s+(?:everyone|folks|all|guys|HN|there))?[!.,:]?\s+(?:i(?:['’]m|\s+am|\s+have|\s+was|\s+want|\s+recently|\s+built|\s+made|\s+started|\s+tried)|we(?:['’]re|\s+are|\s+have))/i;
const solicitation = /\b(?:let me know what you(?:r)? think|what do you (?:all )?think|any (?:feedback|suggestions|advice)|looking for feedback|would love (?:your|some) feedback|can anyone help|has anyone (?:tried|used)|thanks in advance)\b/i;
const technicalLabel = /(?:^|[\s•*])(?:\*{0,2})(?:api|client|internal|deps|dependencies|chore|fix|refactor|test|build|ci|docs|types|bug fixes|miscellaneous)(?:\*{0,2}):(?:\*{0,2})(?=\s|$)/gi;
const mechanicalTitle = /^(?:[\w@./+-]+(?:\s+[\w@./+-]+){0,4}\s+)?(?:release\s+|version\s+|v\s*)?\d+(?:\.\d+){1,4}(?:[-+][\w.-]+)?(?:\s+(?:release|changelog|release notes))?$/i;
const maintenance = /\b(?:bump(?:s|ed)? dependencies|dependency updates?|automated release|maintenance release|routine patch|minor bug fixes|typo fixes|update lockfile|changelog only)\b/i;
export function editorialIssue(article) {
    const title = String(article?.title || "").trim();
    const body = String(article?.excerpt || article?.description || "");
    if (isGitHubRelease(article)) return "github_release";
    if (article?.providerId === "hacker-news" || /^(?:hacker news|github\.com|gist\.github\.com)$/i.test(article?.source || "") || isDiscussionUrl(article?.originalUrl) || isDiscussionUrl(article?.canonicalUrl)) return "community_source";
    if (communityTitle.test(title) || personalOpening.test(body.trim()) && solicitation.test(body)) return "community_post";
    if (mechanicalTitle.test(title)) return "version_only";
    if (maintenance.test(title)) return "maintenance";
    if ((body.match(technicalLabel) || []).length >= 2) return "raw_changelog";
    if (/\b(?:sponsored post|paid partnership|you won't believe|top \d+ (?:prompts|tools|ways)|best \d+ (?:prompts|tools)|giveaway)\b/i.test(title)) return "clickbait";
    return "";
}
export function editorialImpact(article) {
    const title = String(article?.title || "");
    if (/\b(?:frontier|flagship|new (?:ai |language |reasoning )?model|open[- ]weight|general availability|major release|critical vulnerability|security advisory|acquisition|acquires|funding|raises)\b/i.test(title)) return 30;
    if (/\b(?:launch\w*|introduc\w*|unveil\w*|announc\w*|releas\w*|benchmark\w*|research|study|new feature|new tool|deprecat\w*)\b/i.test(title)) return 18;
    if (/\b(?:fix(?:es|ed)?|patch(?:es|ed)?|maintenance|changelog|dependency|telemetry)\b/i.test(title)) return -20;
    return 0;
}
const comparable = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function useful(text) {
    const sentences = text.split(/[.!?。！？]\s*|\n+/u).filter(sentence => sentence.trim().length >= 32);
    return text.length >= 220 || sentences.length >= 2;
}

export function editorialExcerpt(title, value, { official = false } = {}) {
    const cleanTitle = compact(title);
    const raw = String(value || "");
    if (editorialIssue({ title: cleanTitle, excerpt: raw }) || cleanTitle.length < 9 || version.test(cleanTitle) || noise.test(cleanTitle) ||
        /(?:https?:\/\/[^\s]+\s*){3,}/i.test(raw)) return "";
    const headline = comparable(cleanTitle);
    const paragraphs = raw.replace(/<\/(?:p|blockquote)>/gi, "$&\n\n").split(/\n\s*\n/).map(compact)
        .filter(part => part.length >= 32 && !noise.test(part) && !version.test(part) && comparable(part) !== headline);
    const text = paragraphs.slice(0, 2).join("\n\n");
    const letters = text.match(/\p{L}/gu)?.length || 0;
    if (letters < text.length * 0.35 || !(useful(text) ||
        (official && (text.length >= 85 || /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text) && text.length >= 55)))) return "";
    if (text.length <= 560) return text;
    const end = text.lastIndexOf(" ", 556);
    return text.slice(0, end >= 450 ? end : 556) + "…";
}

export function articleQuality(article) {
    if (editorialIssue(article) || !article?.source || !article?.originalUrl || !Number.isFinite(Date.parse(article.publishedAt))) return false;
    const official = article.official === true || article.providerId === "official-rss";
    return Boolean(editorialExcerpt(article.title, article.excerpt || article.description, { official }));
}
