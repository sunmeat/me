import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {REPOS,SITES,STATS} from "../src/data.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {ALEX_HARNESS_COPY,alexHarnessCopy} from "../src/alex-harness-copy.js";

test("Alex Harness follows sanyaGPT, before AlexFlow, and links to the original preview repository",()=>{
    const index=SITES.findIndex(s=>s.id==="alex-harness");
    assert.ok(index>0,"Alex Harness must follow sanyaGPT");
    const site=SITES[index];
    assert.equal(SITES[index-1].id,"sanya-gpt");
    assert.equal(site.id,"alex-harness");
    assert.equal(site.name,"Alex Harness");
    assert.equal(site.url,"https://github.com/sunmeat/alex-harness");
    assert.equal(site.status,"wip");
    assert.equal(SITES[index+1].id,"alexflow");
    assert.equal(SITES.filter(s=>s.id===site.id).length,1);
    assert.deepEqual([site.tag,site.desc],alexHarnessCopy("en").slice(0,2));
    assert.equal(STATS[0].value,String(SITES.length));
});
test("Alex Harness uses explicit localized copy and an honest preview status",()=>{
    assert.deepEqual(Object.keys(ALEX_HARNESS_COPY).sort(),[...SUPPORTED_LANGUAGES].sort());
    for(const language of SUPPORTED_LANGUAGES){
        const copy=alexHarnessCopy(language);
        assert.equal(copy.length,4);
        assert.ok(copy.every(v=>typeof v==="string"&&v.trim()));
        assert.match(copy[1],/DeepSeek Harness Desktop/);
        assert.match(copy[1],/Windows/);
        assert.match(copy[1],/9|९/);
        assert.match(copy[1],/12|१२/);
        assert.match(copy[3],/GitHub/);
        if(language!=="en")assert.notEqual(copy[1],alexHarnessCopy("en")[1]);
    }
    assert.equal(alexHarnessCopy("unknown"),ALEX_HARNESS_COPY.en);
    const card=readFileSync(new URL("../src/components/Sitecard.jsx",import.meta.url),"utf8");
    assert.match(card,/isAlexHarness \? alexHarnessCopy\(language\)/);
    assert.match(card,/isLibrary \|\| isAlexFlow \|\| isAlexHarness/);
});

test("Open source section replaces React samples with Alex Harness and removes three old ASP.NET cards",()=>{
    const names=REPOS.map(repo=>repo.name);
    assert.equal(names[4],"alex-harness");
    assert.equal(names.filter(name=>name==="alex-harness").length,1);
    for(const removed of ["react_samples","aspnetcore_services","aspnetcore_auth2.0","aspnetcore_testing"]) assert.ok(!names.includes(removed));
    const repo=REPOS[4];
    const site=SITES.find(s=>s.id==="alex-harness");
    assert.ok(site,"Alex Harness must be present in the portfolio");
    assert.equal(repo.url,site.url);
    assert.deepEqual([repo.lang,repo.desc],alexHarnessCopy("en").slice(0,2));
    const card=readFileSync(new URL("../src/components/OpenSource.jsx",import.meta.url),"utf8");
    assert.match(card,/alexHarnessCopy\(language\)/);
});
