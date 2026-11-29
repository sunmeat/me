import test from "node:test";
import assert from "node:assert/strict";
import {DIFF_COPY, DIFF_URL, diffDescription} from "../src/diff-copy.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {SITES, STATS} from "../src/data.js";

test("Diff appears once immediately after Guard with all supported locales", () => {
    const index = SITES.findIndex(site => site.id === "sunmeat-diff");
    assert.ok(index > 0);
    assert.equal(SITES[index - 1].id, "sunmeat-guard");
    assert.equal(SITES.filter(site => site.id === "sunmeat-diff").length, 1);
    assert.equal(SITES[index].url, DIFF_URL);
    assert.equal(SITES[index].desc, DIFF_COPY.en);
    assert.deepEqual(Object.keys(DIFF_COPY).sort(), [...SUPPORTED_LANGUAGES].sort());
    for (const language of SUPPORTED_LANGUAGES) assert.ok(diffDescription(language).includes(".NET"));
    assert.equal(STATS.find(stat => stat.label === "Sites & projects").value, String(SITES.length));
});
