import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SYNAPSE_URL, SYNAPSE_COPY, synapseCopy} from "../src/synapse-copy.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {SITES, STATS} from "../src/data.js";

test("Synapse follows Diff, is localized and linked to the published NuGet package", () => {
    const index = SITES.findIndex(s => s.id === "sunmeat-synapse");
    assert.ok(index > 0, "Synapse must follow Diff");
    const site = SITES[index];
    assert.equal(site.id, "sunmeat-synapse");
    assert.equal(SITES[index - 1].id, "sunmeat-diff");
    assert.equal(SITES[index + 1].id, "sunmeat-scribe");
    assert.equal(SITES.filter(s => s.id === site.id).length, 1);
    assert.equal(site.url, SYNAPSE_URL);
    assert.equal(site.url, "https://www.nuget.org/packages/Sunmeat.Synapse/");
    assert.equal(site.status, "live");
    assert.equal(site.desc, SYNAPSE_COPY.en[1]);
    assert.deepEqual(Object.keys(SYNAPSE_COPY).sort(), [...SUPPORTED_LANGUAGES].sort());
    for (const language of SUPPORTED_LANGUAGES) {
        assert.equal(synapseCopy(language).length, 4);
        assert.ok(synapseCopy(language)[2]);
        assert.match(synapseCopy(language)[1], /\.NET/);
        assert.equal(synapseCopy(language)[3], "NuGet");
    }
    assert.equal(STATS.find(s => s.label === "Sites & projects").value, String(SITES.length));
    assert.match(readFileSync("src/components/Sitecard.jsx","utf8"), /isSynapse \? synapseCopy\(language\)/);
});
