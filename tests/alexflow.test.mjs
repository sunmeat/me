import test from "node:test";
import assert from "node:assert/strict";
import {SITES} from "../src/data.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {ALEXFLOW_COPY, alexflowCopy} from "../src/alexflow-copy.js";

test("Sanya GPT is the fifth project between Solenya and AlexFlow", () => {
    const solenyaIndex = SITES.findIndex(site => site.id === "u-viktorii");
    assert.ok(solenyaIndex >= 0);
    const channel = SITES[solenyaIndex + 1];
    assert.equal(solenyaIndex, 3);
    assert.equal(channel.id, "sanya-gpt");
    assert.equal(channel.name, "Sanya GPT");
    assert.equal(channel.url, "https://t.me/sanyaGPT");
    assert.equal(channel.status, "live");
    assert.equal(SITES.filter(item => item.id === channel.id).length, 1);
    const site = SITES[solenyaIndex + 2];
    assert.equal(site.id, "alexflow");
    assert.equal(site.name, "AlexFlow");
    assert.equal(site.url, "https://alexflow.vercel.app/");
    assert.equal(site.domain, "alexflow.vercel.app");
    assert.equal(site.status, "live");
    assert.equal(SITES.filter(item => item.id === site.id).length, 1);
    assert.deepEqual([site.tag, site.desc], alexflowCopy("en").slice(0, 2));
});

test("AlexFlow has complete explicit card copy for every supported language", () => {
    assert.deepEqual(Object.keys(ALEXFLOW_COPY).sort(), [...SUPPORTED_LANGUAGES].sort());
    for (const language of SUPPORTED_LANGUAGES) {
        const copy = alexflowCopy(language);
        assert.equal(copy.length, 4);
        assert.ok(copy.every(value => typeof value === "string" && value.trim()));
        if (language !== "en") assert.notEqual(copy[1], alexflowCopy("en")[1]);
    }
});
