import test from "node:test";
import assert from "node:assert/strict";
import {DESK_KEYS,DESK_LANGUAGES,deskText} from "../public/desk-locales.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
test("every supported desk locale has an explicit translation of the core interface",()=>{
 assert.deepEqual([...DESK_LANGUAGES].sort(),[...SUPPORTED_LANGUAGES].sort());
 for(const lang of DESK_LANGUAGES)for(const key of DESK_KEYS){
  assert.ok(deskText(key,lang)?.trim(),lang+" "+key);
  if(lang!=="uk"&&/[А-Яа-яІіЇїЄєҐґ]/u.test(key))assert.notEqual(deskText(key,lang),key,lang+" "+key);
 }
});
test("content outside localization dictionary stays unchanged",()=>{
 assert.equal(deskText("An original article or draft","ja"),"An original article or draft");
});
