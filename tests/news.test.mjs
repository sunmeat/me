import assert from "node:assert/strict";
import test from "node:test";
import { createNewsHandler } from "../api/news.js";
import { DEFAULT_TOPIC, TOPIC_GROUPS, TOPICS, newsPageSize } from "../src/shared/news-topics.js";
import { createAggregator } from "../server/news/aggregate.js";
import { canonicalize, normalizeArticle } from "../server/news/articles.js";
import { ProviderError } from "../server/news/http.js";
import { extractMetadata } from "../server/news/metadata.js";
import { googleNews } from "../server/news/public-providers.js";
import { creditedProviders, selectProviders } from "../server/news/provider-registry.js";
import { afterRequest, providerStateKey, reserveOperation, reserveProvider } from "../server/news/quota.js";
import { parseFeed } from "../server/news/rss.js";
import { memoryStore, update } from "../server/news/store.js";
import { getTopic } from "../server/news/topics.js";

const today = Date.parse("2026-10-01T12:00:00Z");
const spec = getTopic("OpenAI", "en-US");
const github = { id: "test-rss", label: "GitHub", cost: 0, averageMs: 500, production: true };
const paid = { id: "metered", label: "Metered sample", env: "MOCK_KEY", cost: 1, daily: 2,
    averageMs: 500, monthly: 100, production: true, confirmedFree: true };
const shared = () => ({ ...memoryStore(), shared: true });
const raw = (title = "OpenAI introduces Codex for developers", url = "https://publisher.example/codex") => ({
    title, link: url, description: "OpenAI has published technical guidance for developers working with agents and their tools. The update describes new evaluation features and how to use them in existing workflows.", publishedAt: new Date(today).toISOString(),
});
const create = options => createAggregator({ store: null, now: () => today, log: () => {}, ...options });

test("preserves the tag allowlist, locale and page sizes", () => {
    assert.equal(DEFAULT_TOPIC, "OpenAI");
    assert.equal(TOPIC_GROUPS.length, 8);
    assert.equal(TOPICS.length, 64);
    assert.equal(new Set(TOPICS).size, 64);
    assert.equal(newsPageSize(true), 7);
    assert.equal(newsPageSize(false), 15);
    assert.equal(getTopic("OpenAI", "ja-JP").language, "ja");
    assert.notDeepEqual(selectProviders(spec).map(item => item.id),
        selectProviders(getTopic("React & Next.js", "en-US")).map(item => item.id));
});

test("rejects arbitrary queries and loads only the requested topic", async () => {
    const seen = [];
    const handler = createNewsHandler({ load: async topic => {
        seen.push(topic.name);
        return { items: [], expiresAt: today };
    } });
    async function query(query) {
        const res = {
            setHeader() {},
            status(code) { this.statusCode = code; return this; },
            json(data) { this.body = data; return this; },
        };
        return handler({ method: "GET", query }, res);
    }
    assert.equal((await query({})).statusCode, 200);
    assert.equal((await query({ topic: "Anthropic" })).statusCode, 200);
    assert.equal((await query({ topic: ["OpenAI", "Anthropic"] })).statusCode, 400);
    assert.equal((await query({ topic: "OpenAI OR arbitrary terms" })).statusCode, 400);
    assert.equal((await query({ locale: "constructor" })).statusCode, 400);
    assert.deepEqual(seen, ["OpenAI", "Anthropic"]);
});

test("deduplicates topics across requests and distributed workers, and reuses the shared cache", async () => {
    let calls = 0;
    const store = shared();
    const select = () => [{ ...github, load: async () => {
        calls++;
        await new Promise(resolve => setTimeout(resolve, 50));
        return [raw()];
    } }];
    const a = create({ store, select });
    const b = create({ store, select });
    const results = await Promise.all([a(spec), a(spec), b(spec)]);
    assert.equal(calls, 1);
    for (const result of results) assert.equal(result.items[0].title, raw().title);
    assert.equal((await a(spec)).items.length, 1);
    assert.equal(calls, 1);
});

test("returns stale content immediately and retains it when every source fails", async () => {
    const store = shared();
    let calls = 0;
    const article = normalizeArticle(raw(), spec, github, today);
    await update(store, "feed:en-US:OpenAI", () => ({
        items: [article], savedAt: today - 7200000, expiresAt: today - 100,
    }));
    const aggregator = create({ store, select: () => [{ ...github, load() { calls++; throw new Error("DNS"); } }] });
    assert.deepEqual((await aggregator(spec)).items, [article]);
    assert.equal(calls, 0);
    const after = await aggregator(spec, { refresh: true });
    assert.deepEqual(after.items, [article]);
    assert.equal(after.stale, true);
    assert.equal(calls, 1);
});

