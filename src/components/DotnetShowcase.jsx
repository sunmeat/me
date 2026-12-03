import {useEffect,useRef,useState} from "react";
import {useLanguage} from "../i18n.jsx";
import {getLanguagePath} from "../language-routing.js";
import {featuredPackages,roadmapPackages,ecosystemPackages,showcaseCopy} from "../dotnet-showcase-data.js";
import {COFFEE_URL} from "../data.js";
import {useNugetDownloads} from "../use-nuget-downloads.js";
import {formatNugetDownloads} from "../nuget-downloads.js";
import ProductArt from "./DotnetProductArt.jsx";
import "./styles/DotnetShowcase.css";
import "./styles/DotnetCompact.css";
import "./styles/DotnetOrbit.css";

function Logo({product,className=""}){
 const [failed,setFailed]=useState(0);
 return !product.logo||failed===2?<span className={"dn-logo dn-logo-fallback "+className} aria-hidden="true">{product.icon}</span>:<img className={"dn-logo "+className} src={failed===0?product.logo:product.fallback} alt="" width="96" height="96" decoding="async" onError={()=>setFailed(n=>Math.min(n+1,2))}/>;
}
function Mono({children,className=""}){
 return <a className={"dn-mono "+className} aria-label={typeof children==="string"?children+" · Monobank":undefined} href={COFFEE_URL} target="_blank" rel="noopener noreferrer"><span className="dn-mono-mark" aria-hidden="true">mono<span>✦</span></span><span>{children}</span><span aria-hidden="true">↗</span></a>;
}
function CopyCommand({command,t}){
 const [copied,setCopied]=useState(false),timer=useRef(null);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const copy=async()=>{
  try {await navigator.clipboard.writeText(command);setCopied(true);clearTimeout(timer.current);timer.current=setTimeout(()=>setCopied(false),1600);}
  catch{const node=document.createElement("textarea");node.value=command;node.style.position="fixed";node.style.opacity="0";document.body.appendChild(node);node.select();try{if(document.execCommand("copy")){setCopied(true);clearTimeout(timer.current);timer.current=setTimeout(()=>setCopied(false),1600);}}finally{node.remove();}}
 };
 return <button className="dn-copy-action" type="button" title={command} aria-label={copied?t.copied:t.copy} onClick={copy}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>{copied?t.copied:t.install}</span><span className="dn-sr" role="status">{copied?t.copied:""}</span></button>;
}
const catalogProducts=featuredPackages;

function ProductCard({product,t,downloads,language}){
 const [short,detail]=product.published?t.items[product.index]:t.roadmapItems[product.roadmapIndex-1];
 const id="Sunmeat."+product.name,url="https://www.nuget.org/packages/"+id;
 return <article id={"product-"+product.name.toLowerCase()} className={"dn-edition dn-edition--"+product.name.toLowerCase()+(product.published?"":" dn-edition--planned")} style={{"--accent":product.color}}>
  <div className="dn-edition-stage">
   <div className="dn-stage-halo" aria-hidden="true"/>
   <div className="dn-stage-art" dir="ltr" aria-hidden="true"><ProductArt name={product.name}/></div>
   <div className="dn-stage-emblem"><Logo product={product}/></div>
   <span className="dn-edition-version">{product.published?"NuGet":t.development}</span>
   <span className="dn-stage-index" aria-hidden="true" dir="ltr">{String(ecosystemPackages.indexOf(product)+1).padStart(2,"0")} / {ecosystemPackages.length}</span>
  </div>
  <div className="dn-edition-content">
   <p className="dn-edition-category">{short}</p>
   <h3 dir="ltr"><span>Sunmeat.</span>{product.name}</h3>
   <p className="dn-edition-description">{detail}</p>
   <div className="dn-feature-chips" dir="ltr">{product.features.split(" · ").map(feature=><span key={feature}>{feature}</span>)}</div>
   <div className="dn-edition-bottom">
    <div className="dn-edition-stat"><span className="dn-status-dot" aria-hidden="true"/><span>{product.published?formatNugetDownloads(downloads?.[id.toLowerCase()],language):t.development}</span></div>
    <div className="dn-edition-links">
     {product.published&&<a className="dn-edition-nuget" href={url} target="_blank" rel="noopener noreferrer">NuGet <span aria-hidden="true">↗</span></a>}
     <a className="dn-edition-source" href={"https://github.com/sunmeat/"+product.repo} target="_blank" rel="noopener noreferrer" aria-label={id+" · GitHub"}>GitHub <span aria-hidden="true">↗</span></a>
    </div>
    {product.published&&<CopyCommand command={"dotnet add package "+id} t={t}/>}
   </div>
  </div>
 </article>;
}

