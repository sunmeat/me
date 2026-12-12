import { generateKeyPairSync } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { collectNews } from "../server/news/collection.js";
import { feedCatalog } from "../server/news/feed-catalog.js";
import { editorialIssue } from "../server/news/quality.js";
import { discover, rotate } from "../server/news/rotation.js";
import { firestoreStore, memoryStore, update } from "../server/news/store.js";
import { telegramConfig } from "../server/telegram/config.js";
import { createPublisher } from "../server/telegram/publisher.js";
import { publicationSchedule, utcSlot } from "../server/telegram/publication-scheduler.js";
import { publicationRepository } from "../server/telegram/publication-repository.js";
import { equivalent, rankArticles } from "../server/telegram/ranking.js";

const start = Date.parse("2026-12-12T04:00Z");
const interval = 1800000;
const config = { ...telegramConfig({}), chatId: "@sample", configured: true, enabled: true, dryRun: false };
function story(n, at = start, changes = {}) {
    return { id: String(n), title: `Lab${n} raises funding for AI project Project${n} with Partner${n}`,
        source: "TechSpot", originalUrl: "https://www.techspot.com/news/" + n,
        excerpt: "The investment will fund local voice models for hospitals.",
        tags: [], language: "en", publishedAt: new Date(at - 60000).toISOString(), ...changes };
}
const stories = (count, at, offset = 0) => Array.from({ length: count }, (_, i) => story(i + offset, at));

function harness(at = start) {
    const memory = memoryStore();
    const store = { ...memory, shared: true, write(key, data, version) {
        assert.ok(Buffer.byteLength(JSON.stringify(data)) < 1040000);
        return memory.write(key, JSON.parse(JSON.stringify(data)), version);
    } };
    const events = [];
    const record = (type, value) => {
        events.push([type, value]);
        return { status: "published", messageId: events.length };
    };
    const api = { at, store, events, state: () => publicationRepository(store).state(),
        run: (items = [], options = {}) => createPublisher({
            store, config, now: () => api.at, logger() {}, checkAccess: async () => ({ status: "ok" }),
            send: async (_, message) => record("send", message),
            sendText: async message => record("edition", message),
            collect: async (_, params) => {
                events.push(["collect", params.mode]);
                return typeof items === "function" ? items(params) : items;
            }, ...options,
        })(),
    };
    return api;
}

test("short trusted excerpt, new catalog domain, no tag or standard launch verb", () => {
    const items = ["SmallLab halves the price of its AI assistant", "A neural network finds new protein structures",
        "An AI startup doubles its free context window"].map((title, i) => story(i, start, { title }));
    assert.equal(rankArticles(items, config, start).length, 3);
    assert.deepEqual(rankArticles([story(3, start, { language: "fr" }),
        story(4, start, { eventAt: new Date(start - 50 * 3600000).toISOString() })], config, start), []);
});

test("rejects maintenance, ads, changelogs, GitHub and weekly roundups while allowing news releases", () => {
    for (const title of ["AI tool patch release", "Changelog for AI Studio", "Sponsored AI announcement",
        "The Week’s 10 Biggest Funding Rounds: AI"]) assert.ok(editorialIssue({ title }), title);
    for (const originalUrl of ["https://github.com/a/b/releases/tag/v1", "https://openai.com/changelog/2026",
        "https://openai.com/docs/models"]) assert.ok(editorialIssue({ originalUrl }));
    assert.equal(editorialIssue({ title: "AI startup releases its first speech model" }), "");
});

test("matching model launches normalize nonbreaking hyphens while distinct changes survive", () => {
    const ranked = ["Introducing GPT‑6.3 Astra", "OpenAI launches GPT-6.3 Astra with video perception",
        "OpenAI cuts the price of GPT-6.3 Astra", "OpenAI opens access to GPT-6.3 Astra",
        "OpenAI launches a new Codex assistant", "OpenAI releases GPT-6.4 Astra"].map((title, i) =>
        rankArticles([story(i, start, { title })], config, start)[0]);
    assert.ok(equivalent(ranked[0], ranked[1]));
    for (const change of ranked.slice(2)) assert.equal(equivalent(ranked[0], change), false);
});

