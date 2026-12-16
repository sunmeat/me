import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("advisor opens a fixed contact URL without serializing private brief text",()=>{
 const advisor=readFileSync("src/components/Estimator.jsx","utf8");
 assert.ok(advisor.includes('window.open("https://t.me/sunmeat","_blank","noopener,noreferrer")'));
 assert.ok(!advisor.includes("t.me/sunmeat?text="));
 assert.ok(advisor.includes('void copyBrief().then(ok=>{if(ok)setCopyStatus("telegram");})'));
 assert.ok(advisor.includes('copyStatus==="failed"'));
});
