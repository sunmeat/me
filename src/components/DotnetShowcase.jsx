import {useEffect,useRef,useState} from "react";
import {useLanguage} from "../i18n.jsx";
import {getLanguagePath,getDotnetPath,SUPPORTED_LANGUAGES} from "../language-routing.js";
import {featuredPackages,showcaseCopy} from "../dotnet-showcase-data.js";
import {COFFEE_URL} from "../data.js";
import ProductArt from "./DotnetProductArt.jsx";
import "./styles/DotnetShowcase.css";

function Logo({product,className=""}){
 const [failed,setFailed]=useState(0);
 return failed===2?<span className={"dn-logo dn-logo-fallback "+className} aria-hidden="true">{product.icon}</span>:<img className={"dn-logo "+className} src={failed===0?product.logo:product.fallback} alt="" width="96" height="96" decoding="async" onError={()=>setFailed(n=>Math.min(n+1,2))}/>;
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
 return <div className="dn-command" dir="ltr"><code><span aria-hidden="true">$ </span>{command}</code><button type="button" title={copied?t.copied:t.copy} aria-label={copied?t.copied:t.copy} onClick={copy}>{copied?"✓":<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>}</button><span className="dn-sr" role="status">{copied?t.copied:""}</span></div>;
}
function ProductCard({product,t}){
 const [short,detail]=t.items[product.index],id="Sunmeat."+product.name;
 const frame=useRef(null);
 useEffect(()=>()=>{if(frame.current!==null)cancelAnimationFrame(frame.current);},[]);
 const move=e=>{
  if(e.pointerType!=="mouse"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const el=e.currentTarget,x=e.clientX,y=e.clientY;
  if(frame.current!==null)cancelAnimationFrame(frame.current);
  frame.current=requestAnimationFrame(()=>{
   frame.current=null;
   const r=el.getBoundingClientRect();
   if(!r.width||!r.height)return;
   el.style.setProperty("--mx",((x-r.left)/r.width*100)+"%");
   el.style.setProperty("--my",((y-r.top)/r.height*100)+"%");
  });
 };
 const reset=e=>{
  if(frame.current!==null){cancelAnimationFrame(frame.current);frame.current=null;}
  e.currentTarget.style.removeProperty("--mx");e.currentTarget.style.removeProperty("--my");
 };
 return <article id={"product-"+product.name.toLowerCase()} className={"dn-product dn-product--"+product.name.toLowerCase()} style={{"--accent":product.color}} onPointerMove={move} onPointerLeave={reset}>
   <div className="dn-product-head">
    <div className="dn-logo-frame"><Logo product={product}/></div>
    <div className="dn-product-title"><h3 dir="ltr">{id}</h3><p>{short}</p></div>
    <span className="dn-version" dir="ltr">v{product.version}</span>
   </div>
   <div className="dn-product-visual" dir="ltr" aria-hidden="true">
    <div className="dn-visual-grid"/><div className="dn-visual-orb"/>
    <ProductArt name={product.name}/>
    <div className="dn-code-window"><div className="dn-code-bar"><span className="dn-code-language">C#</span><span className="dn-code-decoration">{"{ }"}</span></div><code>{product.sample.split(/("(?:[^"\\]|\\.)*"|\bvar\b|\b[A-Z][A-Za-z]+\b)/g).map((token,i)=><span key={i} className={token.startsWith('"')?"dn-token-string":token==="var"?"dn-token-keyword":/^[A-Z][A-Za-z]+$/.test(token)?"dn-token-type":undefined}>{token}</span>)}</code></div>
   </div>
   <div className="dn-feature-row" dir="ltr">{product.features.split(" · ").map(feature=><span key={feature}>{feature}</span>)}</div>
   <p className="dn-description">{detail}</p>
   {product.name==="Lens"&&<div className="dn-extensions"><strong>{t.extensions}</strong><div>{["Roslyn","Raster"].map(name=><a key={name} href={"https://www.nuget.org/packages/Sunmeat.Lens."+name} target="_blank" rel="noopener noreferrer"><span dir="ltr">Lens.{name} ↗</span><small>{t.items[name==="Roslyn"?5:4][0]}</small></a>)}</div></div>}
   <div className="dn-install"><span>{t.install}</span><CopyCommand command={"dotnet add package "+id} t={t}/></div>
   <div className="dn-card-links"><a className="dn-card-primary" href={"https://www.nuget.org/packages/"+id} target="_blank" rel="noopener noreferrer">NuGet <span aria-hidden="true">↗</span></a><a href={"https://github.com/sunmeat/"+product.repo} target="_blank" rel="noopener noreferrer">{t.source} <span aria-hidden="true">↗</span></a></div>
 </article>;
}

export default function DotnetShowcase(){
 const {language}=useLanguage(), t=showcaseCopy(language);
 useEffect(()=>{
   const title="Sunmeat .NET | "+t.title;
   document.title=title;
   const meta=(selector,attr,value)=>document.querySelector(selector)?.setAttribute(attr,value);
   const url=location.origin+getDotnetPath(language);
   meta('link[rel="canonical"]','href',url);
   for(const key of ['og:title','twitter:title'])meta('meta[property="'+key+'"],meta[name="'+key+'"]','content',title);
   for(const key of ['og:description','twitter:description','description'])meta('meta[property="'+key+'"],meta[name="'+key+'"]','content',t.intro);
   for(const key of ['og:url','twitter:url'])meta('meta[property="'+key+'"],meta[name="'+key+'"]','content',url);
   const links=[...document.querySelectorAll('link[rel="alternate"][hreflang]')];
   const old=links.map(link=>link.href);
   for(const link of links){const code=link.hreflang;link.href=location.origin+getDotnetPath(SUPPORTED_LANGUAGES.includes(code)?code:'uk');}
   return()=>links.forEach((link,i)=>link.href=old[i]);
 },[language,t.title,t.intro]);
 return <main className="dotnet-showcase" id="top">
   <div className="dn-shell dn-topline"><a className="dn-back" href={getLanguagePath(language)}><span aria-hidden="true">←</span> {t.home}</a></div>
   <section className="dn-hero dn-shell">
     <div className="dn-hero-copy">
       <div className="dn-eyebrow"><span className="dn-wordmark" dir="ltr">sunmeat<span>.</span></span><span> / .NET ecosystem</span></div>
       <h1>{t.title}</h1><p className="dn-tagline">{t.tagline}</p><p className="dn-intro">{t.intro}</p>
       <div className="dn-hero-actions"><a className="dn-primary" href="#packages">{t.explore} <span aria-hidden="true">↓</span></a><Mono>{t.donate}</Mono></div>
       <div className="dn-stack" dir="ltr"><span>.NET 11</span><span>C# 15</span><span>MIT</span><span>.NET 8–11</span></div>
     </div>
     <div className="dn-universe" dir="ltr">
       <div className="dn-universe-grid" aria-hidden="true"/><div className="dn-ring dn-ring--one" aria-hidden="true"/><div className="dn-ring dn-ring--two" aria-hidden="true"/><div className="dn-ring dn-ring--three" aria-hidden="true"/>
       <div className="dn-core"><span>THE ECOSYSTEM</span><strong>.NET<span>11</span></strong><div>C# 15</div></div>
       {featuredPackages.map((p,i)=><a className="dn-satellite" key={p.name} href={"#product-"+p.name.toLowerCase()} style={{"--angle":(i*360/7-90)+"deg","--reverse":(90-i*360/7)+"deg","--accent":p.color}}><Logo product={p}/><span>{p.name}</span></a>)}
     </div>
   </section>
   <div className="dn-shell"><div className="dn-metrics" dir="ltr"><div><strong>07</strong><span>{t.libraryLabel}</span></div><div><strong>09</strong><span>NuGet</span></div><div><strong>8—11</strong><span>.NET</span></div><div><strong>MIT</strong><span>{t.open}</span></div></div>
   <section id="packages" className="dn-catalog" aria-label={t.explore}>
     <div className="dn-section-heading"><div><h2>{t.explore}<span>.</span></h2></div><a className="dn-back" href="https://www.nuget.org/profiles/sunmeat" target="_blank" rel="noopener noreferrer">NuGet ↗</a></div>
     <div className="dn-product-grid" lang={t.technicalEnglish?"en":language}>{featuredPackages.map(product=><ProductCard key={product.name} product={product} t={t}/>)}</div>
   </section>
   <div className="dn-bottom"><a className="dn-back" href={getLanguagePath(language)}>← {t.home}</a><a className="dn-back" href="https://www.nuget.org/profiles/sunmeat" target="_blank" rel="noopener noreferrer">Sunmeat / NuGet ↗</a></div></div>
 </main>
}