test("two warm cycles use serialized ready messages before collection, preserve overflow and await writes", async () => {
    const h = harness();
    const first = await h.run(stories(35));
    assert.equal(first.prepared, 20);
    assert.equal(first.queueAfter, 15);
    for (let i = 1; i <= 2; i++) {
        const pending = (await h.state()).entries.filter(e => e.status === "pending");
        h.at += interval;
        h.events.length = 0;
        const out = await h.run(stories(15, h.at, i * 100));
        assert.deepEqual(h.events[0], ["send", pending[0].message]);
        assert.equal(h.events.at(-1)[0], "collect");
        assert.equal(out.queueBefore, pending.length);
        assert.equal(out.queueAfter, 20);
        assert.equal((await h.state()).completedSlot, utcSlot(h.at));
        assert.ok(out.posts > 0 && out.posts <= 5);
    }
});

for (const [kind, time] of [["morning", "2026-12-12T07:00Z"], ["afternoon", "2026-12-12T13:00Z"],
    ["evening", "2026-12-12T19:00Z"], ["weekly", "2026-12-13T10:00Z"]]) {
    test(kind + " is prepared one cycle early, sent exactly once with jitter, then replenished", async () => {
        const target = Date.parse(time);
        const h = harness(target - interval + 300000);
        await h.run(stories(18, h.at));
        const draft = (await h.state()).preparedEdition;
        assert.ok(draft.id.endsWith(kind));
        h.events.length = 0;
        h.at = target - 300000;
        assert.equal(publicationSchedule(h.at).kind, kind);
        const results = await Promise.all([h.run(), h.run()]);
        assert.ok(results.some(r => r.status === "published"));
        assert.deepEqual(h.events[0], ["edition", draft.message]);
        assert.equal(h.events.at(-1)[0], "collect");
        h.at = target + 300000;
        assert.equal(publicationSchedule(h.at).kind, kind);
        assert.equal((await h.run()).reason, "slot_already_published");
        assert.equal(h.events.length, 2);
    });
}

test("a missing edition does not stop ordinary delivery", async () => {
    const h = harness(Date.parse("2026-12-12T06:30Z"));
    await h.run(stories(2, h.at));
    h.at += interval;
    h.events.length = 0;
    assert.equal((await h.run()).posts, 1);
    assert.deepEqual(h.events.map(e => e[0]), ["send", "collect"]);
});

test("Telegram 429 retains content, collects, then retries after cooldown", async () => {
    const h = harness();
    await h.run(stories(2));
    h.at += interval;
    const out = await h.run([story(4)], { send: async () => ({ status: "pending", retryMs: 60000 }) });
    assert.equal(out.status, "pending");
    assert.equal(out.queueAfter, 2);
    const retry = (await h.state()).entries.find(e => e.status === "pending" && e.attempts);
    h.at += interval;
    let retried;
    await h.run([], { send: async a => { retried = a.id; return { status: "published", messageId: 25 }; } });
    assert.equal(retried, retry.id);
});

test("uncertain transport and source outage are independent and cannot duplicate a delivery", async () => {
    const h = harness();
    await h.run(stories(3));
    h.at += interval;
    const out = await h.run(() => { throw Error(); }, { send: async () => { throw Error(); } });
    assert.equal(out.status, "uncertain");
    assert.equal(out.collectionReason, "sources_unavailable");
    h.at += interval;
    const next = await h.run(() => { throw Error(); });
    assert.equal(next.posts, 1);
    assert.equal(next.queueAfter, 0);
    assert.equal((await h.state()).entries.filter(e => e.status === "uncertain").length, 1);
});

test("partial collection, expiry, storage outage and daily capacity", async () => {
    const h = harness();
    const out = await h.run(({ log }) => {
        log({ timedOut: true, workingSources: 1 });
        return stories(4);
    });
    assert.equal(out.collectionReason, "collection_timeout");
    assert.equal(out.queueAfter, 3);
    h.at += interval;
    const limited = await h.run([], { config: { ...config, limitPerDay: 1 } });
    assert.equal(limited.reason, "daily_limit");
    assert.equal(limited.queueAfter, 3);
    h.at += 49 * 3600000;
    const expired = await h.run();
    assert.equal(expired.rejectedPending.expired, 3);
    assert.equal(expired.posts, 0);
    const failed = await h.run([], { store: { shared: true, read: async () => { throw Error(); } } });
    assert.equal(failed.status, "storage_unavailable");
});

