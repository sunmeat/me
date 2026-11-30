import test from "node:test";
import assert from "node:assert/strict";
import {packages,dotnetCopy} from "../src/dotnet-copy.js";
import {SUPPORTED_LANGUAGES,getDotnetPath,isDotnetPath,getLanguageFromPath,getLanguagePath} from "../src/language-routing.js";
test("all supported languages round-trip through the catalog",()=>{
 for(const lang of SUPPORTED_LANGUAGES){
  const path=getDotnetPath(lang);
  assert.ok(isDotnetPath(path));
  assert.equal(getLanguageFromPath(path),lang);
  assert.equal(getLanguageFromPath(getLanguagePath(lang)),lang);
  const copy=dotnetCopy(lang);
  assert.ok(copy.title&&copy.intro&&copy.home&&copy.explore);
  assert.equal(copy.items.length,9);
  for(const item of copy.items)assert.ok(item[0]&&item[1]);
 }
});
test("all published packages appear exactly once",()=>{
 assert.deepEqual(packages.map(p=>p[0]),["Diff","Forge","Guard","Lens","Lens.Raster","Lens.Roslyn","Morph","Prism","Pulse"]);
 assert.equal(packages.find(p=>p[0]==="Prism")[2],"1.0.2");
 assert.equal(isDotnetPath("/dotnet/en/extra"),false);
 assert.equal(isDotnetPath("/en"),false);
});
