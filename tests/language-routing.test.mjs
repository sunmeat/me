import test from "node:test";
import assert from "node:assert/strict";
import {DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, getLanguageFromPath, getLanguagePath} from "../src/language-routing.js";

test("root is English", () => {
  assert.equal(DEFAULT_LANGUAGE, "en");
  assert.equal(getLanguageFromPath("/"), "en");
  assert.equal(getLanguageFromPath(""), "en");
  assert.equal(getLanguagePath("uk"), "/uk");
});
test("all selectable languages have stable, shareable URLs", () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 14);
  for (const language of SUPPORTED_LANGUAGES) {
    assert.equal(getLanguageFromPath(getLanguagePath(language)), language);
    assert.equal(getLanguageFromPath(getLanguagePath(language) + "/"), language);
  }
});
test("example and themed routes resolve correctly", () => {
  for (const code of ["en", "es", "it", "ar", "hv", "qya", "ko-KP", "pt-BR"]) {
    assert.equal(getLanguageFromPath("/" + code), code);
  }
});
test("English alias canonicalizes to root and Ukrainian has its own path", () => {
  assert.equal(getLanguageFromPath("/uk"), "uk");
  assert.equal(getLanguageFromPath("/en"), "en");
  assert.equal(getLanguagePath("en"), "/");
  assert.equal(getLanguagePath("uk"), "/uk");
});
test("unknown paths do not override the default", () => {
  assert.equal(getLanguageFromPath("/invalid"), "en");
  assert.equal(getLanguageFromPath("/en/other"), "en");
  assert.equal(getLanguagePath("unknown"), "/");
});

import {getSupportPath,getSupportLanguage,isSupportPath} from "../src/language-routing.js";
test("support has an English root and explicit paths for every other locale",()=>{
  assert.equal(getSupportLanguage("/support"),"en");
  assert.equal(getSupportPath("en"),"/support");
  assert.equal(getSupportPath("uk"),"/support/uk");
  for(const lang of SUPPORTED_LANGUAGES){
    const path=getSupportPath(lang);
    assert.equal(isSupportPath(path),true);
    assert.equal(getSupportLanguage(path),lang);
    assert.equal(getSupportLanguage(path+"/"),lang);
  }
  assert.equal(isSupportPath("/support/es/extra"),false);
  assert.equal(getSupportLanguage("/support","?lang=fr"),"fr");
  assert.equal(getSupportLanguage("/support/es","?lang=fr"),"es");
});
