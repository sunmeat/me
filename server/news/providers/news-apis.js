import { request } from "../http.js";

export async function gnews(topic, context) {
    const data = await request(context, "https://gnews.io/api/v4/search", {
        query: { q: topic.aliases[0], lang: topic.language, max: 10, apikey: context.key },
    });
    return data.articles.map(item => ({
        title: item.title, link: item.url, source: item.source?.name, image: item.image,
        publishedAt: item.publishedAt, description: item.description,
    }));
}

export async function newsdata(topic, context) {
    const data = await request(context, "https://newsdata.io/api/1/latest", {
        query: { q: topic.aliases[0], language: topic.language, apikey: context.key },
    });
    if (data.status !== "success") throw new Error("Invalid NewsData result");
    return data.results.map(item => ({
        title: item.title, link: item.link, source: item.source_name || item.source_id,
        language: item.language, image: item.image_url, publishedAt: `${item.pubDate?.replace(" ", "T")}Z`,
        description: item.description, author: item.creator?.join(", "),
    }));
}

export async function currents(topic, context) {
    const data = await request(context, "https://api.currentsapi.services/v1/search", {
        query: { keywords: topic.aliases[0], language: topic.language, apiKey: context.key },
    });
    return data.news.map(item => ({
        title: item.title, link: item.url, image: item.image, publishedAt: item.published,
        language: item.language, description: item.description, author: item.author,
    }));
}

export async function worldnews(topic, context) {
    const data = await request(context, "https://api.worldnewsapi.com/search-news", {
        query: { text: topic.aliases[0], language: topic.language, number: 15, sort: "publish-time", "sort-direction": "DESC" },
        headers: { "x-api-key": context.key },
    });
    return data.news.map(item => ({
        title: item.title, link: item.url, image: item.image, publishedAt: item.publish_date?.replace(" ", "T") + "Z",
        language: item.language, description: item.summary, author: item.author,
    }));
}

export async function thenewsapi(topic, context) {
    const data = await request(context, "https://api.thenewsapi.com/v1/news/all", {
        query: { search: topic.aliases[0], language: topic.language, limit: 3, api_token: context.key },
    });
    return data.data.map(item => ({
        title: item.title, link: item.url, image: item.image_url, publishedAt: item.published_at,
        language: item.language, description: item.description, source: item.source,
    }));
}

export async function mediastack(topic, context) {
    const data = await request(context, "https://api.mediastack.com/v1/news", {
        query: { keywords: topic.aliases[0], languages: topic.language, limit: 15, access_key: context.key },
    });
    return data.data.map(item => ({
        title: item.title, link: item.url, image: item.image, publishedAt: item.published_at,
        language: item.language, description: item.description, source: item.source, author: item.author,
    }));
}
