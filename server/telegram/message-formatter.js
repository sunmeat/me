import { publicUrl } from "../news/articles.js";
import { channelUsername } from "./config.js";
import { cleanNewsText, editorialIssue } from "../news/quality.js";

const tagNames = {
    OpenAI: "OpenAI", Anthropic: "Anthropic", "Google AI & DeepMind": "GoogleAI", "Microsoft AI": "MicrosoftAI",
    xAI: "xAI", DeepSeek: "DeepSeek", NVIDIA: "NVIDIA", "Meta AI": "MetaAI", "Mistral AI": "MistralAI",
    "Alibaba Qwen": "Qwen", "Hugging Face": "HuggingFace", "Open-Weight Models": "OpenSource",
    "Agentic Coding": "AICoding", "AI Agents": "AIAgents", "Harness Engineering": "HarnessEngineering",
    "Context Engineering": "ContextEngineering", "Model Context Protocol (MCP)": "MCP", "Multi-Agent Systems & A2A": "AIAgents",
    "AI Research": "Research", "AI Benchmarks": "Benchmarks", "AI Hardware": "AIInfrastructure",
    "Large Language Models": "LLM", "Reasoning Models": "LLM", "Local AI & LLMs": "LLM",
};
const signals = [
    [/\b(?:agents?|agentic)\b/i, "AIAgents"], [/\b(?:codex|coding|claude code)\b/i, "AICoding"],
    [/\b(?:robotics|robots?)\b/i, "Robotics"], [/\b(?:agi|artificial general intelligence)\b/i, "AGI"],
    [/\b(?:inference infrastructure|gpu|data cent(?:er|re))\b/i, "AIInfrastructure"],
    [/\b(?:raises|funding|investment|startup|acquisition)\b/i, "Industry"],
    [/\b(?:research|paper)\b/i, "Research"], [/\bbenchmark/i, "Benchmarks"],
    [/\b(?:open[- ](?:source|weight))\b/i, "OpenSource"], [/\b(?:llm|language model)\b/i, "LLM"],
    [/\b(?:generative|image generation|video generation)\b/i, "GenerativeAI"],
];
const escaped = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = text => text.replace(/[&<>"']/g, char => escaped[char]);

function clip(value, limit) {
    if (value.length <= limit) return value;
    // Add whole words, so truncation can never split an HTML entity or Unicode cluster.
    let text = "";
    for (const word of value.split(/\s+/)) {
        const next = text ? `${text} ${word}` : word;
        if (next.length >= limit) break;
        text = next;
    }
    return text ? `${text}…` : "…";
}

export function hashtags(article, now, username) {
    const channel = channelUsername(username);
    if (!channel) return []; // Never fall back to globally searchable hashtags.
    const text = `${article.title} ${article.excerpt}`;
    const tags = new Set(article.tags.map(tag => tagNames[tag]).filter(Boolean));
    if (article.category === "Generative AI") tags.add("GenerativeAI");
    for (const [pattern, tag] of signals) if (pattern.test(text)) tags.add(tag);
    if (article.official && now - Date.parse(article.publishedAt) < 2 * 3600000 &&
        /\b(?:launches|introduces|announces|releases)\b/i.test(article.title) &&
        /\b(?:frontier|flagship|new model|new generation|next generation)\b/i.test(text)) tags.add("BreakingNews");
    tags.add("AI");
    if (tags.size < 2) tags.add("AINews");
    return [...tags].slice(0, 5).map(tag => `#${tag}@${channel}`);
}

export function formatPublication(article, now, username) {
    const url = publicUrl(article.originalUrl);
    const date = new Date(article.publishedAt);
    if (editorialIssue(article) || !url || !Number.isFinite(date.getTime())) return null;
    const title = clip(article.title, 180);
    const source = clip(article.source || new URL(url).hostname, 75);
    const tagLine = hashtags(article, now, username).join(" ");
    const footer = `📰 Source: ${escape(source)}` + (tagLine ? `\n\n${tagLine}` : "");
    const heading = `<b>${escape(title)}</b>`;
    let budget = Math.max(0, 897 - heading.length - footer.length);
    const paragraphs = [];
    if (/\b(?:reportedly|according to (?:sources|people familiar)|sources say|is said to|people familiar with)\b/i.test(`${title} ${article.excerpt}`)) {
        const attribution = `Reported by ${escape(source)}. Official confirmation is pending.`;
        paragraphs.push(attribution);
        budget -= attribution.length + 2;
    }
    for (const value of article.excerpt.split(/\n\s*\n/).slice(0, 2)) {
        const clean = cleanNewsText(value);
        let piece = clip(clean, budget);
        while (escape(piece).length > budget && piece.length > 1) piece = clip(clean, Math.floor(piece.length * 0.8));
        if (piece.length > 1) paragraphs.push(escape(piece));
        budget -= escape(piece).length + 2;
        if (budget < 45) break;
    }
    const text = [heading, ...paragraphs, footer].join("\n\n");
    if (!paragraphs.length || text.length > 900) return null;
    return {
        text, parse_mode: "HTML", allow_paid_broadcast: false,
        reply_markup: { inline_keyboard: [
            [{ text: "📖 Read full article", url }],
            [{ text: "💬 Join the discussion", url: "https://t.me/+ootir0BYiSs4ZGJi" }],
        ] },
    };
}
