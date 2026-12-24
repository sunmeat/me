import test from "node:test";
import assert from "node:assert/strict";
import {SITES} from "../src/data.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {ALEX_TREE_COPY} from "../src/alextree-copy.js";

test("family archive is the first portfolio website with localized private-access copy",()=>{
    assert.equal(SITES[0].id,"alextree");
    assert.equal(SITES[0].url,"https://alextree.vercel.app/");
    assert.equal(SITES.filter(site=>site.id==="alextree").length,1);
    for(const language of SUPPORTED_LANGUAGES) assert.ok(ALEX_TREE_COPY[language]?.length===5 && ALEX_TREE_COPY[language].every(Boolean),language);
});
