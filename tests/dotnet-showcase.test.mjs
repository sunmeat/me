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
  assert.equal(copy.items.length,11);
  for(const item of copy.items)assert.ok(item[0]&&item[1]);
 }
});
test("all published packages appear exactly once",()=>{
 assert.deepEqual(packages.map(p=>p[0]),["Diff","Forge","Guard","Lens","Lens.Raster","Lens.Roslyn","Morph","Prism","Pulse","Signal","Vault"]);
 assert.equal(packages.find(p=>p[0]==="Prism")[2],"1.0.2");
 assert.equal(isDotnetPath("/dotnet/en/extra"),false);
 assert.equal(isDotnetPath("/en"),false);
});

test("showcase ranks nine core products without extension cards",async()=>{
 const {featuredNames,featuredPackages,showcaseCopy}=await import("../src/dotnet-showcase-data.js");
 assert.deepEqual(featuredNames,["Prism","Guard","Pulse","Vault","Morph","Forge","Diff","Lens","Signal"]);
 assert.equal(featuredPackages.length,9);
 for(const p of featuredPackages){
  assert.equal(packages[p.index][0],p.name);
  assert.equal(p.logo,"https://api.nuget.org/v3-flatcontainer/sunmeat."+p.name.toLowerCase()+"/"+p.version+"/icon");
  assert.match(p.fallback,/^https:\/\/raw\.githubusercontent\.com\/sunmeat\//);
  assert.ok(p.sample&&p.features);
 }
 assert.match(showcaseCopy("uk").intro,/^Я створив екосистему,/);
 for(const lang of SUPPORTED_LANGUAGES){
  const t=showcaseCopy(lang);
  for(const key of ["built","donate","supportTitle","supportText","copy","copied","extensions","start","open"])assert.ok(t[key],lang+":"+key);
 }
 const {readFileSync}=await import("node:fs");
 const page=readFileSync("src/components/DotnetShowcase.jsx","utf8");
 assert.match(page,/featuredPackages\.map/);
 assert.match(page,/const catalogProducts=featuredPackages;/);
 assert.doesNotMatch(page,/https:\/\/www\.nuget\.org\/packages\/Sunmeat\.Lens\./);
 assert.doesNotMatch(page,/dn-edition-extensions/);
 assert.match(page,/product\.name!=="Diff"/);
 assert.match(page,/catalogProducts\.map/);
 assert.match(page,/href=\{COFFEE_URL\}/);
 assert.match(page,/navigator\.clipboard\.writeText/);
 const footer=readFileSync("src/components/Footer.jsx","utf8");
 assert.match(footer,/💜/u);
 assert.doesNotMatch(footer,/COFFEE_URL|Monobank/);
 assert.doesNotMatch(footer,/React •|Available for projects/);
});

test("catalog removes redundant labels and lower donation section while retaining hero support",async()=>{
 const {readFileSync}=await import("node:fs");
 const page=readFileSync("src/components/DotnetShowcase.jsx","utf8");
 assert.doesNotMatch(page,/dn-live|dn-universe-caption|01 \/ SUNMEAT|02 \/ OPEN SOURCE|className="dn-support"/);
 assert.match(page,/dn-hero-actions[^\n]+<Mono>/);
 assert.match(page,/<ProductArt name=\{product.name\}/);
 assert.doesNotMatch(page,/requestAnimationFrame|cancelAnimationFrame|onPointerMove|getBoundingClientRect/);
 const art=readFileSync("src/components/DotnetProductArt.jsx","utf8");
 for(const name of ["Prism","Guard","Pulse","Morph","Forge","Diff","Vault","Lens","Signal"])assert.ok(art.includes('case "'+name+'"'));
 const css=readFileSync("src/components/styles/DotnetCompact.css","utf8");
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/transition:opacity/);
 assert.match(page,/className="dn-edition-stage"/);
 assert.match(page,/<details className="dn-edition-code">/);
 assert.match(page,/<CopyCommand command=/);
 assert.match(css,/\.dn-stage-emblem \.dn-logo/);
 assert.match(css,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.doesNotMatch(css,/animation:(?!none)|backdrop-filter|will-change/);
 assert.doesNotMatch(css,/--mx|--my/);
});
