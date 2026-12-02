import {useEffect,useState,useRef} from "react";
import {useLanguage} from "../i18n.jsx";
import {copyFor,gamePath,COVER,NUGET_BANNER,NUGET_MOBILE_BANNER,nextPromoSlide} from "../promo-copy.js";
import {getDotnetPath} from "../language-routing.js";
import {dotnetCopy,packages} from "../dotnet-copy.js";
import StarlinkOffer from "./StarlinkOffer.jsx";
import "./styles/PromoCarousel.css";

export default function PromoCarousel(){
    const {language}=useLanguage(), t=copyFor(language);
    const [{active,previous,direction},setSlide]=useState({active:0,previous:null}),[focus,setFocus]=useState(false);
    const gesture=useRef(null), suppressClick=useRef(false);
    const [dragging,setDragging]=useState(false);
    const [performance,setPerformance]=useState(false);
    const [reveal,setReveal]=useState(false);
    const revealTimer=useRef(null);
    useEffect(()=>()=>clearTimeout(revealTimer.current),[]);
    const ring=()=>{setPerformance(true);setReveal(false);clearTimeout(revealTimer.current);revealTimer.current=setTimeout(()=>setReveal(true),1800);};
    const move=step=>{setPerformance(false);setReveal(false);clearTimeout(revealTimer.current);setSlide(({active})=>({active:(active+step+3)%3,previous:active,direction:step}));};
    const start=e=>{
        if(reduced||e.pointerType==="touch"||!e.isPrimary||e.button!==0)return;
        suppressClick.current=false;
        gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY};
        setDragging(true);
    };
    const track=e=>{
        const g=gesture.current;if(!g||g.id!==e.pointerId)return;
        if(Math.abs(e.clientX-g.x)>12&&Math.abs(e.clientX-g.x)>Math.abs(e.clientY-g.y)) {
            suppressClick.current=true;
            if(!e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.setPointerCapture(e.pointerId);
        }
    };
    const end=e=>{
        const g=gesture.current;if(!g||g.id!==e.pointerId)return;
        const dx=e.clientX-g.x,dy=e.clientY-g.y;
        if(e.type==="pointerup"&&Math.abs(dx)>=40&&Math.abs(dx)>Math.abs(dy)*1.2){suppressClick.current=true;move(dx<0?1:-1);}
        gesture.current=null;setDragging(false);
    };
    const touch=useRef(null);
    const touchStart=e=>{
        if(reduced||e.touches.length!==1){touch.current=null;setDragging(false);return;}
        const p=e.touches[0];suppressClick.current=false;
        touch.current={id:p.identifier,x:p.clientX,y:p.clientY,axis:null};
        setDragging(true);
    };
    const touchMove=e=>{
        const g=touch.current;if(!g)return;
        const p=Array.from(e.touches).find(p=>p.identifier===g.id);if(!p)return;
        const dx=p.clientX-g.x,dy=p.clientY-g.y;
        if(!g.axis&&Math.max(Math.abs(dx),Math.abs(dy))>10)g.axis=Math.abs(dx)>Math.abs(dy)*1.2?"x":"y";
        if(g.axis==="x")suppressClick.current=true;
    };
    const touchEnd=e=>{
        const g=touch.current;if(!g)return;
        const p=Array.from(e.changedTouches).find(p=>p.identifier===g.id);if(!p&&e.type!=="touchcancel")return;
        touch.current=null;setDragging(false);
        if(e.type==="touchcancel"||!p)return;
        const dx=p.clientX-g.x,dy=p.clientY-g.y;
        if(g.axis!=="y"&&Math.abs(dx)>=35&&Math.abs(dx)>Math.abs(dy)*1.2){suppressClick.current=true;move(dx<0?1:-1);}
    };
    const [reduced,setReduced]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    useEffect(()=>{
        const q=window.matchMedia("(prefers-reduced-motion: reduce)");
        const change=()=>setReduced(q.matches);
        q.addEventListener("change",change);
        return()=>q.removeEventListener("change",change);
    },[]);
    useEffect(()=>{
        if(reduced||focus||dragging||performance)return;
        const timer=setInterval(()=>{
            if(document.hidden)return;
            setSlide(({active})=>({active:nextPromoSlide(active),previous:active,direction:1}));
        },5000);
        return()=>clearInterval(timer);
    },[focus,reduced,dragging,performance]);
    const slideClass=i=>"promo-carousel__slide "+(active===i?(previous!==null?"is-entering":"is-current"):(previous===i?"is-leaving":"is-waiting"));
    return <section className="promo-carousel" aria-label={t.featured}
        onFocusCapture={()=>setFocus(true)}
        onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false)}}
        onKeyDown={e=>{if(!reduced&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();move(e.key==="ArrowRight"?1:-1);}}}>
        <div className={"promo-carousel__stage"+(direction===-1?" is-reverse":"")+(performance?" is-performing":"")+(reveal?" is-revealed":"")} onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={touchEnd} onTouchCancel={touchEnd} onPointerDown={start} onPointerMove={track} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
            onPointerLeave={e=>{if(gesture.current&&!e.currentTarget.hasPointerCapture(e.pointerId))end(e)}}
            onDragStart={e=>e.preventDefault()} onClickCapture={e=>{if(suppressClick.current&&e.detail!==0){e.preventDefault();e.stopPropagation();suppressClick.current=false;}}}>
            <div className={slideClass(0)} data-world="distance" inert={!reduced&&active!==0} aria-hidden={!reduced&&active!==0?true:undefined}><StarlinkOffer/></div>
            <div className={slideClass(1)} data-world="recurrence" inert={!reduced&&active!==1} aria-hidden={!reduced&&active!==1?true:undefined}>
                <a className="promo-game" href={gamePath(language)}>
                    <img src={COVER} alt="" width="1280" height="640"/>
                    <div className="promo-game__shade"/><div className="magnum-architecture" aria-hidden="true"><i/><i/><i/><i/><i/></div>
                    <div className="promo-game__copy"><span className="magnum-index" aria-hidden="true">02 / THE ETERNAL PRESENT</span><span className="promo-game__eyebrow">{t.newProject} · Android</span><strong>KNOTTY PINE: Fiona in Hell</strong><span>{t.headline}</span><span className="promo-game__cta">{t.discover} <span aria-hidden="true">↗</span></span></div>
                </a>
            </div>
            <div className={slideClass(2)} data-world="system" inert={!reduced&&active!==2} aria-hidden={!reduced&&active!==2?true:undefined}>
                <a className="promo-nuget" href={getDotnetPath(language)} translate="no">
                    <div className="magnum-system" aria-hidden="true"><span className="magnum-system__core"/>{Array.from({length:8},(_,i)=><i key={i} style={{"--n":i}}/>)}</div><picture className="promo-nuget__picture">
                        <source media="(max-width:760px)" srcSet={NUGET_MOBILE_BANNER}/>
                        <img className="promo-nuget__art" src={NUGET_BANNER} alt="Sunmeat · .NET 11 · C# 15" width="2172" height="724" decoding="async"
                            onError={e=>{if(!e.currentTarget.dataset.fallback){e.currentTarget.dataset.fallback="true";e.currentTarget.parentElement.querySelector("source")?.removeAttribute("srcset");e.currentTarget.src=NUGET_MOBILE_BANNER;}}}/>
                    </picture>
                    <div className="promo-nuget__mobile" aria-hidden="true" dir="ltr"><div className="promo-nuget__mobile-title">Sunmeat <span>.NET 11 · C# 15</span></div><div className="promo-nuget__mobile-grid">{packages.map(([name,,,icon,color])=><div key={name} style={{"--tile":color}}><b>{icon}</b><small>{name}</small></div>)}</div></div>
                    <span className="magnum-index magnum-index--system" aria-hidden="true">03 / THE INVISIBLE ARCHITECTURE</span><span className="promo-nuget__cta">
                        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="5" width="16" height="16" rx="4" fill="currentColor" opacity=".95"/><circle cx="12" cy="14" r="3.3" fill="#152b63"/><circle cx="17.7" cy="8.4" r="1.7" fill="#152b63"/><circle cx="3" cy="3" r="2" fill="currentColor"/></svg>
                        <span>{dotnetCopy(language).explore}</span><span aria-hidden="true">→</span>
                    </span>
                </a>
            </div>
        </div>
        <div className="promo-carousel__performance" aria-label="Carousel performance controls">
            <button type="button" className="promo-carousel__bell" onClick={ring} aria-label="Begin the performance"><span aria-hidden="true">◉</span> {performance?(reveal?"THE DOOR IS OPEN":"SOMEONE IS COMING"):"RING THE BELL"}</button>
            <div className="promo-carousel__chapters" aria-label="Choose a scene">{["I · STARLINK","II · KNOTTY PINE","III · .NET"].map((label,i)=><button key={label} type="button" aria-current={active===i?"step":undefined} onClick={()=>{setPerformance(false);setReveal(false);clearTimeout(revealTimer.current);setSlide(({active:old})=>({active:i,previous:old===i?null:old,direction:i>=old?1:-1}));}}>{label}</button>)}</div>
        </div>
    </section>
}