// The 3D hero is loaded only on /dotnet. Catalog markup remains independent.
const PLANET_STARS=Array.from({length:86},(_,i)=>({
 x:((i*73+17)%997)/10,y:((i*137+29)%991)/10,r:i%13===0?.3:.10+(i%5)*.035
}));
function EcosystemOrbit({t}){
 const root=useRef(null),canvas=useRef(null),anchors=useRef([]),active=useRef(-1),pointer=useRef({x:0,y:0});
 const [ready,setReady]=useState(false);
 const [selected,setSelected]=useState(-1);
 const hovered=useRef(-1),focused=useRef(-1);
 const select=(kind,index)=>{
  if(kind==="hover")hovered.current=index;else focused.current=index;
  active.current=focused.current>=0?focused.current:hovered.current;
  setSelected(active.current);
 };
 useEffect(()=>{
  const el=root.current,view=canvas.current;
  if(!el||!view)return;
  let renderer=null,disposed=false,frame=0,last=null,time=0,moonTime=0,yaw=0,pitch=0,visible=true,failed=false;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse=window.matchMedia("(pointer: coarse)");
  let resizeObserver=null,observer=null;
  const paint=()=>{
   if(!renderer||failed)return;
   const positions=renderer.draw({time,moonTime,yaw,pitch,selected:active.current});
   const sorted=positions.map((p,i)=>({p,i})).sort((a,b)=>b.p.z-a.p.z);
   const occupied=[];
   for(const {p,i} of sorted){
    const a=anchors.current[i];if(!a)continue;
    const overlap=occupied.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<(p.size+q.size)*.41);
    const hidden=(p.occluded||overlap)&&i!==active.current;
    if(!hidden)occupied.push(p);
    a.style.left=(p.x*100).toFixed(2)+"%";a.style.top=(p.y*100).toFixed(2)+"%";
    a.style.width=(p.size*100).toFixed(2)+"%";a.style.zIndex=String(30+Math.round(p.z*5));
    a.dataset.occluded=String(hidden);a.tabIndex=hidden?-1:0;
   }
  };
  const tick=now=>{
   frame=0;
   if(disposed||failed||!visible||document.hidden||reduced.matches){last=null;return;}
   // 30fps on touch devices; full display rate on desktop up to 60fps.
   if(last!==null&&now-last<(coarse.matches?31:15)){frame=requestAnimationFrame(tick);return;}
   const dt=last===null?0:Math.min((now-last)/1000,.075);last=now;
   time+=dt;
   if(active.current<0){
    moonTime+=dt;
    const blend=1-Math.exp(-dt*3);
    yaw+=(pointer.current.x*.12-yaw)*blend;
    pitch+=(pointer.current.y*.10-pitch)*blend;
   }
   paint();frame=requestAnimationFrame(tick);
  };
  const sync=()=>{
   if(frame)cancelAnimationFrame(frame);frame=0;last=null;
   if(!renderer||disposed||failed)return;
   if(reduced.matches){time=0;moonTime=0;yaw=0;pitch=0;paint();return;}
   if(visible&&!document.hidden)frame=requestAnimationFrame(tick);
  };
  const resize=()=>{if(renderer&&!failed){renderer.resize();paint();}};
  const fallback=()=>{
   failed=true;if(frame)cancelAnimationFrame(frame);frame=0;setReady(false);
   for(const a of anchors.current){if(!a)continue;a.style.removeProperty("left");a.style.removeProperty("top");a.style.removeProperty("width");a.style.removeProperty("z-index");a.dataset.occluded="false";a.tabIndex=0;}
  };
  const lost=e=>{e.preventDefault();fallback();};
  view.addEventListener("webglcontextlost",lost);
  el.addEventListener("planet-selection",paint);
  const init=async()=>{
   try{
    const {createPlanetRenderer}=await import("../dotnet-planet-renderer.js");
    if(disposed)return;
    renderer=createPlanetRenderer(view,ecosystemPackages);renderer.resize();paint();setReady(true);
    resizeObserver=typeof ResizeObserver==="function"?new ResizeObserver(resize):null;resizeObserver?.observe(el);
    observer=typeof IntersectionObserver==="function"?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}):null;observer?.observe(el);
    sync();
   }catch{if(!disposed)fallback();}
  };
  init();
  reduced.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);window.addEventListener("resize",resize);
  return ()=>{disposed=true;if(frame)cancelAnimationFrame(frame);observer?.disconnect();resizeObserver?.disconnect();renderer?.dispose();reduced.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);window.removeEventListener("resize",resize);view.removeEventListener("webglcontextlost",lost);el.removeEventListener("planet-selection",paint);};
 },[]);
 useEffect(()=>{
  // Reduced motion uses a static camera but still responds to keyboard/hover.
  if(ready&&window.matchMedia("(prefers-reduced-motion: reduce)").matches){
   root.current?.dispatchEvent(new Event("planet-selection"));
  }
 },[selected,ready]);
 const move=e=>{
  if(e.pointerType!=="mouse"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const r=e.currentTarget.getBoundingClientRect();if(!r.width||!r.height)return;
  pointer.current={x:Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1)),y:Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1))};
 };
 return <div className="dn-orbit-wrap">
  <div className="dn-universe dn-planet-universe" ref={root} dir="ltr" data-webgl={ready} onPointerMove={move} onPointerLeave={()=>{pointer.current={x:0,y:0};select("hover",-1);}} style={{"--planet-accent":ecosystemPackages[selected]?.color||"#bda5ff"}}>
   <div className="dn-planet-nebula" aria-hidden="true"/>
   <svg className="dn-planet-stars" viewBox="0 0 100 100" aria-hidden="true">
    {PLANET_STARS.map((s,i)=><circle key={i} cx={s.x} cy={s.y} r={s.r} fill={i%3===0?"#b6c7ff":"#e6dcff"} opacity={.22+(i%6)*.12}/>)}
   </svg>
   <div className="dn-planet-fallback" aria-hidden="true"><span>ASP.NET</span><span>Sunmeatia</span><span>WinForms</span><span>WPF</span><small>CLR Ocean</small><small>Roslyn Ocean</small></div>
   <canvas ref={canvas} className="dn-planet-canvas" aria-hidden="true"/>
   <div className="dn-planet-brand" aria-hidden="true"><span>SUNMEAT</span><strong>.NET <b>11</b></strong><small>C# 15</small></div>
   <div className="dn-moon-labels">
    {ecosystemPackages.map((p,i)=>{
     const a=i*2*Math.PI/ecosystemPackages.length-Math.PI/2;
     return <a ref={node=>{anchors.current[i]=node;}} key={p.name} className="dn-moon-link" data-occluded="false" href={"#product-"+p.name.toLowerCase()} aria-label={"Sunmeat."+p.name+(p.published?"":" · "+t.development)} style={{"--moon-color":p.color,"--fallback-x":(50+41*Math.cos(a))+"%","--fallback-y":(50+41*Math.sin(a))+"%"}} onPointerEnter={e=>{if(e.pointerType!=="touch")select("hover",i);}} onPointerLeave={()=>select("hover",-1)} onFocus={()=>select("focus",i)} onBlur={()=>select("focus",-1)}>
      <span className="dn-moon-emblem"><Logo product={p}/></span><span className="dn-moon-name">{p.name}</span>
     </a>;
    })}
   </div>
  </div>
 </div>;
}

