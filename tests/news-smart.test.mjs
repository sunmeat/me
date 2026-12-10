import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { TOPICS } from "../src/shared/news-topics.js";
import { articleBrand, brandImagePath, newsBrands } from "../src/shared/news-brands.js";
import { getTopic } from "../server/news/topics.js";
import { createAggregator, newsCacheKey } from "../server/news/aggregate.js";
import { normalizeArticle } from "../server/news/articles.js";
import { articleQuality, editorialExcerpt, cleanNewsText, editorialImpact, editorialIssue } from "../server/news/quality.js";
import { memoryStore, update } from "../server/news/store.js";
import { ProviderError } from "../server/news/http.js";

const now = Date.parse("2026-12-10T10:00:00Z");
const day = 86400000;
const publicProvider = { label: "Engineering News", id: "public", averageMs: 500, cost: 0 };
const excerpt = "The engineering team released tools so developers can diagnose application failures in production. The update also explains how to migrate existing projects and how to measure startup performance.";
const raw = (title, options = {}) => ({
    title, description: excerpt, source: "Engineering News",
    link: `https://example.org/${encodeURIComponent(title)}`, publishedAt: new Date(now - 60000).toISOString(), ...options,
});
const normalize = (title, topic, description = excerpt) => normalizeArticle(raw(title, { description }),
    getTopic(topic, "en-US"), publicProvider, now);

test("64 stable configurations include bounded provider queries, aliases, sources and criteria", () => {
    const ids = new Set();
    for (const topic of TOPICS) {
        const spec = getTopic(topic, "en-US");
        ids.add(spec.id);
        assert.ok(spec.primary.length >= 3 && spec.synonyms.length && spec.feeds.length, topic);
        assert.ok(spec.repositories.length && spec.contextTerms.length && spec.exclude.length, topic);
        assert.match(spec.googleQuery, / OR /);
        assert.match(spec.expandedGoogleQuery, /when:30d/);
        assert.doesNotMatch(spec.search, / OR |when:/);
    }
    assert.equal(ids.size, 64);
});

test("research accepts Android aliases, each technology of merged tags, and disambiguates short terms", () => {
    assert.ok(normalize("Android Studio adds tools for SDK developers", "Android Development"));
    assert.ok(normalize("Android rolls out a new platform release", "Android Development"));
    assert.ok(normalize("AndroidX updates navigation libraries", "Android Development"));
    assert.ok(normalize("Jetpack Compose introduces a new UI toolkit", "Android Development"));
    assert.ok(normalize("Django adds a new migration feature", "Python & Django & FastAPI"));
    assert.equal(normalize("FastAPI rolls out dependency changes", "Python & Django & FastAPI"), null);
    assert.ok(normalize("NextJS adds a new framework update", "React & Next.js"));
    assert.ok(normalize("RAG retrieves better evidence for an LLM", "RAG & Vector Search"));
    assert.ok(normalize("MCP adds tools for agents", "Model Context Protocol (MCP)"));
    for (const [title, topic] of [["Fans react to the finale","React & Next.js"], ["Taylor Swift announces live shows", "iOS & SwiftUI"],
        ["MCP publishes council policy", "Model Context Protocol (MCP)"], ["The green rag is a household item", "RAG & Vector Search"],
        ["Android television Black Friday deals", "Android Development"]]) {
        assert.equal(normalize(title, topic, "This story covers the latest developments and observations in the area."), null);
    }
});

test("rejects empty changelogs, headlines repeated as text, HTML chrome and accepts a substantive release", () => {
    assert.equal(editorialExcerpt("v2.1.336", excerpt, { official: true }), "");
    assert.equal(editorialExcerpt("Claude Code v2.1.336", "Full changelog\n\nclick here", { official: true }), "");
    assert.equal(editorialExcerpt("Android Studio released today", "Android Studio released today"), "");
    assert.equal(editorialExcerpt("Android Studio released today", "<nav>Read more</nav><p>Subscribe</p>"), "");
    assert.ok(editorialExcerpt("Android Studio releases a new debugger", excerpt));
    assert.ok(editorialExcerpt("Android Studio releases a new debugger",
        "The new debugger makes it easier to diagnose stalled application launches across processes.", { official: true }));
});

