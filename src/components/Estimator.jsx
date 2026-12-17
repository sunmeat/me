import React,{useState,useRef,useEffect} from "react";
import {useLanguage} from "../i18n.jsx";
import "./ProjectAdvisor.css";
import {ADVISOR_GREETING, advisorGreeting, ADVISOR_THINKING, ADVISOR_EXHAUSTED, advisorFallback} from "../advisor/odesa-copy.js";
const EXTRA={en:["From idea to a plan.","No sign-up required","Start with an idea","Your project brief","Scope, effort, cost and stack appear here after the consultation.","Project details","Estimated work","Conversation limit reached. Start a new chat to continue.","Request failed. Please try again.","Copy JSON"],uk:["Від ідеї до плану.","Без реєстрації","Почніть з ідеї","Ваш опис проєкту","Обсяг, трудовитрати, вартість і стек з’являться тут після консультації.","Деталі проєкту","Оцінка робіт","Ліміт діалогу вичерпано. Почніть новий чат.","Не вдалося отримати відповідь. Спробуйте ще раз.","Копіювати JSON"],ru:["От идеи до плана.","Без регистрации","Начните с идеи","Ваш проект","Объём работ, стоимость, сроки и стек появятся здесь после консультации.","Детали проекта","Оценка работ","Лимит диалога исчерпан. Начните новый чат.","Не удалось получить ответ. Попробуйте ещё раз.","Копировать JSON"],fr:["De l’idée au plan.","Sans inscription","Commencez par une idée","Votre projet","Le périmètre, l’effort, le coût et les technologies apparaîtront ici.","Détails du projet","Travail estimé","Limite atteinte. Démarrez une nouvelle discussion.","Échec de la requête. Réessayez.","Copier JSON"]};
const ACTIONS={
 en:["Brief copied","Copy failed. Select and copy the brief manually.","50 messages per hour per IP.","Hourly limit reached. Try again later.","Brief copied — paste it in Telegram"],
 uk:["ТЗ скопійовано","Не вдалося скопіювати. Виділіть і скопіюйте ТЗ вручну.","50 повідомлень на годину з однієї IP-адреси.","Годинний ліміт вичерпано. Спробуйте пізніше.","ТЗ скопійовано — вставте його в Telegram"],
 ru:["ТЗ скопировано","Не удалось скопировать. Выделите и скопируйте ТЗ вручную.","50 сообщений в час с одного IP.","Часовой лимит исчерпан. Попробуйте позже.","ТЗ скопировано — вставьте его в Telegram"],
 fr:["Brief copié","Copie impossible. Sélectionnez et copiez le brief manuellement.","50 messages par heure et par adresse IP.","Limite horaire atteinte. Réessayez plus tard.","Brief copié — collez-le dans Telegram"]
};
const COPY={
 en:["AI Project Advisor","Describe your idea and get a preliminary development estimate.","Hi! I'm Sunmeat AI. What would you like to build?","Describe your project…","Send","New chat","Thinking…","Estimated cost","Timeline","weeks","Recommended stack","Copy Brief Text","Send Brief to Telegram","Preliminary estimate, not a binding quote. Messages may be logged by the AI provider. Do not share personal or confidential information.","Try again","Estimated effort","hours","Assumptions","Mobile app","Website","AI integration"],
 uk:["ШІ-консультант проєктів","Опишіть ідею та отримайте попередню оцінку розробки.","Вітаю! Я Sunmeat AI. Що ви хочете створити?","Опишіть ваш проєкт…","Надіслати","Новий чат","Аналізую…","Орієнтовна вартість","Терміни","тиж.","Рекомендований стек","Копіювати текст ТЗ","Надіслати ТЗ у Telegram","Попередня оцінка, не оферта. Постачальник ШІ може зберігати повідомлення. Не надсилайте персональні чи конфіденційні дані.","Повторити","Трудовитрати","год.","Припущення","Мобільний застосунок","Вебсайт","Інтеграція ШІ"],
 ru:["ИИ-консультант проектов","Расскажите об идее — получите предварительную оценку разработки.","Привет! Я Sunmeat AI. Что вы хотите создать?","Опишите ваш проект…","Отправить","Новый чат","Анализирую…","Ориентировочная стоимость","Сроки","нед.","Рекомендуемый стек","Копировать текст ТЗ","Отправить ТЗ в Telegram","Предварительная оценка, не оферта. Поставщик ИИ может сохранять сообщения. Не отправляйте персональные или конфиденциальные данные.","Повторить","Трудозатраты","ч.","Допущения","Мобильное приложение","Веб-сайт","Интеграция ИИ"],
 fr:["Conseiller IA","Décrivez votre idée pour obtenir une estimation.","Bonjour ! Que souhaitez-vous créer ?","Décrivez votre projet…","Envoyer","Nouvelle discussion","Analyse…","Coût estimé","Délai","semaines","Technologies","Copier le brief","Envoyer le brief sur Telegram","Estimation indicative. Le fournisseur IA peut enregistrer les messages. Ne partagez pas de données personnelles ou confidentielles.","Réessayer","Effort estimé","heures","Hypothèses","Application mobile","Site web","Intégration IA"],
};
// A document-style composer: normal page scrolling, an expandable draft, and
// bounded visible history. Hidden messages still go to the API unchanged.
const CHAT_UI={
 en:{expand:"Expand editor",collapse:"Compact editor",history:"Earlier messages",hide:"Hide earlier messages",full:"Read full message",short:"Collapse message",keyboard:"Enter: send · Ctrl/⌘ + Enter: new line",contact:"Message Oleksandr",handoff:"Ready to discuss the details?",telegram:"Telegram",limit:"characters"},
 uk:{expand:"Розгорнути редактор",collapse:"Згорнути редактор",history:"Попередні повідомлення",hide:"Приховати попередні",full:"Читати повністю",short:"Згорнути повідомлення",keyboard:"Enter — надіслати · Ctrl/⌘ + Enter — новий рядок",contact:"Написати Олександру",handoff:"Готові обговорити деталі?",telegram:"Telegram",limit:"символів"},
 ru:{expand:"Развернуть редактор",collapse:"Свернуть редактор",history:"Предыдущие сообщения",hide:"Скрыть предыдущие",full:"Читать полностью",short:"Свернуть сообщение",keyboard:"Enter — отправить · Ctrl/⌘ + Enter — новая строка",contact:"Написать Олександру",handoff:"Готовы обсудить детали?",telegram:"Telegram",limit:"символов"},
 fr:{expand:"Agrandir l’éditeur",collapse:"Réduire l’éditeur",history:"Messages précédents",hide:"Masquer les précédents",full:"Lire la suite",short:"Réduire le message",keyboard:"Entrée : envoyer · Ctrl/⌘ + Entrée : nouvelle ligne",contact:"Écrire à Oleksandr",handoff:"Prêt à discuter des détails ?",telegram:"Telegram",limit:"caractères"}
};
const RECENT_MESSAGES=4, MAX_MESSAGE=5000, MAX_CONTEXT=24000;
function ChatMessage({message,labels}){
 const [expanded,setExpanded]=useState(false);
 const long=message.role==="user"&&message.content.length>800;
 return <div className={"advisor-message "+message.role}>
  {message.role==="assistant"&&<span className="advisor-message-name">Sunmeat AI</span>}
  <div className="advisor-message-text">{long&&!expanded?message.content.slice(0,800)+"…":message.content}</div>
  {long&&<button type="button" className="advisor-text-action" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?labels.short:labels.full}</button>}
 </div>;
}

