import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {extractDownloads,loadDownloads,extractGalleryTotal,loadVerifiedDownloads} from "../api/nuget-downloads.js";
import {formatNugetDownloads,DOWNLOAD_LABELS} from "../src/nuget-downloads.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {SITES} from "../src/data.js";

test("NuGet totals are exact, case-insensitive, restricted to known package IDs and never fabricated",()=>{
 assert.deepEqual(extractDownloads({data:[{id:"Sunmeat.Nexus",totalDownloads:42},{id:"SUNMEAT.Guard",totalDownloads:0},{id:"Sunmeat.Lens",versions:[{downloads:3},{downloads:9}]},{id:"Sunmeat.Pulse",totalDownloads:-1},{id:"Sunmeat.Forge",versions:[{}]},{id:"Unrelated",totalDownloads:99}]}),{"sunmeat.nexus":42,"sunmeat.guard":0,"sunmeat.lens":12});
 assert.deepEqual(extractDownloads(null),{});
});
test("NuGet secondary endpoint is tried when primary fails",async()=>{
 const urls=[];
 const result=await loadDownloads(async url=>{urls.push(url);return urls.length===1?{ok:false}:{ok:true,json:async()=>({data:[{id:"Sunmeat.Nexus",totalDownloads:7}]})};});
 assert.equal(urls.length,2);assert.equal(urls[0].searchParams.get("q"),"Sunmeat");assert.deepEqual(result,{"sunmeat.nexus":7});
 await assert.rejects(loadDownloads(async()=>({ok:false})),/unavailable/);
});
test("all language versions use localized totals instead of NuGet paths",()=>{
 assert.deepEqual(Object.keys(DOWNLOAD_LABELS).sort(),[...SUPPORTED_LANGUAGES].sort());
 assert.equal(formatNugetDownloads(1234,"en"),"NuGet · 1,234 downloads");
 assert.equal(formatNugetDownloads(0,"en"),"NuGet · 0 downloads");
 assert.equal(formatNugetDownloads(undefined,"en"),"NuGet · — downloads");
 for(const lang of SUPPORTED_LANGUAGES) assert.ok(formatNugetDownloads(1234,lang).includes(DOWNLOAD_LABELS[lang]));
 assert.equal(SITES.find(s=>s.id==="sunmeat-nexus").url,"https://www.nuget.org/packages/Sunmeat.Nexus/");
 assert.match(readFileSync("src/components/Sitecard.jsx","utf8"),/formatNugetDownloads\(downloads\?\.\[site.name.toLowerCase\(\)\],language\)/);
 assert.match(readFileSync("src/components/Websites.jsx","utf8"),/useNugetDownloads\(\)/);
});

test("partial primary NuGet response is supplemented by the secondary replica",async()=>{
 const responses=[{data:[{id:"Sunmeat.Nexus",totalDownloads:12}]},{data:[{id:"Sunmeat.Nexus",totalDownloads:11},{id:"Sunmeat.Flux",totalDownloads:9}]}];
 let calls=0;
 const result=await loadDownloads(async()=>({ok:true,json:async()=>responses[calls++]}));
 assert.equal(calls,2);
 assert.deepEqual(result,{"sunmeat.nexus":12,"sunmeat.flux":9});
});

test("Gallery parser accepts exact totals only, not rounded values or per-version counts",()=>{
 const html=value=>'<span class="download-info-header">Total</span>\n<span class="download-info-content">'+value+'</span>';
 assert.equal(extractGalleryTotal(html("123")),123);
 assert.equal(extractGalleryTotal(html("1,234")),1234);
 assert.equal(extractGalleryTotal(html("1.2K")),undefined);
 assert.equal(extractGalleryTotal(html("0")),0);
 assert.equal(extractGalleryTotal(html("123").replace("Total","Current version")),undefined);
});
test("public Gallery totals correct stale search values and report their provenance",async()=>{
 const result=await loadVerifiedDownloads(async url=>{
  if(url.hostname==="www.nuget.org"){
   return url.pathname.endsWith("sunmeat.nexus")?{ok:true,text:async()=>'<span class="download-info-header">Total</span><span class="download-info-content">91</span>'}:{ok:false};
  }
  return {ok:true,json:async()=>({data:[{id:"Sunmeat.Nexus",totalDownloads:0},{id:"Sunmeat.Prism",totalDownloads:275}]})};
 });
 assert.deepEqual(result.downloads,{"sunmeat.nexus":91,"sunmeat.prism":275});
 assert.deepEqual(result.sources,{"sunmeat.nexus":"gallery","sunmeat.prism":"search"});
 assert.ok(Number.isFinite(Date.parse(result.checkedAt)));
});

test("Synapse is included in the published package download totals",()=>{
 assert.deepEqual(extractDownloads({data:[{id:"Sunmeat.Synapse",totalDownloads:23}]}),{"sunmeat.synapse":23});
});

test("Scribe uses real NuGet download totals",()=>{
 assert.deepEqual(extractDownloads({data:[{id:"Sunmeat.Scribe",totalDownloads:17}]}),{"sunmeat.scribe":17});
});
