import { plainText } from "./rss.js";

const version = /^(?:v(?:ersion)?\s*)?\d+(?:\.\d+){1,4}(?:[-+][\w.-]+)?$/i;
const noise = /(?:^click here|^read more|^view (?:full )?changelog|^no release notes|^full changelog|^subscribe|^sign in|^loading\b|^advertisement|^all rights reserved)/i;
const boilerplate = /\b(?:full changelog|all rights reserved|sign in to continue|click here to read more|this article originally appeared)\b/gi;
const compact = text => plainText(text).replace(boilerplate, "").trim();
const comparable = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function useful(text) {
    const sentences = text.split(/[.!?。！？]\s*|\n+/u).filter(sentence => sentence.trim().length >= 32);
    return text.length >= 220 || sentences.length >= 2;
}

export function editorialExcerpt(title, value, { official = false } = {}) {
    const cleanTitle = compact(title);
    const raw = String(value || "");
    if (cleanTitle.length < 9 || version.test(cleanTitle) || noise.test(cleanTitle) ||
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
    if (!article?.source || !article?.originalUrl || !Number.isFinite(Date.parse(article.publishedAt))) return false;
    const official = article.official === true || ["official-rss", "github"].includes(article.providerId);
    return Boolean(editorialExcerpt(article.title, article.excerpt || article.description, { official }));
}
