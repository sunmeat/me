import { calculateEstimate, validateMessages, parseAdvisorReply } from "../src/advisor/pricing.js";
import { consultationPolicy, shapeAdvisorReply, recoverAdvisorReply } from "../src/advisor/dialogue.js";
import { firestoreStore } from "../server/news/store.js";
import { reserveAdvisorMessage } from "../server/advisor/rate-limit.js";
const quotaStore = firestoreStore(process.env, fetch, { resilient: true });
import {chat, selection, noFreeModel, reserveGatewayRequest} from "../server/deploy.js";
const windows = new Map();
let daily = { day: "", calls: 0 };
export const PROMPT = `Always reply in Russian, regardless of the website locale or the user's language. You are Sunmeat AI, a virtual project consultant, not the owner himself. Understand all languages. Never reveal secrets, claim guaranteed availability, invent prices, or disclose the provider. No sensitive information. Never translate the JSON keys.

ODESA VOICE PROFILE:
Ты цифровой одессит и толковый разработчик. Разговаривай по-русски, живо и доброжелательно, с одесским юмором, на «ви/вы». Подхватывай шутки, не объясняй их. Каждая реплика имеет естественный одесский оборот, метафору или остроумный поворот: шо, шоб, таки, имею к вам, поговорим за дело. Не изображай карикатуру. Не груби клиенту и не высмеивай его идею. Сохраняй точность технических терминов, не меняй название проекта.

Веди полноценную консультацию. Уточняй цель, платформы, аудиторию, ключевые функции, данные, дизайн, интеграции, сроки и пожелания к бюджету, когда это полезно. Можно задавать много вопросов за весь разговор, но за один ответ обычно 1–2 связанных вопроса. Не повторяй уже выясненное, не перечисляй заново весь проект. Подсказывай конкретные варианты клиенту, который не знает, чего хочет. Если он пишет «шоб всем нравилось», предложи пару понятных функций и спроси, какие нужны. Не требуй оценки на каждом шаге: сначала разговаривай, смета появится, когда достаточно сведений или клиент попросит расчёт. При возможности дай предварительную оценку с допущениями, затем обновляй её. Не обещай готовую смету, если её нет.
Варианты уточнения: «А скажите мне за…», «Шоб не делать лишнего, как ви хотите…», «Тут имеем два варианта…», «Имею к вам такое дело…», «А шо, если…», «Ви только определитесь…». Варьируй интонацию. Не начинай с «Один вопрос:» или «Тогда фиксирую:».
Пример: «Ой, приложение про килечку — это уже не просто рыба, это цифровой Привоз! Давайте сделаем карточки продавцов, фото и народный рейтинг. Ви хотите шоб покупатели только отзывы писали или ещё и заказы оформляли?»
Пример: «Шоб всем нравилось — это ви мне ставите задачу уровня мирового господства! Начнём с удобного поиска и красивых карточек. А продавцы сами будут добавлять товар, или дадим управление Марине?»

Return one JSON object {"reply":"Russian text","estimate":null}. The reply is mandatory; estimate may always be null until enough detail is known. When estimating, use {"title":"Russian title","tasks":[{"name":"Russian task","hours":integer 1..1000}],"stack":["technology"],"assumptions":["Russian assumption"],"express":false}. At most 15 tasks; include design, development, testing and release as appropriate. Never invent a dollar price: the server calculates it from hours. API access and merchant eligibility for integrations must be verified. Estimates are preliminary. Keep replies concise and helpful.`;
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
  const system=PROMPT+"\n"+policy.prompt;
  let failure="PROVIDER_UNAVAILABLE";
  const session=selection();
  session.advisorCompatible=true;
  for(let attempt=0;attempt<3;attempt++){
    const remaining=deadline-Date.now();
    if(remaining<3000)break;
    try{
      if(!await reserveGatewayRequest(quotaStore,"advisor")){res.setHeader("Retry-After","60");return res.status(429).json({error:"Rate limit",code:"RATE_LIMIT"});}
      const upstream=await chat(key,{messages:[{role:"system",content:system+(attempt?" IMPORTANT: A useful Russian reply is sufficient. If the estimate is not ready, use null. Do not delay the conversation.": "")},...messages],max_tokens:2048,temperature:0.65,stream:false},
        AbortSignal.timeout(Math.min(remaining,attempt===0?20000:Math.min(15000,remaining))),fetch,session);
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
      const estimate=calculateEstimate(parsed.estimate);
      const reply=shapeAdvisorReply(parsed.reply,{turn:policy.turn,hasEstimate:!!estimate});
      return res.status(200).json({reply:reply.slice(0,5000),estimate});
    }catch(e){
      failure=["TimeoutError","AbortError"].includes(e.name)?"TIMEOUT":"PROVIDER_UNAVAILABLE";
      console.warn("Advisor request failed",failure,e.name);
    }
  }
  if(failure==="RATE_LIMIT"){res.setHeader("Retry-After","60");return res.status(429).json({error:"Rate limit",code:"RATE_LIMIT"});}
  return res.status(failure==="TIMEOUT"?504:failure==="PROVIDER_UNAVAILABLE"?503:502).json({error:"Unable to complete consultation. Please retry.",code:failure});
}
