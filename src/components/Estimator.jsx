import React,{useState,useRef,useEffect} from "react";
import {useLanguage} from "../i18n.jsx";
import "./ProjectAdvisor.css";
const COPY={
 en:["AI Project Advisor","Describe your idea and get a preliminary development estimate.","Hi! I'm Sunmeat AI. What would you like to build?","Describe your project…","Send","New chat","Thinking…","Estimated cost","Timeline","weeks","Recommended stack","Download brief","Discuss on Telegram","Preliminary estimate, not a binding quote. Do not share confidential information.","Try again","Estimated effort","hours","Assumptions","Mobile app","Website","AI integration"],
 uk:["ШІ-консультант проєктів","Опишіть ідею та отримайте попередню оцінку розробки.","Вітаю! Я Sunmeat AI. Що ви хочете створити?","Опишіть ваш проєкт…","Надіслати","Новий чат","Аналізую…","Орієнтовна вартість","Терміни","тиж.","Рекомендований стек","Завантажити ТЗ","Обговорити в Telegram","Попередня оцінка, не оферта. Не надсилайте конфіденційні дані.","Повторити","Трудовитрати","год.","Припущення","Мобільний застосунок","Вебсайт","Інтеграція ШІ"],
 fr:["Conseiller IA","Décrivez votre idée pour obtenir une estimation.","Bonjour ! Que souhaitez-vous créer ?","Décrivez votre projet…","Envoyer","Nouvelle discussion","Analyse…","Coût estimé","Délai","semaines","Technologies","Télécharger le brief","Discuter sur Telegram","Estimation indicative. Ne partagez pas de données confidentielles.","Réessayer","Effort estimé","heures","Hypothèses","Application mobile","Site web","Intégration IA"],
};
export default function Estimator(){
 const {language}=useLanguage();const t=COPY[language]||COPY.en;
 const [messages,setMessages]=useState([]),[draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(false),[estimate,setEstimate]=useState(null);
 const lock=useRef(false),log=useRef(null),controller=useRef(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[messages,busy,error]);
 async function request(next){
  if(lock.current)return;lock.current=true;setBusy(true);setError(false);
  const c=new AbortController();controller.current=c;
  try{const r=await fetch("/api/project-advisor",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next,language}),signal:c.signal});if(!r.ok)throw Error();const data=await r.json();if(typeof data.reply!=="string")throw Error();setMessages([...next,{role:"assistant",content:data.reply}]);setEstimate(data.estimate||null);}
  catch(e){if(e.name!=="AbortError")setError(true);}
  finally{lock.current=false;setBusy(false);}
 }
 function send(text){const value=text.trim();if(!value||lock.current||error||messages.length>=28)return;const next=[...messages,{role:"user",content:value}];setMessages(next);setDraft("");request(next);}
 function reset(){if(lock.current)return;setMessages([]);setEstimate(null);setDraft("");setError(false);}
 function download(){if(!estimate)return;const e=estimate;const text=[ "# "+e.title,"", "USD "+e.cost.join(" – "),e.weeks.join(" – ")+" "+t[9],"",...e.tasks.map(x=>"- "+x.name+": "+x.hours+" h"),"",...e.stack,"",...e.assumptions,"",t[13]].join("\n");const url=URL.createObjectURL(new Blob([text],{type:"text/markdown;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="project-brief.md";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <section className="section estimator" id="estimate"><div className="section__inner">
 <span className="eyebrow">$ advisor --init</span><h2 className="section__title">{t[0]}</h2><p className="section__sub">{t[1]}</p>
 <div className="advisor-layout" translate="no">
 <div className="advisor-panel"><header className="advisor-header"><div><strong>✦ Sunmeat AI</strong><small>DeepSeek V4.1 Flash</small></div><button type="button" disabled={busy} onClick={reset}>{t[5]}</button></header>
 <div className="advisor-log" ref={log} role="log" aria-live="polite"><div className="advisor-message assistant">{t[2]}</div>{messages.map((m,i)=><div key={i} className={"advisor-message "+m.role}>{m.content}</div>)}{busy&&<div className="advisor-message assistant">{t[6]}</div>}{error&&<button onClick={()=>request(messages)}>{t[14]}</button>}</div>
 {!messages.length&&<div className="advisor-chips">{t.slice(18,21).map(x=><button key={x} onClick={()=>send(x)}>{x}</button>)}</div>}
 <form className="advisor-form" onSubmit={e=>{e.preventDefault();send(draft);}}><textarea aria-label={t[3]} placeholder={t[3]} value={draft} maxLength={2000} rows={2} disabled={busy||error||messages.length>=28} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send(draft);}}}/><button type="submit" disabled={busy||error||!draft.trim()||messages.length>=28}>{t[4]} ↑</button></form>
 <small className="advisor-note">{t[13]}</small></div>
 {estimate&&<aside className="advisor-panel advisor-result"><h3>{estimate.title}</h3><small>{t[7]}</small><strong className="advisor-price">{estimate.cost.map(x=>"$"+x.toLocaleString("en-US")).join(" – ")}</strong><small>{t[8]}</small><strong>{estimate.weeks.join(" – ")} {t[9]}</strong><small>{t[15]}</small><strong>{estimate.hours.join(" – ")} {t[16]}</strong><ul>{estimate.tasks.map((x,i)=><li key={i}>{x.name} · {x.hours} h</li>)}</ul><small>{t[10]}</small><div className="advisor-chips">{estimate.stack.map((x,i)=><span key={i}>{x}</span>)}</div>{estimate.assumptions.length>0&&<><small>{t[17]}</small><ul>{estimate.assumptions.map((x,i)=><li key={i}>{x}</li>)}</ul></>}<button onClick={download}>{t[11]}</button><a href="https://t.me/sunmeat" target="_blank" rel="noopener noreferrer">{t[12]}</a><small>{t[13]}</small></aside>}
 </div></div></section>;
}
