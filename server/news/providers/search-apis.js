import { request } from "../http.js";

export async function tavily(topic, context) {
    const data = await request(context, "https://api.tavily.com/search", {
        headers: { Authorization: `Bearer ${context.key}` },
        body: {
            query: `${topic.search} technology news in ${topic.locale}`, topic: "news", days: 14,
            search_depth: "basic", auto_parameters: false, max_results: 10,
            include_answer: false, include_raw_content: false, include_images: false,
        },
    });
    return data.results.map(item => ({ title: item.title, link: item.url, publishedAt: item.published_date }));
}

export async function exa(topic, context) {
    const data = await request(context, "https://api.exa.ai/search", {
        headers: { "x-api-key": context.key },
        body: {
            query: `${topic.search} technology news ${topic.locale}`, category: "news",
            type: "fast", numResults: 10, startPublishedDate: new Date(Date.now() - 14 * 86400000).toISOString(),
        },
    });
    return data.results.map(item => ({
        title: item.title, link: item.url, publishedAt: item.publishedDate, author: item.author,
    }));
}

export async function serper(topic, context) {
    const data = await request(context, "https://google.serper.dev/news", {
        headers: { "X-API-KEY": context.key },
        body: { q: topic.search, gl: topic.region.toLowerCase(), hl: topic.language, tbs: "qdr:m", num: 10 },
    });
    return data.news.map(item => ({
        title: item.title, link: item.link, publishedAt: item.date, source: item.source,
    }));
}

export async function jinaReader(articleUrl, context) {
    const data = await request(context, "https://r.jina.ai/", {
        headers: { Authorization: `Bearer ${context.key}`, "X-Respond-With": "readerlm-v2" },
        body: { url: articleUrl },
    });
    return data.data;
}

export async function firecrawl(articleUrl, context) {
    const data = await request(context, "https://api.firecrawl.dev/v2/scrape", {
        headers: { Authorization: `Bearer ${context.key}` },
        body: { url: articleUrl, formats: ["markdown"], onlyMainContent: true, proxy: "basic" },
    });
    return data.data;
}
