import { request } from "./http.js";
import { parseFeed } from "./rss.js";

export const googleNews = async (topic, context) => parseFeed(await request(context, "https://news.google.com/rss/search", {
    xml: true, sameEndpointRedirects: 1,
    query: { q: topic.googleQuery, hl: topic.language === "en" ? "en-US" : topic.language, gl: topic.region, ceid: `${topic.region}:${topic.language}` },
}), { source: "Google News", google: true });

const feeds = [
    ["OpenAI", "https://openai.com/news/rss.xml", ["OpenAI"]],
    ["Google", "https://blog.google/innovation-and-ai/technology/ai/rss/", ["Google AI & DeepMind", "AI Research", "World Models"]],
    ["Microsoft", "https://devblogs.microsoft.com/foundry/feed/", ["Microsoft AI"]],
    ["Anthropic", "https://github.com/anthropics/claude-code/releases.atom", ["Anthropic"]],
    ["NVIDIA", "https://blogs.nvidia.com/feed/", ["NVIDIA", "AI Hardware", "AI Inference"]],
    ["Hugging Face", "https://huggingface.co/blog/feed.xml", ["Hugging Face", "Open-Weight Models", "AI Training & Fine-Tuning"]],
    ["JetBrains", "https://blog.jetbrains.com/feed/", ["Kotlin & Multiplatform", "Agentic Coding"]],
    ["Android Developers", "https://developer.android.com/static/blog/atom.xml", ["Android Development", "Jetpack Compose", "On-Device AI"]],
    ["WebKit", "https://webkit.org/feed/", ["Web Platform & PWA"]],
    ["Microsoft .NET", "https://devblogs.microsoft.com/dotnet/feed/", [".NET & C#"]],
    ["React", "https://react.dev/rss.xml", ["React & Next.js"]],
    ["Firebase", "https://firebase.blog/rss.xml", ["Firebase & Supabase"]],
];

export function officialSource(topic) {
    if (topic.language !== "en") return null;
    const feed = feeds.find(([, , topics]) => topics.includes(topic.name));
    if (!feed) return null;
    const [source, url] = feed;
    return {
        id: "official-rss", scope: new URL(url).hostname, label: source, priority: 10,
        official: true,
        load: async (_, context) => parseFeed(await request(context, url, { xml: true }), { source, base: url }),
    };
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
        query: { query: topic.aliases[0], tags: "story", hitsPerPage: 25 },
    });
    return data.hits.map(article => ({
        title: article.title, link: article.url || `https://news.ycombinator.com/item?id=${article.objectID}`,
        publishedAt: article.created_at, author: article.author,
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
    }));
}
