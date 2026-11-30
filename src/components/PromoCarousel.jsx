import {useEffect,useState} from "react";
import {useLanguage} from "../i18n.jsx";
import {copyFor,gamePath,COVER,NUGET_BANNER,NUGET_URL,nextPromoSlide} from "../promo-copy.js";
import StarlinkOffer from "./StarlinkOffer.jsx";
import "./styles/PromoCarousel.css";

export default function PromoCarousel(){
    const {language}=useLanguage(), t=copyFor(language);
    const [{active,previous},setSlide]=useState({active:0,previous:null}),[focus,setFocus]=useState(false);
    const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    useEffect(()=>{
        const q=window.matchMedia("(prefers-reduced-motion: reduce)");
        const change=()=>setReduced(q.matches);
        q.addEventListener("change",change);
        return()=>q.removeEventListener("change",change);
    },[]);
    useEffect(()=>{
        if(reduced||focus)return;
        const timer=setInterval(()=>{
            if(document.hidden)return;
            setSlide(({active})=>({active:nextPromoSlide(active),previous:active}));
        },5000);
        return()=>clearInterval(timer);
    },[focus,reduced]);
    const slideClass=i=>"promo-carousel__slide "+(active===i?(previous!==null?"is-entering":"is-current"):(previous===i?"is-leaving":"is-waiting"));
    return <section className="promo-carousel" aria-label={t.featured}
        onFocusCapture={()=>setFocus(true)}
        onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false)}}>
        <div className="promo-carousel__stage">
            <div className={slideClass(0)} inert={!reduced&&active!==0} aria-hidden={!reduced&&active!==0?true:undefined}><StarlinkOffer/></div>
            <div className={slideClass(1)} inert={!reduced&&active!==1} aria-hidden={!reduced&&active!==1?true:undefined}>
                <a className="promo-game" href={gamePath(language)}>
                    <img src={COVER} alt="" width="1280" height="640"/>
                    <div className="promo-game__shade"/>
                    <div className="promo-game__copy"><span className="promo-game__eyebrow">{t.newProject} · Android</span><strong>KNOTTY PINE: Fiona in Hell</strong><span>{t.headline}</span><span className="promo-game__cta">{t.discover} <span aria-hidden="true">↗</span></span></div>
                </a>
            </div>
            <div className={slideClass(2)} inert={!reduced&&active!==2} aria-hidden={!reduced&&active!==2?true:undefined}>
                <a className="promo-nuget" href={NUGET_URL} target="_blank" rel="noopener noreferrer" translate="no">
                    <img className="promo-nuget__art" src={NUGET_BANNER} alt="New Projects · C# 15 · .NET 11 · Sunmeat.Diff, Sunmeat.Guard, Sunmeat.Morph, Sunmeat.Prism, Sunmeat.Pulse" width="2172" height="724" decoding="async"/>
                    <div className="promo-nuget__mobile-art" dir="ltr">
                        <span className="promo-nuget__brand">SUNMEAT <span>·</span> NUGET</span>
                        <div className="promo-nuget__versions">
                            <strong>.NET <span>11</span></strong>
                            <strong>C# <span>15</span></strong>
                        </div>
                        <div className="promo-nuget__libraries">
                            {[["🔀","Diff"],["🛡️","Guard"],["🦋","Morph"],["💎","Prism"],["💓","Pulse"],["⚒️","Forge"]].map(([icon,name])=><span key={name}><span aria-hidden="true">{icon}</span> {name}</span>)}
                        </div>
                    </div>
                    <span className="promo-nuget__cta">
                        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="5" width="16" height="16" rx="4" fill="currentColor" opacity=".95"/><circle cx="12" cy="14" r="3.3" fill="#152b63"/><circle cx="17.7" cy="8.4" r="1.7" fill="#152b63"/><circle cx="3" cy="3" r="2" fill="currentColor"/></svg>
                        <span>{t.nuget}</span><span aria-hidden="true">↗</span>
                    </span>
                </a>
            </div>
        </div>
    </section>
}
