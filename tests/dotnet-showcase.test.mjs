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
  assert.equal(copy.items.length,13);
  for(const item of copy.items)assert.ok(item[0]&&item[1]);
 }
});
test("all catalog packages appear exactly once",()=>{
 assert.deepEqual(packages.map(p=>p[0]),["Diff","Forge","Guard","Lens","Lens.Raster","Lens.Roslyn","Morph","Prism","Pulse","Signal","Vault","Nexus","Portal"]);
 assert.equal(packages.find(p=>p[0]==="Prism")[2],"1.0.2");
 assert.equal(isDotnetPath("/dotnet/en/extra"),false);
 assert.equal(isDotnetPath("/en"),false);
});

test("showcase ranks eleven published products without extension cards",async()=>{
 const {featuredNames,featuredPackages,showcaseCopy}=await import("../src/dotnet-showcase-data.js");
 assert.deepEqual(featuredNames,["Prism","Pulse","Nexus","Lens","Guard","Vault","Morph","Forge","Diff","Signal","Portal"]);
 assert.equal(featuredPackages.length,11);
 for(const p of featuredPackages){
  assert.equal(packages[p.index][0],p.name);
  assert.equal(p.published,true);
  assert.equal(p.logo,p.published?"https://api.nuget.org/v3-flatcontainer/sunmeat."+p.name.toLowerCase()+"/"+p.version+"/icon":p.fallback);
  assert.match(p.fallback,/^https:\/\/raw\.githubusercontent\.com\/sunmeat\//);
  assert.ok(p.features&&!p.sample);
 }
 assert.match(showcaseCopy("uk").intro,/^Я створив екосистему,/);
 for(const lang of SUPPORTED_LANGUAGES){
  const t=showcaseCopy(lang);
  for(const key of ["built","donate","supportTitle","supportText","copy","copied","extensions","start","open"])assert.ok(t[key],lang+":"+key);
 }
 const {readFileSync}=await import("node:fs");
 const page=readFileSync("src/components/DotnetShowcase.jsx","utf8");
 assert.match(page,/ecosystemPackages\.map/);
 assert.match(page,/const catalogProducts=featuredPackages;/);
 assert.doesNotMatch(page,/https:\/\/www\.nuget\.org\/packages\/Sunmeat\.Lens\./);
 assert.doesNotMatch(page,/dn-edition-extensions/);
 assert.match(page,/github\.com\/sunmeat\//);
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
 const art=readFileSync("src/components/DotnetProductArt.jsx","utf8");
 for(const name of ["Prism","Guard","Pulse","Nexus","Morph","Forge","Diff","Vault","Lens","Signal","Portal","Scribe","Flux","Synapse"])assert.ok(art.includes('case "'+name+'"'));
 const css=readFileSync("src/components/styles/DotnetCompact.css","utf8");
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
 assert.match(css,/transition:transform/);
 assert.match(page,/className="dn-edition-stage"/);
 assert.doesNotMatch(page,/dn-edition-code|product\.sample/);
 assert.match(page,/<CopyCommand command=/);
 assert.match(css,/\.dn-stage-emblem \.dn-logo/);
 assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/@keyframes dn-orbit-spin/);
 assert.doesNotMatch(page,/motionPaused|dn-orbit-control/);
 assert.doesNotMatch(css,/backdrop-filter|will-change/);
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
 assert.match(readFileSync("src/components/DotnetShowcase.jsx","utf8"),/product.published&&<CopyCommand/);
});

 test("roadmap is separate from published NuGet packages and localized",async()=>{
 const {roadmapPackages,ecosystemPackages,featuredPackages,showcaseCopy}=await import("../src/dotnet-showcase-data.js");
 assert.deepEqual(roadmapPackages.map(p=>p.name),["Scribe","Flux","Synapse"]);
 assert.ok(roadmapPackages.every(p=>!p.published&&!p.version));
 assert.equal(ecosystemPackages.length,14);
 assert.equal(featuredPackages.length,11);
 for(const language of SUPPORTED_LANGUAGES){const t=showcaseCopy(language);assert.equal(t.roadmapItems.length,3);assert.ok(t.roadmapItems.every(p=>p[0]&&p[1]));assert.ok(t.development&&t.pause&&t.play&&t.roadmap);}
 });

test("planet scene models fourteen true 3D moons, tilted orbits and occultation",async()=>{
 const {sampleMoons,ORBIT_PLANES,orbitPoint,projectPoint,isOcculted,sphereMesh,REGIONS,OCEANS}=await import("../src/dotnet-planet-model.js");
 assert.equal(ORBIT_PLANES.length,3);
 assert.equal(sampleMoons(0).length,14);
 assert.notDeepEqual(sampleMoons(0),sampleMoons(10));
 for(const group of ORBIT_PLANES){
  for(let i=0;i<32;i++)assert.ok(Math.abs(Math.hypot(...orbitPoint(group,i*Math.PI/16))-group.radius)<1e-9);
 }
 for(let t=0;t<120;t+=.25)for(const m of sampleMoons(t)){
  const p=projectPoint(m.position,.12,-.1);
  assert.ok([p.x,p.y,p.z,p.k].every(Number.isFinite));assert.ok(p.k>0);
 }
 assert.equal(isOcculted([0,0,-3]),true);assert.equal(isOcculted([0,0,3]),false);
 const mesh=sphereMesh();assert.ok(mesh.vertices instanceof Float32Array);assert.ok(mesh.indices instanceof Uint16Array);assert.equal(mesh.indices.length,48*32*6);
 for(const name of ["ASP.NET","Sunmeatia","WinForms","WPF"])assert.ok(REGIONS.some(r=>r.name===name));
 for(const name of ["CLR Ocean","NuGet Sea","Roslyn Ocean","Kestrel Gulf"])assert.ok(OCEANS.some(r=>r.name===name));
});
test("hero uses a lazy WebGL renderer, depth buffer, bounded resolution and fallback",async()=>{
 const {readFileSync}=await import("node:fs");
 const page=readFileSync("src/components/DotnetShowcase.jsx","utf8");
 const renderer=readFileSync("src/dotnet-planet-renderer.js","utf8");
 const orbit=readFileSync("src/components/styles/DotnetOrbit.css","utf8");
 assert.match(page,/import\("\.\.\/dotnet-planet-renderer\.js"\)/);
 assert.match(page,/requestAnimationFrame/);assert.match(page,/IntersectionObserver/);
 assert.match(page,/webglcontextlost/);assert.match(page,/prefers-reduced-motion/);
 assert.match(renderer,/getContext\("webgl"/);assert.match(renderer,/gl\.DEPTH_TEST/);
 assert.match(renderer,/gl\.drawElements\(gl\.TRIANGLES/);assert.match(renderer,/Math\.min\(960/);
 assert.match(orbit,/dn-planet-fallback/);assert.doesNotMatch(page,/dn-orbit-control|motionPaused|sampleOrbitalField/);
 assert.doesNotMatch(orbit,/\.dn-edition|\.dn-product-grid/);
});
