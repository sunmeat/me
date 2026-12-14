import WinterGarland from "./WinterGarland.jsx";
import {useEffect,useRef,useState} from "react";
import {SUPPORTED_LANGUAGES,getLanguagePath} from "../language-routing.js";
import {copyFor,PLAY_URL,MICROSOFT_URL,PLAYGAMA_URL,WEB_URL,ITCH_URL,MUSIC_URL,COVER,ART,gamePath} from "../promo-copy.js";
import "./styles/KnottyPine.css";
import WinterVillage from "./WinterVillage.jsx";

const stores=[{name:"Google Play",url:PLAY_URL,copy:"install",primary:true},{name:"Microsoft Store",url:MICROSOFT_URL,copy:"microsoft",primary:false},{name:"Playgama",url:PLAYGAMA_URL,copy:"playgama",primary:false},{name:"Web",url:WEB_URL,copy:"play",primary:false},{name:"itch.io",url:ITCH_URL,copy:"itch",primary:false}];
const languageNames={uk:"Українська",en:"English",fr:"Français",it:"Italiano","pt-BR":"Português",es:"Español",zh:"中文","ko-KP":"조선말",ar:"العربية",sa:"संस्कृतम्",de:"Deutsch",ja:"日本語",hv:"High Valyrian",qya:"Quenya"};
const countries={uk:"ua",en:"us",fr:"fr",it:"it","pt-BR":"br",es:"es",zh:"cn","ko-KP":"kp",ar:"sa",sa:"in",de:"de",ja:"jp"};
function GameFlag({language}){
    const country=countries[language];
    return country?<img className="kp-lang__flag" src={`https://flagcdn.com/w40/${country}.png`} srcSet={`https://flagcdn.com/w80/${country}.png 2x`} width="26" height="18" alt=""/>:<span className="kp-lang__flag" aria-hidden="true">{language==="hv"?"🐉":"🍃"}</span>;
}
function GameLanguage({language,onChange,label}){
    const [open,setOpen]=useState(false),root=useRef(null),trigger=useRef(null);
    useEffect(()=>{
        if(!open)return;
        const close=e=>{if(!root.current?.contains(e.target))setOpen(false)};
        const escape=e=>{if(e.key==="Escape"){setOpen(false);trigger.current?.focus()}};
        document.addEventListener("pointerdown",close);
        document.addEventListener("keydown",escape);
        return()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",escape)};
    },[open]);
    return <div className="kp-lang" ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
        <button className="kp-lang__trigger" ref={trigger} type="button" aria-label={label+": "+languageNames[language]} aria-expanded={open} aria-controls="kp-language-options" onClick={()=>setOpen(v=>!v)}>
          <GameFlag language={language}/><span>{languageNames[language]}</span><svg className="kp-lang__arrow" width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 7 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        {open&&<div className="kp-lang__menu" id="kp-language-options" role="group" aria-label={label}>{SUPPORTED_LANGUAGES.map(l=><button type="button" className="kp-lang__option" key={l} aria-pressed={l===language} onClick={()=>{onChange(l);setOpen(false);trigger.current?.focus()}}><GameFlag language={l}/><span>{languageNames[l]}</span>{l===language&&<span className="kp-lang__check" aria-hidden="true">✓</span>}</button>)}</div>}
    </div>
}
function useGameMusic(){
    const audio=useRef(null),enabled=useRef(true),[playing,setPlaying]=useState(false);
    useEffect(()=>{
        const track=new Audio(MUSIC_URL);audio.current=track;track.loop=true;track.volume=.20;track.preload="auto";
        let disposed=false;
        const update=()=>{if(!disposed)setPlaying(!track.paused&&!track.ended)};
        const play=()=>{if(!disposed&&enabled.current&&!document.hidden)track.play().catch(()=>{})};
        const pause=()=>track.pause();
        const visibility=()=>document.hidden?pause():play();
        const gesture=e=>{if(e.target instanceof Element&&e.target.closest("[data-kp-music-toggle]"))return;play()};
        track.addEventListener("play",update);track.addEventListener("pause",update);track.addEventListener("ended",update);
        document.addEventListener("pointerdown",gesture);document.addEventListener("keydown",gesture);
        document.addEventListener("visibilitychange",visibility);
        window.addEventListener("pagehide",pause);window.addEventListener("pageshow",play);
        window.addEventListener("blur",pause);window.addEventListener("focus",play);
        play();
        return()=>{disposed=true;track.pause();track.removeAttribute("src");track.load();audio.current=null;
            track.removeEventListener("play",update);track.removeEventListener("pause",update);track.removeEventListener("ended",update);
            document.removeEventListener("pointerdown",gesture);document.removeEventListener("keydown",gesture);document.removeEventListener("visibilitychange",visibility);
            window.removeEventListener("pagehide",pause);window.removeEventListener("pageshow",play);window.removeEventListener("blur",pause);window.removeEventListener("focus",play);
        };
    },[]);
    const toggle=()=>{const track=audio.current;if(!track)return;if(!track.paused){enabled.current=false;track.pause()}else{enabled.current=true;track.play().catch(()=>{})}};
    return {playing,toggle,pause:()=>audio.current?.pause()};
}
export default function KnottyPine(){
    const [language,setLanguage]=useState(()=>{const l=new URLSearchParams(location.search).get("lang");return SUPPORTED_LANGUAGES.includes(l)?l:"uk"});
    const t=copyFor(language), music=useGameMusic();
    useEffect(()=>{document.documentElement.lang=language;document.documentElement.dir=language==="ar"?"rtl":"ltr";document.title="KNOTTY PINE: Fiona in Hell | Sunmeat";const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=t.description;const canonical=document.querySelector('link[rel="canonical"]');if(canonical)canonical.href="https://sunmeat.dev/knotty-pine"},[language,t.description]);
    useEffect(()=>{const back=()=>{const l=new URLSearchParams(location.search).get("lang");setLanguage(SUPPORTED_LANGUAGES.includes(l)?l:"uk")};window.addEventListener("popstate",back);return()=>window.removeEventListener("popstate",back)},[]);
    function select(l){setLanguage(l);history.replaceState(history.state,"",gamePath(l))}
    const buttons=items=>items.map(s=><a key={s.name} href={s.url} className={"kp-store "+(s.primary?"kp-store--primary":s.name==="Microsoft Store"?"kp-store--microsoft":s.name==="itch.io"?"kp-store--itch":"")} target="_blank" rel="noopener noreferrer" onClick={music.pause}><span className="kp-store__icon" aria-hidden="true">{s.primary?<svg viewBox="0 0 32 32" width="31" height="31"><path fill="#22d3ee" d="M4 3v26l14-13z"/><path fill="#4ade80" d="M4 3l19 11-5 2z"/><path fill="#fbbf24" d="M18 16l5-2 5 3-5 3z"/><path fill="#fb7185" d="M4 29l19-9-5-4z"/></svg>:s.name==="Microsoft Store"?<svg viewBox="0 0 32 32" width="31" height="31" aria-hidden="true"><rect x="3" y="3" width="12" height="12" rx=".8" fill="#f25022"/><rect x="17" y="3" width="12" height="12" rx=".8" fill="#7fba00"/><rect x="3" y="17" width="12" height="12" rx=".8" fill="#00a4ef"/><rect x="17" y="17" width="12" height="12" rx=".8" fill="#ffb900"/></svg>:s.name==="itch.io"?<svg viewBox="0 0 32 32" width="31" height="31" fill="currentColor"><path d="M5 5h22l3 7v3c0 2-2 3-4 2v9H6v-9c-2 1-4 0-4-2v-3l3-7Zm4 12v6h14v-6l-3-2-4 3-4-3-3 2Z"/><circle cx="12" cy="20" r="1.4" fill="#342437"/><circle cx="20" cy="20" r="1.4" fill="#342437"/></svg>:"↗"}</span><span><small>{s.primary?"Android · Google Play":s.name==="Microsoft Store"?"Windows · Microsoft Store":s.name==="itch.io"?t.alternativeResource:s.name}</small><strong>{t[s.copy]}</strong></span><span className="kp-store__arrow" aria-hidden="true">↗</span></a>);
    return <div className="kp-page">
      <header className="kp-nav"><WinterGarland/><a className="kp-back" href={getLanguagePath(language)}>← {t.home}</a><span className="kp-nav__brand">SUNMEAT × MAXCRINGE</span><div className="kp-nav__actions"><button type="button" className="kp-music" data-kp-music-toggle aria-label={music.playing?t.musicOff:t.musicOn} title={music.playing?t.musicOff:t.musicOn} onClick={music.toggle}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/>{music.playing?<><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></>:<path d="m16 9 5 6m0-6-5 6"/>}</svg></button><GameLanguage language={language} onChange={select} label={t.chooseLanguage}/></div></header>
      <main className="kp-main">
        <section className="kp-hero"><div className="kp-hero__art"><img src={COVER} width="1280" height="640" alt="KNOTTY PINE: Fiona in Hell" fetchPriority="high"/></div><div className="kp-hero__copy"><p className="kp-kicker"><span/> {t.newProject} · {t.genre}</p><h1>KNOTTY PINE <span>Fiona in Hell</span></h1><h2>{t.headline}</h2><p className="kp-lede">{t.description}</p><div className="kp-store-grid kp-store-grid--main">{buttons(stores.slice(0,2))}</div><p className="kp-alternatives">{t.alternatives}</p><div className="kp-store-grid kp-store-grid--alternatives">{buttons(stores.slice(2))}</div><a className="kp-music-credit" href="https://opengameart.org/content/creepy" target="_blank" rel="noopener noreferrer" onClick={music.pause}>♫ Creepy · TokyoGeisha · CC0</a></div></section>
        <section className="kp-features"><div className="kp-art"><img src={ART} width="1254" height="1254" alt="" loading="lazy"/></div><div className="kp-feature-grid">{[[t.forest,t.forestDesc,"01","♨"],[t.magic,t.magicDesc,"02","✦"],[t.gift,t.giftDesc,"03","∞"]].map(([title,desc,n,icon])=><article key={n}><span className="kp-feature-number">{n}</span><span className="kp-feature-icon" aria-hidden="true">{icon}</span><h3>{title}</h3><p>{desc}</p></article>)}</div></section>
        <aside className="kp-credits"><p className="kp-kicker">{t.credits}</p><h2>MaxCringe × Sunmeat</h2><p>{t.creditsDesc}</p><a href="https://github.com/MaxCringe" target="_blank" rel="noopener noreferrer">MaxCringe · GitHub ↗</a></aside>
      </main>
      <WinterVillage language={language}/>
      <footer className="kp-footer"><WinterGarland bottom/><a href={getLanguagePath(language)}>← {t.home}</a><a href="/knotty-pine/privacy">{t.privacy}</a><span>KNOTTY PINE © MaxCringe</span></footer>
    </div>
}
