import test from "node:test";
import assert from "node:assert/strict";
import {GUARD_COPY,GUARD_URL,guardDescription} from "../src/guard-copy.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {SITES,STATS} from "../src/data.js";
test("Guard appears once in the portfolio with every supported language",()=>{
    const projects=SITES.filter(site=>site.id==="sunmeat-guard");
    assert.equal(projects.length,1);
    assert.equal(projects[0].url,GUARD_URL);
    assert.equal(projects[0].desc,GUARD_COPY.en);
    assert.deepEqual(Object.keys(GUARD_COPY).sort(),[...SUPPORTED_LANGUAGES].sort());
    for(const language of SUPPORTED_LANGUAGES)assert.ok(guardDescription(language).includes(".NET"));
});
test("Portfolio project statistic always matches the project list",()=>{
    assert.equal(STATS.find(stat=>stat.label==="Sites & projects").value,String(SITES.length));
});