export default function DotnetShowcase(){
 const {language}=useLanguage(), t=showcaseCopy(language);
 const downloads=useNugetDownloads();
 return <main className="dotnet-showcase" id="top">
   <div className="dn-shell dn-topline"><a className="dn-back" href={getLanguagePath(language)}><span aria-hidden="true">←</span> {t.home}</a></div>
   <section className="dn-hero dn-shell">
     <div className="dn-hero-copy">
       <div className="dn-eyebrow"><span className="dn-wordmark" dir="ltr">sunmeat<span>.</span></span><span> / .NET ecosystem</span></div>
       <h1>{t.title}</h1><p className="dn-tagline">{t.tagline}</p><p className="dn-intro">{t.intro}</p>
       <div className="dn-hero-actions"><a className="dn-primary" href="#packages">{t.explore} <span aria-hidden="true">↓</span></a><Mono>{t.donate}</Mono></div>
       <div className="dn-stack" dir="ltr"><span>.NET 11</span><span>C# 15</span><span>MIT</span><span>.NET 8–11</span></div>
     </div>
     <EcosystemOrbit t={t}/>
   </section>
   <div className="dn-shell"><div className="dn-metrics" dir="ltr"><div><strong>{ecosystemPackages.length.toString().padStart(2,"0")}</strong><span>{t.libraryLabel}</span></div><div><strong>{featuredPackages.length}</strong><span>NuGet</span></div><div><strong>8—11</strong><span>.NET</span></div><div><strong>MIT</strong><span>{t.open}</span></div></div>
   <section id="packages" className="dn-catalog" aria-label={t.explore}>
     <div className="dn-section-heading"><div><h2>{t.explore}<span>.</span></h2></div><a className="dn-back" href="https://www.nuget.org/profiles/sunmeat" target="_blank" rel="noopener noreferrer">NuGet ↗</a></div>
     <div className="dn-product-grid" lang={t.technicalEnglish?"en":language}>{catalogProducts.map(product=><ProductCard key={product.name} product={product} t={t} downloads={downloads} language={language}/>)}</div>
   </section>
   <section className="dn-catalog dn-roadmap" aria-label={t.roadmap}>
     <div className="dn-section-heading"><h2>{t.roadmap}<span>.</span></h2></div>
     <div className="dn-product-grid" lang={t.technicalEnglish?"en":language}>{roadmapPackages.map(product=><ProductCard key={product.name} product={product} t={t} downloads={downloads} language={language}/>)}</div>
   </section>
   <div className="dn-bottom"><a className="dn-back" href={getLanguagePath(language)}>← {t.home}</a><a className="dn-back" href="https://www.nuget.org/profiles/sunmeat" target="_blank" rel="noopener noreferrer">Sunmeat / NuGet ↗</a></div></div>
 </main>
}
