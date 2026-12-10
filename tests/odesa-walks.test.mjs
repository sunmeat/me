import test from "node:test";
import assert from "node:assert/strict";
import {SITES} from "../src/data.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {ODESA_WALKS_COPY,odesaWalksCopy} from "../src/odesa-walks-copy.js";

test("Odesa Walks follows Alex FM and has a live URL", () => {
    const index = SITES.findIndex(site => site.id === "alex-fm");
    assert.ok(index >= 0);
    assert.equal(SITES[index+1].id, "odesa-walks");
    assert.equal(SITES[index+1].url, "https://odesa-walks.vercel.app/");
});
test("Odesa Walks has explicit card copy for every supported locale", () => {
    for (const language of SUPPORTED_LANGUAGES) {
        assert.ok(Object.hasOwn(ODESA_WALKS_COPY,language));
        assert.equal(odesaWalksCopy(language).length, 4);
        assert.ok(odesaWalksCopy(language).every(value => typeof value === "string" && value.trim()));
    }
});
