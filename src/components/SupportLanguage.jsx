import {useEffect,useRef,useState} from "react";
import {SUPPORTED_LANGUAGES} from "../language-routing.js";
import {flags} from "../support-flags.js";
const names={uk:"Українська",en:"English",fr:"Français",it:"Italiano","pt-BR":"Português",es:"Español",zh:"中文","ko-KP":"조선말",ar:"العربية",sa:"संस्कृतम्",de:"Deutsch",ja:"日本語",hv:"High Valyrian",qya:"Quenya"};
const countries={uk:"ua",en:"us",fr:"fr",it:"it","pt-BR":"br",es:"es",zh:"cn","ko-KP":"kp",ar:"sa",sa:"in",de:"de",ja:"jp"};
const images=Object.fromEntries(Object.entries(flags).map(([key,svg])=>[key,"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)]));
function Flag({code}){
    const src=code==="it"?"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><path fill="#009246" d="M0 0h1v2H0z"/><path fill="#fff" d="M1 0h1v2H1z"/><path fill="#ce2b37" d="M2 0h1v2H2z"/></svg>'):images[countries[code]];
    return src?<img className="sup-lang-flag" src={src} width="26" height="19" alt=""/>:<span className="sup-lang-flag sup-lang-symbol" aria-hidden="true">{code==="hv"?"🐉":"🍃"}</span>;
}
export default function SupportLanguage({language,onChange,label}){
    const [open,setOpen]=useState(false),root=useRef(null),trigger=useRef(null);
    useEffect(()=>{
        if(!open)return;
        const close=event=>{if(!root.current?.contains(event.target))setOpen(false);};
        const escape=event=>{if(event.key==="Escape"){setOpen(false);trigger.current?.focus();}};
        document.addEventListener("pointerdown",close);
        document.addEventListener("keydown",escape);
        return()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",escape);};
    },[open]);
    return <div className="sup-lang sup-language" ref={root} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}}>
        <button type="button" className="sup-lang-trigger" ref={trigger} aria-label={label+": "+names[language]} aria-expanded={open} aria-controls="sup-language-menu" onClick={()=>setOpen(value=>!value)}><Flag code={language}/><span>{names[language]}</span><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
        {open&&<div className="sup-lang-menu" id="sup-language-menu" role="group" aria-label={label}>{SUPPORTED_LANGUAGES.map(code=><button type="button" className="sup-lang-option" key={code} aria-pressed={language===code} onClick={()=>{onChange(code);setOpen(false);trigger.current?.focus();}}><Flag code={code}/><span>{names[code]}</span>{language===code&&<span className="sup-lang-check" aria-hidden="true">✓</span>}</button>)}</div>}
    </div>;
}
