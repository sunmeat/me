import { canonicalize, publicUrl } from "./articles.js";
import { attributes, plainText } from "./rss.js";
import { memoryStore, update } from "./store.js";

import { readPublicResource } from "./public-resource.js";
import { metadataImage } from "./images/image-metadata.js";
const allowedPublishers = new Set((process.env.NEWS_REUSE_APPROVED_HOSTS || "").split(",").map(host => host.trim().toLowerCase()).filter(Boolean));
const cache = memoryStore();
const flights = new Map();

export function mayEnrich(article, hosts = allowedPublishers) {
    const url = publicUrl(article?.originalUrl);
    return Boolean(url && (!article.imageUrl || article.imageKind === "rss" || !article.excerpt) && hosts.has(new URL(url).hostname));
}

function structuredArticle(html) {
    for (const [, body] of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
        try {
            const json = JSON.parse(body);
            const nodes = Array.isArray(json) ? json : [json, ...Array.isArray(json?.["@graph"]) ? json["@graph"] : []];
            const match = nodes.find(node => [node?.["@type"]].flat().some(type => /^(?:Article|NewsArticle|BlogPosting)$/.test(type)));
            if (match) return match;
        } catch {
            // Malformed markup is common on publisher pages.
        }
    }
    return {};
}

export function extractMetadata(html, url, rssImage) {
    const metadata = Object.fromEntries(Array.from(html.matchAll(/<meta\b[^>]*>/gi), match => {
        const item = attributes(match[0]);
        return [item.property || item.name, item.content];
    }));
    const article = structuredArticle(html);
    if (article.isAccessibleForFree === false || article.isAccessibleForFree === "false" ||
        /nosnippet/i.test(metadata.robots || "") || /max-snippet\s*:\s*0/i.test(metadata.robots || "")) return {};
    const section = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] || "";
    const paragraphs = Array.from(section.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi), match => plainText(match[1]))
        .filter(value => value.length >= 80).slice(0, 2);
    const tags = Array.from(html.matchAll(/<link\b[^>]*>/gi), match => attributes(match[0]));
    const canonical = canonicalize(tags.find(item => item.rel === "canonical")?.href, url);
    const imageUrl = metadataImage(metadata, article, html, url, rssImage);
    return {
        canonicalUrl: canonical && new URL(canonical).hostname === new URL(url).hostname ? canonical : "",
        imageUrl,
        excerpt: (plainText(metadata["og:description"] || article.description) || paragraphs.join("\n\n")).slice(0, 420),
    };
}

export async function enrich(article, store = cache) {
    if (!mayEnrich(article)) return {};
    const key = `article:${article.canonicalUrl}`;
    if (flights.has(key)) return flights.get(key);
    const pending = (async () => {
        const existing = await store.read(key).catch(() => null);
        if (existing?.value?.expiresAt > Date.now()) return existing.value.metadata;
        const lease = await update(store, key, entry => entry?.expiresAt > Date.now() || entry?.leaseUntil > Date.now()
            ? null : { leaseUntil: Date.now() + 5000 }).catch(() => null);
        if (!lease) return {};
        let metadata = {};
        try {
            const { body, url } = await readPublicResource(article.originalUrl, {
                hosts: allowedPublishers, signal: AbortSignal.timeout(2200), accepts: "text/html",
                types: new Set(["text/html"]), maxBytes: 500000,
            });
            metadata = extractMetadata(body.toString("utf8"), url, article.imageKind === "rss" ? article.imageUrl : "");
            if (article.imageUrl && article.imageKind !== "rss") delete metadata.imageUrl;
            if (article.excerpt) delete metadata.excerpt;
        } catch {
            // The existing card remains available.
        }
        await update(store, key, () => ({ metadata, expiresAt: Date.now() + (Object.keys(metadata).length ? 86400000 : 900000) }))
            .catch(() => null);
        return metadata;
    })().finally(() => flights.delete(key));
    flights.set(key, pending);
    return pending;
}
