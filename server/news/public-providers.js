import { request } from "./http.js";
import { parseFeed } from "./rss.js";

export const googleNews = async (topic, context) => parseFeed(await request(context, "https://news.google.com/rss/search", {
    xml: true, sameEndpointRedirects: 1,
    query: { q: topic.googleQuery, hl: topic.language === "en" ? "en-US" : topic.language, gl: topic.region, ceid: `${topic.region}:${topic.language}` },
}), { source: "Google News", google: true });

export function officialSources(topic) {
    return topic.feeds.slice(0, 3).map(({ label, url }, index) => ({
        id: "official-rss", scope: url, feedUrl: url, label, priority: (topic.language === "en" ? 5 : 30) + index, language: "en",
        official: true,
        trustedTopic: (label === "Android Developers" && topic.name === "Android Development") ||
            (label === "Claude Code Releases" && topic.name === "Anthropic") ||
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

export async function githubReleases(topic, context) {
    const releases = await request(context, `https://api.github.com/repos/${topic.repository}/releases`, {
        query: { per_page: 15 }, headers: { "X-GitHub-Api-Version": "2022-11-28" },
    });
    return releases.filter(release => !release.draft).map(release => ({
        title: `${topic.repository.split("/")[1]} ${release.name || release.tag_name}`,
        link: release.html_url, publishedAt: release.published_at,
        source: topic.repository, author: release.author?.login,
        description: (release.body || "").replace(/^#{1,6}.*$|^\s*(?:\*\*Full Changelog\*\*|Full Changelog).*$/gmi, "")
            .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/https?:\/\/[^\s]+/g, "").trim().slice(0, 750),
    }));
}
