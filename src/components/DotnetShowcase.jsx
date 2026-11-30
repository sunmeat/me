import {useEffect} from "react";
import {useLanguage} from "../i18n.jsx";
import {getLanguagePath,getDotnetPath,SUPPORTED_LANGUAGES} from "../language-routing.js";
import {packages,dotnetCopy} from "../dotnet-copy.js";
import "./styles/DotnetShowcase.css";

export default function DotnetShowcase(){
 const {language}=useLanguage(), t=dotnetCopy(language);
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
   <div className="dotnet-wrap"><a className="dotnet-back" href={getLanguagePath(language)}><span aria-hidden="true">←</span> {t.home}</a></div>
   <section className="dotnet-hero">
     <div className="dotnet-wrap dotnet-hero-grid">
       <div><div className="dotnet-kicker"><span className="dotnet-mark" aria-hidden="true">.NET</span> Sunmeat / Open source</div>
       <h1>{t.title}</h1><p className="dotnet-tagline">{t.tagline}</p><p className="dotnet-intro">{t.intro}</p>
       <a className="dotnet-primary" href="#packages">{t.explore} <span aria-hidden="true">↓</span></a></div>
       <div className="dotnet-orbit" aria-hidden="true" dir="ltr"><div className="dotnet-orbit-glow"/><div className="dotnet-orbit-core"><strong>.NET 11</strong><span>C# 15</span></div>{packages.map(([name,, ,icon,color],i)=><div key={name} className="dotnet-orbit-tile" style={{"--tile":color,"--i":i}}><span>{icon}</span><small>{name.replace("Lens.","")}</small></div>)}</div>
     </div>
   </section>
   <div className="dotnet-wrap"><div className="dotnet-summary">{t.summary}</div>
   <section id="packages" aria-label={t.explore}>
   <h2>{t.explore}</h2><div className="dotnet-grid" lang={t.technicalEnglish?"en":language}>
   {packages.map(([name,repo,version,icon,color],i)=>{
     const [short,detail]=t.items[i],id="Sunmeat."+name;
     return <article className="dotnet-package" key={id} style={{"--package-accent":color}}>
       <div className="dotnet-package-top"><span className="dotnet-package-icon" aria-hidden="true">{icon}</span><span className="dotnet-version" dir="ltr">v{version}</span></div>
       <h3 dir="ltr">{id}</h3><p className="dotnet-category">{short}</p><p className="dotnet-detail">{detail}</p>
       <div className="dotnet-install"><span>{t.install}</span><code dir="ltr">dotnet add package {id}</code></div>
       <div className="dotnet-actions"><a href={"https://www.nuget.org/packages/"+id} target="_blank" rel="noopener noreferrer">NuGet ↗</a><a href={"https://github.com/sunmeat/"+repo} target="_blank" rel="noopener noreferrer">{t.source} ↗</a></div>
     </article>
   })}</div></section>
   <div className="dotnet-bottom"><a className="dotnet-back" href={getLanguagePath(language)}>← {t.home}</a><a href="https://www.nuget.org/profiles/sunmeat" target="_blank" rel="noopener noreferrer">Sunmeat / NuGet ↗</a></div></div>
 </main>
}