test("a fresh story outranks older reserves", async () => {
    const h = harness();
    await h.run(stories(4, h.at - 13 * 3600000));
    h.at += interval;
    await h.run([story(9, h.at)]);
    h.at += interval;
    await h.run();
    assert.ok(h.events.at(-2)[1].text.includes("Lab9"));
});

test("conditional refresh reuses a short RSS item's encoded content and isolates failed providers", async () => {
    const store = memoryStore();
    let calls = 0;
    const reports = [];
    const fetcher = async (url, options) => {
        if (url.hostname === "news.google.com") return new Response("", { status: 429 });
        if (url.hostname !== "openai.com") return new Response("", { status: 500 });
        if (++calls > 1) {
            assert.equal(options.headers["If-None-Match"], "abc");
            return new Response(null, { status: 304 });
        }
        return new Response(`<rss><channel><item><title>OpenAI adds a voice translator</title>
            <link>https://openai.com/news/voice</link><pubDate>${new Date(start).toUTCString()}</pubDate>
            <description>Voice</description><content:encoded><![CDATA[<p>Teams can translate live meetings into ten languages using the new audio assistant.</p>]]></content:encoded>
            </item></channel></rss>`, { headers: { etag: "abc" } });
    };
    for (const at of [start, start + interval]) {
        const items = await collectNews(store, { at, fetcher, log: x => reports.push(x) });
        assert.ok(items[0].excerpt.includes("live meetings"));
    }
    assert.equal(reports[0].searchLimited, true);
    assert.equal(reports[1].unchanged, 1);
    assert.ok(Object.values(reports[0].failed).includes(500));
});

test("exhausted and rate-limited adapters yield to another confirmed free adapter", async () => {
    const store = { ...memoryStore(), shared: true };
    const providers = ["empty", "busy", "free"].map(id => ({ id, label: id, env: "MOCK", production: true,
        confirmedFree: true, daily: 10, cost: 1, load: async () => {
            if (id === "busy") throw { status: 429 };
            return [];
        } }));
    await update(store, "provider:empty:global", () => ({ retryAt: Date.now() + interval }));
    const calls = [];
    const report = await discover({ store, providers, slot: 0, mode: "critical", topics: [{}], allowCredits: true,
        stop: new AbortController().signal, env: { NEWS_ZERO_COST_MODE: "false", MOCK: "stub" },
        source: async (label, load) => { calls.push(label); await load({}).catch(() => {}); } });
    assert.deepEqual(calls, ["busy", "free"]);
    assert.equal(report.quotaExhausted, 1);
});

test("rotation is bounded, eventually covers all feeds and adds no schedule", () => {
    const stats = {};
    for (let i = 0; i < 24; i++) {
        const at = start + interval * i;
        const batch = rotate(feedCatalog, stats, at, "normal");
        assert.equal(batch.length, 32);
        for (const f of batch) stats[f.label] = { checked: at };
    }
    assert.equal(Object.keys(stats).length, feedCatalog.length);
    assert.equal(new Set(feedCatalog.map(f => f.url)).size, feedCatalog.length);
    assert.equal(JSON.parse(readFileSync("vercel.json")).crons, undefined);
    assert.doesNotMatch(readFileSync(".github/workflows/telegram-news.yml", "utf8"), /schedule:/);
});

test("cold weekly edition covers all stories without repeating them as ordinary posts", async () => {
    const h = harness(Date.parse("2026-12-13T10:00Z"));
    const out = await h.run(stories(15, h.at));
    assert.equal(out.posts, 1);
    assert.equal(out.queueAfter, 0);
    assert.deepEqual(h.events.map(e => e[0]), ["collect", "edition", "collect"]);
});

test("midnight jitter shares a Kyiv day and two autumn slots stay distinct", () => {
    const early = publicationSchedule(Date.parse("2026-12-12T21:55:00Z"));
    const late = publicationSchedule(Date.parse("2026-12-12T22:05:00Z"));
    assert.equal(early.day, "2026-12-13");
    assert.equal(early.slot, late.slot);
    assert.notEqual(utcSlot(Date.parse("2026-10-25T00:30Z")), utcSlot(Date.parse("2026-10-25T01:30Z")));
});

