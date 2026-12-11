import assert from "node:assert/strict";
import test from "node:test";
import { cachedNewsLoader, collectNews } from "../server/news/collection.js";
import { sameStory } from "../server/news/articles.js";
import { memoryStore, update } from "../server/news/store.js";
import { newsCacheKey } from "../server/news/aggregate.js";
import { getTopic } from "../server/news/topics.js";
import { TOPICS } from "../src/shared/news-topics.js";

const start = Date.parse("2026-12-10T20:00Z");
const spec = getTopic("OpenAI", "en-US");
const rss = (items = "") => new Response(`<rss><channel>${items}</channel></rss>`);
const date = value => new Date(value).toUTCString();
const article = (url, publishedAt) => `<item><title>OpenAI introduces a new reasoning model for researchers</title>
    <link>${url}</link><pubDate>${date(publishedAt)}</pubDate>
    <description>OpenAI has introduced a reasoning model and detailed its evaluations. The model is available for researchers through its application programming interface.</description></item>`;

test("collects direct stories once across topics, retains their dates and serves the cache on source failure", async () => {
    const store = memoryStore();
    const url = "https://openai.com/news/reasoning-model";
    const first = start - 6 * 3600000;
    let at = start;
    let runs = [];
    let fetchCalls = 0;
    const fetcher = async endpoint => {
        fetchCalls++;
        if (endpoint.hostname === "openai.com") {
            return rss(article(url, first + at - start) +
                article("https://github.com/example/example/releases/tag/v2", first) +
                '<item><title>OpenAI model update</title><link>https://openai.com/news/old</link><updated>2026-12-10T20:00Z</updated></item>');
        }
        if (endpoint.hostname === "blog.google") throw Error("upstream outage");
        return rss();
    };
    const refresh = fetcher => collectNews(store, { at, fetcher, log: value => runs.push(value) });
    const [item] = await refresh(fetcher);
    assert.equal(item.originalUrl, url);
    assert.equal(item.publishedAt, new Date(first).toISOString());
    assert.ok(item.tags.includes("OpenAI"));
    assert.equal(runs[0].rejected.github_release, 1);
    assert.equal(runs[0].rejected.missing_original_date, 1);
    assert.equal(runs[0].failed["Google AI"], "network_or_format");

    at += 1800000;
    const [rereleased] = await refresh(fetcher);
    assert.equal(rereleased.publishedAt, new Date(first).toISOString());

    at += 1800000;
    await refresh(async () => { throw Error("all sources unavailable"); });
    const load = cachedNewsLoader(store, () => at);
    const before = fetchCalls;
    const results = await Promise.all([load(spec), load(spec), load(getTopic("OpenAI", "fr-FR"))]);
    assert.deepEqual(results.map(entry => entry.items[0].originalUrl), [url, url, url]);
    assert.equal(fetchCalls, before);
    assert.equal((await load.lookup(spec, item.id)).publishedAt, item.publishedAt);
});

test("recognizes two publishers covering the same named model launch", () => {
    const left = {
        title: "Google releases Gemini Transcribe 1 and Gemini Transcribe Live 1 with lower prices and fewer errors",
        canonicalUrl: "https://the-decoder.com/transcribe", source: "The Decoder", publishedAt: date(start),
    };
    const right = {
        title: "Google’s new Gemini transcription models are built right into the app",
        excerpt: "Google is launching two new AI models, Gemini Transcribe Live 1 and Gemini Transcribe 1.",
        canonicalUrl: "https://www.theverge.com/ai/332/example", source: "The Verge", publishedAt: date(start + 3600000),
    };
    assert.equal(sameStory(left, right), true);
    assert.equal(sameStory(left, { ...right, title: "Gemini adds enterprise controls to the transcription dashboard",
        excerpt: "The feature works with Gemini Transcribe 1." }), false);
});

test("searches the uncached English topic before refreshing cached topics", async () => {
    const store = memoryStore();
    const missing = getTopic("Harness Engineering", "en-US");
    const item = {
        title: "OpenAI introduces a new model", originalUrl: "https://openai.com/news/example",
        canonicalUrl: "https://openai.com/news/example", tags: ["OpenAI"],
        source: "OpenAI", publishedAt: new Date(start).toISOString(), official: true, providerId: "official-rss",
    };
    await Promise.all(TOPICS.filter(name => name !== missing.name).map(name =>
        update(store, newsCacheKey(getTopic(name, "en-US")), () => ({ items: [item], savedAt: start }))));
    const queries = [];
    await collectNews(store, { at: start, fetcher: async url => {
        if (url.hostname === "news.google.com") queries.push(url.searchParams.get("q"));
        return rss();
    } });
    assert.equal(queries[0], missing.expandedGoogleQuery);
});
