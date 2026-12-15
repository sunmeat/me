import { editorialImage, imageDimensionsOkay } from "../../../src/shared/news-images.js";
import { attributes } from "../rss.js";

export function metadataImage(metadata, article, html, base, rss = "") {
    const json = [article.image].flat().filter(Boolean).map(image => ({
        url: image.url || image.contentUrl || image,
        width: Number(image.width), height: Number(image.height),
    }));
    const page = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] || "";
    const figures = Array.from(page.matchAll(/<img\b[^>]*>/gi), match => {
        const image = attributes(match[0]);
        return { url: image.src, width: Number(image.width), height: Number(image.height) };
    }).filter(image => image.width >= 800);
    return [
        { url: metadata["og:image:secure_url"] || metadata["og:image"],
            width: Number(metadata["og:image:width"]), height: Number(metadata["og:image:height"]) },
        ...json,
        { url: metadata["twitter:image"] || metadata["twitter:image:src"] },
        { url: rss },
        ...figures,
    ].map(candidate => ({
        width: undefined, height: undefined, ...candidate, url: editorialImage(candidate.url, base),
    })).find(candidate => candidate.url && (!(candidate.width && candidate.height) ||
        imageDimensionsOkay(candidate.width, candidate.height)))?.url || "";
}