test("uses qualified cached news immediately and cleans the old cache before counting; ranks newer items first", async () => {
    const local = memoryStore();
    const topic = getTopic("Android Development", "en-US");
    const old = normalizeArticle(raw("Android Studio debuts a memory debugger", {
        publishedAt: new Date(now - 12 * day).toISOString(),
    }), topic, publicProvider, now);
    assert.ok(old);
    assert.equal(normalizeArticle(raw("Android adds another SDK", { publishedAt: new Date(now - 31 * day).toISOString() }),
        topic, publicProvider, now), null);
    await update(local, newsCacheKey(topic), () => ({
        items: [{ ...old, title: "v2.1.336", excerpt: "", description: "" }], savedAt: now, expiresAt: now + day,
    }));
    let scans = 0;
    const load = createAggregator({ store: null, local, now: () => now, log: () => {}, select: () => [{
        ...publicProvider, async load() {
            scans++;
            return [raw("Android Studio debuts a memory debugger", { publishedAt: old.publishedAt }),
                raw("Android Studio ships updated device tools")];
        },
    }] });
    const first = await load(topic);
    assert.deepEqual(first.items.map(item => item.title), [
        "Android Studio ships updated device tools", "Android Studio debuts a memory debugger",
    ]);
    assert.deepEqual((await load(topic)).items, first.items);
    assert.equal(scans, 1);
    await update(local, newsCacheKey(topic), () => ({ items: [], savedAt: now, expiresAt: now + day }));
    assert.equal((await load(topic)).items.length, 2);
    assert.equal(scans, 2);
});

test("related tags share official feed fetches and background requests never use metered providers", async () => {
    const local = memoryStore();
    const store = { ...local, shared: true };
    let calls = 0;
    let metered = 0;
    const load = createAggregator({ store, now: () => now, log: () => {}, env: { FAKE: "fixture" }, select: () => [{
        ...publicProvider, id: "official-rss", official: true, feedUrl: "https://example.org/feed.xml",
        async load() { calls++; return [raw("Android Studio publishes a Kotlin compiler update")]; },
    }, {
        ...publicProvider, id: "metered", cost: 1, env: "FAKE", production: true, confirmedFree: true, daily: 100,
        async load() { metered++; return []; },
    }] });
    for (const title of ["Android Development", "Kotlin & Multiplatform"]) {
        const result = await load(getTopic(title, "en-US"), { allowCredits: false, prefetch: true });
        assert.equal(result.items.length, 1);
    }
    assert.equal(calls, 1);
    assert.equal(metered, 0);
});

test("separates empty feeds, quota limits and errors without filling background cache with a negative result", async () => {
    const make = (source, local = memoryStore()) => createAggregator({ store: null, local, now: () => now, log: () => {},
        select: () => [{ ...publicProvider, load: source }] });
    const topic = getTopic("OpenAI", "en-US");
    assert.equal((await make(async () => [])(topic)).unavailable, false);
    assert.equal((await make(async () => { throw new ProviderError(429, new Headers()); })(topic)).quota, true);
    const store = memoryStore();
    const empty = make(async () => [], store);
    assert.equal((await empty(topic, { allowCredits: false, prefetch: true })).items.length, 0);
    assert.equal((await store.read(newsCacheKey(topic))).value.expiresAt, undefined);
});

test("matches a named product or technology in an article ahead of the category and ships raster equivalents", async () => {
    for (const [title, tag, id] of [
        ["Suno launches a new music generation tool", "AI Music Generation", "suno"],
        ["ACE Studio launches voice editing tools", "AI Music Generation", "ace-studio"],
        ["Django publishes new releases", "Python & Django & FastAPI", "django"],
        ["Claude Code releases a new agent SDK", "Anthropic", "claude-code"],
    ]) {
        const brand = articleBrand({ title, tags: [tag] });
        assert.equal(brand.id, id);
        assert.ok((await readFile(new URL(`../public${brandImagePath(brand, "png")}`, import.meta.url))).length > 0);
    }
    assert.ok(newsBrands.filter(brand => brand.logo).length >= 20);
    assert.equal(newsBrands.find(brand => brand.id === "openai").logo, "");
    assert.equal(articleQuality({ ...raw("v2.1.336"), originalUrl: "https://example.org/a" }), false);
});

test("blocks all GitHub release URLs/providers and rejects raw technical logs", async () => {
    const spec = getTopic("Anthropic", "en-US");
    const title = "anthropic-sdk-python v2.20.0";
    const log = "* **api:** add project filtering and grouping to the usage and cost reports * **api:** add telemetry destinations * **client:** record resource IDs on spans for union responses";
    const release = raw(title, { description: log, link: "https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.20.0" });
    assert.equal(normalizeArticle(release, spec, publicProvider, now), null);
    assert.equal(editorialExcerpt(title, log, { official: true }), "");
    const old = { title, excerpt: log, description: log, providerId: "github", source: "Anthropic", originalUrl: release.link, publishedAt: release.publishedAt };
    assert.equal(articleQuality(old), false);
    assert.equal(articleQuality({ ...old, title: "Anthropic announces a new model", excerpt, providerId: "official-rss" }), false);
    const local = memoryStore();
    await update(local, newsCacheKey(spec), () => ({ items: [old], expiresAt: now + day, savedAt: now }));
    const load = createAggregator({ store: null, local, now: () => now, log() {}, select: () => [{ ...publicProvider,
        load: async () => [raw("Anthropic announces a new Claude model")] }] });
    const result = await load(spec);
    assert.deepEqual(result.items.map(a => a.title), ["Anthropic announces a new Claude model"]);
    assert.ok(editorialImpact({ title: "Anthropic unveils a new model" }) > editorialImpact({ title: "Anthropic fixes a telemetry bug" }));
    assert.equal(cleanNewsText("**New tools** for developers.\n* More features"), "New tools for developers.\n• More features");
});

