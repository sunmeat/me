import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createTelegramHandler } from "../api/telegram/publish.js";
import { newsCacheKey } from "../server/news/aggregate.js";
import { memoryStore, update } from "../server/news/store.js";
import { getTopic } from "../server/news/topics.js";
import { publicationDay, telegramConfig } from "../server/telegram/config.js";
import { formatPublication, hashtags } from "../server/telegram/message-formatter.js";
import { createPublisher } from "../server/telegram/publisher.js";
import { publicationRepository } from "../server/telegram/publication-repository.js";
import { equivalent, looksEnglish, rankArticles, rotatingTopics } from "../server/telegram/ranking.js";
import { checkTelegramAccess, sendPublication } from "../server/telegram/telegram-client.js";

const start = Date.parse("2026-12-10T14:00:00Z");
const secret = "local-test-secret-no-real-credentials";
const config = options => ({
    ...telegramConfig({ TELEGRAM_ENABLED: "true", TELEGRAM_DRY_RUN: "false", TELEGRAM_LIVE_APPROVED: "true" }),
    token: "fake-token", secret, chatId: "@fakechannel", configured: true, ...options,
});
const createTestPublisher = options => createPublisher({ checkAccess: async () => ({ status: "ok" }), logger() {}, ...options });
const withStore = () => ({ ...memoryStore(), shared: true });
const item = (n = 1, fields = {}) => ({
    id: String(n), title: ["", "OpenAI releases a new frontier model for robotics",
        "OpenAI announces an update for Codex and its developer tools",
        "OpenAI introduces a benchmark for its new speech system"][n],
    excerpt: "OpenAI has trained a new system for developers. The model is available to teams and includes new tools.",
    source: "OpenAI", providerId: "official-rss", provider: "OpenAI", publishedAt: new Date(start - 90000).toISOString(),
    language: "en", category: "Companies", tags: ["OpenAI"], relevanceScore: 90,
    originalUrl: `https://openai.com/news/story-${n}`, ...fields,
});
const seed = (store, items) => update(store, newsCacheKey(getTopic("OpenAI", "en-US")), () => ({ items }));
const ok = () => Response.json({ ok: true, result: { message_id: 42 } });
const failedPhoto = () => Response.json({ ok: false, error_code: 400, description: "Bad Request: invalid photo" }, { status: 400 });

test("safe defaults, Kyiv publication day, English and relevance screening, and opt-in for credits", () => {
    const defaults = telegramConfig({});
    assert.equal(defaults.enabled, false);
    assert.equal(defaults.dryRun, true);
    assert.equal(defaults.allowCredits, false);
    assert.equal(defaults.configured, false);
    assert.equal(telegramConfig({ TELEGRAM_ENABLED: "true", TELEGRAM_DRY_RUN: "false" }).dryRun, true);
    assert.equal(publicationDay(Date.parse("2026-12-10T22:00:00Z")), "2026-12-11");
    assert.equal(looksEnglish("The team has announced a new model for developers."), true);
    assert.equal(looksEnglish("Anthropic lance son nouveau modèle avec des outils pour les entreprises."), false);
    assert.equal(looksEnglish("OpenAI は新しいモデルを発表しました。"), false);
    const input = [item(), item(2, { providerId: "exa" }), item(3, { title: "ChatGPT election rally announced by politicians" }),
        item(3, { publishedAt: "" }), item(3, { publishedAt: "2026-12-03" }), item(2, { excerpt: "Описание модели." })];
    assert.deepEqual(rankArticles(input, config(), start).map(article => article.id), ["1"]);
    assert.deepEqual(rankArticles(input, config({ allowCredits: true }), start).map(article => article.id), ["1", "2"]);
});

