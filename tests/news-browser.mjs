import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { browser } from "./helpers/offlineBrowser.mjs";

const root = resolve("dist");
const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml" };
const seen = [];
let offline = false;
const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/news") {
        const topic = url.searchParams.get("topic");
        seen.push(topic);
        res.setHeader("Content-Type", "application/json");
        if (offline) {
            res.writeHead(503).end('{"status":"unavailable"}');
            return;
        }
        const now = Date.now();
        const items = Array.from({ length: 15 }, (_, index) => ({
            id: `${topic}-${index}`, title: `${topic} article ${index + 1}`, source: "Test Publisher",
            provider: "Test Provider", originalUrl: "https://publisher.example/article",
            publishedAt: new Date(now).toISOString(), imageUrl: "", excerpt: "A brief publisher description.",
        }));
        res.end(JSON.stringify({ status: "ok", items, savedAt: now, expiresAt: now + 3600000 }));
        return;
    }
    const path = resolve(root, `.${url.pathname === "/" ? "/index.html" : url.pathname}`);
    try {
        if (!path.startsWith(root + sep)) throw new Error();
        const file = await readFile(path);
        res.setHeader("Content-Type", types[extname(path)] || "application/octet-stream");
        res.end(file);
    } catch {
        res.writeHead(404).end();
    }
});

await new Promise(resolveListening => server.listen(0, "127.0.0.1", resolveListening));
const base = `http://127.0.0.1:${server.address().port}`;
let b;
try {
    b = await browser();
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1360, height: 900, deviceScaleFactor: 1, mobile: false });
    await b.navigate(`${base}/#news`);
    const title = 'document.querySelector(".news__card-title")?.textContent';
    const nav = 'document.querySelectorAll(".news__pager-btn")';
    const clickTopic = label => b.evaluate(`[...document.querySelectorAll(".news__topic")].find(el => el.textContent === ${JSON.stringify(label)}).click()`);
    await b.wait(`${title} === "OpenAI article 1"`);
    assert.deepEqual(seen, ["OpenAI"]);
    assert.equal(await b.evaluate(`${nav}.length`), 15);
    await b.evaluate(`${nav}[14].click()`);
    await b.wait(`${title} === "OpenAI article 15"`);
    await b.evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }))');
    await b.wait(`${title} === "OpenAI article 14"`);

    await b.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await b.wait(`${nav}.length === 7 && ${title} === "OpenAI article 7"`);
    assert.equal(await b.evaluate('getComputedStyle(document.querySelector(".news__story")).gridTemplateColumns.split(" ").length'), 1);
    assert.deepEqual(seen, ["OpenAI"]);

    await clickTopic("Anthropic");
    await clickTopic("NVIDIA");
    await b.wait(`${title} === "NVIDIA article 1"`);
    assert.deepEqual(seen, ["OpenAI", "NVIDIA"]);
    await clickTopic("Anthropic");
    await b.wait(`${title} === "Anthropic article 1"`);
    assert.deepEqual(seen, ["OpenAI", "NVIDIA", "Anthropic"]);
    await clickTopic("OpenAI");
    await b.wait(`${title} === "OpenAI article 1"`);
    assert.equal(await b.evaluate('document.querySelector(".news__read").href'), "https://publisher.example/article");

    offline = true;
    await b.reload();
    await b.wait(`${title} === "OpenAI article 1"`);
    await new Promise(resolve => setTimeout(resolve, 400));
    assert.deepEqual(seen, ["OpenAI", "NVIDIA", "Anthropic"]);
    console.log("News browser checks passed: startup, isolated topic switches, desktop/mobile pagination, keyboard, resize, link and IndexedDB.");
} finally {
    await b?.close();
    server.close();
}