test("exhausted daily or monthly quota falls through without a mock provider request", async () => {
    for (const capped of [{ daily: 2 }, { monthly: 40 }]) {
        const store = shared();
        let calls = 0;
        const limited = { ...paid, ...capped };
        const operation = await reserveProvider(store, limited, today);
        assert.ok(operation);
        const aggregator = create({ store, env: { MOCK_KEY: "mock-only" }, select: () => [
            { ...limited, load() { calls++; return [raw()]; } },
            { ...github, load: () => [raw()] },
        ] });
        assert.equal((await aggregator(spec)).items.length, 1);
        assert.equal(calls, 0);
    }
});

test("atomically reserves the last credit and enforces operation cost, windows and lifetime", async () => {
    const store = shared();
    const attempts = await Promise.all(Array.from({ length: 10 }, () => reserveProvider(store, paid, today)));
    assert.equal(attempts.filter(Boolean).length, 1);
    assert.equal(reserveOperation(null, { ...paid, daily: 10, cost: 9 }, today), null);
    const lifetime = { ...paid, cost: 2, daily: null, monthly: null, lifetime: 3 };
    const initial = reserveOperation(null, lifetime, today);
    assert.equal(initial.credits, 2);
    assert.equal(reserveOperation(initial, lifetime, today + 90 * 86400000), null);
    const paced = { ...paid, daily: null, monthly: 1000, cost: 1 };
    let state;
    for (let i = 0; i < 26; i++) state = reserveOperation(state, paced, today);
    assert.equal(state.creditsToday, 26);
    assert.equal(reserveOperation(state, paced, today), null);
});

test("applies Retry-After and blocks billing/auth failures; source errors remain isolated", async () => {
    const headers = new Headers({ "Retry-After": "120" });
    const store = shared();
    const failing = { ...github, id: "limited", load() { throw new ProviderError(429, headers); } };
    const aggregator = create({ store, select: () => [failing, { ...github, load: () => [raw()] }] });
    const result = await aggregator(spec);
    assert.equal(result.items[0].provider, "GitHub");
    const state = (await store.read(providerStateKey(failing))).value;
    assert.equal(state.retryAt, today + 120000);
    assert.equal(afterRequest(null, { now: today, error: new ProviderError(402) }).blocked, true);
    assert.equal(afterRequest(null, { now: today, error: new ProviderError(401) }).blocked, true);
    assert.equal(afterRequest(null, { now: today, error: new ProviderError(403, headers) }).retryAt, today + 120000);
});

test("does not use paid or unverified providers, providers without keys, or extractors in the source chain", async () => {
    let calls = 0;
    const load = () => { calls++; return [raw()]; };
    const safe = { ...github, load: () => [raw()] };
    const aggregator = create({ store: shared(), select: () => [{ ...paid, load }, safe], env: {} });
    assert.equal((await aggregator(spec)).items.length, 1);
    const noShared = create({ select: () => [{ ...paid, load }, safe], env: { MOCK_KEY: "mock-only" } });
    await noShared(spec);
    const unknown = create({ store: shared(), select: () => [{ ...paid, confirmedFree: false, load }, safe], env: { MOCK_KEY: "mock" } });
    await unknown(spec);
    assert.equal(calls, 0);
    assert.equal(creditedProviders.length, 11);
    const productionChain = selectProviders(spec);
    assert.ok(productionChain.every(provider => !provider.env));
    assert.ok(creditedProviders.find(provider => provider.id === "jina")?.extract);
    assert.ok(creditedProviders.find(provider => provider.id === "firecrawl")?.extract);
});

test("after cancellation, a departed topic starts no fallback", async () => {
    let fallback = 0;
    const controller = new AbortController();
    const aggregator = create({ select: () => [
        { ...github, load() { controller.abort(); throw new Error("gone"); } },
        { ...github, id: "fallback", load() { fallback++; return [raw()]; } },
    ] });
    await assert.rejects(aggregator(spec, { signal: controller.signal }), { name: "AbortError" });
    assert.equal(fallback, 0);
});

