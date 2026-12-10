import { request } from "./http.js";
import { parseFeed } from "./rss.js";
import { isGitHubReleaseUrl } from "./quality.js";

export const googleNews = async (topic, context) => parseFeed(await request(context, "https://news.google.com/rss/search", {
    xml: true, sameEndpointRedirects: 1,
    query: { q: topic.googleQuery, hl: topic.language === "en" ? "en-US" : topic.language, gl: topic.region, ceid: `${topic.region}:${topic.language}` },
}), { source: "Google News", google: true });

export function officialSources(topic) {
    const feeds = topic.feeds.filter(feed => !isGitHubReleaseUrl(feed.url));
    const primary = feeds.filter(feed => feed.official !== false).slice(0, 2);
    const media = feeds.filter(feed => feed.official === false).slice(0, 2);
    return [...primary, ...media].map(({ label, url, official = true }, index) => ({
        id: official ? "official-rss" : "editorial-rss", scope: url, feedUrl: url, label, priority: (topic.language === "en" ? (official ? 5 : 8) : 30) + index, language: "en",
        official,
        trustedTopic: (label === "Android Developers" && topic.name === "Android Development") ||
            (label === "Kotlin" && topic.name === "Kotlin & Multiplatform") ||
            (label === "Apple Developer" && topic.name === "iOS & SwiftUI") ||
            (label === "OpenAI" && topic.name === "OpenAI"),
        load: async (_, context) => parseFeed(await request(context, url, { xml: true }), { source: label, base: url }),
    }));
}

