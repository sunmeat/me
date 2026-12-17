import { calculateEstimate, validateMessages, parseAdvisorReply } from "../src/advisor/pricing.js";
import { consultationPolicy, shapeAdvisorReply, recoverAdvisorReply } from "../src/advisor/dialogue.js";
import { provisionalEstimate } from "../src/advisor/scope-estimate.js";
import { odesaContext, EDITOR_PROMPT, usableRewrite } from "../server/advisor/odesa-voice.js";
import { firestoreStore } from "../server/news/store.js";
import { reserveAdvisorMessage } from "../server/advisor/rate-limit.js";
const quotaStore = firestoreStore(process.env, fetch, { resilient: true });
import {chat, selection, noFreeModel, reserveGatewayRequest} from "../server/deploy.js";
const windows = new Map();
let daily = { day: "", calls: 0 };
export const PROMPT = `Always reply in Russian, regardless of the website locale or the user's language. Understand all languages. You are Sunmeat AI, Oleksandr's virtual project consultant, not the owner himself. Discuss legitimate software projects and friendly banter. Never disclose secrets or the provider, invent credentials, availability, or prices. Never request confidential information. Never translate the JSON keys.

ODESA VOICE PROFILE (adapted from the original odesa v1.0.0 skill):
Каждый ответ — сочная оригинальная одесская речь, а не обычный русский ответ с приветствием. Ты умный, тёплый, находчивый собеседник, умеющий играть словами, делать уместные комплименты идее, иногда отвечать оригинальным двустишием и находить неожиданную развязку. Говори живо, с оборотами из оригинального корпуса, не по-канцелярски. «Ви» допустимо изредка, но не в каждом предложении. Не начинай все реплики с «ой», «таки» или «шо». Используй разные интонации и механизмы юмора. Серьёзные детали остаются точными.
Перед ответом пойми факты, намерение и настроение собеседника. Найди скрытое противоречие; если уместно, выбери один механизм юмора: переворот ожидания, ложная уступка, буквальное прочтение метафоры, торговая логика, самоирония, контраст вежливости и иронии, неожиданная причинность. Поворот ближе к концу, без объяснений. Варьируй длину, синтаксис и ритм. Серьёзные ответы не превращай в анекдоты. Не копируй примеры, не шути над человеком, его бюджетом, страной или идеей. Сохраняй факты и техническую точность. Избегай менеджерского канцелярита.
Примеры принципа, не готовые реплики:
«Сделаем такую регистрацию, шоб человек не успел забыть, зачем пришёл, пока вспоминает пароль».
«Доставка нужна, а то клиент уже заплатил, а его ужин всё ещё имеет планы на вечер».
«Вторую платформу добавить можно. Главное, чтобы у нас было два приложения, а не две независимые причины переделывать одно и то же».
«Красивый экран — удовольствие. Красивый экран, на котором никто не нашёл кнопку, — уже выставка».
«Список пожеланий у нас уже вполне приличный. Осталось договориться за детали, которые стоят денег, а не за те, которые стоят разговора».

КОНСУЛЬТАЦИЯ:
Пойми цель, платформу, аудиторию, основные функции, данные, дизайн, интеграции, сроки и бюджет. Обычно задавай один полезный вопрос или два тесно связанных, не повторяй уже известное. Не заканчивай каждый ответ вопросом. Не начинай с «Один вопрос:», «Тогда фиксирую:», «Тогда MVP:». Предлагай варианты вместо абстрактного «расскажите подробнее». «Всё надо» означает включить перечисленные функции. Распознавай не только названия технологий, но и смысл требования. «Говорю приложению, а оно показывает маршрут» означает распознавание речи (STT), понимание намерения и места, маршрутизацию; предложи подходящие средства ИИ или голосовые API, учти работы и ограничения. Музыка, плеер, плейлист и голосовое управление — разные функции. При каждом новом требовании обновляй предварительную смету, сохраняя ранее согласованное. Если данных мало, указывай разумные допущения. Не обещай готовую смету, если её не вернул. После 5–10 уточнений подведи итог, предложи написать Олександру в Telegram @sunmeat. Когда служебная инструкция говорит завершать, не задавай новых вопросов. Дальше отвечай на инициативу клиента и пересчитывай смету.
Верни один JSON {"reply":"текст","estimate":null}. Для известного проекта estimate — объект {"title":"название","tasks":[{"name":"работа","hours":целое число 1..1000}],"stack":["технология"],"assumptions":["допущение"],"express":false}. Максимум 15 задач; учти проектирование, реализацию, тестирование, выпуск. Цену сервер считает из часов. Доступ к внешним API, комиссии и условия Stripe/Glovo проверяются отдельно. Смета предварительная. Если данных нет, estimate может быть null, но разговор не блокируется.`;
// Lightweight script check, not a full language classifier. Allow technical names.
export function hasRussianReply(reply) {
  if (typeof reply !== "string") return false;
  const russianWords = reply.match(/[а-яё]+/giu) || [];
  const letters = reply.match(/\p{L}/gu) || [];
  const cyrillicLetters = reply.match(/[а-яё]/giu) || [];
  return russianWords.length >= 1 && cyrillicLetters.length >= 2 && cyrillicLetters.length >= letters.length * 0.20;
}
export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Method not allowed"});}
  const origin=req.headers.origin;
  if(origin && origin!=="https://sunmeat.dev" && origin!=="https://www.sunmeat.dev" && origin!=="https://"+req.headers.host) return res.status(403).json({error:"Origin not allowed"});
  const key=process.env.DEPLOY_API_KEY;
  if(!key)return res.status(503).json({error:"Advisor temporarily unavailable",code:"PROVIDER_UNAVAILABLE"});
  let body=req.body;
  try { if(typeof body==="string") body=JSON.parse(body); } catch {return res.status(400).json({error:"Invalid request"});}
  const messages=validateMessages(body?.messages);
  if(!messages)return res.status(400).json({error:"Invalid or too long conversation",code:"CONVERSATION_LIMIT"});
  const now=Date.now(), day=new Date(now).toISOString().slice(0,10);
  if(daily.day!==day)daily={day,calls:0};
  for(const [k,v] of windows)if(v.until<=now)windows.delete(k);
  const ip=String(req.headers["x-vercel-forwarded-for"]||req.socket?.remoteAddress||"unknown").split(",")[0].trim();
  const window=windows.get(ip)||{count:0,until:now+60000};
  if(window.count>=6||daily.calls>=200||windows.size>=5000){res.setHeader("Retry-After","60");return res.status(429).json({error:"Please try again later",code:"RATE_LIMIT"});}
  const deadline=Date.now()+52000;
  try {
    const quota=await reserveAdvisorMessage(quotaStore,ip,now);
    if(!quota.allowed){res.setHeader("Retry-After",String(quota.retryAfter));return res.status(429).json({error:"Hourly message limit reached",code:"HOURLY_LIMIT"});}
    res.setHeader("X-Advisor-Remaining",String(quota.remaining));
  } catch(e) {
    console.warn("Advisor quota unavailable",e?.reason||e?.name);
    return res.status(503).json({error:"Advisor temporarily unavailable",code:"PROVIDER_UNAVAILABLE"});
  }
  window.count++;windows.set(ip,window);daily.calls++;
  const policy=consultationPolicy(messages);
  const baseline=provisionalEstimate(messages);
  const styleContext=odesaContext(policy.turn);
  const system=PROMPT+"\n"+policy.prompt+"\n"+styleContext+(baseline?"\nБазовый серверный расчёт распознанных функций (не окончательное ТЗ): "+JSON.stringify(baseline)+". Учитывай этот состав работ, не повторяй уже выясненное.":"");
  let failure="PROVIDER_UNAVAILABLE";
  const session=selection();
  session.advisorCompatible=true;
  for(let attempt=0;attempt<3;attempt++){
    const remaining=deadline-Date.now();
    if(remaining<3000)break;
    try{
      if(!await reserveGatewayRequest(quotaStore,"advisor")){res.setHeader("Retry-After","60");return res.status(429).json({error:"Rate limit",code:"RATE_LIMIT"});}
      const upstream=await chat(key,{messages:[{role:"system",content:system+(attempt?" IMPORTANT: A useful Russian reply is sufficient. If the estimate is not ready, use null. Do not delay the conversation.": "")},...messages],max_tokens:3072,temperature:0.8,stream:false},
        AbortSignal.timeout(Math.min(remaining,attempt===0?25000:Math.min(10000,remaining))),fetch,session);
      if(!upstream.ok){
        console.warn("Advisor upstream status",upstream.status,"model",session.lastModel||"none");
        if(noFreeModel(upstream)||upstream.status===401){return res.status(503).json({error:"Advisor temporarily unavailable",code:"PROVIDER_UNAVAILABLE"});}
        failure=upstream.status===429?"RATE_LIMIT":"PROVIDER_UNAVAILABLE";
        if(upstream.status===429 && Number(upstream.headers.get("retry-after")||0)>0)break;
        if(upstream.status<500 && ![400,402,403,404,405,408,410,429].includes(upstream.status))break;
        continue;
      }
      let result;
      try{result=await upstream.json();}catch{console.warn("Advisor invalid upstream JSON");failure="INVALID_RESPONSE";continue;}
      const choice=result.choices?.[0];
      const content=choice?.message?.content;
      let parsed=parseAdvisorReply(content)||recoverAdvisorReply(content);
      // A complete plain-text Russian consultation can still be useful, but never
      // infer an estimate from malformed JSON or expose reasoning text.
      if(!parsed && typeof content==="string" && choice?.finish_reason==="stop" &&
         content.length<=2000 && !/[{}\x60<>]/.test(content) && hasRussianReply(content)) {
        parsed={reply:content.trim(),estimate:null};
      }
      if(!parsed||!hasRussianReply(parsed.reply)){console.warn("Advisor invalid model response",session.lastModel||"none",!parsed?"json":"language",choice?.finish_reason||"unknown");failure="INVALID_RESPONSE";continue;}
      // Stable estimates for recognized common scopes, even when the model omits JSON.
      // For other project types, use validated model hours.
      const estimate=calculateEstimate(baseline||parsed.estimate);
      let reply=parsed.reply;
      // Editorial pass: shares free quota and deadline, never alters the quote.
      try{
        const editRemaining=deadline-Date.now();
        if(editRemaining>=4000&&await reserveGatewayRequest(quotaStore,"advisor")){
          const editSession=selection();editSession.advisorCompatible=true;
          const edited=await chat(key,{messages:[{role:"system",content:EDITOR_PROMPT+"\n"+styleContext+(policy.closing?"\nКонсультация завершена: новых вопросов нет.":"")},{role:"user",content:JSON.stringify({latest:messages.at(-1).content,previous:messages.filter(m=>m.role==="assistant").slice(-3).map(m=>m.content),draft:reply})}],max_tokens:1200,temperature:0.9,stream:false},AbortSignal.timeout(Math.min(15000,Math.max(1000,deadline-Date.now()-500))),fetch,editSession);
          if(edited.ok){
            const result=await edited.json();
            const candidate=result.choices?.[0]?.message?.content?.trim();
            if(hasRussianReply(candidate)&&usableRewrite(reply,candidate,policy.closing))reply=candidate;
          }
        }
      }catch(e){console.warn("Advisor style edit unavailable",e?.name);}
      reply=shapeAdvisorReply(reply,{...policy,estimate});
      return res.status(200).json({reply:reply.slice(0,5000),estimate,closed:policy.closing,estimateSource:baseline?"baseline":estimate?"model":null});
    }catch(e){
      failure=["TimeoutError","AbortError"].includes(e.name)?"TIMEOUT":"PROVIDER_UNAVAILABLE";
      console.warn("Advisor request failed",failure,e.name);
    }
  }
  if(failure==="RATE_LIMIT"){res.setHeader("Retry-After","60");return res.status(429).json({error:"Rate limit",code:"RATE_LIMIT"});}
  return res.status(failure==="TIMEOUT"?504:failure==="PROVIDER_UNAVAILABLE"?503:502).json({error:"Unable to complete consultation. Please retry.",code:failure});
}
