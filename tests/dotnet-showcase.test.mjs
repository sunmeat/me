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
  assert.equal(copy.items.length,12);
  for(const item of copy.items)assert.ok(item[0]&&item[1]);
 }
});
test("all catalog packages appear exactly once",()=>{
 assert.deepEqual(packages.map(p=>p[0]),["Diff","Forge","Guard","Lens","Lens.Raster","Lens.Roslyn","Morph","Prism","Pulse","Signal","Vault","Nexus"]);
 assert.equal(packages.find(p=>p[0]==="Prism")[2],"1.0.2");
 assert.equal(isDotnetPath("/dotnet/en/extra"),false);
 assert.equal(isDotnetPath("/en"),false);
});

test("showcase ranks ten core products without extension cards",async()=>{
 const {featuredNames,featuredPackages,showcaseCopy}=await import("../src/dotnet-showcase-data.js");
 assert.deepEqual(featuredNames,["Prism","Pulse","Nexus","Lens","Guard","Vault","Morph","Forge","Diff","Signal"]);
 assert.equal(featuredPackages.length,10);
 for(const p of featuredPackages){
  assert.equal(packages[p.index][0],p.name);
  assert.equal(p.published,true);
  assert.equal(p.logo,p.published?"https://api.nuget.org/v3-flatcontainer/sunmeat."+p.name.toLowerCase()+"/"+p.version+"/icon":p.fallback);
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
 for(const name of ["Prism","Guard","Pulse","Nexus","Morph","Forge","Diff","Vault","Lens","Signal"])assert.ok(art.includes('case "'+name+'"'));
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


test("Nexus is localized and follows Pulse on the homepage and catalog",async()=>{
 const {SITES}=await import("../src/data.js");
 const {featuredNames,featuredPackages}=await import("../src/dotnet-showcase-data.js");
 const ids=SITES.map(p=>p.id);
 const start=ids.indexOf("sunmeat-prism");
 assert.deepEqual(ids.slice(start,start+4),["sunmeat-prism","sunmeat-pulse","sunmeat-nexus","sunmeat-lens"]);
 assert.equal(ids.filter(id=>id==="sunmeat-nexus").length,1);
 assert.equal(SITES[start+2].url,"https://www.nuget.org/packages/Sunmeat.Nexus/");
 assert.equal(SITES[start+2].mono,"🌐");
 assert.deepEqual(featuredNames.slice(0,4),["Prism","Pulse","Nexus","Lens"]);
 const nexus=featuredPackages.find(p=>p.name==="Nexus");
 assert.equal(nexus.published,true);
 const descriptions=new Set();
 for(const language of SUPPORTED_LANGUAGES){
  const [category,description]=dotnetCopy(language).items[nexus.index];
  assert.ok(category&&description.includes(".NET")&&description.includes("GraphQL"),language);
  descriptions.add(description);
 }
 assert.equal(descriptions.size,SUPPORTED_LANGUAGES.length);
 const {readFileSync}=await import("node:fs");
 assert.match(readFileSync("src/components/Sitecard.jsx","utf8"),/"sunmeat-nexus":"Nexus"/);
 assert.match(readFileSync("src/components/DotnetShowcase.jsx","utf8"),/product.published&&<div className="dn-edition-install">/);
});
