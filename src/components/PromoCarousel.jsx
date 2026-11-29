import {useEffect,useRef,useState} from "react";
import {useLanguage} from "../i18n.jsx";
import {copyFor,gamePath,COVER} from "../promo-copy.js";
import StarlinkOffer from "./StarlinkOffer.jsx";
import "./styles/PromoCarousel.css";

export default function PromoCarousel(){
    const {language}=useLanguage(), t=copyFor(language);
    const [active,setActive]=useState(0),[paused,setPaused]=useState(false),[hover,setHover]=useState(false),[focus,setFocus]=useState(false);
    const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const start=useRef(null);
    useEffect(()=>{const q=window.matchMedia("(prefers-reduced-motion: reduce)");const change=()=>setReduced(q.matches);q.addEventListener("change",change);return()=>q.removeEventListener("change",change)},[]);
    useEffect(()=>{if(paused||hover||focus||reduced)return;const timer=setInterval(()=>{if(!document.hidden)setActive(v=>1-v)},7500);return()=>clearInterval(timer)},[paused,hover,focus,reduced,active]);
    const change=()=>setActive(v=>1-v);
    return <section className="promo-carousel" aria-label={t.featured} onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocusCapture={()=>setFocus(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false)}} onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();change()}}}>
        <div className="promo-carousel__bar"><span>{t.featured}</span><div className="promo-carousel__controls">
            <button type="button" aria-label={t.prev} onClick={change}>‹</button>
            <button type="button" aria-label={t.next} onClick={change}>›</button>
            {!reduced&&<button type="button" aria-label={paused?t.resume:t.pause} aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?"▶":"Ⅱ"}</button>}
        </div></div>
        <div className="promo-carousel__stage" onTouchStart={e=>{start.current=e.touches[0].clientX}} onTouchEnd={e=>{if(start.current!==null&&Math.abs(e.changedTouches[0].clientX-start.current)>55)change();start.current=null}}>
            <div className="promo-carousel__slide" hidden={active!==0}><StarlinkOffer/></div>
            <div className="promo-carousel__slide" hidden={active!==1}>
                <a className="promo-game" href={gamePath(language)}>
                    <img src={COVER} alt="" width="1280" height="640"/>
                    <div className="promo-game__shade"/>
                    <div className="promo-game__copy"><span className="promo-game__eyebrow">{t.newProject} · Android</span><strong>KNOTTY PINE: Fiona in Hell</strong><span>{t.headline}</span><span className="promo-game__cta">{t.discover} <span aria-hidden="true">↗</span></span></div>
                </a>
            </div>
        </div>
        <div className="promo-carousel__dots">{["Starlink","KNOTTY PINE"].map((label,i)=><button key={label} type="button" aria-current={active===i?"true":undefined} aria-label={label} onClick={()=>setActive(i)}><span/>{label}</button>)}</div>
    </section>
}