const FLOATING_ADVISOR_LABELS = {
 en:["Discuss your project","Minimize assistant shortcut","Show assistant shortcut"],
 uk:["Обговорити проєкт","Згорнути кнопку асистента","Показати кнопку асистента"],
 ru:["Обсудить проект","Свернуть кнопку ассистента","Показать кнопку ассистента"],
 fr:["Parlons de votre projet","Réduire le raccourci","Afficher le raccourci"],
 it:["Parliamo del progetto","Riduci il collegamento","Mostra il collegamento"],
 es:["Hablemos de tu proyecto","Minimizar el acceso al asistente","Mostrar el acceso al asistente"],
 "pt-BR":["Vamos falar do seu projeto","Minimizar atalho do assistente","Mostrar atalho do assistente"],
 de:["Projekt besprechen","Assistenten-Schaltfläche minimieren","Assistenten-Schaltfläche anzeigen"],
 ja:["プロジェクトを相談する","アシスタントボタンを最小化","アシスタントボタンを表示"],
 zh:["聊聊你的项目","收起助手快捷按钮","显示助手快捷按钮"],
 "ko-KP":["프로그람 개발 상담","상담 단추 접기","상담 단추 펼치기"],
 ar:["ناقش مشروعك","تصغير اختصار المساعد","إظهار اختصار المساعد"],
 sa:["परियोजनां चर्चयामः","सहायकसूचकं सङ्कोचय","सहायकसूचकं दर्शय"],
 hv:["Sunmeat AI","Minimize assistant shortcut","Show assistant shortcut"],
 qya:["Sunmeat AI","Minimize assistant shortcut","Show assistant shortcut"],
 od:["Таки обсудим ваш проект","Свернуть кнопку","Вернуть кнопку"]
};
const FLOATING_ADVISOR_KEY="sunmeat.advisor.shortcut.minimized";
function AdvisorShortcut({language}){
 const [minimized,setMinimized]=useState(()=>{try{return localStorage.getItem(FLOATING_ADVISOR_KEY)==="1";}catch{return false;}});
 const [chatVisible,setChatVisible]=useState(false);
 const actionRef=useRef(null);
 const moveFocus=useRef(false);
 const [label,collapseLabel,restoreLabel]=FLOATING_ADVISOR_LABELS[language]||FLOATING_ADVISOR_LABELS.en;
 useEffect(()=>{
  const chat=document.querySelector("#project-advisor .advisor-chat");
  if(!chat||typeof IntersectionObserver==="undefined")return;
  const observer=new IntersectionObserver(([entry])=>setChatVisible(entry.isIntersecting),{rootMargin:"-72px 0px -72px 0px"});
  observer.observe(chat);
  return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(moveFocus.current){moveFocus.current=false;actionRef.current?.focus({preventScroll:true});}
 },[minimized]);
 function toggle(next){
  moveFocus.current=true;
  setMinimized(next);
  try{localStorage.setItem(FLOATING_ADVISOR_KEY,next?"1":"0");}catch{/* Storage can be unavailable. */}
 }
 function openChat(){
  const target=document.querySelector("#project-advisor .advisor-header");
  if(!target)return;
  target.focus({preventScroll:true});
  target.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});
 }
 if(chatVisible)return null;
 const symbol=<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.5-4A7.5 7.5 0 1 1 20 11.5Z"/><path d="M10 11.5h5m-2.5-2.5v5"/></svg>;
 return <div className={"advisor-shortcut"+(minimized?" is-minimized":"")} translate="no">
  {minimized?<button type="button" ref={actionRef} className="advisor-shortcut__restore" onClick={()=>toggle(false)} aria-label={restoreLabel} title={restoreLabel}>{symbol}</button>:<>
   <button type="button" ref={actionRef} className="advisor-shortcut__action" onClick={openChat} aria-controls="project-advisor">
    <span className="advisor-shortcut__symbol">{symbol}</span><span className="advisor-shortcut__copy"><strong>{label}</strong><small>Sunmeat AI</small></span>
   </button>
   <button type="button" className="advisor-shortcut__close" onClick={()=>toggle(true)} aria-label={collapseLabel} title={collapseLabel}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button>
  </>}
 </div>;
}

