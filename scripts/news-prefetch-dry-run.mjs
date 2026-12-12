// Manual replay. No Telegram transport, Firestore client or metered provider.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { collectNews } from "../server/news/collection.js";
import { memoryStore } from "../server/news/store.js";
import { telegramConfig } from "../server/telegram/config.js";
import { createPublisher } from "../server/telegram/publisher.js";
import { publicationRepository } from "../server/telegram/publication-repository.js";
import { publicationSchedule, utcSlot, HALF_HOUR } from "../server/telegram/publication-scheduler.js";

const directory = process.argv[2];
const fetcher = directory ? async url => {
    if (url.hostname === "news.google.com") return new Response("", { status: 429 });
    return new Response(await readFile(join(directory, encodeURIComponent(url.href))));
} : fetch;
const db = memoryStore();
const store = { ...db, shared: true, write: (key, data, version) => db.write(key, JSON.parse(JSON.stringify(data)), version) };
const config = { ...telegramConfig({}), enabled: true, dryRun: false, configured: true, chatId: "@local_preview" };
const seen = new Set();
let slot = utcSlot(Date.now());
let id = 0;
for (let cycle = 0; cycle < 3; cycle++, slot += HALF_HOUR) {
    const order = [];
    const before = await publicationRepository(store).state();
    const prepared = before.entries.filter(e => e.status === "pending");
    const t0 = Date.now();
    const now = () => slot + Date.now() - t0;
    const run = createPublisher({ store, config, now, logger() {},
        checkAccess: async () => ({ status: "ok" }),
        send: async (article, message) => {
            order.push("send");
            const previous = prepared.find(e => e.hash === article.hash);
            if (previous) assert.deepEqual(message, previous.message);
            assert.ok(!seen.has(article.hash));
            seen.add(article.hash);
            console.log("Preview", article.title, article.source);
            return { status: "published", messageId: ++id };
        },
        sendText: async () => {
            order.push("edition");
            return { status: "published", messageId: ++id };
        },
        collect: async (storage, options) => {
            order.push("collect");
            const items = await collectNews(storage, { ...options, fetcher, allowCredits: false });
            console.log("Recent URLs", items.filter(a => now() - Date.parse(a.publishedAt) < config.maxAge).length);
            return items;
        },
    });
    const result = await run();
    console.log(JSON.stringify({ cycle, order, ...result }));
    assert.ok(order.includes("collect"));
    if (prepared.length && publicationSchedule(slot).format === "breaking") assert.equal(order[0], "send");
    assert.ok(["published", "no_news", "queued"].includes(result.status));
}
