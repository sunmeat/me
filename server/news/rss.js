import { editorialImage, imageDimensionsOkay } from "../../src/shared/news-images.js";

const namedEntities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(value) {
    return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, key) => {
        if (Object.hasOwn(namedEntities, key)) return namedEntities[key];
        if (!key.startsWith("#")) return entity;
        const point = key[1].toLowerCase() === "x" ? parseInt(key.slice(2), 16) : Number(key.slice(1));
        return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff)
            ? String.fromCodePoint(point) : "";
    });
}

export function plainText(value = "") {
    return decodeEntities(String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1"))
        .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function tag(xml, name) {
    return xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}\\s*>`, "i"))?.[1] || "";
}

export function attributes(tagText = "") {
    return Object.fromEntries(Array.from(
        tagText.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
        ([, name, double, single]) => [name.toLowerCase(), decodeEntities(double ?? single)],
    ));
}

function googlePublisherUrl(item, link) {
    const publisher = attributes(item.match(/<source\b[^>]*>/i)?.[0]).url;
    if (!publisher || !link) return link;
    try {
        const origin = new URL(publisher).hostname.replace(/^www\./, "");
        const contents = decodeEntities(tag(item, "description"));
        const candidate = Array.from(contents.matchAll(/<a\s[^>]+>/gi), match => attributes(match[0]).href)
            .find(href => {
                try {
                    const url = new URL(href);
                    return url.protocol === "https:" && url.hostname.replace(/^www\./, "") === origin &&
                        (url.pathname.length > 1 || url.search);
                } catch {
                    return false;
                }
            });
        return candidate || link;
    } catch {
        return link;
    }
}

export function parseFeed(xml, { source=undefined, base=undefined, google = false } = {}) {
    if (!/<(?:rss|feed|rdf:RDF)\b/i.test(xml)) throw new Error("Invalid news feed");
    return Array.from(xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)).slice(0, 65).map(([, , item]) => {
        const publisher = plainText(tag(item, "source")) || source;
        const title = plainText(tag(item, "title"));
        const atomLink = Array.from(item.matchAll(/<link\s[^>]+>/gi), match => attributes(match[0]))
            .find(link => link.href && (!link.rel || link.rel === "alternate"));
        const media = Array.from(item.matchAll(/<(?:media:content|media:thumbnail|enclosure)\s[^>]+>/gi),
            match => attributes(match[0])).filter(image => image.url && (image.medium === "image" || !image.type || image.type.startsWith("image/")));
        const html = ["content:encoded", "description", "summary", "content"].map(name => tag(item, name))
            .map(value => /<img\b/i.test(value) ? value : decodeEntities(value)).join("\n");
        const inline = Array.from(html.matchAll(/<img\b[^>]*>/gi), match => attributes(match[0]));
        const image = [...media, { url: plainText(tag(item, "media:featuredImage")) }, ...inline.map(img => ({
            url: img["data-src"] || img.src, width: img.width, height: img.height,
        }))].find(entry => editorialImage(entry.url, base) &&
            (!(Number(entry.width) && Number(entry.height)) || imageDimensionsOkay(Number(entry.width), Number(entry.height))));
        const url = plainText(tag(item, "link")) || atomLink?.href;
        return {
            title: google && publisher && title.endsWith(` - ${publisher}`) ? title.slice(0, -publisher.length - 3) : title,
            link: google ? googlePublisherUrl(item, url) : url, base, source: publisher,
            publishedAt: plainText(tag(item, "pubDate") || tag(item, "published") || tag(item, "dc:date")),
            ...(google && { publisherUrl: attributes(item.match(/<source\b[^>]*>/i)?.[0]).url }),
            description: google ? "" : (tag(item, "description") || tag(item, "summary") ||
                (/<content[^>]*type=["']xhtml|<content(?:\s|>)/i.test(item) ? tag(item, "content") : "") || "")
                .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").slice(0, 1900),
            ...(!google && { content: plainText(tag(item, "content:encoded")).slice(0, 1100) }),
            image: google ? "" : editorialImage(image?.url, base), imageKind: "rss",
            author: plainText(tag(item, "dc:creator") || tag(tag(item, "author"), "name")),
        };
    });
}