test("normalizes headline, RSS media, dates and tracking URLs without returning HTML", () => {
    const title = "OpenAI announces a long-term plan - Publisher";
    const rss = `<rss><channel><item><title>${title}</title><source>Publisher</source>
        <link>https://publisher.example/story?utm_source=search&amp;a=1</link>
        <pubDate>${new Date(today).toUTCString()}</pubDate><description><![CDATA[<a>Headline</a>]]></description>
        <media:content url="https://publisher.example/photo.png" medium="image"/></item></channel></rss>`;
    const [google] = parseFeed(rss, { google: true });
    assert.equal(google.title, "OpenAI announces a long-term plan");
    assert.equal(google.description, "");
    assert.equal(normalizeArticle(google, spec, github, today).canonicalUrl, "https://publisher.example/story?a=1");
    assert.equal(parseFeed(rss)[0].image, "https://publisher.example/photo.png");
    assert.equal(canonicalize("http://localhost/article"), "");
    assert.equal(canonicalize("https://127.0.0.1/article"), "");
    assert.equal(normalizeArticle(raw("Football match highlights"), spec, github, today), null);
});

test("extracts strictly bounded metadata and respects snippets and paywall markers", () => {
    const url = "https://publisher.example/article";
    assert.deepEqual(extractMetadata('<meta name="robots" content="nosnippet">', url), {});
    assert.deepEqual(extractMetadata('<script type="application/ld+json">{"@type":"NewsArticle","isAccessibleForFree":false}</script>', url), {});
    const found = extractMetadata('<meta property="og:image" content="/image.png"><meta property="og:description" content="A &amp; B">', url);
    assert.equal(found.imageUrl, "https://publisher.example/image.png");
    assert.equal(found.excerpt, "A & B");
});

test("each keyed adapter maps a mocked response and keeps credentials server-side", async () => {
    const fixtures = {
        gnews: { articles: [{ title: "Announcement", url: "https://example.com/post" }] },
        newsdata: { status: "success", results: [{ title: "Announcement", link: "https://example.com/post" }] },
        currents: { news: [{ title: "Announcement", url: "https://example.com/post" }] },
        worldnews: { news: [{ title: "Announcement", url: "https://example.com/post" }] },
        thenewsapi: { data: [{ title: "Announcement", url: "https://example.com/post" }] },
        mediastack: { data: [{ title: "Announcement", url: "https://example.com/post" }] },
        tavily: { results: [{ title: "Announcement", url: "https://example.com/post" }] },
        exa: { results: [{ title: "Announcement", url: "https://example.com/post" }] },
        serper: { news: [{ title: "Announcement", link: "https://example.com/post" }] },
        jina: { data: { content: "Announcement" } },
        firecrawl: { data: { markdown: "Announcement" } },
    };
    for (const provider of creditedProviders) {
        let requested;
        const context = {
            key: "mock-secret", signal: new AbortController().signal,
            fetch: async (url, options) => {
                requested = { url, options };
                return Response.json(fixtures[provider.id]);
            },
        };
        const result = provider.load ? await provider.load(spec, context)
            : await provider.extract("https://example.com/post", context);
        assert.equal(requested.url.protocol, "https:");
        assert.equal(requested.options.redirect, "error");
        assert.match(requested.url.href + JSON.stringify(requested.options.headers), /mock-secret/);
        assert.doesNotMatch(JSON.stringify(result), /mock-secret/);
        if (provider.load) assert.equal(result[0].link, "https://example.com/post");
    }
});

test("Google RSS uses canonical language parameters and follows only one same-endpoint redirect", async () => {
    const topic = getTopic("Anthropic", "fr-FR");
    const requested = [];
    const context = { fetch: async url => {
        requested.push(url);
        if (requested.length === 1) return new Response(null, {
            status: 302, headers: { location: "/rss/search?q=Anthropic&hl=fr&gl=FR&ceid=FR:fr" },
        });
        return new Response("<rss><channel></channel></rss>");
    } };
    assert.deepEqual(await googleNews(topic, context), []);
    assert.equal(requested[0].searchParams.get("hl"), "fr");
    assert.equal(requested[1].hostname, "news.google.com");
    let calls = 0;
    await assert.rejects(googleNews(topic, { fetch: async () => {
        calls++;
        return new Response(null, { status: 302, headers: { location: "https://example.com/rss/search" } });
    } }), /Unexpected provider redirect/);
    assert.equal(calls, 1);
});


test("RSS extracts inline editorial media and ignores tiny tracking pixels", () => {
    const [row] = parseFeed('<rss><channel><item><title>News</title><link>https://publisher.example/story</link><description><![CDATA[<img src="https://publisher.example/pixel.gif" width="1" height="1"><img src="https://publisher.example/hero.jpg" width="1200" height="675">]]></description></item></channel></rss>', { base: "https://publisher.example/feed" });
    assert.equal(row.image, "https://publisher.example/hero.jpg");
    assert.equal(row.imageKind, "rss");
});
