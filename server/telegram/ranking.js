import { createHash } from "node:crypto";
import { editorialIssue, editorialImpact, editorialExcerpt, sourceTier } from "../news/quality.js";
import { canonicalize, distinctChanges, releasedModels, sameStory } from "../news/articles.js";
import { creditedProviders } from "../news/provider-registry.js";

export const rotatingTopics = [
    "OpenAI", "Anthropic", "Google AI & DeepMind", "Microsoft AI", "xAI", "NVIDIA", "DeepSeek", "Meta AI",
    "Mistral AI", "Alibaba Qwen", "Hugging Face", "AI Agents", "Agentic Coding", "AI Image Generation", "AI Research",
    "Large Language Models", "Reasoning Models", "Open-Weight Models", "Local AI & LLMs", "Harness Engineering",
    "Context Engineering", "Model Context Protocol (MCP)", "Multi-Agent Systems & A2A", "AI Benchmarks",
    "AI Video Generation", "AI Music Generation", "AI Voice & Speech", "AI 3D Generation", "World Models", "AI Hardware",
];
const companies = rotatingTopics.slice(0, 11);
/** @type {[RegExp,string][]} */
const companySignals = [
    [/\b(?:OpenAI|ChatGPT|Codex)\b/i, "OpenAI"],
    [/\b(?:Anthropic|Claude)\b/i, "Anthropic"],
    [/\b(?:Google|DeepMind|Gemini)\b/i, "Google AI & DeepMind"],
    [/\b(?:Microsoft|Azure AI)\b/i, "Microsoft AI"],
    [/\b(?:xAI|Grok)\b/i, "xAI"],
    [/\bNVIDIA\b/i, "NVIDIA"],
    [/\bDeepSeek\b/i, "DeepSeek"],
    [/\b(?:Meta AI|Llama)\b/i, "Meta AI"],
    [/\bMistral\b/i, "Mistral AI"],
    [/\b(?:Qwen|Alibaba)\b/i, "Alibaba Qwen"],
    [/\bHugging Face\b/i, "Hugging Face"],
];

export function publicationTopic(article) {
    const tags = article?.tags || [];
    return tags.find(tag => companies.includes(tag)) ||
        companySignals.find(([pattern]) => pattern.test(`${article?.title || ""} ${article?.source || ""}`))?.[1] ||
        tags.find(tag => rotatingTopics.includes(tag)) || "";
}