export default function ProjectAdvisor(){
 const {language}=useLanguage();const t=COPY[language]||COPY.en; const x=EXTRA[language]||EXTRA.en; const a=ACTIONS[language]||ACTIONS.en;
 const [messages,setMessages]=useState([]),[draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(false),[estimate,setEstimate]=useState(null),[closed,setClosed]=useState(false),[estimateStale,setEstimateStale]=useState(false);
 const lock=useRef(false),controller=useRef(null),editor=useRef(null);
 const labels=CHAT_UI[language]||CHAT_UI.en;
 const [editorExpanded,setEditorExpanded]=useState(false),[showHistory,setShowHistory]=useState(false);
 const [greeting,setGreeting]=useState(ADVISOR_GREETING);
 useEffect(()=>{setGreeting(advisorGreeting());},[]);
 const [copyStatus,setCopyStatus]=useState("");const [retryAt,setRetryAt]=useState(0); const [clock,setClock]=useState(Date.now());
 useEffect(()=>{if(!retryAt)return;const timer=setInterval(()=>{const now=Date.now();setClock(now);if(now>=retryAt)clearInterval(timer);},1000);return()=>clearInterval(timer);},[retryAt]);
 const remaining=Math.max(0,Math.ceil((retryAt-clock)/1000));
 const contextSize=messages.reduce((n,m)=>n+m.content.length,0);
 const maxDraft=Math.max(0,Math.min(MAX_MESSAGE,MAX_CONTEXT-contextSize));
 const exhausted=messages.length>=28||maxDraft===0;
 const hiddenCount=Math.max(0,messages.length-RECENT_MESSAGES);
 const firstVisible=showHistory?0:hiddenCount;
 useEffect(()=>()=>controller.current?.abort(),[]);
 useEffect(()=>{
  const el=editor.current;if(!el)return;
  function fit(){
   el.style.height="0px";
   el.style.height=Math.max(editorExpanded?260:104,el.scrollHeight)+"px";
  }
  fit();
  // Resize on viewport changes (rotation/mobile keyboard) without intercepting scroll.
  window.addEventListener("resize",fit);
  return()=>window.removeEventListener("resize",fit);
 },[draft,editorExpanded]);
 async function request(next){
  if(lock.current||Date.now()<retryAt)return;lock.current=true;setBusy(true);setError(false);
  const c=new AbortController();controller.current=c;
  try{const r=await fetch("/api/project-advisor",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next,language}),signal:c.signal});const data=await r.json().catch(()=>null);if(!r.ok){const e=new Error("Advisor request failed");e.code=data?.code||(r.status===429?"RATE_LIMIT":r.status===504?"TIMEOUT":"PROVIDER_UNAVAILABLE");if(r.status===429){const wait=Number(r.headers.get("Retry-After"))||60;setClock(Date.now());setRetryAt(Date.now()+Math.min(3600,Math.max(1,wait))*1000);}throw e;}if(typeof data?.reply!=="string"||!data.reply.trim()){const e=new Error("Invalid reply");e.code="INVALID_RESPONSE";throw e;}setMessages([...next,{role:"assistant",content:data.reply}]);if(data.estimate){setEstimate(data.estimate);setEstimateStale(false);}else if(estimate)setEstimateStale(true);setClosed(Boolean(data.closed));setCopyStatus("");}
  catch(e){if(e.name!=="AbortError")setError(e.code||"NETWORK");}
  finally{lock.current=false;setBusy(false);}
 }
 function send(text){const value=text.trim();if(!value||value.length>maxDraft||lock.current||error||exhausted||remaining)return;const next=[...messages,{role:"user",content:value}];setMessages(next);setDraft("");setEditorExpanded(false);setShowHistory(false);setCopyStatus("");request(next);}
 function reset(){if(lock.current)return;setGreeting(previous=>advisorGreeting(new Date(),previous));setMessages([]);setShowHistory(false);setEditorExpanded(false);setEstimate(null);setClosed(false);setEstimateStale(false);setDraft("");setError(false);setCopyStatus("");}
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

 return (<>
 <AdvisorShortcut language={language}/>
 <section className="section section--alt project-advisor" id="project-advisor">
  <span id="estimate" aria-hidden="true"/>
  <div className="section__inner">
   <div className="advisor-intro">
    <div><span className="eyebrow">$ sunmeat.ai --consult</span><h2 className="section__title">{t[0]} <span className="advisor-spark" aria-hidden="true">✦</span></h2><p className="section__sub">{t[1]}</p></div>
    <div className="advisor-intro-meta"><span className="tag tag--soft">Sunmeat AI</span><span>{x[1]}</span></div>
   </div>
   <div className="advisor-layout" translate="no">
    <div className="advisor-panel advisor-chat">
     <header className="advisor-header" tabIndex={-1}><div className="advisor-identity"><span className="advisor-avatar" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M16 3l3.5 9.5L29 16l-9.5 3.5L16 29l-3.5-9.5L3 16l9.5-3.5L16 3Z" stroke="currentColor" strokeWidth="1.5"/><circle cx="16" cy="16" r="3" fill="currentColor"/></svg></span><div><strong>Sunmeat AI</strong><small><span className="advisor-model-dot" aria-hidden="true"/> {x[1]}</small></div></div><button type="button" className="btn btn--ghost advisor-reset" disabled={busy} onClick={reset}><span aria-hidden="true">↻</span> {t[5]}</button></header>
     <div className="advisor-log" role="log" aria-live="polite" aria-label={t[0]}>
      <div className="advisor-message assistant"><span className="advisor-message-name">Sunmeat AI</span>{greeting}</div>
      {hiddenCount>0&&<button type="button" className="advisor-history-toggle" aria-expanded={showHistory} onClick={()=>setShowHistory(v=>!v)}><span aria-hidden="true">{showHistory?"↑":"↓"}</span> {showHistory?labels.hide:labels.history+" ("+hiddenCount+")"}</button>}
      {messages.slice(firstVisible).map((m,i)=><ChatMessage key={firstVisible+i} message={m} labels={labels}/> )}
      {busy&&<div className="advisor-message assistant advisor-thinking"><span className="advisor-dots" aria-hidden="true"><i/><i/><i/></span>{ADVISOR_THINKING}</div>}
      {error&&<div className="advisor-message assistant" role="alert"><span className="advisor-message-name">Sunmeat AI</span>{advisorFallback(error,messages)} {remaining>0&&<span>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</span>} {error==="CONVERSATION_LIMIT"?<button type="button" className="btn btn--ghost" onClick={reset}>Начнём с чистого листа</button>:<button type="button" className="btn btn--ghost" disabled={remaining>0} onClick={()=>request(messages)}>Ну шо, ещё раз?</button>}</div>}
      {exhausted&&!error&&!busy&&<p className="advisor-note">{ADVISOR_EXHAUSTED}</p>}
     </div>
     {!messages.length&&<div className="advisor-starters"><small>{x[2]}</small><div className="advisor-chips">{t.slice(18,21).map((label,i)=><button type="button" key={label} disabled={remaining>0||busy} onClick={()=>send(label)}><span aria-hidden="true">{["▯","⌘","✦"][i]}</span>{label}<span aria-hidden="true">↗</span></button>)}</div></div>}
     <div className="advisor-composer">
      <form className={"advisor-form"+(editorExpanded?" is-expanded":"")} onSubmit={e=>{e.preventDefault();send(draft);}}>
       <textarea id="advisor-draft" ref={editor} aria-label={t[3]} placeholder={t[3]} value={draft} maxLength={maxDraft} rows={4} disabled={exhausted} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing&&e.keyCode!==229){
         if(e.ctrlKey||e.metaKey||e.shiftKey){if(e.ctrlKey||e.metaKey){e.preventDefault();const el=e.currentTarget,start=el.selectionStart,end=el.selectionEnd;if(draft.length-(end-start)<maxDraft){setDraft(draft.slice(0,start)+"\n"+draft.slice(end));requestAnimationFrame(()=>el.setSelectionRange(start+1,start+1));}}return;}
         e.preventDefault();send(draft);
        }}}/>
       <div className="advisor-composer-toolbar">
        <button type="button" className="advisor-expand" aria-controls="advisor-draft" aria-expanded={editorExpanded} onClick={()=>setEditorExpanded(v=>!v)} title={editorExpanded?labels.collapse:labels.expand}>
         <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{editorExpanded?<path d="M4 10h6V4m10 10h-6v6M10 10 4 4m10 10 6 6"/>:<path d="M10 4H4v6m10 10h6v-6M4 4l6 6m10 10-6-6"/>}</svg>
         <span>{editorExpanded?labels.collapse:labels.expand}</span>
        </button>
        <span className="advisor-char-count" aria-label={draft.length+" / "+maxDraft+" "+labels.limit}>{draft.length.toLocaleString()} / {maxDraft.toLocaleString()}</span>
        <button className="btn btn--primary advisor-send" type="submit" disabled={busy||error||!draft.trim()||draft.trim().length>maxDraft||exhausted||remaining>0}><span>{t[4]}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>
       </div>
      </form>
      <small className="advisor-keyboard-hint">{labels.keyboard}</small>
     </div>
     {closed&&<div className="advisor-handoff"><div className="advisor-handoff-copy"><strong>{labels.handoff}</strong><small>@sunmeat · {labels.telegram}</small></div><a className="btn btn--ghost advisor-contact-link" href="https://t.me/sunmeat" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 4 3 11.5l6.5 2.2L21 4ZM21 4l-5.3 16-6.2-6.3"/></svg><span>{labels.contact}</span></a></div>}
     <small className="advisor-note">{a[2]} {remaining>0&&!error&&<span>Таки отдыхаем: {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")} </span>}{t[13]}</small>
    </div>
    <aside className="advisor-panel advisor-result" aria-label={x[3]}>
     <div className="advisor-result-header"><span className="advisor-result-icon" aria-hidden="true">{"{ }"}</span><span className="advisor-mono">project.brief</span></div>
     {estimate ? <>
      {estimateStale&&<p className="advisor-note">Предыдущий расчёт — новые детали ещё не учтены.</p>}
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
 </>);
}

