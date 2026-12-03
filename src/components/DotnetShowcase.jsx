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
import {sampleOrbitalField} from "../dotnet-orbital-field.js";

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

// Independent satellite trajectories are sampled without React rerenders.
const ORBIT_PARTICLES=Array.from({length:56},(_,i)=>{
 const angle=i*2.399963229728653;
 const radius=24+((i*19)%26);
 return {x:50+Math.cos(angle)*radius,y:50+Math.sin(angle)*radius,size:1+(i%5)*.6,delay:-(i%13)*.57,duration:3.4+(i%7)*.72,color:["#c8acff","#8bdfff","#f7d0ff","#ffffff"][i%4]};
});
const initialOrbitalPositions=sampleOrbitalField(0,ecosystemPackages.length);
const ORBIT_NODES=ecosystemPackages.map((product,i)=>({product,...initialOrbitalPositions[i]}));
function EcosystemOrbit({t}){
 const scene=useRef(null),pointer=useRef({x:0,y:0}),engaged=useRef(false);
 const [hovered,setHovered]=useState(null);
 const [focused,setFocused]=useState(null);
 const active=focused||hovered;
 const selected=active?ecosystemPackages.find(p=>p.name===active):null;
 useEffect(()=>{engaged.current=!!active;},[active]);
 useEffect(()=>{
  const root=scene.current;
  if(!root)return;
  const nodes=Array.from(root.querySelectorAll(".dn-satellite"));
  const beams=Array.from(root.querySelectorAll(".dn-orbit-beam"));
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse=window.matchMedia("(pointer: coarse)");
  let visible=true,frame=0,last=null,time=0,px=0,py=0;
  const paint=()=>{
   const points=sampleOrbitalField(time,nodes.length,px,py);
   points.forEach((p,i)=>{
    const node=nodes[i];
    node.style.setProperty("--x",(p.x*100).toFixed(3)+"%");
    node.style.setProperty("--y",(p.y*100).toFixed(3)+"%");
    node.style.setProperty("--node-scale",p.scale.toFixed(3));
    node.style.setProperty("--node-tilt",p.tilt.toFixed(2)+"deg");
    node.style.setProperty("--node-opacity",p.opacity.toFixed(3));
    node.style.setProperty("--node-depth",String(Math.round((p.depth+.16)*100)));
    for(const line of beams[i].children){line.setAttribute("x2",(p.x*100).toFixed(3));line.setAttribute("y2",(p.y*100).toFixed(3));}
   });
  };
  const tick=now=>{
   frame=0;
   if(!visible||document.hidden||reduced.matches){last=null;return;}
   const dt=last===null?0:Math.min((now-last)/1000,.05);
   last=now;
   if(!engaged.current){
    time+=dt*(coarse.matches ? .65 : 1);
    const blend=1-Math.exp(-dt*4);
    px+=(pointer.current.x-px)*blend;py+=(pointer.current.y-py)*blend;
    paint();
   }
   frame=requestAnimationFrame(tick);
  };
  const sync=()=>{
   if(frame)cancelAnimationFrame(frame);
   frame=0;last=null;
   if(reduced.matches){time=0;px=0;py=0;paint();return;}
   if(visible&&!document.hidden)frame=requestAnimationFrame(tick);
  };
  const observer=typeof IntersectionObserver==="function"?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;root.dataset.offscreen=String(!visible);sync();}):null;
  observer?.observe(root);
  const visibility=()=>{root.dataset.hidden=String(document.hidden);sync();};
  reduced.addEventListener("change",sync);
  document.addEventListener("visibilitychange",visibility);
  paint();sync();
  return ()=>{if(frame)cancelAnimationFrame(frame);observer?.disconnect();reduced.removeEventListener("change",sync);document.removeEventListener("visibilitychange",visibility);};
 },[]);
 const resetPointer=event=>{
  pointer.current={x:0,y:0};
  const style=event.currentTarget.style;
  style.setProperty("--orbit-light-x","50%");style.setProperty("--orbit-light-y","50%");
 };
 const movePointer=event=>{
  if(event.pointerType!=="mouse"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const bounds=event.currentTarget.getBoundingClientRect();
  if(!bounds.width||!bounds.height)return;
  const x=Math.max(0,Math.min(1,(event.clientX-bounds.left)/bounds.width));
  const y=Math.max(0,Math.min(1,(event.clientY-bounds.top)/bounds.height));
  pointer.current={x:x*2-1,y:y*2-1};
  const style=event.currentTarget.style;
  style.setProperty("--orbit-light-x",(x*100).toFixed(1)+"%");
  style.setProperty("--orbit-light-y",(y*100).toFixed(1)+"%");
 };
 return <div className="dn-orbit-wrap">
  <div ref={scene} className="dn-universe dn-universe--orbital3d" dir="ltr" data-engaged={!!active} onPointerMove={movePointer} onPointerLeave={resetPointer} style={{"--orbit-active":selected?.color||"#bba0ff"}}>
   <div className="dn-orbit-nebula" aria-hidden="true"/>
   <div className="dn-orbit-spotlight" aria-hidden="true"/>
   <div className="dn-universe-grid" aria-hidden="true"/>
   <div className="dn-orbit-particles" aria-hidden="true">
    {ORBIT_PARTICLES.map((p,i)=><span key={i} className="dn-orbit-particle" style={{"--star-x":p.x+"%","--star-y":p.y+"%","--star-size":p.size+"px","--star-delay":p.delay+"s","--star-duration":p.duration+"s","--star-color":p.color}}/>)}
   </div>
   <div className="dn-orbit-scene">
    <svg className="dn-orbit-track" viewBox="0 0 100 100" aria-hidden="true">
     <ellipse cx="50" cy="50" rx="43" ry="29" transform="rotate(-32 50 50)" fill="none" stroke="#bba0ff" strokeOpacity=".19" strokeWidth=".18"/>
     <ellipse cx="50" cy="50" rx="44" ry="32" transform="rotate(47 50 50)" fill="none" stroke="#8bdfff" strokeOpacity=".18" strokeWidth=".16" strokeDasharray="1 2.5"/>
     <ellipse cx="50" cy="50" rx="40" ry="24" transform="rotate(84 50 50)" fill="none" stroke="#e5b2ff" strokeOpacity=".16" strokeWidth=".16"/>
     <ellipse className="dn-orbit-comets" cx="50" cy="50" rx="43" ry="29" transform="rotate(-32 50 50)" fill="none" stroke="#d8caff" strokeWidth=".32" strokeLinecap="round" pathLength="100" strokeDasharray="1.4 23.6"/>
    </svg>
    <svg className="dn-orbit-lines" viewBox="0 0 100 100" aria-hidden="true">
     {ORBIT_NODES.map(({product:p,x,y})=><g key={p.name} className={"dn-orbit-beam"+(active===p.name?" dn-orbit-beam--active":"")} style={{"--accent":p.color}}>
      <line className="dn-beam-halo" x1="50" y1="50" x2={x*100} y2={y*100}/>
      <line className="dn-beam-base" x1="50" y1="50" x2={x*100} y2={y*100}/>
      <line className="dn-beam-pulse" x1="50" y1="50" x2={x*100} y2={y*100} pathLength="100"/>
     </g>)}
    </svg>
    <div className="dn-orbit-nodes">
     {ORBIT_NODES.map(({product:p,x,y,scale,tilt,opacity,depth})=><a className={"dn-satellite"+(p.published?"":" dn-satellite--planned")} key={p.name} href={"#product-"+p.name.toLowerCase()} aria-label={"Sunmeat."+p.name+(p.published?"":" · "+t.development)} style={{"--x":x*100+"%","--y":y*100+"%","--node-scale":scale,"--node-tilt":tilt+"deg","--node-opacity":opacity,"--node-depth":Math.round((depth+.16)*100),"--accent":p.color}} onPointerEnter={e=>{if(e.pointerType!=="touch")setHovered(p.name);}} onPointerLeave={()=>setHovered(v=>v===p.name?null:v)} onFocus={()=>setFocused(p.name)} onBlur={()=>setFocused(v=>v===p.name?null:v)}>
      <span className="dn-node-face"><span className="dn-node-aura" aria-hidden="true"/><Logo product={p}/><span className="dn-node-name">{p.name}</span></span>
     </a>)}
    </div>
    <div className="dn-core"><span>SUNMEAT</span><strong>.NET<span>11</span></strong><div>C# 15</div><span className="dn-core-selection" aria-hidden="true" data-visible={!!selected}>{selected?.name||" "}</span></div>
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
