import {useEffect,useState} from "react";
import {useLanguage} from "../i18n.jsx";
import {copyFor,gamePath,COVER} from "../promo-copy.js";
import StarlinkOffer from "./StarlinkOffer.jsx";
import "./styles/PromoCarousel.css";

export default function PromoCarousel(){
    const {language}=useLanguage(), t=copyFor(language);
    const [active,setActive]=useState(0),[started,setStarted]=useState(false),[focus,setFocus]=useState(false);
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
            setStarted(true);
            setActive(v=>1-v);
        },5000);
        return()=>clearInterval(timer);
    },[focus,reduced]);
    const slideClass=i=>"promo-carousel__slide "+(active===i?(started?"is-entering":"is-current"):(started?"is-leaving":"is-waiting"));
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
        </div>
    </section>
}
