import test from "node:test";
import assert from "node:assert/strict";
import {MORPH_COPY, MORPH_URL, morphDescription} from "../src/morph-copy.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {SITES, STATS} from "../src/data.js";

test("Morph appears once immediately after Diff with all supported locales", () => {
    const index = SITES.findIndex(site => site.id === "sunmeat-morph");
    assert.ok(index > 0);
    assert.equal(SITES[index - 1].id, "sunmeat-diff");
    assert.equal(SITES.filter(site => site.id === "sunmeat-morph").length, 1);
    assert.equal(SITES[index].url, MORPH_URL);
    assert.equal(SITES[index].desc, MORPH_COPY.en);
    assert.deepEqual(Object.keys(MORPH_COPY).sort(), [...SUPPORTED_LANGUAGES].sort());
    for (const language of SUPPORTED_LANGUAGES) assert.ok(morphDescription(language).includes(".NET"));
    assert.equal(STATS.find(stat => stat.label === "Sites & projects").value, String(SITES.length));
});