test("rejects Show HN, Ask HN, repository links and community questions, even from another provider", async () => {
    const spec = getTopic("AI Agents", "en-US");
    const title = "Show HN: Experimenting with agentic AI to create a new browser engine";
    const body = "Hi. I'm trying to experiment with agentic AI for it to create a completely new browser engine. The agent selected Rust as the language to create it. Let me know what your think about it. Thanks :)";
    const fixture = raw(title, { description: body, link: "https://github.com/example/browser-engine" });
    assert.equal(normalizeArticle(fixture, spec, publicProvider, now), null);
    const saved = { title, excerpt: body, source: "github.com", providerId: "hacker-news", originalUrl: fixture.link, publishedAt: fixture.publishedAt };
    assert.equal(articleQuality(saved), false);
    assert.equal(editorialIssue({ title: "Ask HN: Which AI agent should I use?", originalUrl: "https://example.org/news" }), "community_post");
    assert.equal(editorialIssue({ title: "AI agent update", originalUrl: "https://github.com/example/agent/discussions/5" }), "community_source");
    assert.equal(editorialIssue({ title: "AI agent update", originalUrl: "https://github.com/example/agent/issues/5" }), "community_source");
    assert.equal(editorialIssue({ title: "AI agent update", originalUrl: "https://github.com/example/agent/pull/5" }), "community_source");
    assert.equal(editorialIssue({ title: "AI agent update", originalUrl: "https://news.ycombinator.com/item?id=123" }), "community_source");
    assert.equal(editorialIssue({ title: "My agent experiment", excerpt: body }), "community_post");
    assert.equal(editorialIssue({ title: "GitHub announces new Copilot tools", originalUrl: "https://github.blog/news/copilot" }), "");
    const local = memoryStore();
    await update(local, newsCacheKey(spec), () => ({ items: [saved], expiresAt: now + day, savedAt: now }));
    const load = createAggregator({ store: null, local, now: () => now, log() {}, select: () => [{ ...publicProvider,
        load: async () => [raw("AI agents get a new orchestration platform")] }] });
    assert.deepEqual((await load(spec)).items.map(a => a.title), ["AI agents get a new orchestration platform"]);
});

test("editorial policy rejects tutorials, promotions, rumors, job listings and DEV community", () => {
    for (const [title, reason] of [
        ["How to build an AI agent with OpenAI", "tutorial"],
        ["10 best prompts for ChatGPT", "seo_listicle"],
        ["OpenAI coupon code for ChatGPT", "promotion"],
        ["Rumors about the next OpenAI model", "rumor"],
        ["OpenAI is now hiring engineers", "recruitment"],
        ["OpenAI announces a minor update", "minor_update"],
    ]) assert.equal(editorialIssue({ title, excerpt }), reason, title);
    assert.equal(editorialIssue({ title: "OpenAI announces a new model", originalUrl: "https://dev.to/user/new-model" }), "low_value_source");
    assert.equal(editorialIssue({ title: "OpenAI launches a new model", originalUrl: "https://openai.com/news/model" }), "");
});
test("compares multiple sources even after reaching the first source's card count", async () => {
    const topic = getTopic("OpenAI", "en-US"), calls = [];
    const load = createAggregator({ store: null, now: () => now, log() {}, select: () => [
        { ...publicProvider, id: "first", load: async () => {
            calls.push("first");
            return Array.from({ length: 12 }, (_, i) => raw("OpenAI update " + ["apple","banana","cherry","date","fig","grape","lemon","mango","orange","pear","plum","kiwi"][i]));
        }},
        { ...publicProvider, id: "second", load: async () => {
            calls.push("second");
            return [raw("OpenAI unveils a new frontier model", { link: "https://openai.com/news/new-model" })];
        }},
    ] });
    const result = await load(topic);
    assert.deepEqual(calls, ["first","second"]);
    assert.equal(result.items[0].title, "OpenAI unveils a new frontier model");
});
