import test from "node:test";
import assert from "node:assert/strict";
import {portfolioSection, portfolioLanguage, SUPPORTED_LANGUAGES, getLanguagePath, getDotnetPath, getSupportPath} from "../src/language-routing.js";
test("portfolio navigation recognizes all localized sections and no unrelated pages",()=>{
 for(const lang of SUPPORTED_LANGUAGES){
  for(const [section,path] of [["home",getLanguagePath(lang)],["dotnet",getDotnetPath(lang)],["support",getSupportPath(lang)]]){
   assert.equal(portfolioSection(path),section);
   assert.equal(portfolioLanguage(path),lang);
  }
 }
 assert.equal(portfolioSection("/admin/ai-news"),null);
 assert.equal(portfolioSection("/knotty-pine"),null);
 assert.equal(portfolioSection("/dotnet/"),"dotnet");
 assert.equal(portfolioLanguage("/support","?lang=ja"),"ja");
});
