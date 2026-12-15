import { reviewedFeeds } from "./reviewed-feeds.js";
import { plainText } from "./rss.js";

const reviewed = new Set(["businessinsider.com", "koreatimes.co.kr", "macrumors.com", "thehackernews.com",
    ...reviewedFeeds.map(([, url]) => new URL(url).hostname.replace(/^(?:www|feeds?)\./, ""))]);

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
const compact = text => cleanNewsText(text).replace(boilerplate, "")
    .replace(/(?:^|\s)The post .{1,600} appeared first on .+$/i, "").replace(/^TL;DR\s*[:—-]?\s*/i, "").trim();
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
const blockedDomains = /(?:^|\.)(?:dev\.to|forem\.com|reddit\.com|redd\.it|stackoverflow\.com|stackexchange\.com|superuser\.com|serverfault\.com|quora\.com|producthunt\.com|medium\.com|hashnode\.com|hashnode\.dev|linkedin\.com|facebook\.com|twitter\.com|x\.com|tiktok\.com|youtube\.com|youtu\.be|discord\.com|discord\.gg|t\.me)$/i;
const nonArticlePath = /\/(?:changelogs?|release[-_]?notes|docs|documentation|careers|jobs|vacancies|webinars?|courses|tutorials|coupons?|affiliate|sponsored|promoted|deals|login|signup)(?:\/|$)/i;
const editorialMedia = /(?:^|\.)(?:reuters\.com|apnews\.com|techcrunch\.com|theverge\.com|arstechnica\.com|wired\.com|venturebeat\.com|theregister\.com|spectrum\.ieee\.org|zdnet\.com|technologyreview\.com|theguardian\.com|bbc\.com|bbc\.co\.uk|ft\.com|bloomberg\.com|wsj\.com|cnbc\.com|theinformation\.com|axios\.com|engadget\.com|tomshardware\.com|computerworld\.com|infoworld\.com|techradar\.com|siliconangle\.com|sdtimes\.com|infoq\.com|techxplore\.com|nature\.com|science\.org|quantamagazine\.org|thenewstack\.io|bleepingcomputer\.com|scmp\.com|geekwire\.com|visualstudiomagazine\.com|the-decoder\.com|xda-developers\.com|technode\.com|variety\.com|androidpolice\.com|9to5google\.com|sifted\.eu|fortune\.com|time\.com|lemonde\.fr|lesechos\.fr|numerama\.com|01net\.com|itmedia\.co\.jp|impress\.co\.jp|nikkei\.com)$/i;
const primaryDomains = /(?:^|\.)(?:openai\.com|anthropic\.com|google\.com|aws\.amazon\.com|ibm\.com|berkeley\.edu|flutter\.dev|nextjs\.org|nuxt\.com|bun\.sh|microsoft\.com|nvidia\.com|huggingface\.co|mistral\.ai|deepseek\.com|meta\.com|about\.fb\.com|engineering\.fb\.com|x\.ai|qwenlm\.github\.io|qwen\.ai|alibabacloud\.com|perplexity\.ai|cohere\.com|ai21\.com|allenai\.org|arxiv\.org|acm\.org|ieee\.org|github\.blog|vercel\.com|cloudflare\.com|supabase\.com|jetbrains\.com|apple\.com|python\.org|djangoproject\.com|nodejs\.org|react\.dev|vuejs\.org|webkit\.org|reactnative\.dev|postgresql\.org|spring\.io|kubernetes\.io|spacex\.com|nasa\.gov|ollama\.com|cursor\.com|windsurf\.com|lovable\.dev|replit\.com|runwayml\.com|suno\.com|udio\.com|elevenlabs\.io|adobe\.com|stability\.ai|luma\.ai|fal\.ai|together\.ai|groq\.com|cerebras\.ai|fireworks\.ai|amd\.com|intel\.com|pytorch\.org|tensorflow\.org|deepmind\.google|blog\.google|ai\.google\.dev)$/i;
export function sourceTier(article) {
    try {
        const host = new URL(article?.originalUrl || article?.canonicalUrl).hostname;

        if (primaryDomains.test(host) && !/^(?:news|groups|sites)\.google\.com$/i.test(host)) return 2;
        return editorialMedia.test(host) || reviewed.has(host.replace(/^www\./, "")) ? 1 : 0;
    } catch { return 0; }
}
function lowValueUrl(value) {
    try {
        const url = new URL(value);
        return blockedDomains.test(url.hostname) || /^docs\./i.test(url.hostname) || nonArticlePath.test(decodeURIComponent(url.pathname))
            || /^(?:groups|sites)\.google\.com$/i.test(url.hostname) || url.hostname === "sunmeat.dev" || url.hostname.endsWith(".sunmeat.dev");
    } catch { return false; }
}
/** @type {[string,RegExp][]} */
const lowValueHeadline = [
    ["market_wrap", /\b(?:wall st(?:reet)?|stock markets?|stocks? (?:rise|fall|drop|rally|jump|crash|sell|slip|close|rebound)|shares? (?:drop|jump|slide|fall)|dow jones|nasdaq|s&p 500|market wrap|person of the year)\b/i],
    ["roundup", /\b(?:week[’']s \d+|funding rounds|daily briefing|news roundup|weekly review|week in ai|what .+ need to know|predictions? for|predicts:|top stories|year in review|today in tech|this week in)\b/i],
    ["speculation", /\b(?:may|might|could) (?:launch|debut|introduce|become|release|get|bring|come|arrive|soon|replace|be)\b|\?$/i],
    ["promotion", /\b(?:sponsored|poised to|accelerate global strategy|partner content|press release|save \d+%|gift guide|flash sale|discount code|deals? of the day)\b/i],
    ["tutorial", /^(?:how to\b|a (?:beginner['’]s |step[- ]by[- ]step |complete |comprehensive )?guide to\b|beginner['’]s guide\b|tutorial\b|learn (?:how to|to)\b|getting started with\b|building (?:a|an|your)\b|introducing my\b|my (?:first|new|journey|experience|experiment)\b)|\b(?:step[- ]by[- ]step tutorial|tutorial for beginners|cheat sheet)\b/i],
    ["seo_listicle", /^(?:the )?(?:top|best)\s+(?:\d+\s+)?(?:free\s+)?(?:ai |chatgpt |claude |coding )?(?:tools|apps|prompts|alternatives|websites|courses|extensions)\b|^\d+\s+(?:best|ways|tips|tricks|prompts|tools)\b|\b(?:ultimate guide|everything you need to know|you need to try|you should be using|must-have tools)\b/i],
    ["promotion", /\b(?:affiliate links?|sponsored (?:content|article)|advertorial|promo code|coupon code|limited[- ]time offer|black friday deals|cyber monday deals|buy now|sign up today)\b/i],
    ["rumor", /\b(?:rumou?rs?|unconfirmed|alleged leak|leaked screenshots?|reportedly leaked|speculat(?:ion|ive)|what if)\b/i],
    ["recruitment", /\b(?:we['’]re hiring|now hiring|job openings?|job vacancies|career opportunities|call for speakers|register (?:now|today|for our)|join (?:our|us for a) webinar|free webinar|meetup invitation)\b/i],
    ["minor_update", /\b(?:bugfix release|minor (?:update|release|fixes)|patch release|fix(?:es|ed)? (?:a |the )?(?:typo|telemetry bug|logging bug)|dependency (?:bump|changes)|maintenance (?:update|release)|release notes only)\b/i],
];
const technicalLabel = /(?:^|[\s•*])(?:\*{0,2})(?:api|client|internal|deps|dependencies|chore|fix|refactor|test|build|ci|docs|types|bug fixes|miscellaneous)(?:\*{0,2}):(?:\*{0,2})(?=\s|$)/gi;
const mechanicalTitle = /^(?:[\w@./+-]+(?:\s+[\w@./+-]+){0,4}\s+)?(?:release\s+|version\s+|v\s*)?\d+(?:\.\d+){1,4}(?:[-+][\w.-]+)?(?:\s+(?:release|changelog|release notes))?$/i;
const maintenance = /\b(?:bump(?:s|ed)? dependencies|dependency updates?|automated release|maintenance release|routine patch|minor bug fixes|typo fixes|update lockfile|changelog only)\b/i;
export function editorialIssue(article) {
    const title = String(article?.title || "").trim();
    const body = String(article?.excerpt || article?.description || "");
    if (isGitHubRelease(article)) return "github_release";
    if (article?.providerId === "dev-community" || /^(?:DEV Community|dev\.to)$/i.test(article?.source || "") || lowValueUrl(article?.originalUrl) || lowValueUrl(article?.canonicalUrl)) return "low_value_source";
    if (article?.providerId === "hacker-news" || /^(?:hacker news|github\.com|gist\.github\.com)$/i.test(article?.source || "") || isDiscussionUrl(article?.originalUrl) || isDiscussionUrl(article?.canonicalUrl)) return "community_source";
    if (communityTitle.test(title) || personalOpening.test(body.trim()) && solicitation.test(body)) return "community_post";
    for (const [reason, pattern] of lowValueHeadline) if (pattern.test(title)) return reason;
    if (mechanicalTitle.test(title)) return "version_only";
    if (/\b(?:changelog|release notes|bug fixes|security patch|patch v?\d|fixes (?:a )?bug|dependency bump)\b/i.test(title) || maintenance.test(title)) return "maintenance";
    if (/\b(?:this post contains affiliate links|this is a sponsored (?:post|article)|we may earn (?:a )?commission)\b/i.test(body)) return "promotion";
    if ((body.match(technicalLabel) || []).length >= 2) return "raw_changelog";
    if (/\b(?:sponsored post|paid partnership|you won't believe|top \d+ (?:prompts|tools|ways)|best \d+ (?:prompts|tools)|giveaway)\b/i.test(title)) return "clickbait";
    return "";
}
export function editorialImpact(article) {
    const title = String(article?.title || "");
    if (/\b(?:frontier|flagship|new (?:ai |language |reasoning )?model|open[- ]weight|general availability|major release|critical vulnerability|security advisory|acquisition|acquires|funding|raises)\b/i.test(title)) return 35;
    if (/\b(?:launch\w*|introduc\w*|unveil\w*|announc\w*|releas\w*|benchmark\w*|research|study|new feature|new tool|deprecat\w*)\b/i.test(title)) return 18;
    if (/\b(?:fix(?:es|ed)?|patch(?:es|ed)?|maintenance|changelog|dependency|telemetry)\b/i.test(title)) return -20;
    if (/\b(?:adds?|expands?|enables?|improves?|supports?|rolls out|debuts?|ships?|integrat\w*|new capabilities|new tools|new version|pricing|availability|regulation|lawsuit|safety|security|performance|outage|discontinu\w*)\b/i.test(title)) return 12;
    return 0;
}
const comparable = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function useful(text) {
    const sentences = text.split(/[.!?。！？]\s*|\n+/u).filter(sentence => sentence.trim().length >= 32);
    return text.length >= 220 || sentences.length >= 2;
}

export function editorialExcerpt(title, value, { official = false, trusted = false } = {}) {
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
        (trusted && text.length >= 52) ||
        (official && (text.length >= 85 || /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text) && text.length >= 55)))) return "";
    if (text.length <= 560) return text;
    const end = text.lastIndexOf(" ", 556);
    return text.slice(0, end >= 450 ? end : 556) + "…";
}

export function articleQuality(article) {
    if (editorialIssue(article) || !article?.source || !article?.originalUrl || !Number.isFinite(Date.parse(article.publishedAt))) return false;
    const official = article.official === true || article.providerId === "official-rss";
    return Boolean(editorialExcerpt(article.title, article.excerpt || article.description, { official, trusted: sourceTier(article) > 0 }));
}
