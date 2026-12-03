import test from "node:test";
import assert from "node:assert/strict";
import {extractPlayDownloads,loadPlayDownloads} from "../api/play-downloads.js";
import {formatPlayDownloads} from "../src/play-downloads.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {APPS} from "../src/data.js";

function fixture(count,minimum=100) {
    const detail = [];
    detail[0] = ["Example"];
    detail[13] = ["100+",minimum,count];
    return "<script>AF_initDataCallback({key: 'ds:5', hash: '1', data:"+JSON.stringify([null,[null,null,detail]])+", sideChannel: {}});</script>";
}
test("extracts unrounded count, not rounded lower bound",()=>{
    assert.equal(extractPlayDownloads(fixture(147)),147);
    assert.equal(extractPlayDownloads(fixture(0,0)),0);
    assert.equal(extractPlayDownloads(fixture(null)),null);
    assert.equal(extractPlayDownloads(fixture(99)),null);
    assert.equal(extractPlayDownloads("<html>100+ downloads</html>"),null);
});
test("only requests published app IDs and keeps successful counts",async()=>{
    const data=await loadPlayDownloads(async url=>({
        ok:url.searchParams.get("id")!==APPS[0].id,
        text:async()=>fixture(147)
    }));
    assert.equal(Object.keys(data).length,APPS.length-1);
    assert.equal(data[APPS[1].id],147);
});
test("formatting covers every language and never invents a zero",()=>{
    assert.equal(formatPlayDownloads(1234,"en"),"1,234 downloads");
    assert.equal(formatPlayDownloads(undefined,"en"),"— downloads");
    assert.equal(formatPlayDownloads(0,"en"),"0 downloads");
    for(const lang of SUPPORTED_LANGUAGES) assert.ok(formatPlayDownloads(1234,lang));
});
