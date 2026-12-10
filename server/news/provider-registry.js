import * as newsApis from "./providers/news-apis.js";
import * as searchApis from "./providers/search-apis.js";
import { devCommunity, githubReleases, googleNews, hackerNews, officialSources } from "./public-providers.js";

export const creditedProviders = [
    { id: "gnews", label: "GNews", env: "GNEWS_API_KEY", daily: 100, cost: 1, reset: "daily", load: newsApis.gnews },
    { id: "newsdata", label: "NewsData.io", env: "NEWSDATA_API_KEY", daily: 200, cost: 1, reset: "daily", load: newsApis.newsdata },
    { id: "currents", label: "Currents", env: "CURRENTS_API_KEY", daily: 250, cost: 1, reset: "utc-day", load: newsApis.currents },
    { id: "worldnews", label: "World News API", env: "WORLDNEWS_API_KEY", daily: 5000, rpm: 60, cost: 115, unit: "centipoint", reset: "utc-day", load: newsApis.worldnews },
    { id: "thenewsapi", label: "The News API", env: "THENEWSAPI_API_KEY", daily: 25, cost: 1, reset: "daily", load: newsApis.thenewsapi },
    { id: "mediastack", label: "mediastack", env: "MEDIASTACK_API_KEY", monthly: 100, cost: 1, reset: "billing-month", load: newsApis.mediastack },
    { id: "tavily", label: "Tavily", env: "TAVILY_API_KEY", monthly: 1000, rpm: 100, cost: 1, reset: "account-month", load: searchApis.tavily },
    { id: "exa", label: "Exa", env: "EXA_API_KEY", monthly: 1000, rpm: 600, unit: "USD cent", reset: "account-month", load: searchApis.exa },
    { id: "serper", label: "Serper", env: "SERPER_API_KEY", lifetime: 2500, cost: 1, reset: "none", load: searchApis.serper },
    { id: "jina", label: "Jina Reader", env: "JINA_API_KEY", rpm: 500, unit: "output token", reset: "none", extract: searchApis.jinaReader },
    { id: "firecrawl", label: "Firecrawl", env: "FIRECRAWL_API_KEY", monthly: 1000, rpm: 10, cost: 1, reset: "account-month", extract: searchApis.firecrawl },
].map((provider, index) => ({
    daily: null, monthly: null, lifetime: null, rpm: null, cost: null, unit: "credit",
    priority: 60 + index, averageMs: 1400, lastSuccess: null,
    availability: "disabled", production: false, ...provider,
}));

export function selectProviders(topic) {
    const specialized = ["Mobile", "Frontend", "Backend", "Cloud"].includes(topic.category);
    return [
        ...officialSources(topic),
        { id: "google-news", label: "Google News", priority: 24, load: googleNews },
        { id: "google-news", label: "Google News", priority: 55,
            load: (spec, context) => googleNews({ ...spec, googleQuery: spec.expandedGoogleQuery }, context) },
        topic.language === "en" && {
            id: "hacker-news", label: "Hacker News", priority: specialized ? 42 : 32, load: hackerNews,
        },
        topic.language === "en" && topic.devTag && {
            id: "dev-community", label: "DEV Community", priority: specialized ? 19 : 40, load: devCommunity,
        },
        topic.language === "en" && topic.repository && {
            id: "github", label: "GitHub Releases", priority: specialized ? 15 : 35, official: true,
            rpm: 1, hourly: 60, load: githubReleases,
        },
        ...creditedProviders.filter(provider => provider.production && provider.load),
    ].filter(Boolean).map(provider => ({
        availability: "available", cost: 0, averageMs: 850, production: true, lastSuccess: null, ...provider,
    })).sort((left, right) => left.priority - right.priority);
}
