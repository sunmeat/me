import test from "node:test";
import assert from "node:assert/strict";
import {SITES} from "../src/data.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {SANYA_GPT_COPY, sanyaGptCopy} from "../src/sanya-gpt-copy.js";

test("sanyaGPT is a live portfolio card", () => {
    const site = SITES.find(item => item.id === "sanya-gpt");
    assert.ok(site, "sanyaGPT must be present");
    assert.equal(site.id, "sanya-gpt");
    assert.equal(site.name, "sanyaGPT");
    assert.equal(site.url, "https://t.me/sanyaGPT");
    assert.equal(site.status, "live");
    assert.equal(SITES.filter(item => item.id === site.id).length, 1);
    assert.deepEqual([site.tag, site.desc], sanyaGptCopy("en").slice(0, 2));
});

test("sanyaGPT has explicit card copy in every supported language", () => {
    assert.deepEqual(Object.keys(SANYA_GPT_COPY).sort(), [...SUPPORTED_LANGUAGES].sort());
    for (const language of SUPPORTED_LANGUAGES) {
        assert.equal(sanyaGptCopy(language).length, 4);
        assert.ok(sanyaGptCopy(language).every(value => typeof value === "string" && value.trim()));
    }
});
