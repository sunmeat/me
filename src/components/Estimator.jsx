import React,{useState,useRef,useEffect} from "react";
import {useLanguage} from "../i18n.jsx";
import "./ProjectAdvisor.css";
import ClassicEstimator from "./ClassicEstimator.jsx";
const EXTRA={en:["From idea to a plan.","No sign-up required","Start with an idea","Your project brief","Scope, effort, cost and stack appear here after the consultation.","Project details","Estimated work","Conversation limit reached. Start a new chat to continue.","Request failed. Please try again.","Copy JSON"],uk:["Від ідеї до плану.","Без реєстрації","Почніть з ідеї","Ваш опис проєкту","Обсяг, трудовитрати, вартість і стек з’являться тут після консультації.","Деталі проєкту","Оцінка робіт","Ліміт діалогу вичерпано. Почніть новий чат.","Не вдалося отримати відповідь. Спробуйте ще раз.","Копіювати JSON"],ru:["От идеи до плана.","Без регистрации","Начните с идеи","Ваш проект","Объём работ, стоимость, сроки и стек появятся здесь после консультации.","Детали проекта","Оценка работ","Лимит диалога исчерпан. Начните новый чат.","Не удалось получить ответ. Попробуйте ещё раз.","Копировать JSON"],fr:["De l’idée au plan.","Sans inscription","Commencez par une idée","Votre projet","Le périmètre, l’effort, le coût et les technologies apparaîtront ici.","Détails du projet","Travail estimé","Limite atteinte. Démarrez une nouvelle discussion.","Échec de la requête. Réessayez.","Copier JSON"]};
const ERRORS={
 en:{RATE_LIMIT:"Too many requests. Please retry in a minute.",TIMEOUT:"The response took too long. Please try again.",PROVIDER_UNAVAILABLE:"The assistant is temporarily unavailable. Please try again later.",INVALID_RESPONSE:"The assistant could not prepare a valid reply. Please retry.",CONVERSATION_LIMIT:"This conversation is too long. Start a new chat."},
 uk:{RATE_LIMIT:"Забагато запитів. Спробуйте через хвилину.",TIMEOUT:"Відповідь триває надто довго. Спробуйте ще раз.",PROVIDER_UNAVAILABLE:"Консультант тимчасово недоступний. Спробуйте пізніше.",INVALID_RESPONSE:"Не вдалося сформувати коректну відповідь. Повторіть запит.",CONVERSATION_LIMIT:"Діалог надто довгий. Почніть новий чат."},
 ru:{RATE_LIMIT:"Слишком много запросов. Повторите через минуту.",TIMEOUT:"Ответ занял слишком много времени. Попробуйте ещё раз.",PROVIDER_UNAVAILABLE:"Консультант временно недоступен. Попробуйте позже.",INVALID_RESPONSE:"Не удалось сформировать корректный ответ. Повторите запрос.",CONVERSATION_LIMIT:"Диалог слишком длинный. Начните новый чат."},
 fr:{RATE_LIMIT:"Trop de requêtes. Réessayez dans une minute.",TIMEOUT:"La réponse a pris trop de temps. Réessayez.",PROVIDER_UNAVAILABLE:"Le conseiller est temporairement indisponible. Réessayez plus tard.",INVALID_RESPONSE:"La réponse est invalide. Réessayez.",CONVERSATION_LIMIT:"La discussion est trop longue. Démarrez une nouvelle discussion."}
};
const COPY={
 en:["AI Project Advisor","Describe your idea and get a preliminary development estimate.","Hi! I'm Sunmeat AI. What would you like to build?","Describe your project…","Send","New chat","Thinking…","Estimated cost","Timeline","weeks","Recommended stack","Download brief","Discuss on Telegram","Preliminary estimate, not a binding quote. Do not share confidential information.","Try again","Estimated effort","hours","Assumptions","Mobile app","Website","AI integration"],
 uk:["ШІ-консультант проєктів","Опишіть ідею та отримайте попередню оцінку розробки.","Вітаю! Я Sunmeat AI. Що ви хочете створити?","Опишіть ваш проєкт…","Надіслати","Новий чат","Аналізую…","Орієнтовна вартість","Терміни","тиж.","Рекомендований стек","Завантажити ТЗ","Обговорити в Telegram","Попередня оцінка, не оферта. Не надсилайте конфіденційні дані.","Повторити","Трудовитрати","год.","Припущення","Мобільний застосунок","Вебсайт","Інтеграція ШІ"],
 ru:["ИИ-консультант проектов","Расскажите об идее — получите предварительную оценку разработки.","Привет! Я Sunmeat AI. Что вы хотите создать?","Опишите ваш проект…","Отправить","Новый чат","Анализирую…","Ориентировочная стоимость","Сроки","нед.","Рекомендуемый стек","Скачать ТЗ","Обсудить в Telegram","Предварительная оценка, не оферта. Не отправляйте конфиденциальные данные.","Повторить","Трудозатраты","ч.","Допущения","Мобильное приложение","Веб-сайт","Интеграция ИИ"],
 fr:["Conseiller IA","Décrivez votre idée pour obtenir une estimation.","Bonjour ! Que souhaitez-vous créer ?","Décrivez votre projet…","Envoyer","Nouvelle discussion","Analyse…","Coût estimé","Délai","semaines","Technologies","Télécharger le brief","Discuter sur Telegram","Estimation indicative. Ne partagez pas de données confidentielles.","Réessayer","Effort estimé","heures","Hypothèses","Application mobile","Site web","Intégration IA"],
};
function ProjectAdvisor(){
 const {language}=useLanguage();const t=COPY[language]||COPY.en; const x=EXTRA[language]||EXTRA.en;
 const [messages,setMessages]=useState([]),[draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(false),[estimate,setEstimate]=useState(null);
 const lock=useRef(false),log=useRef(null),controller=useRef(null);
 const exhausted=messages.length>=28||messages.reduce((n,m)=>n+m.content.length,0)>=22000;
 useEffect(()=>()=>controller.current?.abort(),[]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[messages,busy,error]);
 async function request(next){
  if(lock.current)return;lock.current=true;setBusy(true);setError(false);
  const c=new AbortController();controller.current=c;
  try{const r=await fetch("/api/project-advisor",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next,language}),signal:c.signal});const data=await r.json().catch(()=>null);if(!r.ok){const e=new Error("Advisor request failed");e.code=data?.code||(r.status===429?"RATE_LIMIT":r.status===504?"TIMEOUT":"PROVIDER_UNAVAILABLE");throw e;}if(typeof data?.reply!=="string"){const e=new Error("Invalid reply");e.code="INVALID_RESPONSE";throw e;}setMessages([...next,{role:"assistant",content:data.reply}]);setEstimate(data.estimate||null);}
  catch(e){if(e.name!=="AbortError")setError(e.code||"NETWORK");}
  finally{lock.current=false;setBusy(false);}
 }
 function send(text){const value=text.trim();if(!value||lock.current||error||exhausted)return;const next=[...messages,{role:"user",content:value}];setMessages(next);setDraft("");setEstimate(null);request(next);}
 function reset(){if(lock.current)return;setMessages([]);setEstimate(null);setDraft("");setError(false);}
 function download(){if(!estimate)return;const e=estimate;const text=[ "# "+e.title,"", "USD "+e.cost.join(" – "),e.weeks.join(" – ")+" "+t[9],"",...e.tasks.map(x=>"- "+x.name+": "+x.hours+" h"),"",...e.stack,"",...e.assumptions,"",t[13]].join("\n");const url=URL.createObjectURL(new Blob([text],{type:"text/markdown;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="project-brief.md";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return (
 <section className="section section--alt project-advisor" id="project-advisor">
  <div className="section__inner">
   <div className="advisor-intro">
    <div><span className="eyebrow">$ sunmeat.ai --consult</span><h2 className="section__title">{t[0]} <span className="advisor-spark" aria-hidden="true">✦</span></h2><p className="section__sub">{t[1]}</p></div>
    <div className="advisor-intro-meta"><span className="tag tag--soft">Sunmeat AI</span><span>{x[1]}</span></div>
   </div>
   <div className="advisor-layout" translate="no">
    <div className="advisor-panel advisor-chat">
     <header className="advisor-header"><div className="advisor-identity"><span className="advisor-avatar" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M16 3l3.5 9.5L29 16l-9.5 3.5L16 29l-3.5-9.5L3 16l9.5-3.5L16 3Z" stroke="currentColor" strokeWidth="1.5"/><circle cx="16" cy="16" r="3" fill="currentColor"/></svg></span><div><strong>Sunmeat AI</strong><small><span className="advisor-model-dot" aria-hidden="true"/> {x[1]}</small></div></div><button type="button" className="btn btn--ghost advisor-reset" disabled={busy} onClick={reset}><span aria-hidden="true">↻</span> {t[5]}</button></header>
     <div className="advisor-log" ref={log} role="log" aria-live="polite" aria-label={t[0]}>
      <div className="advisor-message assistant"><span className="advisor-message-name">Sunmeat AI</span>{t[2]}</div>
      {messages.map((m,i)=><div key={i} className={"advisor-message "+m.role}>{m.role==="assistant"&&<span className="advisor-message-name">Sunmeat AI</span>}{m.content}</div>)}
      {busy&&<div className="advisor-message assistant advisor-thinking"><span className="advisor-dots" aria-hidden="true"><i/><i/><i/></span>{t[6]}</div>}
      {error&&<div className="advisor-error" role="alert">{(ERRORS[language]||ERRORS.en)[error]||x[8]} {error==="CONVERSATION_LIMIT"?<button type="button" className="btn btn--ghost" onClick={reset}>{t[5]}</button>:<button type="button" className="btn btn--ghost" onClick={()=>request(messages)}>{t[14]}</button>}</div>}
      {exhausted&&!error&&!busy&&<p className="advisor-note">{x[7]}</p>}
     </div>
     {!messages.length&&<div className="advisor-starters"><small>{x[2]}</small><div className="advisor-chips">{t.slice(18,21).map((label,i)=><button type="button" key={label} onClick={()=>send(label)}><span aria-hidden="true">{["▯","⌘","✦"][i]}</span>{label}<span aria-hidden="true">↗</span></button>)}</div></div>}
     <form className="advisor-form" onSubmit={e=>{e.preventDefault();send(draft);}}><textarea aria-label={t[3]} placeholder={t[3]} value={draft} maxLength={2000} rows={2} disabled={busy||error||exhausted} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send(draft);}}}/><button className="btn btn--primary" type="submit" disabled={busy||error||!draft.trim()||exhausted}>{t[4]} <span aria-hidden="true">↑</span></button></form>
     <small className="advisor-note">{t[13]}</small>
    </div>
    <aside className="advisor-panel advisor-result" aria-label={x[3]}>
     <div className="advisor-result-header"><span className="advisor-result-icon" aria-hidden="true">{"{ }"}</span><span className="advisor-mono">project.brief</span></div>
     {estimate ? <>
      <h3>{estimate.title}</h3><div className="advisor-cost"><small>{t[7]}</small><strong className="advisor-price">{estimate.cost.map(v=>"$"+v.toLocaleString("en-US")).join(" – ")}</strong></div>
      <div className="advisor-metrics"><div><small>{t[8]}</small><strong>{estimate.weeks.join(" – ")} {t[9]}</strong></div><div><small>{t[15]}</small><strong>{estimate.hours.join(" – ")} {t[16]}</strong></div></div>
      <h4>{x[6]}</h4><ul className="advisor-tasks">{estimate.tasks.map((task,i)=><li key={i}><span>{task.name}</span><strong>{task.hours} h</strong></li>)}</ul>
      <h4>{t[10]}</h4><div className="advisor-chips">{estimate.stack.map((tech,i)=><span className="tag tag--soft" key={i}>{tech}</span>)}</div>
      {estimate.assumptions.length>0&&<><h4>{t[17]}</h4><ul className="advisor-assumptions">{estimate.assumptions.map((a,i)=><li key={i}>{a}</li>)}</ul></>}
      <div className="advisor-actions"><button className="btn btn--primary" type="button" onClick={download}>{t[11]} ↓</button><a className="btn btn--ghost" href="https://t.me/sunmeat" target="_blank" rel="noopener noreferrer">{t[12]} ↗</a></div>
     </> : <div className="advisor-empty"><h3>{x[3]}</h3><p>{x[4]}</p><div className="advisor-empty-rows">{[t[7],t[8],t[15],t[10]].map(label=><div key={label}><span>{label}</span><span aria-hidden="true">—</span></div>)}</div><span className="advisor-mono">{x[0]}</span></div>}
     <small className="advisor-note">{t[13]}</small>
    </aside>
   </div>
  </div>
 </section>
 );
}

export default function Estimator(){
 return <><ClassicEstimator/><ProjectAdvisor/></>;
}
