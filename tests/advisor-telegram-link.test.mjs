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

test("advisor composer keeps native page scroll and supports long editable drafts",()=>{
 const advisor=readFileSync("src/components/Estimator.jsx","utf8");
 const css=readFileSync("src/components/ProjectAdvisor.css","utf8");
 assert.ok(advisor.includes("MAX_MESSAGE=5000"));
 assert.ok(advisor.includes("el.scrollHeight"));
 assert.ok(advisor.includes("editorExpanded"));
 assert.ok(advisor.includes("messages.slice(firstVisible)"));
 assert.ok(advisor.includes("JSON.stringify({messages:next,language})"));
 assert.ok(!advisor.includes("log.current.scrollTop"));
 assert.ok(!css.includes("overscroll-behavior-y:contain"));
 assert.match(css,/\.advisor-log\s*\{[^}]*overflow:visible/);
 assert.match(css,/\.advisor-form\.is-expanded textarea\s*\{[^}]*max-height:none/);
 assert.match(css,/\.advisor-handoff \.advisor-contact-link\s*\{[^}]*width:auto/);
 assert.ok(advisor.includes('href="https://t.me/sunmeat"'));
});
