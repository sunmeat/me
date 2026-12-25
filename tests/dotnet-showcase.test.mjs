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
  assert.equal(copy.items.length,16);
  for(const item of copy.items)assert.ok(item[0]&&item[1]);
 }
});
test("all catalog packages appear exactly once",()=>{
 assert.deepEqual(packages.map(p=>p[0]),["Diff","Forge","Guard","Lens","Lens.Raster","Lens.Roslyn","Morph","Prism","Pulse","Signal","Vault","Nexus","Portal","Flux","Synapse","Scribe"]);
 assert.equal(packages.find(p=>p[0]==="Prism")[2],"1.0.2");
 assert.equal(isDotnetPath("/dotnet/en/extra"),false);
 assert.equal(isDotnetPath("/en"),false);
});

test("showcase ranks fourteen published products without extension cards",async()=>{
 const {featuredNames,featuredPackages,showcaseCopy}=await import("../src/dotnet-showcase-data.js");
 assert.deepEqual(featuredNames,["Prism","Pulse","Nexus","Lens","Guard","Vault","Morph","Forge","Diff","Signal","Portal","Flux","Synapse","Scribe"]);
 assert.equal(featuredPackages.length,14);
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

 test("all fourteen libraries are in the release catalog and roadmap is empty",async()=>{
 const {roadmapPackages,ecosystemPackages,featuredPackages,showcaseCopy}=await import("../src/dotnet-showcase-data.js");
 assert.deepEqual(roadmapPackages,[]);
 assert.ok(roadmapPackages.every(p=>!p.published&&!p.version));
 assert.equal(ecosystemPackages.length,14);
 assert.equal(featuredPackages.length,14);
 for(const language of SUPPORTED_LANGUAGES){const t=showcaseCopy(language);assert.equal(t.roadmapItems.length,0);assert.ok(t.roadmapItems.every(p=>p[0]&&p[1]));assert.ok(t.development&&t.pause&&t.play&&t.roadmap);}
 });


test("fourteen independent tilted orbits obey their periods and clear the globe",async()=>{
 const {ORBITS,PLANET_RADIUS,orbitPosition}=await import("../src/dotnet-planet-model.js");
 const {ecosystemPackages}=await import("../src/dotnet-showcase-data.js");
 assert.equal(ORBITS.length,ecosystemPackages.length);
 assert.equal(new Set(ORBITS.map(o=>o.period)).size,14);
 assert.deepEqual(new Set(ORBITS.map(o=>o.direction)),new Set([-1,1]));
 for(const orbit of ORBITS){
  assert.ok(orbit.radius<PLANET_RADIUS*.12);
  const first=orbitPosition(orbit,0,{});
  const completed=orbitPosition(orbit,orbit.period,{});
  assert.ok(Math.hypot(first.x-completed.x,first.y-completed.y,first.z-completed.z)<1e-8);
  const points=Array.from({length:100},(_,i)=>orbitPosition(orbit,orbit.period*i/100,{}));
  assert.ok(points.some(p=>p.z>1)&&points.some(p=>p.z< -1));
  const distance=points.map(p=>Math.hypot(p.x,p.y,p.z));
  assert.ok(Math.min(...distance)>PLANET_RADIUS*1.113+orbit.radius);
  assert.ok(orbit.axis*(1-orbit.eccentricity)-orbit.radius-PLANET_RADIUS*1.113<.20);
  assert.ok(Math.max(...distance)-Math.min(...distance)>orbit.axis*orbit.eccentricity);
 }
});

test("swept contacts detect a pass between frames and ignore separating spheres",async()=>{
 const {firstContact}=await import("../src/dotnet-planet-model.js");
 const point=(x,y=0,z=0)=>({x,y,z});
 assert.equal(firstContact(point(-2),point(2),point(0),point(0),.5),.375);
 assert.equal(firstContact(point(-2,0,2),point(2,0,2),point(0),point(0),.5),null);
 assert.equal(firstContact(point(.2),point(2),point(0),point(0),.5),null);
});

test("natural contacts skip grabbed, recovering and cooling moons",async()=>{
 const {ORBITS,findOrbitalImpact,MoonState}=await import("../src/dotnet-planet-model.js");
 const moons=ORBITS.map((orbit,id)=>({id,radius:orbit.radius,state:MoonState.ORBITING,cooldown:0}));
 const hit=findOrbitalImpact(moons,18,21);
 assert.ok(hit && hit.at>18 && hit.at<21);
 assert.equal(hit.kind,"fragment");
 const pair=[hit.a,hit.b];
 assert.equal(findOrbitalImpact(pair,18,21,hit.b),null);
 hit.b.state=MoonState.FRAGMENTED;
 assert.equal(findOrbitalImpact(pair,18,21),null);
 hit.b.state=MoonState.ORBITING;
 hit.b.cooldown=22;
 assert.equal(findOrbitalImpact(pair,18,21),null);
});

test("near-simultaneous orbital contacts can shatter three moons in one event",async()=>{
 const {ORBITS,findOrbitalImpact,MoonState}=await import("../src/dotnet-planet-model.js");
 const moons=ORBITS.map(({radius},id)=>({id,radius,state:MoonState.ORBITING,cooldown:0}));
 assert.equal(findOrbitalImpact(moons,508.56,508.60),null);
 const event=findOrbitalImpact(moons,508.60,508.64);
 assert.equal(event.kind,"fragment");
 assert.deepEqual([...event.bodies.keys()].map(moon=>moon.id),[7,13,5]);
 assert.ok(event.chain[0].at<=508.64);
 assert.ok(event.chain[1].at>508.64);
 assert.equal(event.bodies.get(moons[5]),event.chain[1]);
});

test("impact response distinguishes angle and energy and preserves normal momentum",async()=>{
 const {impactResponse}=await import("../src/dotnet-planet-model.js");
 const p={x:0,y:0,z:0}, b={x:.4,y:0,z:0};
 const response=(x,y=0)=>impactResponse(p,b,.2,.2,{x,y,z:0},p);
 assert.equal(response(.20).kind,"merge");
 assert.equal(response(.42).kind,"bounce");
 assert.equal(response(.75).kind,"fragment");
 assert.equal(response(.10,.80).kind,"graze");
 const uneven=impactResponse(p,b,.3,.1,{x:.42,y:0,z:0},p);
 assert.ok(Math.abs(uneven.outgoingA.x*.3**3+uneven.outgoingB.x*.1**3-.42*.3**3)<1e-12);
 assert.ok(uneven.outgoingB.x>uneven.outgoingA.x);
 assert.equal(response(.75).contact.x,.2);
});

test("a shattered moon reforms over fifteen seconds",async()=>{
 const {MoonState, moonStateAt, reconstructionWeight}=await import("../src/dotnet-planet-model.js");
 assert.deepEqual([0,.13,.14,4,10.999,11,13,14.999,15].map(moonStateAt),[
  MoonState.IMPACT,MoonState.IMPACT,MoonState.FRAGMENTED,MoonState.FRAGMENTED,MoonState.FRAGMENTED,
  MoonState.REASSEMBLING,MoonState.REASSEMBLING,MoonState.REASSEMBLING,MoonState.ORBITING,
 ]);
 assert.deepEqual([4,11,13,15,17].map(reconstructionWeight),[0,0,.5,1,1]);
});

test("the globe arcball follows pointer directions in screen space",async()=>{
 const {trackballPoint}=await import("../src/dotnet-planet-model.js");
 assert.deepEqual(trackballPoint(0,0,{}),{x:0,y:0,z:1});
 const right=trackballPoint(.3,0,{}), down=trackballPoint(0,-.3,{});
 assert.ok(right.x>0&&down.y<0);
 const outside=trackballPoint(2,1,{});
 assert.ok(Math.abs(Math.hypot(outside.x,outside.y,outside.z)-1)<1e-12);
 assert.ok(outside.z>0);
});

test("pointer input distinguishes activation, captured drags, movement threshold, and cancellation",async()=>{
 const {createPointerGesture,advancePointerGesture,isPointerActivation}=await import("../src/dotnet-planet-model.js");
 const gesture=createPointerGesture(9,100,100,"mouse",3);
 assert.equal(advancePointerGesture(gesture,102,103),null);
 assert.ok(isPointerActivation(gesture,false,3));
 assert.ok(!isPointerActivation(gesture,true,3));
 assert.ok(!isPointerActivation(gesture,false,4));
 assert.deepEqual(advancePointerGesture(gesture,104,104),[4,4]);
 assert.deepEqual(advancePointerGesture(gesture,100,100),[-4,-4]);
 assert.ok(!isPointerActivation(gesture,false,3));
 const touch=createPointerGesture(10,0,0,"touch",-1);
 assert.equal(advancePointerGesture(touch,7,0),null);
 assert.deepEqual(advancePointerGesture(touch,9,0),[9,0]);
});

test("disposal is idempotent across shared WebGL geometries, materials, and textures",async()=>{
 const {createResourcePool}=await import("../src/dotnet-planet-renderer.js");
 const {SphereGeometry,ShaderMaterial,Texture}=await import("three");
 const resources=[new SphereGeometry(),new ShaderMaterial(),new Texture()];
 const released=[];
 const pool=createResourcePool();
 resources.forEach((resource,i)=>{
  resource.addEventListener("dispose",()=>released.push(i));
  assert.equal(pool.own(resource),resource);
 });
 pool.own(resources[0]);
 pool.dispose();
 pool.dispose();
 assert.deepEqual(released,[0,1,2]);
});

test("the atlas and Vercel rewrites cover the intended geography and all thirteen routes",async()=>{
 const {readFileSync}=await import("node:fs");
 const {ATLAS}=await import("../src/dotnet-planet-texture.js");
 assert.deepEqual([0,1,2].map(tier=>ATLAS.filter(row=>row[3]===tier).length),[12,24,15]);
 assert.equal(new Set(ATLAS.map(row=>row[0])).size,ATLAS.length);
 assert.ok(ATLAS.every(([,x,y])=>x>=0&&x<=1&&y>=0&&y<=1));
 const config=JSON.parse(readFileSync("vercel.json"));
 const localized=config.rewrites.find(rule=>rule.source.startsWith("/dotnet/:language("));
 assert.deepEqual(localized.source.match(/\((.*)\)/)[1].split("|").sort(),SUPPORTED_LANGUAGES.filter(l=>l!=="uk").sort());
 assert.equal(config.rewrites.find(rule=>rule.source==="/dotnet").destination,"/__pages/dotnet.html");
 assert.equal(config.redirects.find(rule=>rule.source==="/dotnet/uk").destination,"/dotnet");
});

test("camera dolly stays outside the globe and responds proportionally to pinch",async()=>{
 const {CAMERA_Z,CAMERA_NEAR_Z,CAMERA_FAR_Z,PLANET_RADIUS,zoomDistance}=await import("../src/dotnet-planet-model.js");
 assert.ok(CAMERA_NEAR_Z>PLANET_RADIUS*1.044);
 assert.equal(zoomDistance(CAMERA_Z,-100),CAMERA_NEAR_Z);
 assert.equal(zoomDistance(CAMERA_Z,100),CAMERA_FAR_Z);
 assert.equal(zoomDistance(CAMERA_Z,Math.log(.5)),CAMERA_Z*.5);
 assert.ok(zoomDistance(CAMERA_Z,-.27)<CAMERA_Z);
 assert.ok(zoomDistance(CAMERA_Z,.27)>CAMERA_Z);
});

test("wheel zoom normalizes lines and limits jumps from page-size deltas",async()=>{
 const {wheelZoomAmount}=await import("../src/dotnet-planet-model.js");
 assert.equal(wheelZoomAmount(4,1,400),wheelZoomAmount(64,0,400));
 assert.equal(wheelZoomAmount(1,2,400),.32);
 assert.equal(wheelZoomAmount(-1,2,400),-.32);
});

test("one orbital rig moves moons and fragments across real scene depth",async()=>{
 const {createOrbitalRig}=await import("../src/dotnet-planet-renderer.js");
 const {Object3D,Vector3}=await import("three");
 const {world,orbiters}=createOrbitalRig();
 const moon=new Object3D(), fragment=new Object3D();
 moon.position.set(0,0,3.4);
 fragment.position.set(.1,0,3.4);
 orbiters.add(moon,fragment);
 const before=moon.getWorldPosition(new Vector3());
 world.rotateY(Math.PI);
 const behind=moon.getWorldPosition(new Vector3());
 const cloud=fragment.getWorldPosition(new Vector3());
 assert.ok(before.z>3 && behind.z< -3);
 assert.ok(Math.abs(behind.distanceTo(cloud)-.1)<1e-9);
 assert.equal(moon.position.z,3.4);
 world.rotateX(Math.PI/2);
 const tilted=moon.getWorldPosition(new Vector3());
 assert.ok(Math.abs(tilted.y)>3 && Math.abs(tilted.z)<1e-9);
});


test("Flux is published and localized on both pages",async()=>{
 const {SITES}=await import("../src/data.js");
 const {featuredPackages,roadmapPackages,ecosystemPackages}=await import("../src/dotnet-showcase-data.js");
 const {readFileSync}=await import("node:fs");
 const flux=featuredPackages.find(p=>p.name==="Flux");
 assert.ok(flux.published);
 assert.equal(flux.version,"1.0.0");
 assert.equal(ecosystemPackages.filter(p=>p.name==="Flux").length,1);
 assert.ok(!roadmapPackages.some(p=>p.name==="Flux"));
 assert.equal(SITES.filter(p=>p.id==="sunmeat-flux").length,1);
 assert.equal(SITES.find(p=>p.id==="sunmeat-flux").url,"https://www.nuget.org/packages/Sunmeat.Flux/1.0.0");
 assert.equal(new Set(SUPPORTED_LANGUAGES.map(lang=>dotnetCopy(lang).items[flux.index][1])).size,SUPPORTED_LANGUAGES.length);
 assert.match(readFileSync("src/components/Sitecard.jsx","utf8"),/"sunmeat-flux":"Flux"/);
});
test("planet scene hides placeholder and moon labels until the first rendered frame",async()=>{
 const {readFileSync}=await import("node:fs");
 const page=readFileSync("src/components/DotnetShowcase.jsx","utf8");
 const css=readFileSync("src/components/styles/DotnetOrbit.css","utf8");
 const controls=readFileSync("src/dotnet-planet-controls.js","utf8");
 assert.ok(!page.includes('className="dn-planet-fallback"'));
 assert.match(css,/\.dn-moon-labels \{[^}]*visibility:hidden/);
 assert.match(css,/\[data-webgl="true"\] \.dn-moon-labels \{[^}]*visibility:visible/);
 assert.ok(controls.includes('paint(0);\n   root.dataset.webgl="true";'));
});

test("scene loader is localized, fades only on real WebGL readiness and handles failure",async()=>{
 const {sceneLoaderCopy,showcaseCopy}=await import("../src/dotnet-showcase-data.js");
 const {readFileSync}=await import("node:fs");
 assert.deepEqual(Object.keys(sceneLoaderCopy).sort(),[...SUPPORTED_LANGUAGES].sort());
 for(const lang of SUPPORTED_LANGUAGES){
  const t=showcaseCopy(lang);
  assert.ok(t.loadingTitle&&t.loadingText&&t.loadingError,lang);
 }
 const page=readFileSync("src/components/DotnetShowcase.jsx","utf8");
 const css=readFileSync("src/components/styles/DotnetOrbit.css","utf8");
 const controls=readFileSync("src/dotnet-planet-controls.js","utf8");
 assert.ok(page.includes("<ScenePreloader t={t}/>"));
 assert.ok(page.includes('role="status"'));
 assert.ok(page.includes('root.current.dataset.sceneError="true"'));
 assert.ok(controls.includes('root.dataset.sceneError="true"'));
 assert.ok(css.includes('[data-webgl="true"] .dn-scene-loader'));
 assert.ok(css.includes('transition:opacity .7s ease,visibility 0s .7s'));
 assert.ok(css.includes('[data-scene-error="true"] .dn-loader-error'));
 assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'));
});

test("selection never changes a moon material and landing projection stays centered",async()=>{
 const {readFileSync}=await import("node:fs");
 const renderer=readFileSync("src/dotnet-planet-renderer.js","utf8");
 assert.match(renderer,/uniforms\.energy\.value=moon\.impactHeat\?\?0/);
 assert.doesNotMatch(renderer,/moon\.highlight/);
 assert.match(renderer,/configureLandingView\(landingCenter,landingUp,moon\.mesh\.scale\.x,destination,landingAim\);/);
 assert.match(renderer,/\(anchorHeight-stageWidth\)\*\.5,framingShift/);
 assert.match(renderer,/createVolcano\(globe,own,mobile\)/);
 const {ATLAS}=await import("../src/dotnet-planet-texture.js");
 assert.ok(ATLAS.some(([name])=>name==="RyuJIT"));
 assert.ok(ATLAS.some(([name])=>name==="Roslyn Volcano"));
 assert.ok(!ATLAS.some(([name])=>name==="Orleans"));
});

test("landing camera keeps the spherical horizon in view at every supported zoom",async()=>{
 const {Vector3}=await import("three");
 const {configureLandingView}=await import("../src/dotnet-planet-renderer.js");
 for(const radius of [.19,.24,.5]){
  for(const center of [new Vector3(3.5,0,0),new Vector3(0,3.5,0),new Vector3(0,0,3.5)]){
   const polar=center.clone().normalize();
   const side=new Vector3(1,2,3).cross(polar).normalize();
   const up=side.multiplyScalar(.754).addScaledVector(polar,-.657).normalize();
   const destination=new Vector3(),aim=new Vector3();
   configureLandingView(center,up,radius,destination,aim);
   const height=destination.distanceTo(center);
   assert.ok(height>radius);
   assert.ok(Math.abs(aim.length()-1)<1e-9);
   const horizonDepression=Math.acos(radius/height);
   const aimDepression=Math.asin(-aim.dot(up));
   assert.ok(Math.abs(horizonDepression-aimDepression)<15*Math.PI/180);
   assert.ok(aim.dot(center.clone().negate())>0);
  }
 }
});

 test("Synapse is published, localized and retains its original moon index",async()=>{
 const {featuredPackages,roadmapPackages,ecosystemPackages}=await import("../src/dotnet-showcase-data.js");
 const p=featuredPackages.find(p=>p.name==="Synapse");
 assert.ok(p.published);
 assert.equal(p.version,"1.0.0");
 assert.equal(ecosystemPackages[13],p);
 assert.equal(ecosystemPackages[12].name,"Scribe");
 assert.equal(ecosystemPackages.filter(p=>p.name==="Synapse").length,1);
 assert.ok(!roadmapPackages.some(p=>p.name==="Synapse"));
 const descriptions=SUPPORTED_LANGUAGES.map(lang=>dotnetCopy(lang).items[p.index][1]);
 assert.equal(new Set(descriptions).size,SUPPORTED_LANGUAGES.length);
 assert.ok(descriptions.every(s=>s.includes(".NET")));
 });

 test("Scribe is published after Synapse in the catalog and retains its original orbit",async()=>{
 const {SITES}=await import("../src/data.js");
 const {featuredPackages,ecosystemPackages,roadmapPackages}=await import("../src/dotnet-showcase-data.js");
 const {readFileSync}=await import("node:fs");
 const p=featuredPackages.at(-1);
 assert.equal(p.name,"Scribe");
 assert.equal(featuredPackages.at(-2).name,"Synapse");
 assert.equal(p.version,"1.0.0");
 assert.equal(p.published,true);
 assert.equal(ecosystemPackages[12],p);
 assert.equal(roadmapPackages.length,0);
 const index=SITES.findIndex(site=>site.id==="sunmeat-scribe");
 assert.ok(index > 0, "Scribe must follow Synapse");
 assert.equal(SITES[index-1].id,"sunmeat-synapse");
 assert.equal(SITES[index].url,"https://www.nuget.org/packages/Sunmeat.Scribe/1.0.0");
 assert.equal(SITES[index].status,"live");
 assert.equal(SITES.filter(site=>site.id==="sunmeat-scribe").length,1);
 const descriptions=SUPPORTED_LANGUAGES.map(lang=>dotnetCopy(lang).items[p.index][1]);
 assert.equal(new Set(descriptions).size,SUPPORTED_LANGUAGES.length);
 assert.ok(descriptions.every(s=>s.includes(".NET")&&s.includes("PDF")&&s.includes("PPTX")));
 assert.match(readFileSync("src/components/Sitecard.jsx","utf8"),/"sunmeat-scribe":"Scribe"/);
 });
