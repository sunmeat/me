import { request } from "./http.js";
import { parseFeed } from "./rss.js";
import { isGitHubReleaseUrl } from "./quality.js";

export const googleNews = async (topic, context) => parseFeed(await request(context, "https://news.google.com/rss/search", {
    xml: true, sameEndpointRedirects: 1,
    query: { q: topic.googleQuery, hl: topic.language === "en" ? "en-US" : topic.language, gl: topic.region, ceid: `${topic.region}:${topic.language}` },
}), { source: "Google News", google: true });

export function officialSources(topic) {
    return topic.feeds.filter(feed => !isGitHubReleaseUrl(feed.url)).slice(0, 3).map(({ label, url, official = true }, index) => ({
        id: official ? "official-rss" : "editorial-rss", scope: url, feedUrl: url, label, priority: (topic.language === "en" ? (official ? 5 : 12) : 30) + index, language: "en",
        official,
        trustedTopic: (label === "Android Developers" && topic.name === "Android Development") ||
            (label === "Kotlin" && topic.name === "Kotlin & Multiplatform") ||
            (label === "Apple Developer" && topic.name === "iOS & SwiftUI") ||
            (label === "OpenAI" && topic.name === "OpenAI"),
        load: async (_, context) => parseFeed(await request(context, url, { xml: true }), { source: label, base: url }),
    }));
}

export async function devCommunity(topic, context) {
    const articles = await request(context, "https://dev.to/api/articles", {
        query: { tag: topic.devTag, per_page: 24, top: 30 }, headers: { Accept: "application/vnd.forem.api-v1+json" },
    });
    return articles.map(article => ({
        title: article.title, link: article.canonical_url || article.url, publishedAt: article.published_at,
        source: !article.canonical_url || article.canonical_url === article.url ? "DEV Community" : undefined,
        description: article.description, image: article.cover_image, author: article.user?.name,
    }));
}

export async function hackerNews(topic, context) {
    const data = await request(context, "https://hn.algolia.com/api/v1/search_by_date", {
        query: { query: topic.search, tags: "story", hitsPerPage: 25 },
    });
    return data.hits.map(article => ({
        title: article.title, link: article.url || `https://news.ycombinator.com/item?id=${article.objectID}`,
        publishedAt: article.created_at, author: article.author, description: article.story_text,
    }));
}

