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

const existingMoonLogos=new Set(["Prism","Pulse","Guard","Morph","Diff"]);
const moonArt=ecosystemPackages.map(product=>product.published?{
 ...product,
 logo:["Flux","Synapse","Scribe"].includes(product.name)?product.logo:(existingMoonLogos.has(product.name)?"/nuget-logos/":"/dotnet-universe/")+product.name.toLowerCase()+".webp",
}:product);

function ScenePreloader({t}){
 return <div className="dn-scene-loader">
  <div className="dn-loader-system" aria-hidden="true">
   <div className="dn-loader-stars"/>
   <div className="dn-loader-aura"/>
   <div className="dn-loader-orbit dn-loader-orbit--outer"><span/></div>
   <div className="dn-loader-orbit dn-loader-orbit--middle"><span/></div>
   <div className="dn-loader-planet"><span>.NET</span></div>
   <div className="dn-loader-orbit dn-loader-orbit--inner"><span/></div>
  </div>
  <div className="dn-loader-copy" dir="auto" role="status">
   <div className="dn-loader-pending">
    <strong>{t.loadingTitle}</strong>
    <span>{t.loadingText}</span>
    <div className="dn-loader-track" aria-hidden="true"><i/></div>
   </div>
   <div className="dn-loader-error">
    <strong>{t.loadingError}</strong>
    <a href="#packages">{t.explore} <span aria-hidden="true">↓</span></a>
   </div>
  </div>
 </div>;
}

// The universe animation loop runs outside React.
function EcosystemOrbit({t}){
 const root=useRef(null),canvas=useRef(null),anchors=useRef([]);
 useEffect(()=>{
  let cleanup,active=true;
  import("../dotnet-planet-controls.js").then(({mountPlanetScene})=>{
   if(active)cleanup=mountPlanetScene(root.current,canvas.current,anchors.current,ecosystemPackages);
  }).catch(()=>{
   if(active&&root.current)root.current.dataset.sceneError="true";
  });
  return ()=>{active=false;cleanup?.();};
 },[]);
 return <div className="dn-orbit-wrap">
  <div className="dn-universe dn-planet-universe" ref={root} dir="ltr" data-webgl="false">
   <ScenePreloader t={t}/>
   <canvas ref={canvas} className="dn-planet-canvas" tabIndex={0} aria-label={t.title} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown + = - 0 Escape"/>
   <button className="dn-moon-view" type="button" hidden aria-pressed="true">
    <span aria-hidden="true">←</span> <span/>
   </button>
   <div className="dn-geography" aria-hidden="true"/>
   <div className="dn-moon-labels">
    {ecosystemPackages.map((p,i)=>{
     const a=i*2*Math.PI/ecosystemPackages.length-Math.PI/2;
     return <a ref={node=>{anchors.current[i]=node;}} key={p.name} className="dn-moon-link" data-occluded="false" href={"#product-"+p.name.toLowerCase()} aria-label={"Sunmeat."+p.name+(p.published?"":" · "+t.development)} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Space" style={{"--moon-color":p.color,"--fallback-x":(50+41*Math.cos(a))+"%","--fallback-y":(50+41*Math.sin(a))+"%"}}>
      <span className="dn-moon-emblem"><Logo product={moonArt[i]}/></span><span className="dn-moon-name">{p.name}</span>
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
   {roadmapPackages.length>0&&<section className="dn-catalog dn-roadmap" aria-label={t.roadmap}>
     <div className="dn-section-heading"><h2>{t.roadmap}<span>.</span></h2></div>
     <div className="dn-product-grid" lang={t.technicalEnglish?"en":language}>{roadmapPackages.map(product=><ProductCard key={product.name} product={product} t={t} downloads={downloads} language={language}/>)}</div>
   </section>}
   <div className="dn-bottom"><a className="dn-back" href={getLanguagePath(language)}>← {t.home}</a><a className="dn-back" href="https://www.nuget.org/profiles/sunmeat" target="_blank" rel="noopener noreferrer">Sunmeat / NuGet ↗</a></div></div>
 </main>
}
