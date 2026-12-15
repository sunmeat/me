import { editionDate, fitEdition, html, linkedEvent } from "./digest-formatter.js";

export function weeklyCategory(article) {
    const text = [article.title, ...(article.tags || [])].join(" ");
    if (/\b(funding|investment|acquisition|acquires|raises|industry|partnership|revenue)\b/i.test(text)) return "🏢 Business & Industry";
    if (/\b(coding|codex|copilot|agents?|agentic|mcp|developer tools|harness)\b/i.test(text)) return "💻 AI Coding & Agents";
    if (/\b(research|benchmark|paper|study|inference|hardware|gpu|infrastructure|training)\b/i.test(text)) return "🔬 Research & Technology";
    if (/\b(image|video|music|speech|voice|creative|avatar)\b/i.test(text)) return "🎨 Generative AI";
    return "🧠 Models & Major Releases";
}
export function formatWeekly(articles, edition) {
    const valid = articles.filter(a => linkedEvent(a, "▪️", 0)).slice(0, 15);
    return fitEdition(valid, 10, (items, detail, titleLimit) => {
        const groups = new Map();
        for (const a of items) {
            const category = weeklyCategory(a);
            if (!groups.has(category)) groups.set(category, []);
            groups.get(category).push(linkedEvent(a, "▪️", detail, titleLimit));
        }
        const start = editionDate(edition.at - 7 * 86400000);
        const end = editionDate(edition.at);
        const lines = ["<b>🏆 AI WEEKLY REVIEW</b>", "<b>" + start + " – " + end + "</b>",
            "The most important developments in artificial intelligence over the past seven days."];
        for (const [name, entries] of groups) lines.push("<b>" + html(name) + "</b>", ...entries);
        return lines.join("\n\n");
    });
}