test("Firestore REST payloads survive a new client and stale CAS writes fail closed", async () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const env = { NEWS_FIRESTORE_SPARK: "true", NEWS_FIRESTORE_SERVICE_ACCOUNT: JSON.stringify({
        private_key: privateKey.export({ format: "pem", type: "pkcs8" }),
        project_id: "mock-project", client_email: "local@example.invalid",
    }) };
    const docs = new Map();
    let sequence = 0;
    const fetcher = async (url, init) => {
        const { hostname, pathname, searchParams } = new URL(url);
        if (hostname === "oauth2.googleapis.com") return Response.json({ access_token: "mock", expires_in: 3600 });
        assert.equal(hostname, "firestore.googleapis.com");
        assert.match(pathname, /\/newsCacheV2\/[0-9a-f]{64}$/);
        const doc = docs.get(pathname);
        if (init.method !== "PATCH") return doc ? Response.json(doc) : new Response(null, { status: 404 });
        if (doc ? searchParams.get("currentDocument.updateTime") !== doc.updateTime :
            searchParams.get("currentDocument.exists") !== "false") return new Response(null, { status: 412 });
        const data = JSON.parse(init.body);
        assert.ok(Buffer.byteLength(data.fields.payload.stringValue) < 1040000);
        docs.set(pathname, { ...data, updateTime: String(++sequence) });
        return Response.json({});
    };
    const client = () => firestoreStore(env, fetcher);
    const h = harness();
    const first = await h.run(stories(25), { store: client() });
    const snapshot = await client().read("telegram:v1:queue");
    assert.equal(snapshot.value.entries.filter(e => e.message).length, first.queueAfter);
    h.at += interval;
    const next = await h.run(stories(10, h.at, 100), { store: client() });
    assert.equal(next.queueBefore, first.queueAfter);
    assert.equal(next.status, "published");
    assert.equal(await client().write("telegram:v1:queue", {}, snapshot.version), false);
    assert.equal((await publicationRepository(client()).state()).dailyCount, first.posts + next.posts);
});

test("distinct failure reasons and no work after the response", async () => {
    for (const [reason, input] of [
        ["editorial_rejection", [story(1, start, { title: "AI dependency bump" })]],
        ["sources_unavailable", () => { throw Error(); }],
        ["quota_exhausted", ({ log }) => { log({ quotaExhausted: 1, workingSources: 0 }); return []; }],
        ["collection_timeout", ({ log }) => { log({ timedOut: true }); return []; }],
    ]) {
        const h = harness();
        const result = await h.run(input);
        assert.equal(result.reason, reason);
        assert.notEqual(result.status, "no_news");
        assert.equal((await h.state()).owner, null);
    }
    const h = harness();
    const tasks = [];
    const out = await h.run(async () => {
        await new Promise(resolve => setImmediate(resolve));
        tasks.push("collected");
        return [];
    });
    tasks.push("returned");
    assert.equal(out.status, "no_news");
    assert.deepEqual(tasks, ["collected", "returned"]);
});

test("internal model risk coverage is checked against history and the existing reserve", async () => {
    const { readyQueue } = await import("../server/telegram/prefetch.js");
    const entries = ["Anthropic shares AI risk update based on data from internal ‘Model 7’",
        'Anthropic raises automated AI research risk to "uncertain" after internal "Model 7" crosses warning threshold',
        "Anthropic launches Model 7 for paid users", "OpenAI publishes Model 7 safety evaluations",
        "Anthropic publishes a Model 8 risk assessment"].map((title, i) => {
        const [article] = rankArticles([story(i, start, { title })], config, start);
        return { ...article, article, status: "pending" };
    });
    assert.deepEqual(readyQueue({ entries }, config, start, {}).map(e => e.id).sort(), ["0", "2", "3", "4"]);
    entries[0].status = "published";
    assert.deepEqual(readyQueue({ entries }, config, start, {}).map(e => e.id).sort(), ["2", "3", "4"]);
});

test("an unavailable archive cannot block next edition from current items", async () => {
    const h = harness(Date.parse("2026-12-12T06:30Z"));
    const store = { ...h.store, read: async key => {
        if (key.startsWith("telegram:v2:archive:")) throw Error("unavailable");
        return h.store.read(key);
    } };
    const out = await h.run(stories(10, h.at), { store });
    assert.equal(out.collectionReason, "storage_error");
    assert.equal((await h.state()).preparedEdition.id, "2026-12-12:morning");
});
