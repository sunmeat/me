import { publicUrl } from "../news/articles.js";
import { cleanNewsText, editorialIssue } from "../news/quality.js";

export const html = value => String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);
export const clip = (value, length) => {
    const text = String(value || "").replace(/https?:\/\/\S+/gi, "").replace(/\s+/g, " ").trim();
    if (text.length <= length) return text;
    const part = Array.from(text).slice(0, length - 1).join("");
    const cut = part.lastIndexOf(" ");
    return (cut > length / 2 ? part.slice(0, cut) : part) + "…";
};
const date = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Kyiv", dateStyle: "long" });
export const editionDate = at => date.format(at);
export function linkedEvent(article, marker, detail = 115) {
    const url = publicUrl(article.originalUrl || article.canonicalUrl);
    if (editorialIssue(article) || !url || /(^|\.)sunmeat\.dev$/i.test(new URL(url).hostname)) return null;
    const title = clip(article.title, 155);
    if (!title) return null;
    const excerpt = detail ? clip(cleanNewsText(article.excerpt || article.description), detail) : "";
    const link = '<a href="' + html(url) + '">' + html(title) + "</a>";
    return marker + " " + link + (excerpt ? " — " + html(excerpt) : "");
}
export function fitEdition(articles, minimum, render) {
    // A conservative serialized-HTML limit also bounds Telegram's decoded text.
    for (let count = articles.length; count >= minimum; count--) {
        const chosen = articles.slice(0, count);
        for (const detail of [115, 70, 0]) {
            const text = render(chosen, detail);
            if (text && text.length <= 4096) return { articles: chosen, message: {
                text, parse_mode: "HTML", allow_paid_broadcast: false, link_preview_options: { is_disabled: true },
            } };
        }
    }
    return null;
}
export function formatDigest(articles, edition) {
    const heading = { morning: "☀️ MORNING AI DIGEST", afternoon: "⚡ AFTERNOON AI DIGEST", evening: "🌙 EVENING AI DIGEST" }[edition.kind];
    if (!heading) return null;
    const valid = articles.filter(a => linkedEvent(a, "🟣", 0)).slice(0, 10);
    return fitEdition(valid, 3, (items, detail) =>
        ["<b>" + heading + " | " + editionDate(edition.at) + "</b>", ...items.map(a => linkedEvent(a, "🟣", detail))].join("\n\n"));
}
