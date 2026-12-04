import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {FORGE_COPY, FORGE_URL, forgeDescription} from "../src/forge-copy.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {SITES, STATS} from "../src/data.js";

test("Forge and the new library cards follow Morph, with all locales", () => {
    const index = SITES.findIndex(site => site.id === "sunmeat-morph");
    assert.ok(index >= 0);
    assert.deepEqual(SITES.slice(index, index + 8).map(site => site.id), ["sunmeat-morph", "sunmeat-forge", "sunmeat-signal", "sunmeat-vault", "sunmeat-portal", "sunmeat-flux", "tykho-poruch", "happy-lena"]);
    for (const id of ["sunmeat-forge", "sunmeat-lens", "sunmeat-signal", "sunmeat-vault", "sunmeat-portal", "sunmeat-flux", "tykho-poruch"]) assert.equal(SITES.filter(site => site.id === id).length, 1);
    assert.equal(SITES[index + 1].url, FORGE_URL);
    assert.equal(SITES[index + 1].desc, FORGE_COPY.en);
    assert.deepEqual(Object.keys(FORGE_COPY).sort(), [...SUPPORTED_LANGUAGES].sort());
    for (const language of SUPPORTED_LANGUAGES) assert.match(forgeDescription(language), /\.NET/);
    assert.equal(STATS.find(stat => stat.label === "Sites & projects").value, String(SITES.length));
    assert.match(readFileSync("src/components/Sitecard.jsx", "utf8"), /forgeDescription\(language\)/);
});