test("formats escaped HTML, 900-character Unicode-safe captions, inline buttons and relevant hashtags", () => {
    const article = { ...item(), title: "OpenAI releases a new frontier model <&> for robotics", official: true,
        excerpt: ("The update adds new tools for teams & partners 🚀. ").repeat(90) + "\n\nThe second paragraph is longer." };
    const output = formatPublication(article, start, "@fakechannel");
    assert.ok(output.text.length <= 900);
    assert.match(output.text, /&lt;&amp;&gt;/);
    assert.match(output.text, /&amp;/);
    assert.equal(output.text.isWellFormed(), true);
    assert.equal(output.allow_paid_broadcast, false);
    assert.equal(output.parse_mode, "HTML");
    assert.deepEqual(output.reply_markup.inline_keyboard.map(([button]) => button.url),
        [article.originalUrl]);
    assert.doesNotMatch(output.text, /Source:|#BreakingNews|#Robotics/);
    assert.ok(hashtags(article, start, "@fakechannel").includes("#BreakingNews@fakechannel"));
    assert.ok(hashtags(article, start, "@fakechannel").includes("#Robotics@fakechannel"));
    assert.equal(hashtags(article, start + 6 * 3600000, "@fakechannel").includes("#BreakingNews@fakechannel"), false);
});

test("deduplicates canonical links, normalized headlines and same-event headlines", () => {
    const titles = [item(), item(2, { title: "OpenAI: Releases a New Frontier Model for Robotics!" }),
        item(3, { title: "OpenAI introduces frontier robotics model for developers" }),
        item(2, { originalUrl: `${item().originalUrl}?utm_medium=feed` })];
    const results = titles.map(article => rankArticles([article], config(), start)[0]);
    assert.equal(equivalent(results[0], results[1]), true);
    assert.equal(equivalent(results[0], results[2]), true);
    assert.equal(equivalent(results[0], results[3]), true);
});

test("dry run previews cached English news without writes, provider fetch, bot calls or secrets", async () => {
    const store = withStore();
    await seed(store, [item()]);
    const readOnly = { ...store, write: async () => assert.fail("Dry run attempted write") };
    const publisher = createTestPublisher({
        config: config({ dryRun: true, enabled: false }), store: readOnly, now: () => start,
        aggregator: async () => assert.fail("Dry run attempted provider call"), send: async () => assert.fail("Dry run attempted send"),
    });
    const out = await publisher();
    assert.equal(out.status, "dry_run");
    assert.equal(out.candidates[0].image, "branded_fallback");
    assert.deepEqual(out.candidates[0].buttons, ["📖 Read full article"]);
    assert.doesNotMatch(JSON.stringify(out), /fake-token|local-test-secret/);
    assert.equal((await publicationRepository(store).state()).entries.length, 0);
});

test("concurrent workers enqueue at most two and persist history, daily limit and minimum interval", async () => {
    const store = withStore();
    await seed(store, [item(), item(2), item(3)]);
    let now = start;
    let sends = 0;
    const send = async () => ({ status: "published", messageId: ++sends });
    const worker = () => createTestPublisher({ config: config({ limitPerDay: 2 }), store, send, now: () => now, aggregator: async () => ({ items: [] }) });
    const results = await Promise.all([worker()(), worker()()]);
    assert.equal(results.filter(result => result.status === "published").length, 1);
    assert.equal(results.filter(result => result.status === "busy").length, 1);
    let state = await publicationRepository(store).state();
    assert.equal(state.entries.filter(entry => entry.status === "pending").length, 1);
    assert.equal(state.entries[0].messageId, 1);
    now += 10 * 60000;
    assert.equal((await worker()()).status, "queued");
    assert.equal(sends, 1);
    now += 20 * 60000;
    assert.equal((await worker()()).status, "published");
    now += 30 * 60000;
    assert.equal((await worker()()).status, "limited");
    state = await publicationRepository(store).state();
    assert.equal(state.entries.filter(entry => entry.status === "published").length, 2);
    assert.equal(sends, 2);
});

test("prioritizes a different company over a queued repeat", async () => {
    const store = withStore();
    await seed(store, [item(), item(2), item(3)]);
    let now = start;
    const published = [];
    const calls = [];
    const anthropic = item(1, {
        id: "anthropic-1", title: "Anthropic announces a new Claude model for developers",
        excerpt: "Anthropic has released a new Claude model for teams with improved tools and research capabilities.",
        source: "Anthropic", tags: ["Anthropic"], originalUrl: "https://anthropic.com/news/new-model",
    });
    const options = {
        config: config(), store, now: () => now,
        aggregator: async (topic, params) => {
            calls.push([topic.name, params.allowCredits]);
            return { items: topic.name === "Anthropic" ? [anthropic] : [] };
        },
        send: async article => { published.push(article.tags[0]); return { status: "published", messageId: published.length }; },
    };
    assert.equal((await createTestPublisher(options)()).status, "published");
    now += 30 * 60000;
    assert.equal((await createTestPublisher(options)()).status, "published");
    assert.deepEqual(published, ["OpenAI", "Anthropic"]);
    assert.deepEqual(calls, [["Anthropic", false]]);
});

test("refreshes up to three rotating topics through the existing aggregator and stops if storage is unavailable", async () => {
    const store = withStore();
    const calls = [];
    let now = start;
    const options = {
        config: config(), store, now: () => now,
        aggregator: async (topic, params) => { calls.push([topic.name, params.allowCredits]); return { items: [] }; },
    };
    assert.equal((await createTestPublisher(options)()).status, "no_news");
    now += 30 * 60000;
    assert.equal((await createTestPublisher(options)()).status, "no_news");
    assert.deepEqual(calls, rotatingTopics.slice(0, 6).map(topic => [topic, false]));
    assert.equal((await createTestPublisher({ ...options, store: memoryStore() })()).status, "storage_unavailable");
    assert.equal((await createTestPublisher({ ...options, store: { shared: true, read: async () => { throw Error("unavailable"); } } })()).status, "storage_unavailable");
});

test("confirmed photo errors fall back to branded image, while ambiguous timeouts stop", async () => {
    const article = item(1, { imageUrl: "https://cdn.example.org/photo.jpg" });
    const message = formatPublication(article, start);
    const raster = await readFile(new URL("../public/images/news/topics/openai.png", import.meta.url));
    const paths = [];
    const fetcher = async (url, { body }) => {
        paths.push([url.split("/").at(-1), typeof body === "string" ? JSON.parse(body).photo : body.get("photo").name]);
        if (paths.length === 1) return failedPhoto();
        assert.equal(JSON.parse(body).allow_paid_broadcast, false);
        assert.match(JSON.parse(body).photo, /^https:\/\/sunmeat\.dev\/images\/news\//);
        assert.equal(JSON.parse(body).caption, message.text);
        return ok();
    };
    assert.deepEqual(await sendPublication(article, message, config({ imageHosts: new Set(["cdn.example.org"]) }), {
        fetcher, download: async () => ({ body: raster, mime: "image/png" }),
    }), { status: "published", messageId: 42 });
    assert.equal(paths[0][1], "news.png");
    assert.equal(paths[1][0], "sendPhoto");
    assert.match(paths[1][1], /^https:\/\/sunmeat\.dev\/images\/news\//);
    assert.equal(paths.length, 2);
    let calls = 0;
    const out = await sendPublication(article, message, config(), {
        fetcher: async () => { calls++; throw Error("deadline"); },
    });
    assert.equal(out.status, "uncertain");
    assert.equal(calls, 1);
});

test("handles 429, 401, and 403; an uncertain publication never re-enters the queue", async () => {
    const article = item();
    const message = formatPublication(article, start);
    const request = (code, parameters) => async () => Response.json({
        ok: false, error_code: code, description: "mock", parameters,
    }, { status: code });
    const rate = await sendPublication(article, message, config(), { fetcher: request(429, { retry_after: 100 }) });
    assert.equal(rate.retryMs, 100000);
    for (const code of [401, 403]) {
        assert.equal((await sendPublication(article, message, config(), { fetcher: request(code) })).blocked, true);
    }
    const store = withStore();
    await seed(store, [article]);
    let now = start;
    let attempts = 0;
    const options = {
        config: config(), store, now: () => now, aggregator: async () => ({ items: [article] }),
        send: async () => { attempts++; throw Error("unknown receipt"); },
    };
    assert.equal((await createTestPublisher(options)()).status, "uncertain");
    now += 32 * 60000;
    assert.equal((await createTestPublisher(options)()).status, "no_news");
    assert.equal(attempts, 1);
});

test("protected endpoint rejects method, missing auth, arbitrary payload, and flooding", async () => {
    let calls = 0;
    const run = async () => { calls++; return { status: "dry_run" }; };
    const handler = createTelegramHandler({ secret, run, now: () => start });
    async function invoke(req) {
        const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(data) { return { code: this.code, data }; } };
        return handler(req, res);
    }
    assert.equal((await invoke({ method: "GET" })).code, 405);
    assert.equal((await invoke({ method: "POST" })).code, 401);
    const request = { method: "POST", headers: { authorization: `Bearer ${secret}` } };
    assert.equal((await invoke({ ...request, body: { text: "Injected article" } })).code, 400);
    for (let index = 0; index < 4; index++) assert.equal((await invoke(request)).code, 200);
    assert.equal((await invoke(request)).code, 429);
    assert.equal(calls, 4);
});

test("an old pending changelog without substantive text is excluded from dry run and live sends", async () => {
    const store = withStore();
    const article = item(1, { title: "v2.1.336", excerpt: "", description: "" });
    await update(store, "telegram:v1:queue", () => ({
        cursor: 0, dailyCount: 0, entries: [{
            hash: "old-changelog", status: "pending", article, tags: article.tags,
            publishedAt: article.publishedAt, updatedAt: start, attempts: 0, nextAttemptAt: 0,
        }],
    }));
    const common = { store, now: () => start, send: async () => assert.fail("An empty changelog was sent"),
        aggregator: async () => ({ items: [article] }) };
    assert.deepEqual((await createTestPublisher({ ...common, config: config({ dryRun: true }) })()).candidates, []);
    assert.equal((await createTestPublisher({ ...common, config: config() })()).status, "no_news");
    assert.deepEqual((await publicationRepository(store).state()).entries, []);
});

test("continues across empty and rejected topics and logs reasons, duplicates and the Telegram message ID", async () => {
    const events = [];
    const calls = [];
    const article = item(1, { title: "Mistral Small 4", source: "Mistral", tags: ["Mistral AI"],
        excerpt: "The latest model is available for developers in a compact size. It can run on a single GPU.",
        originalUrl: "https://mistral.ai/news/small-4" });
    const store = withStore();
    await update(store, "telegram:v1:queue", () => ({ cursor: 8, dailyCount: 0, entries: [] }));
    const result = await createTestPublisher({
        store, config: config(), now: () => start, logger: event => events.push(event),
        aggregator: async topic => {
            calls.push(topic.name);
            if (calls.length === 1) return { items: [item(1, { publishedAt: "2026-12-01" })] };
            if (calls.length === 2) return { items: [] };
            return { items: [article, article] };
        },
        send: async () => ({ status: "published", messageId: 844 }),
    })("test-run");
    assert.deepEqual(calls, ["Mistral AI", "Alibaba Qwen", "Hugging Face"]);
    assert.equal(result.message_id, 844);
    assert.equal((await publicationRepository(store).state()).entries[0].messageId, 844);
    const screened = events.filter(event => event.stage === "candidates_screened" && event.source === "refresh");
    assert.deepEqual(screened.map(event => [event.found, event.rejected, event.duplicates, event.candidates]),
        [[1, { freshness: 1 }, 0, 0], [0, {}, 0, 0], [2, {}, 1, 1]]);
    assert.ok(events.some(event => event.stage === "delivery" && event.message_id === 844));
    assert.doesNotMatch(JSON.stringify(events), /fake-token|local-test-secret/);
});

test("Telegram checks the bot identity and channel posting permission", async () => {
    for (const canPost of [false, true]) {
        const calls = [];
        const result = await checkTelegramAccess(config(), { fetcher: async (url, { body }) => {
            calls.push([url.split("/").at(-1), JSON.parse(body)]);
            return Response.json({ ok: true, result: calls.length === 1
                ? { id: 123, is_bot: true } : { status: "administrator", can_post_messages: canPost } });
        } });
        assert.deepEqual(calls, [["getMe", {}], ["getChatMember", { chat_id: "@fakechannel", user_id: 123 }]]);
        assert.equal(result.status, canPost ? "ok" : "failed");
    }
});

test("non-JSON Telegram errors preserve upstream rate limits and ambiguous server failures", async () => {
    const article = item();
    const message = formatPublication(article, start);
    for (const [code, status, reason] of [
        [400, "failed", "telegram_bad_request"],
        [401, "failed", "telegram_unauthorized"],
        [403, "failed", "telegram_forbidden"],
        [429, "pending", "telegram_rate_limited"],
        [500, "uncertain", "telegram_server"],
    ]) {
        let calls = 0;
        const result = await sendPublication(article, message, config(), {
            fetcher: async () => {
                calls++;
                return new Response("upstream error", { status: code, headers: { "Retry-After": "123" } });
            },
        });
        assert.equal(calls, 1);
        assert.equal(result.status, status);
        assert.equal(result.error, reason);
        if (code === 429) assert.equal(result.retryMs, 123000);
    }
});

test("the cron endpoint returns failure statuses and a retry header instead of HTTP 200", async () => {
    for (const [status, code] of Object.entries({
        unconfigured: 503, storage_unavailable: 503, failed: 502, uncertain: 502,
        news_unavailable: 502, paused: 503, pending: 429, unpublished: 500, no_news: 200, published: 200,
    })) {
        const headers = {};
        const res = {
            setHeader(key, value) { headers[key] = value; },
            status(value) { this.code = value; return this; },
            json(data) { return data; },
        };
        const run = async runId => {
            if (status === "unpublished") throw Error("sensitive");
            return { status, runId, retryMs: status === "pending" ? 61250 : undefined };
        };
        const result = await createTelegramHandler({ secret, run })({
            method: "POST", headers: { authorization: `Bearer ${secret}` },
        }, res);
        assert.equal(res.code, code);
        assert.match(result.runId, /^[a-f0-9-]{36}$/);
        assert.doesNotMatch(JSON.stringify(result), /sensitive/);
        if (status === "pending") assert.equal(headers["Retry-After"], "62");
    }
});

test("rejects GitHub releases in Telegram, removes Markdown from valid editorial excerpts", () => {
    const release = item(1, { title: "anthropic-sdk-python v2.20.0", providerId: "github", originalUrl: "https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.20.0" });
    assert.deepEqual(rankArticles([release], config(), start), []);
    assert.equal(formatPublication(release, start), null);
    const story = item(1, { excerpt: "**OpenAI has trained a new model** for developers. The model is available to teams and includes new tools." });
    const message = formatPublication(story, start);
    assert.ok(message);
    assert.doesNotMatch(message.text, /\*\*/);
    assert.match(message.text, /OpenAI has trained a new model/);
});

test("community submissions are rejected before Telegram formatting or ranking", () => {
    const post = item(1, { title: "Show HN: Experimenting with agentic AI to create a new browser engine",
        source: "github.com", providerId: "hacker-news", originalUrl: "https://github.com/example/browser" });
    assert.deepEqual(rankArticles([post], config(), start), []);
    assert.equal(formatPublication(post, start), null);
    const discussion = item(1, { originalUrl: "https://github.com/example/agent/discussions/4" });
    assert.deepEqual(rankArticles([discussion], config(), start), []);
    assert.equal(formatPublication(discussion, start), null);
});

test("Telegram excludes unverified blogs and gives significant events priority over small updates", () => {
    const blog = item(1, { originalUrl: "https://random-ai-blog.example/story" });
    const rejected = {};
    assert.equal(rankArticles([blog], config(), start, rejected).length, 0);
    assert.equal(rejected.unverified_publisher, 1);
    const weak = item(2, { title: "OpenAI announces a minor update" });
    assert.equal(rankArticles([weak], config(), start).length, 0);
    const major = item(3, { title: "OpenAI launches a new frontier model" });
    const routine = item(2, { title: "OpenAI adds a reporting feature" });
    assert.equal(rankArticles([routine, major], config(), start)[0].id, major.id);
});

test("channel-specific hashtags are scoped to a valid public username and never global", () => {
    const article = item();
    const tags = hashtags(article, start, "@sanyaGPT");
    assert.ok(tags.includes("#OpenAI@sanyaGPT"));
    assert.ok(tags.every(tag => tag.endsWith("@sanyaGPT")));
    assert.deepEqual(hashtags(article, start, "-1001234567890"), []);
    assert.deepEqual(hashtags(article, start, "bad username"), []);
    assert.doesNotMatch(formatPublication(article, start).text, /#OpenAI|#AI/);
    assert.doesNotMatch(formatPublication(article, start, "sanyaGPT").text, /#OpenAI|#AI/);
});
test("numeric channel ID resolves its public username through getChat", async () => {
    const calls = [];
    const access = await checkTelegramAccess(config({ chatId: "-1001234567890" }), { fetcher: async (url, { body }) => {
        const method = url.split("/").at(-1);
        calls.push([method, JSON.parse(body)]);
        return Response.json({ ok: true, result: method === "getMe" ? { id: 123, is_bot: true } :
            method === "getChatMember" ? { status: "administrator", can_post_messages: true } :
            { type: "channel", username: "sanyaGPT" } });
    } });
    assert.deepEqual(access, { status: "ok", username: "sanyaGPT" });
    assert.deepEqual(calls.at(-1), ["getChat", { chat_id: "-1001234567890" }]);
});
test("live publisher uses resolved channel username in captions", async () => {
    const store = withStore();
    await seed(store, [item()]);
    const result = await createPublisher({
        config: config({ chatId: "-1001234567890" }), store, now: () => start, logger() {},
        checkAccess: async () => ({ status: "ok", username: "sanyaGPT" }),
        aggregator: async () => ({ items: [] }),
        send: async (_, message) => {
            assert.doesNotMatch(message.text, /#OpenAI|#AI|Source:/);
            return { status: "published", messageId: 99 };
        },
    })();
    assert.equal(result.status, "published");
});


test("unapproved or missing original sends a branded photo once with no preview", async () => {
    for (const imageUrl of ["https://cdn.example.org/hero.webp", ""]) {
        const article = item(1, { imageUrl });
        const message = formatPublication(article, start);
        let calls = 0;
        const result = await sendPublication(article, message, config(), {
            download: async () => assert.fail("Unapproved download"),
            fetcher: async (url, { body }) => {
                calls++;
                assert.ok(url.endsWith("/sendPhoto"));
                const payload = JSON.parse(body);
                assert.match(payload.photo, /^https:\/\/sunmeat\.dev\/images\/news\//);
                assert.equal(payload.link_preview_options, undefined);
                assert.equal(payload.caption, message.text);
                assert.deepEqual(payload.reply_markup, message.reply_markup);
                return ok();
            },
        });
        assert.equal(result.status, "published");
        assert.equal(calls, 1);
    }
});


test("publisher RSS image goes to Telegram sendPhoto directly without a server download allowlist", async () => {
    const article = item(1, { imageUrl: "https://cdn.example.org/story.jpg", imageKind: "rss", providerId: "editorial-rss" });
    const message = formatPublication(article, start);
    const calls = [];
    const result = await sendPublication(article, message, config(), {
        download: async () => assert.fail("No unapproved server download"),
        fetcher: async (url, { body }) => {
            const payload = JSON.parse(body);
            calls.push([url.split("/").at(-1), payload.photo]);
            assert.equal(payload.caption, message.text);
            assert.equal(payload.text, undefined);
            assert.equal(payload.link_preview_options, undefined);
            return ok();
        },
    });
    assert.equal(result.status, "published");
    assert.deepEqual(calls, [["sendPhoto", article.imageUrl]]);
});

test("authenticated cron can acknowledge a deferred run without reporting publication", async () => {
    const secret = "a".repeat(40);
    let release, task, response, code, runs = 0;
    const pending = new Promise(resolve => { release = resolve; });
    const handler = createTelegramHandler({ secret, run: async () => {
        runs++; await pending; return { status: "published", posts: 1 };
    } });
    const res = { setHeader() {}, status(n) { code = n; return this; }, json(data) { response = data; return data; } };
    await handler({ method: "POST", headers: { authorization: "Bearer " + secret } }, res, p => { task = p; });
    assert.equal(code, 202);
    assert.equal(response.status, "accepted");
    assert.ok(response.runId);
    assert.ok(task instanceof Promise);
    assert.equal(runs, 1);
    release();
    await task;
});


test("native rich news is delivered once with an embedded RSS image, without paid broadcast", async () => {
    const article=item(1,{imageUrl:"https://cdn.example.org/story.jpg",imageKind:"rss",providerId:"editorial-rss"});
    const message={text:'<b>Заголовок</b>\n\nВступительный абзац.\n\n<b>Подробности</b>\n• Первый пункт\n• Второй пункт\n\n<a href="https://example.org/story">Источник</a>',rich_article:true,parse_mode:"HTML",allow_paid_broadcast:false};
    let calls=0;
    const result=await sendPublication(article,message,config(),{
        download:async()=>assert.fail("No unapproved download"),
        fetcher:async(url,{body})=>{
            calls++;assert.ok(url.endsWith("/sendRichMessage"));
            const p=JSON.parse(body);
            assert.equal(p.allow_paid_broadcast,false);
            assert.equal(p.parse_mode,undefined);
            assert.equal(p.rich_article,undefined);
            assert.match(p.rich_message.html,/<h1>Заголовок<\/h1><p>Вступительный абзац\.<\/p><figure><img src="https:\/\/cdn\.example\.org\/story\.jpg"\/><\/figure>/);
            assert.match(p.rich_message.html,/<ul><li>Первый пункт<\/li><li>Второй пункт<\/li><\/ul>/);
            return ok();
        }
    });
    assert.deepEqual(result,{status:"published",messageId:42});
    assert.equal(calls,1);
    calls=0;
    const uncertain=await sendPublication(article,message,config(),{fetcher:async()=>{calls++;throw Error("network");}});
    assert.equal(uncertain.status,"uncertain");assert.equal(calls,1);
});
