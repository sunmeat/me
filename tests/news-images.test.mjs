import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import test from "node:test";
import { TOPICS, TOPIC_GROUPS } from "../src/shared/news-topics.js";
import { editorialImage, imageDimensionsOkay, imageFit, localNewsImages, resolveNewsImages } from "../src/shared/news-images.js";
import { extractMetadata } from "../server/news/metadata.js";
import { canUploadImage, rasterInfo, downloadApprovedImage } from "../server/news/images/image-validator.js";
import { publicAddress } from "../server/news/public-resource.js";

const clean = "https://cdn.example.org/published/story-hero.jpg";
test("resolver tries the original, theme and category exactly once each", () => {
    const images = resolveNewsImages({ imageUrl: clean, tags: ["OpenAI"], category: "Companies" });
    assert.deepEqual(images.map(image => image.src), [clean, "/images/news/companies/openai.svg", "/images/news/topics/openai.svg", "/images/news/categories/companies.svg"]);
    assert.deepEqual(localNewsImages("New Topic", "Frontend"), ["/images/news/categories/frontend.svg"]);
    assert.deepEqual(localNewsImages("__proto__", "__proto__", "png"), ["/images/news/categories/ai-models.png"]);
    assert.equal(resolveNewsImages({ imageUrl: "", category: "Companies" }).length, 1);
});

test("filters invalid, temporary, credential-bearing, active, tracking and local image URLs", () => {
    for (const url of [
        "file:///tmp/a.jpg", "https://root:secret@cdn.example.org/a.jpg", "https://127.1/a.jpg",
        "https://localhost/a.jpg", "https://service.internal/a.jpg", "https://example.org/a.png?X-Amz-Credential=x",
        "https://example.org/a.png?apiKey=x", "https://example.org/a.png?signature=x", "https://example.org/a.png?expires=1",
        "https://example.org/favicon.png", "https://example.org/images/tracking-pixel.gif",
        "https://example.org/photo.svg", "https://example.org/photo.html",
    ]) assert.equal(editorialImage(url), "", url);
    assert.equal(editorialImage(clean), clean);
    assert.equal(imageDimensionsOkay(1, 1), false);
    assert.equal(imageDimensionsOkay(900, 1200), true);
    assert.equal(imageFit(clean, 900, 1200), "contain");
    assert.equal(imageFit(clean, 3200, 1100), "contain");
    assert.equal(imageFit(clean.replace("hero", "ui-screenshot"), 1200, 675), "contain");
    assert.equal(imageFit(clean, 1200, 675), "cover");
});

test("publisher metadata chooses good Open Graph, JSON-LD, Twitter, RSS, then article illustrations", () => {
    const body = '<meta property="og:image" content="/og.jpg"><meta property="og:image:width" content="16"><meta property="og:image:height" content="16"><meta name="twitter:image" content="/social.jpg">';
    const ld = '<script type="application/ld+json">{"@type":"Article","image":{"url":"/json.jpg","width":1200,"height":675}}</script>';
    assert.equal(extractMetadata(body + ld, "https://cdn.example.org/story").imageUrl, "https://cdn.example.org/json.jpg");
    assert.equal(extractMetadata(body, "https://cdn.example.org/story").imageUrl, "https://cdn.example.org/social.jpg");
    assert.equal(extractMetadata("", "https://cdn.example.org/story", clean).imageUrl, clean);
    assert.equal(extractMetadata('<article><img src="/body.png" width="1200" height="675"></article>', "https://cdn.example.org/story").imageUrl,
        "https://cdn.example.org/body.png");
});

test("all 72 committed SVGs and PNGs exist, differ, and satisfy expected dimensions", async () => {
    const svgPaths = new Set([
        ...TOPICS.map(topic => localNewsImages(topic, "AI Models")[0]),
        ...TOPIC_GROUPS.map(group => localNewsImages("", group.name)[0]),
    ]);
    assert.equal(svgPaths.size, 72);
    const hashes = new Set();
    for (const path of svgPaths) {
        const svg = await readFile(new URL(`../public${path}`, import.meta.url), "utf8");
        assert.match(svg, /viewBox="0 0 1600 900"/);
        assert.doesNotMatch(svg, /<(?:script|image|foreignObject)|\bhref=/i);
        assert.ok(svg.length < 30000);
        hashes.add(createHash("sha256").update(svg).digest("hex"));
        const png = await readFile(new URL(`../public${path.replace(/\.svg$/, ".png")}`, import.meta.url));
        assert.deepEqual(rasterInfo(png), { mime: "image/png", width: 1200, height: 675 });
        assert.ok(canUploadImage(png, "image/png"));
    }
    assert.equal(hashes.size, 72);
});

test("restricts remote Telegram images to approved public DNS and actual raster data", async () => {
    for (const address of ["127.0.0.1", "10.0.0.1", "169.254.169.254", "192.168.1.1", "100.65.1.1", "172.17.1.1"]) {
        await assert.rejects(publicAddress("approved.example", async () => [{ address, family: 4 }]), /Invalid public address/);
    }
    await assert.rejects(publicAddress("approved.example", async () => [
        { address: "8.8.8.8", family: 4 }, { address: "127.0.0.1", family: 4 },
    ]));
    assert.equal(await publicAddress("approved.example", async () => [{ address: "8.8.8.8", family: 4 }]), "8.8.8.8");
    const png = await readFile(new URL("../public/images/news/topics/openai.png", import.meta.url));
    const hosts = new Set(["cdn.example.org"]);
    for (const payload of [Buffer.from("broken"), Buffer.from("<svg></svg>"), Buffer.from("<html></html>")]) {
        assert.equal(await downloadApprovedImage(clean, hosts, async () => ({ body: payload, mime: "image/png" })), null);
    }
    const valid = await downloadApprovedImage(clean, hosts, async (_, options) => {
        assert.equal(options.maxBytes, 8_000_000);
        assert.ok(options.types.has("image/png"));
        return { body: png, mime: "image/png" };
    });
    assert.equal(valid.body.length, png.length);
    assert.equal(await downloadApprovedImage(clean, new Set(), async () => assert.fail("Unexpected network")), null);
    for (const status of [403, 404, 429]) {
        assert.equal(await downloadApprovedImage(clean, hosts, async () => { throw new Error(String(status)); }), null);
    }
});

import sharp from "sharp";
import { photographicOriginal } from "../server/news/images/photo.js";
test("screening rejects flat art, undersize images and broken files before AI", async () => {
    const make = (width,height) => sharp({create:{width,height,channels:3,background:"#30589a"}}).png().toBuffer();
    assert.equal(await photographicOriginal({body:await make(1200,675)}),false);
    assert.equal(await photographicOriginal({body:await make(599,345)}),false);
    assert.equal(await photographicOriginal({body:Buffer.from("not an image")}),false);
    const body = await readFile(new URL("../public/profile-photo.jpg", import.meta.url));
    assert.equal(await photographicOriginal({body}),true);
});
