import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { browser } from "./helpers/offlineBrowser.mjs";

const root = resolve("dist");
const external = "https://news-images-fixture.example/";
const sizes = [360, 375, 390, 430, 768, 1024, 1366, 1920, 2560];
const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".png": "image/png" };
const images = ["", "landscape.png", "missing.png", "forbidden.png", "broken.png", "portrait.png", "screenshot.png",
    "wide.png", "tiny.png"];
const requests = [];
const photos = [];
const raster = await readFile(resolve(root, "images/news/topics/openai.png"));
function coloredPng(w, h) {
    // A safe data fixture, independent of browser decoding of the production artwork.
    return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#90cbff"/><circle cx="${w/2}" cy="${h/2}" r="${Math.min(w,h)/3}" fill="#213251"/></svg>`);
}

const site = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/news") {
        requests.push(url.searchParams.get("topic"));
        const now = Date.now();
        const items = Array.from({ length: 15 }, (_, idx) => ({
            id: `a${idx}`, title: idx ? `OpenAI research dispatch ${idx + 1}`
                : "OpenAI introduces a toolkit for evaluating complex AI agent workflows across multiple development environments",
            source: "OpenAI", provider: "OpenAI", originalUrl: "https://openai.com/news/", category: "Companies",
            tags: ["OpenAI"], publishedAt: new Date(now).toISOString(),
            imageUrl: images[idx] ? external + images[idx] : "",
            excerpt: idx ? "The research team explains what changed in this update."
                : "The release adds support for tracking decisions and inspecting the steps agents take as they work. The team explains how developers can use the evaluations to compare outcomes across projects.\n\nThe accompanying technical notes cover longer workflows and show how the evaluations surface failures when an agent changes its plan.",
        }));
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: "ok", items, savedAt: now, expiresAt: now + 3600000 }));
        return;
    }
    const path = resolve(root, `.${url.pathname === "/" ? "/index.html" : url.pathname}`);
    try {
        if (!path.startsWith(root + sep)) throw new Error();
        res.writeHead(200, { "Content-Type": types[extname(path)] || "application/octet-stream" }).end(await readFile(path));
    } catch {
        if (!res.headersSent) res.writeHead(404);
        res.end();
    }
});

await new Promise(ready => site.listen(0, "127.0.0.1", ready));
const url = `http://127.0.0.1:${site.address().port}`;
const b = await browser();
try {
    b.onEvent("Fetch.requestPaused", event => {
        const name = new URL(event.request.url).pathname.slice(1);
        photos.push(name);
        const code = { "missing.png": 404, "forbidden.png": 403 }[name] || 200;
        const body = code !== 200 ? Buffer.from("image unavailable") : {
            "broken.png": Buffer.from("corrupt"),
            "portrait.png": coloredPng(800, 1200),
            "wide.png": coloredPng(2200, 850),
            "tiny.png": coloredPng(1, 1),
        }[name] || raster;
        const mime = body[0] === 60 ? "image/svg+xml" : "image/png";
        void b.send("Fetch.fulfillRequest", {
            requestId: event.requestId, responseCode: code, body: body.toString("base64"),
            responseHeaders: [{ name: "Content-Type", value: mime }, { name: "Cache-Control", value: "no-store" }],
        });
    });
    await b.send("Fetch.enable", { patterns: [{ urlPattern: `${external}*` }] });
    await b.send("Page.addScriptToEvaluateOnNewDocument", {
        source: 'sessionStorage.setItem("sunmeat-support-reminder-dismissed", "1"); Object.defineProperty(navigator, "connection", { value: { saveData: true } })',
    });
    await b.navigate(`${url}/#news`);
    const image = 'document.querySelector(".news__media img")';
    const link = 'document.querySelector(".news__read")';
    const pager = 'document.querySelectorAll(".news__pager-btn")';
    const loaded = `${image}?.complete && ${image}?.naturalWidth > 0 && ${image}?.dataset.fit !== "pending"`;
    await b.wait(loaded);
    const screenshotDir = process.env.NEWS_SCREENSHOT_DIR;
    if (screenshotDir) await mkdir(screenshotDir, { recursive: true });
    for (const width of sizes) {
        await b.send("Emulation.setDeviceMetricsOverride", {
            width, height: width <= 430 ? 1040 : 940, deviceScaleFactor: 1, mobile: width <= 430,
        });
        await b.wait(`innerWidth === ${width} && ${pager}.length === ${width <= 430 ? 7 : 15}`);
        const result = await b.evaluate(`(() => {
            const img = ${image};
            const media = img.parentElement.getBoundingClientRect();
            const body = document.querySelector(".news__story-body").getBoundingClientRect();
            return {
                viewport: document.documentElement.scrollWidth <= innerWidth,
                over: media.width / media.height, button: ${link}.getBoundingClientRect().height,
                positioned: ${width <= 430} ? media.bottom <= body.top : media.right <= body.left,
                illustration: img.src.endsWith("/companies/openai.svg"),
            };
        })()`);
        assert.ok(result.viewport && result.positioned && result.illustration, JSON.stringify({ width, result }));
        assert.ok(Math.abs(result.over - 16/9) < 0.025);
        assert.ok(result.button >= 44);
        if (screenshotDir && [390, 1366].includes(width)) {
            await b.evaluate('window.scrollTo({top:document.querySelector(".news__gallery").getBoundingClientRect().top+scrollY-(innerWidth<500?135:435),behavior:"instant"})');
            const capture = await b.send("Page.captureScreenshot", { format: "png" });
            await writeFile(resolve(screenshotDir, `news-${width}.png`), Buffer.from(capture.data, "base64"));
        }
    }
    for (const [idx, expected] of [[1, "cover"], [2, "fallback"], [3, "fallback"], [4, "fallback"], [5, "contain"],
        [6, "contain"], [7, "contain"], [8, "fallback"]]) {
        await b.evaluate(`${pager}[${idx}].click()`);
        const source = expected === "fallback" ? "/companies/openai.svg" : `/${images[idx]}`;
        try {
            await b.wait(`(${loaded}) && ${image}.src.endsWith(${JSON.stringify(source)})`);
        } catch (error) {
            throw new Error(`Fixture ${images[idx]}: ${await b.evaluate(`${image}?.outerHTML`)}`, { cause: error });
        }
        assert.equal(await b.evaluate(`${image}.dataset.fit`), expected === "fallback" ? "contain" : expected);
    }
    assert.deepEqual(requests, ["OpenAI"]);
    assert.deepEqual(photos, images.slice(1));
    console.log("News images passed: 9 viewports, 403/404, corrupt data, portrait, panorama, diagram, tiny image, single request and reset across cards.");
} finally {
    await b.close();
    site.close();
}
