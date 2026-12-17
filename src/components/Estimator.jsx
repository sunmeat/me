import React,{useState,useRef,useEffect} from "react";
import {useLanguage} from "../i18n.jsx";
import "./ProjectAdvisor.css";
const EXTRA={en:["From idea to a plan.","No sign-up required","Start with an idea","Your project brief","Scope, effort, cost and stack appear here after the consultation.","Project details","Estimated work","Conversation limit reached. Start a new chat to continue.","Request failed. Please try again.","Copy JSON"],uk:["Від ідеї до плану.","Без реєстрації","Почніть з ідеї","Ваш опис проєкту","Обсяг, трудовитрати, вартість і стек з’являться тут після консультації.","Деталі проєкту","Оцінка робіт","Ліміт діалогу вичерпано. Почніть новий чат.","Не вдалося отримати відповідь. Спробуйте ще раз.","Копіювати JSON"],ru:["От идеи до плана.","Без регистрации","Начните с идеи","Ваш проект","Объём работ, стоимость, сроки и стек появятся здесь после консультации.","Детали проекта","Оценка работ","Лимит диалога исчерпан. Начните новый чат.","Не удалось получить ответ. Попробуйте ещё раз.","Копировать JSON"],fr:["De l’idée au plan.","Sans inscription","Commencez par une idée","Votre projet","Le périmètre, l’effort, le coût et les technologies apparaîtront ici.","Détails du projet","Travail estimé","Limite atteinte. Démarrez une nouvelle discussion.","Échec de la requête. Réessayez.","Copier JSON"]};
const ERRORS={
 en:{RATE_LIMIT:"Too many requests. Please retry in a minute.",TIMEOUT:"The response took too long. Please try again.",PROVIDER_UNAVAILABLE:"The assistant is temporarily unavailable. Please try again later.",INVALID_RESPONSE:"The assistant could not prepare a valid reply. Please retry.",CONVERSATION_LIMIT:"This conversation is too long. Start a new chat."},
 uk:{RATE_LIMIT:"Забагато запитів. Спробуйте через хвилину.",TIMEOUT:"Відповідь триває надто довго. Спробуйте ще раз.",PROVIDER_UNAVAILABLE:"Консультант тимчасово недоступний. Спробуйте пізніше.",INVALID_RESPONSE:"Не вдалося сформувати коректну відповідь. Повторіть запит.",CONVERSATION_LIMIT:"Діалог надто довгий. Почніть новий чат."},
 ru:{RATE_LIMIT:"Слишком много запросов. Повторите через минуту.",TIMEOUT:"Ответ занял слишком много времени. Попробуйте ещё раз.",PROVIDER_UNAVAILABLE:"Консультант временно недоступен. Попробуйте позже.",INVALID_RESPONSE:"Не удалось сформировать корректный ответ. Повторите запрос.",CONVERSATION_LIMIT:"Диалог слишком длинный. Начните новый чат."},
 fr:{RATE_LIMIT:"Trop de requêtes. Réessayez dans une minute.",TIMEOUT:"La réponse a pris trop de temps. Réessayez.",PROVIDER_UNAVAILABLE:"Le conseiller est temporairement indisponible. Réessayez plus tard.",INVALID_RESPONSE:"La réponse est invalide. Réessayez.",CONVERSATION_LIMIT:"La discussion est trop longue. Démarrez une nouvelle discussion."}
};
const ACTIONS={
 en:["Brief copied","Copy failed. Select and copy the brief manually.","15 messages per hour per IP.","Hourly limit reached. Try again later.","Brief copied — paste it in Telegram"],
 uk:["ТЗ скопійовано","Не вдалося скопіювати. Виділіть і скопіюйте ТЗ вручну.","15 повідомлень на годину з однієї IP-адреси.","Годинний ліміт вичерпано. Спробуйте пізніше.","ТЗ скопійовано — вставте його в Telegram"],
 ru:["ТЗ скопировано","Не удалось скопировать. Выделите и скопируйте ТЗ вручную.","15 сообщений в час с одного IP.","Часовой лимит исчерпан. Попробуйте позже.","ТЗ скопировано — вставьте его в Telegram"],
 fr:["Brief copié","Copie impossible. Sélectionnez et copiez le brief manuellement.","15 messages par heure et par adresse IP.","Limite horaire atteinte. Réessayez plus tard.","Brief copié — collez-le dans Telegram"]
};
const COPY={
 en:["AI Project Advisor","Describe your idea and get a preliminary development estimate.","Hi! I'm Sunmeat AI. What would you like to build?","Describe your project…","Send","New chat","Thinking…","Estimated cost","Timeline","weeks","Recommended stack","Copy Brief Text","Send Brief to Telegram","Preliminary estimate, not a binding quote. Messages may be logged by the AI provider. Do not share personal or confidential information.","Try again","Estimated effort","hours","Assumptions","Mobile app","Website","AI integration"],
 uk:["ШІ-консультант проєктів","Опишіть ідею та отримайте попередню оцінку розробки.","Вітаю! Я Sunmeat AI. Що ви хочете створити?","Опишіть ваш проєкт…","Надіслати","Новий чат","Аналізую…","Орієнтовна вартість","Терміни","тиж.","Рекомендований стек","Копіювати текст ТЗ","Надіслати ТЗ у Telegram","Попередня оцінка, не оферта. Постачальник ШІ може зберігати повідомлення. Не надсилайте персональні чи конфіденційні дані.","Повторити","Трудовитрати","год.","Припущення","Мобільний застосунок","Вебсайт","Інтеграція ШІ"],
 ru:["ИИ-консультант проектов","Расскажите об идее — получите предварительную оценку разработки.","Привет! Я Sunmeat AI. Что вы хотите создать?","Опишите ваш проект…","Отправить","Новый чат","Анализирую…","Ориентировочная стоимость","Сроки","нед.","Рекомендуемый стек","Копировать текст ТЗ","Отправить ТЗ в Telegram","Предварительная оценка, не оферта. Поставщик ИИ может сохранять сообщения. Не отправляйте персональные или конфиденциальные данные.","Повторить","Трудозатраты","ч.","Допущения","Мобильное приложение","Веб-сайт","Интеграция ИИ"],
 fr:["Conseiller IA","Décrivez votre idée pour obtenir une estimation.","Bonjour ! Que souhaitez-vous créer ?","Décrivez votre projet…","Envoyer","Nouvelle discussion","Analyse…","Coût estimé","Délai","semaines","Technologies","Copier le brief","Envoyer le brief sur Telegram","Estimation indicative. Le fournisseur IA peut enregistrer les messages. Ne partagez pas de données personnelles ou confidentielles.","Réessayer","Effort estimé","heures","Hypothèses","Application mobile","Site web","Intégration IA"],
};
export default function ProjectAdvisor(){
 const {language}=useLanguage();const t=COPY[language]||COPY.en; const x=EXTRA[language]||EXTRA.en; const a=ACTIONS[language]||ACTIONS.en;
 const [messages,setMessages]=useState([]),[draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(false),[estimate,setEstimate]=useState(null);
 const lock=useRef(false),log=useRef(null),controller=useRef(null);
 const [copyStatus,setCopyStatus]=useState("");const [retryAt,setRetryAt]=useState(0); const [clock,setClock]=useState(Date.now());
 useEffect(()=>{if(!retryAt)return;const timer=setInterval(()=>{const now=Date.now();setClock(now);if(now>=retryAt)clearInterval(timer);},1000);return()=>clearInterval(timer);},[retryAt]);
 const remaining=Math.max(0,Math.ceil((retryAt-clock)/1000));
 const exhausted=messages.length>=28||messages.reduce((n,m)=>n+m.content.length,0)>=22000;
 useEffect(()=>()=>controller.current?.abort(),[]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[messages,busy,error]);
 async function request(next){
  if(lock.current||Date.now()<retryAt)return;lock.current=true;setBusy(true);setError(false);
  const c=new AbortController();controller.current=c;
  try{const r=await fetch("/api/project-advisor",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next,language}),signal:c.signal});const data=await r.json().catch(()=>null);if(!r.ok){const e=new Error("Advisor request failed");e.code=data?.code||(r.status===429?"RATE_LIMIT":r.status===504?"TIMEOUT":"PROVIDER_UNAVAILABLE");if(r.status===429){const wait=Number(r.headers.get("Retry-After"))||60;setClock(Date.now());setRetryAt(Date.now()+Math.min(3600,Math.max(1,wait))*1000);}throw e;}if(typeof data?.reply!=="string"){const e=new Error("Invalid reply");e.code="INVALID_RESPONSE";throw e;}setMessages([...next,{role:"assistant",content:data.reply}]);setEstimate(data.estimate||null);setCopyStatus("");}
  catch(e){if(e.name!=="AbortError")setError(e.code||"NETWORK");}
  finally{lock.current=false;setBusy(false);}
 }
 function send(text){const value=text.trim();if(!value||lock.current||error||exhausted||remaining)return;const next=[...messages,{role:"user",content:value}];setMessages(next);setDraft("");setCopyStatus("");request(next);}
 function reset(){if(lock.current)return;setMessages([]);setEstimate(null);setDraft("");setError(false);setCopyStatus("");}
 function brief(){
  if(!estimate)return "";
  const e=estimate;
  return [e.title,"",t[7]+": USD "+e.cost.join(" – "),t[8]+": "+e.weeks.join(" – ")+" "+t[9],t[15]+": "+e.hours.join(" – ")+" "+t[16],"",x[6]+":",...e.tasks.map(task=>"- "+task.name+": "+task.hours+" "+t[16]),"",t[10]+": "+e.stack.join(", "),"",t[17]+":",...e.assumptions.map(v=>"- "+v),"",t[13],"sunmeat.dev"].join("\n");
 }
 async function copyBrief(){
  try{await navigator.clipboard.writeText(brief());setCopyStatus("copied");return true;}catch{setCopyStatus("failed");return false;}
 }
 function sendBrief(){
  // Never place the estimate in a URL: encoded text can exceed proxy limits.
  if(!brief())return;
  void copyBrief().then(ok=>{if(ok)setCopyStatus("telegram");});
  window.open("https://t.me/sunmeat","_blank","noopener,noreferrer");
 }

 return (
 <section className="section section--alt project-advisor" id="project-advisor">
  <span id="estimate" aria-hidden="true"/>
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
      {error&&<div className="advisor-error" role="alert">{error==="HOURLY_LIMIT"?a[3]:(ERRORS[language]||ERRORS.en)[error]||x[8]} {remaining>0&&<span>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</span>} {error==="CONVERSATION_LIMIT"?<button type="button" className="btn btn--ghost" onClick={reset}>{t[5]}</button>:<button type="button" className="btn btn--ghost" disabled={remaining>0} onClick={()=>request(messages)}>{t[14]}</button>}</div>}
      {exhausted&&!error&&!busy&&<p className="advisor-note">{x[7]}</p>}
     </div>
     {!messages.length&&<div className="advisor-starters"><small>{x[2]}</small><div className="advisor-chips">{t.slice(18,21).map((label,i)=><button type="button" key={label} disabled={remaining>0||busy} onClick={()=>send(label)}><span aria-hidden="true">{["▯","⌘","✦"][i]}</span>{label}<span aria-hidden="true">↗</span></button>)}</div></div>}
     <form className="advisor-form" onSubmit={e=>{e.preventDefault();send(draft);}}><textarea aria-label={t[3]} placeholder={t[3]} value={draft} maxLength={2000} rows={2} disabled={busy||error||exhausted||remaining>0} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send(draft);}}}/><button className="btn btn--primary" type="submit" disabled={busy||error||!draft.trim()||exhausted||remaining>0}>{t[4]} <span aria-hidden="true">↑</span></button></form>
     <small className="advisor-note">{a[2]} {remaining>0&&!error&&<span>{a[3]} {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")} </span>}{t[13]}</small>
    </div>
    <aside className="advisor-panel advisor-result" aria-label={x[3]}>
     <div className="advisor-result-header"><span className="advisor-result-icon" aria-hidden="true">{"{ }"}</span><span className="advisor-mono">project.brief</span></div>
     {estimate ? <>
      <h3>{estimate.title}</h3><div className="advisor-cost"><small>{t[7]}</small><strong className="advisor-price">{estimate.cost.map(v=>"$"+v.toLocaleString("en-US")).join(" – ")}</strong></div>
      <div className="advisor-metrics"><div><small>{t[8]}</small><strong>{estimate.weeks.join(" – ")} {t[9]}</strong></div><div><small>{t[15]}</small><strong>{estimate.hours.join(" – ")} {t[16]}</strong></div></div>
      <h4>{x[6]}</h4><ul className="advisor-tasks">{estimate.tasks.map((task,i)=><li key={i}><span>{task.name}</span><strong>{task.hours} h</strong></li>)}</ul>
      <h4>{t[10]}</h4><div className="advisor-chips">{estimate.stack.map((tech,i)=><span className="tag tag--soft" key={i}>{tech}</span>)}</div>
      {estimate.assumptions.length>0&&<><h4>{t[17]}</h4><ul className="advisor-assumptions">{estimate.assumptions.map((a,i)=><li key={i}>{a}</li>)}</ul></>}
      <div className="advisor-actions"><button className="btn btn--primary" type="button" onClick={sendBrief}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 4 3 11.5l6.5 2.2L21 4ZM21 4l-5.3 16-6.2-6.3"/></svg>{t[12]}</button><button className="btn btn--ghost" type="button" onClick={copyBrief}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>{copyStatus==="copied"?a[0]:t[11]}</button>{copyStatus==="telegram"&&<small role="status">{a[4]}</small>}{copyStatus==="failed"&&<><small role="alert">{a[1]}</small><textarea readOnly value={brief()} rows={6} aria-label={t[11]} onFocus={e=>e.currentTarget.select()}/></>}</div>
     </> : <div className="advisor-empty"><h3>{x[3]}</h3><p>{x[4]}</p><div className="advisor-empty-rows">{[t[7],t[8],t[15],t[10]].map(label=><div key={label}><span>{label}</span><span aria-hidden="true">—</span></div>)}</div><span className="advisor-mono">{x[0]}</span></div>}
     <small className="advisor-note">{t[13]}</small>
    </aside>
   </div>
  </div>
 </section>
 );
}

