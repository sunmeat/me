import {useEffect,useState} from "react";
import {SUPPORTED_LANGUAGES,getLanguagePath} from "../language-routing.js";
import {copyFor,PLAY_URL,WEB_URL,ITCH_URL,COVER,ART,gamePath} from "../promo-copy.js";
import "./styles/KnottyPine.css";

const stores=[{name:"Google Play",url:PLAY_URL,copy:"install",primary:true},{name:"Web",url:WEB_URL,copy:"play",primary:false},{name:"itch.io",url:ITCH_URL,copy:"itch",primary:false}];
const languageNames={uk:"Українська",en:"English",fr:"Français","pt-BR":"Português",es:"Español",zh:"中文","ko-KP":"조선말",ar:"العربية",sa:"संस्कृतम्",de:"Deutsch",ja:"日本語",hv:"High Valyrian",qya:"Quenya"};
export default function KnottyPine(){
    const [language,setLanguage]=useState(()=>{const l=new URLSearchParams(location.search).get("lang");return SUPPORTED_LANGUAGES.includes(l)?l:"uk"});
    const t=copyFor(language);
    useEffect(()=>{document.documentElement.lang=language;document.documentElement.dir=language==="ar"?"rtl":"ltr";document.title="KNOTTY PINE: Fiona in Hell | Sunmeat";const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=t.description;const canonical=document.querySelector('link[rel="canonical"]');if(canonical)canonical.href="https://sunmeat.dev/knotty-pine"},[language,t.description]);
    useEffect(()=>{const back=()=>{const l=new URLSearchParams(location.search).get("lang");setLanguage(SUPPORTED_LANGUAGES.includes(l)?l:"uk")};window.addEventListener("popstate",back);return()=>window.removeEventListener("popstate",back)},[]);
    function select(l){setLanguage(l);history.replaceState(history.state,"",gamePath(l))}
    const buttons=()=>stores.map(s=><a key={s.name} href={s.url} className={"kp-store "+(s.primary?"kp-store--primary":s.name==="itch.io"?"kp-store--itch":"")} target="_blank" rel="noopener noreferrer"><span className="kp-store__icon" aria-hidden="true">{s.primary?<svg viewBox="0 0 32 32" width="31" height="31"><path fill="#22d3ee" d="M4 3v26l14-13z"/><path fill="#4ade80" d="M4 3l19 11-5 2z"/><path fill="#fbbf24" d="M18 16l5-2 5 3-5 3z"/><path fill="#fb7185" d="M4 29l19-9-5-4z"/></svg>:s.name==="itch.io"?<svg viewBox="0 0 32 32" width="31" height="31" fill="currentColor"><path d="M5 5h22l3 7v3c0 2-2 3-4 2v9H6v-9c-2 1-4 0-4-2v-3l3-7Zm4 12v6h14v-6l-3-2-4 3-4-3-3 2Z"/><circle cx="12" cy="20" r="1.4" fill="#342437"/><circle cx="20" cy="20" r="1.4" fill="#342437"/></svg>:"↗"}</span><span><small>{s.primary?"Android · Google Play":s.name}</small><strong>{t[s.copy]}</strong></span><span className="kp-store__arrow" aria-hidden="true">↗</span></a>);
    return <div className="kp-page">
      <header className="kp-nav"><a className="kp-back" href={getLanguagePath(language)}>← {t.home}</a><span className="kp-nav__brand">SUNMEAT × MAXCRINGE</span><select aria-label={languageNames[language]} value={language} onChange={e=>select(e.target.value)}>{SUPPORTED_LANGUAGES.map(l=><option key={l} value={l}>{languageNames[l]}</option>)}</select></header>
      <main className="kp-main">
        <section className="kp-hero"><div className="kp-hero__art"><img src={COVER} width="1280" height="640" alt="KNOTTY PINE: Fiona in Hell" fetchPriority="high"/></div><div className="kp-hero__copy"><p className="kp-kicker"><span/> {t.newProject} · {t.genre}</p><h1>KNOTTY PINE <span>Fiona in Hell</span></h1><h2>{t.headline}</h2><p className="kp-lede">{t.description}</p><div className="kp-store-grid">{buttons()}</div></div></section>
        <section className="kp-features"><div className="kp-art"><img src={ART} width="1254" height="1254" alt="" loading="lazy"/></div><div className="kp-feature-grid">{[[t.forest,t.forestDesc,"01","♨"],[t.magic,t.magicDesc,"02","✦"],[t.gift,t.giftDesc,"03","∞"]].map(([title,desc,n,icon])=><article key={n}><span className="kp-feature-number">{n}</span><span className="kp-feature-icon" aria-hidden="true">{icon}</span><h3>{title}</h3><p>{desc}</p></article>)}</div></section>
        <section className="kp-platform"><p className="kp-kicker">{t.platform}</p><h2>{t.ready}</h2><div className="kp-store-grid">{buttons()}</div><p className="kp-more">{t.more}</p></section>
        <aside className="kp-credits"><p className="kp-kicker">{t.credits}</p><h2>MaxCringe × Sunmeat</h2><p>{t.creditsDesc}</p><a href="https://github.com/MaxCringe" target="_blank" rel="noopener noreferrer">MaxCringe · GitHub ↗</a></aside>
      </main>
      <footer className="kp-footer"><a href={getLanguagePath(language)}>← {t.home}</a><a href="/knotty-pine/privacy">{t.privacy}</a><span>KNOTTY PINE © MaxCringe</span></footer>
    </div>
}
