import { BlockList } from "node:net";
import { lookup } from "node:dns/promises";
import https from "node:https";
import { canonicalize, publicUrl } from "./articles.js";
import { attributes, plainText } from "./rss.js";
import { memoryStore, update } from "./store.js";

const blocked = new BlockList();
for (const [address, bits] of [
    ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
    ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16],
    ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
]) blocked.addSubnet(address, bits, "ipv4");
const allowedPublishers = new Set((process.env.NEWS_REUSE_APPROVED_HOSTS || "").split(",").map(host => host.trim().toLowerCase()).filter(Boolean));
const cache = memoryStore();
const flights = new Map();

export function mayEnrich(article, hosts = allowedPublishers) {
    const url = publicUrl(article?.originalUrl);
    return Boolean(url && (!article.imageUrl || !article.excerpt) && hosts.has(new URL(url).hostname));
}

async function fetchPage(start, hosts, signal) {
    let target = new URL(start);
    for (let redirects = 0; redirects <= 2; redirects++) {
        if (!publicUrl(target.href) || !hosts.has(target.hostname)) throw new Error("Unapproved publisher");
        const addresses = await lookup(target.hostname, { all: true, family: 4 });
        const address = addresses[0]?.address;
        if (!address || addresses.some(record => blocked.check(record.address))) throw new Error("Invalid publisher address");
        signal.throwIfAborted();
        const result = await new Promise((resolve, reject) => {
            const request = https.get(target, {
                signal, family: 4,
                lookup: (_host, options, callback) => options.all
                    ? callback(null, [{ address, family: 4 }]) : callback(null, address, 4),
                headers: { "User-Agent": "SunmeatPortfolio/2.0 (https://sunmeat.dev)", Accept: "text/html" },
            }, response => {
                if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
                    response.destroy();
                    resolve({ redirect: response.headers.location });
                    return;
                }
                if (response.statusCode !== 200 || !/^text\/html\b/i.test(response.headers["content-type"] || "")) {
                    response.destroy();
                    reject(new Error("Publisher content unavailable"));
                    return;
                }
                const chunks = [];
                let bytes = 0;
                response.on("data", chunk => {
                    bytes += chunk.length;
                    if (bytes > 500000) request.destroy(new Error("Publisher response exceeds limit"));
                    else chunks.push(chunk);
                });
                response.on("error", reject);
                response.on("end", () => resolve({ html: Buffer.concat(chunks).toString("utf8") }));
            });
            request.on("error", reject);
        });
        if (result.html) return { html: result.html, url: target.href };
        target = new URL(result.redirect, target);
    }
    throw new Error("Publisher redirected too many times");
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

export function extractMetadata(html, url) {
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
    const jsonImage = [article.image].flat()[0];
    const tags = Array.from(html.matchAll(/<link\b[^>]*>/gi), match => attributes(match[0]));
    const canonical = canonicalize(tags.find(item => item.rel === "canonical")?.href, url);
    const imageUrl = publicUrl(metadata["og:image"] || jsonImage?.url || jsonImage, url);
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
            const { html, url } = await fetchPage(article.originalUrl, allowedPublishers, AbortSignal.timeout(2200));
            metadata = extractMetadata(html, url);
            if (article.imageUrl) delete metadata.imageUrl;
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
