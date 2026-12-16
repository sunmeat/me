import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {newsLocale} from "../src/shared/news-topics.js";
import {arabizeVisibleText} from "../src/arabic-localization.js";
import {isOpaqueLocalizationProp,safeDateLabel} from "../src/localization-guards.js";

test("all supported editions format valid news dates without throwing",()=>{
 const date="2026-12-16T08:00:00Z";
 for(const language of SUPPORTED_LANGUAGES){
  const locale=newsLocale(language);
  assert.equal(safeDateLabel(date,locale),new Intl.DateTimeFormat(locale,{dateStyle:"medium"}).format(new Date(date)));
 }
});
test("Arabic transliteration cannot crash date formatting, even for malformed tags",()=>{
 const date="2026-12-16T08:00:00Z";
 const corrupted=arabizeVisibleText("en-US");
 assert.notEqual(corrupted,"en-US");
 for(const invalid of [corrupted,"en_US","",undefined]){
  assert.equal(safeDateLabel(date,invalid),safeDateLabel(date,"en-US"));
 }
 for(const invalid of [null,undefined,"","not-a-date"]) assert.equal(safeDateLabel(invalid,"ar"),"");
});
test("machine props are opaque while visible labels remain localizable",()=>{
 for(const key of ["locale","article","dateTime","publishedAt","originalUrl","timeZone","language"]) assert.ok(isOpaqueLocalizationProp(key));
 for(const key of ["label","title","children","alt"]) assert.equal(isOpaqueLocalizationProp(key),false);
 const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
 assert.match(read("../src/i18n.jsx"),/if \(isOpaqueLocalizationProp\(key\)\) return value;/);
 assert.match(read("../src/components/NewsFeed.jsx"),/<NewsCard translate="no" article=\{article\}/);
 assert.match(read("../src/components/news/NewsCard.jsx"),/safeDateLabel\(article.publishedAt, locale\)/);
});
