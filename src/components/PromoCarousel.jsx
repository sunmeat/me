import {useEffect,useState,useRef} from "react";
import {useLanguage} from "../i18n.jsx";
import {copyFor,gamePath,COVER,NUGET_BANNER,NUGET_MOBILE_BANNER,TELEGRAM_BANNER,TELEGRAM_URL,ZEROWIPE_BANNER,ZEROWIPE_URL,LINK_REMOTE_BANNER,LINK_REMOTE_URL,movePromoSlide,nextPromoSlide} from "../promo-copy.js";
import {getDotnetPath} from "../language-routing.js";
import {dotnetCopy} from "../dotnet-copy.js";
import StarlinkOffer from "./StarlinkOffer.jsx";
import "./styles/PromoCarousel.css";

const coverLibraries = ["Prism","Pulse","Guard","Diff","Morph"];

export default function PromoCarousel(){
    const {language}=useLanguage(), t=copyFor(language);
    const [{active,previous,direction},setSlide]=useState({active:0,previous:null}),[focus,setFocus]=useState(false);
    const gesture=useRef(null), suppressClick=useRef(false);
    const [dragging,setDragging]=useState(false);
    const move=step=>setSlide(({active})=>({active:movePromoSlide(active,step),previous:active,direction:step}));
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
        if(reduced||focus||dragging)return;
        const timer=setInterval(()=>{
            if(document.hidden)return;
            setSlide(({active})=>({active:nextPromoSlide(active),previous:active,direction:1}));
        },5000);
        return()=>clearInterval(timer);
    },[focus,reduced,dragging]);
    const slideClass=i=>"promo-carousel__slide "+(active===i?(previous!==null?"is-entering":"is-current"):(previous===i?"is-leaving":"is-waiting"));
    return <section className="promo-carousel" aria-label={t.featured}
        onFocusCapture={()=>setFocus(true)}
        onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false)}}
        onKeyDown={e=>{if(!reduced&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();move(e.key==="ArrowRight"?1:-1);}}}>
        <div className={"promo-carousel__stage"+(direction===-1?" is-reverse":"")} onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={touchEnd} onTouchCancel={touchEnd} onPointerDown={start} onPointerMove={track} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
            onPointerLeave={e=>{if(gesture.current&&!e.currentTarget.hasPointerCapture(e.pointerId))end(e)}}
            onDragStart={e=>e.preventDefault()} onClickCapture={e=>{if(suppressClick.current&&e.detail!==0){e.preventDefault();e.stopPropagation();suppressClick.current=false;}}}>
            <div className={slideClass(0)} inert={!reduced&&active!==0} aria-hidden={!reduced&&active!==0?true:undefined}>
                <a className="promo-link-remote" href={LINK_REMOTE_URL} target="_blank" rel="noopener noreferrer">
                    <div className="promo-link-remote__copy">
                        <span className="promo-link-remote__eyebrow">{t.newProject}</span>
                        <strong>{t.linkRemoteTitle}</strong>
                        <span className="promo-link-remote__description">{t.linkRemoteDescription}</span>
                        <span className="promo-link-remote__cta promo-cta"><span>{t.linkRemoteCta}</span><span className="promo-cta__arrow" aria-hidden="true">↗</span></span>
                    </div>
                    <img className="promo-link-remote__art" src={LINK_REMOTE_BANNER} alt="" width="840" height="480" decoding="async" fetchPriority="high"/>
                </a>
            </div>
            <div className={slideClass(1)} inert={!reduced&&active!==1} aria-hidden={!reduced&&active!==1?true:undefined}>
                <a className="promo-zerowipe" href={ZEROWIPE_URL} target="_blank" rel="noopener noreferrer">
                    <img className="promo-zerowipe__art" src={ZEROWIPE_BANNER} alt="" width="1600" height="900" decoding="async"/>
                    <div className="promo-zerowipe__copy">
                        <strong>{t.zeroWipeTitle}</strong>
                        <span className="promo-zerowipe__description">{t.zeroWipeDescription}</span>
                        <span className="promo-zerowipe__cta promo-cta"><span>{t.zeroWipeCta}</span><span className="promo-cta__arrow" aria-hidden="true">↗</span></span>
                    </div>
                </a>
            </div>
            <div className={slideClass(2)} inert={!reduced&&active!==2} aria-hidden={!reduced&&active!==2?true:undefined}>
                <a className="promo-game" href={gamePath(language)}>
                    <img src={COVER} alt="" width="1280" height="640"/>
                    <div className="promo-game__shade"/>
                    <div className="promo-game__copy"><span className="promo-game__eyebrow">{t.newProject} · Android</span><strong>KNOTTY PINE: Fiona in Hell</strong><span>{t.headline}</span><span className="promo-game__cta promo-cta"><span>{t.discover}</span><span className="promo-cta__arrow" aria-hidden="true">→</span></span></div>
                </a>
            </div>
            <div className={slideClass(3)} inert={!reduced&&active!==3} aria-hidden={!reduced&&active!==3?true:undefined}><StarlinkOffer/></div>
            <div className={slideClass(4)} inert={!reduced&&active!==4} aria-hidden={!reduced&&active!==4?true:undefined}>
                <a className="promo-nuget" href={getDotnetPath(language)} translate="no">
                    <picture className="promo-nuget__picture">
                        <source media="(max-width:760px)" srcSet={NUGET_MOBILE_BANNER}/>
                        <img className="promo-nuget__art" src={NUGET_BANNER} alt="Sunmeat · .NET 11 · C# 15" width="1330" height="530" decoding="async"
                            onError={e=>{if(!e.currentTarget.dataset.fallback){e.currentTarget.dataset.fallback="true";e.currentTarget.parentElement.querySelector("source")?.removeAttribute("srcset");e.currentTarget.src="/nuget-mobile.svg";}}}/>
                    </picture>
                    <div className="promo-nuget__logos" dir="ltr">
                        {coverLibraries.map(name=><div key={name}>
                            <img src={"/nuget-logos/"+name.toLowerCase()+".webp"} alt="" width="40" height="40" loading="lazy"/>
                            <span>{name}</span>
                        </div>)}
                    </div>
                    <span className="promo-nuget__cta promo-cta">
                        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="5" width="16" height="16" rx="4" fill="currentColor" opacity=".95"/><circle cx="12" cy="14" r="3.3" fill="#152b63"/><circle cx="17.7" cy="8.4" r="1.7" fill="#152b63"/><circle cx="3" cy="3" r="2" fill="currentColor"/></svg>
                        <span>{dotnetCopy(language).explore}</span><span className="promo-cta__arrow" aria-hidden="true">→</span>
                    </span>
                </a>
            </div>

            <div className={slideClass(5)} inert={!reduced&&active!==5} aria-hidden={!reduced&&active!==5?true:undefined}>
                <a className="promo-telegram" href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label={t.telegram}>
                    <img className="promo-telegram__art" src={TELEGRAM_BANNER} alt="Alex News | LLM | AI Coding | Neural Networks | AI Tools — t.me/sanyaGPT" width="1330" height="530" decoding="async"/>
                    <span className="promo-telegram__cta promo-cta">
                        <svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.8 3.4 2.7 10.8c-1.3.5-1.3 1.2-.2 1.6l4.9 1.5 1.9 5.8c.2.6.3.8.7.8.4 0 .6-.2.9-.5l2.4-2.3 5 3.7c.9.5 1.5.2 1.7-.9l3.2-15.1c.3-1.4-.5-2-1.4-2zM8.2 13.5l10.9-6.9c.5-.3.9-.1.5.2l-9 8.1-.4 4.2z"/></svg>
                        <span>{t.telegram}</span><span className="promo-cta__arrow" aria-hidden="true">↗</span>
                    </span>
                </a>
            </div>
        </div>
    </section>
}