const metered = new Set(creditedProviders.flatMap(p => [p.id, p.label]));
const noise = /\b(?:best prompts|top \d+|you won't believe|sponsored|buy now|rumou?rs?|unconfirmed|how to|tutorial|election|political party|football|celebrit(?:y|ies)|giveaway|with every release)\b/i;
const ai = /\b(?:ai|llms?|gpt|chatgpt|gemini|claude|openai|anthropic|deepseek|artificial intelligence|language models?|inference|agentic|computer use|browser use|suno|midjourney|elevenlabs|perplexity|stable diffusion|machine vision|deep learning|codex|robotics|agi|mcp|model context protocol|grok|copilot|qwen|deepmind|neural|blackwell|llama|mistral|hugging face|xai|machine learning|generative|transcription|speech recognition|music synthesis)\b/i;
const event = /\b(?:introduc\w*|launch\w*|releas\w*|announc\w*|publish\w*|research|study|rais\w*|funding|benchmark\w*|updat\w*|partner\w*|train\w*|deploy\w*)\b/i;
const officialHosts = /(?:^|\.)(?:openai\.com|anthropic\.com|deepmind\.google|blog\.google|microsoft\.com|nvidia\.com|huggingface\.co|mistral\.ai|deepseek\.com|meta\.com|x\.ai|qwenlm\.github\.io)$/i;
const englishWords = /\b(?:the|of|and|to|with|for|from|in|on|is|are|has|have|new|now|by|their|this|our|your|how|that|can|its|model|research|update|launches|introduces|announces|released|brings|announced|releases|introducing|trained)\b/gi;
const nonEnglishWords = /\b(?:une|des|avec|les|le|du|dans|pour|dass|der|die|und|mit|ist|eine|que|los|las|una|del|nuevo|para|por|con|com|não)\b/gi;

export function looksEnglish(text, min = 2) {
    const letters = text.match(/\p{L}/gu) || [];
    const nonLatin = letters.filter(letter => !/\p{Script=Latin}/u.test(letter)).length;
    const english = text.match(englishWords)?.length || 0;
    const foreign = text.match(nonEnglishWords)?.length || 0;
    return letters.length >= 12 && nonLatin / letters.length < 0.06 && english >= min && foreign < english;
}

const normalizedTitle = title => title.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
const hash = value => createHash("sha256").update(value).digest("hex");

export function rankArticles(articles, config, now, rejected = {}) {
    const reject = reason => {
        rejected[reason] = (rejected[reason] || 0) + 1;
        return [];
    };
    return articles.flatMap(article => {
        if (!article || !Number.isFinite(Date.parse(article.publishedAt))) return reject("invalid_date");
        if (article.language && article.language !== "en") return reject("language");
        if (!Array.isArray(article.tags)) article = { ...article, tags: [] };
        if (!config.allowCredits && (metered.has(article.providerId) || metered.has(article.provider) ||
            article.providerId === "dev-community" || article.provider === "DEV Community")) return reject("provider");
        const title = article.title || "";
        const excerpt = editorialExcerpt(title, article.excerpt || article.description || "", { official: article.official === true || article.providerId === "official-rss", trusted: sourceTier(article) > 0 });
        const url = canonicalize(article.canonicalUrl || article.originalUrl);
        const age = now - Math.min(Date.parse(article.publishedAt), Date.parse(article.eventAt) || Infinity);
        if (!url) return reject("invalid_url");
        if (age < -300000 || age > config.maxAge) return reject("freshness");
        const issue = editorialIssue(article);
        if (issue) return reject(issue);
        if (!excerpt || !article.source || !article.originalUrl) return reject("quality");
        const tier = sourceTier(article);
        if (!tier) return reject("unverified_publisher");
        const impact = editorialImpact(article);
        if (!ai.test(`${title} ${excerpt}`) && !(/\bnvidia\b/i.test(title) && /\b(?:inference|accelerators?|data cent(?:er|re)s?|training|cuda|chips?)\b/i.test(excerpt))) return reject("not_ai_news");
        if (/^(?:opinion|editorial|podcast|analysis|review|why |what is |should |can |will |how |inside |newsletter|roundup|the best |watch:)|\b(?:my take|week in ai|explained|hands.on|roundup|weekly digest)\b/i.test(title))
            return reject("editorial_noise");
        const text = `${title} ${excerpt}`;
        if (/(?:^|\s)(?:the post |read more:|subscribe to |sign up for our |appeared first on )/i.test(excerpt.slice(0, 50))) return reject("boilerplate");
        const news = /\b(?:now|has|have|will|first|new|finds?|found|shows?|reports?|grants?|doubles?|cuts?|drops?|plans?|closes?|buys?|bans?|backs?|invests?|joins?|partners?|settles?|signs?|faces?|wins?|tests?|opens?|loses?|blocks?|approves?|orders?|changes?|halts?|limits?|ends?|allows?|begins?|starts?|gets?|goes|becomes?|sues?|files?|offers?|gains?|costs?|brings?|makes?|made|outage|available|adds?|secures?|introduces?|passes?|reaches?|sets?|reveals?|reduces?|warns?)\b/i;
        if (impact <= 0 && !event.test(text) && !news.test(text) && !/\b\w{4,}ed\b/i.test(text))
            return reject("no_event");
        if (noise.test(title)) return reject("editorial_noise");
        if (!looksEnglish(text) && (article.language !== "en" || text.match(nonEnglishWords)?.length || /[^\p{Script=Latin}\P{L}]/u.test(text))) return reject("language_heuristic");
        const official = article.official === true || article.providerId === "official-rss" || officialHosts.test(new URL(url).hostname);
        const normalized = normalizedTitle(title);
        return [{
            ...article, title, excerpt, canonicalUrl: url, official, normalizedTitle: normalized,
            hash: hash(url), storyHash: hash(normalized), modelVersions: releasedModels({ title, excerpt }),
            score: (age <= 3 * 3600000 ? 15 : 0) + Math.min(8, excerpt.length / 40) + tier * 8 + impact * 1.5 + (event.test(title) ? 10 : 0) + Math.min(article.relevanceScore || 0, 85) * 0.25
                + (ai.test(`${title} ${excerpt}`) ? 5 : 0) + (event.test(excerpt) ? 5 : 0)
                + (1 - Math.max(age, 0) / config.maxAge) * 35,
        }];
    }).sort((a, b) => b.score - a.score);
}

const fillers = new Set("the a an to in on of at by for and new ai announces announce introducing launches launch releases release model models from official now".split(" "));
function eventTokens(title) {
    return new Set(title.split(" ").filter(word => word.length > 1 && !fillers.has(word)));
}

export function equivalent(left, right) {
    if (left.hash === right.hash || left.storyHash === right.storyHash || sameStory(left, right)) return true;
    if (distinctChanges(left, right)) return false;
    const hoursApart = Math.abs(Date.parse(left.publishedAt) - Date.parse(right.publishedAt)) / 3600000;
    if (!(hoursApart < 36) || !left.tags.some(tag => right.tags.includes(tag))) return false;
    const a = eventTokens(left.normalizedTitle);
    const b = eventTokens(right.normalizedTitle);
    const overlap = [...a].filter(word => b.has(word)).length;
    return overlap >= 3 && overlap / Math.min(a.size, b.size) >= 0.8 && overlap / Math.max(a.size, b.size) >= 0.55;
}

export function shortlist(ranked, previous, count) {
    const chosen = [];
    for (const item of ranked) {
        if (chosen.length >= count) break;
        if (![...previous, ...chosen].some(entry => equivalent(item, entry))) chosen.push(item);
    }
    return chosen;
}
