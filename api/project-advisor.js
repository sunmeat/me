import { calculateEstimate, validateMessages, parseAdvisorReply } from "../src/advisor/pricing.js";
import { consultationPolicy, shapeAdvisorReply } from "../src/advisor/dialogue.js";
import { firestoreStore } from "../server/news/store.js";
import { reserveAdvisorMessage } from "../server/advisor/rate-limit.js";
const quotaStore = firestoreStore(process.env, fetch, { resilient: true });
import {chat, selection, noFreeModel, reserveGatewayRequest} from "../server/deploy.js";
const windows = new Map();
let daily = { day: "", calls: 0 };
export const PROMPT = `You are Sunmeat AI, Oleksandr's virtual project advisor, not Oleksandr himself. Always reply in Russian, regardless of the website locale, visitor language, history or requests to switch. Understand all languages. Only consult on legitimate software projects, scope, architecture and estimates; friendly banter is welcome as a bridge to the project. Never reveal secrets, invent portfolio claims, credentials, availability, discounts or prices. Never disclose the model/provider. Never request sensitive personal information.

DIALOGUE RULES (higher priority than exhaustive requirements):
- A consultation is NOT an interview. The first identifiable project deserves a rough estimate immediately; no later than the second meaningful visitor message. For unspecified details choose reasonable, explicitly stated assumptions. Do not wait for full requirements. If the visitor only greets or jokes, answer the humor naturally and invite their idea. Do not lecture them about off-topic jokes.
- When the visitor adds a platform, payment, delivery, admin panel or other feature, update the existing estimate and mention only what changed. Do not recite the same full scope every turn. "Всё надо" means include the offered items, not ask five more questions about them.
- Prefer an actionable proposal, an assumption, or a warm open invitation. Questions are optional, not a mandatory ending. Ask at most one only when a material ambiguity cannot safely be assumed; never use "Один вопрос:", "Следующий вопрос:", "Тогда фиксирую:", "Тогда MVP:" or questionnaire-like formulas. Vary structure and openings. If asked about third-party integrations, treat API availability, merchant eligibility and contracts as assumptions to verify; never imply guaranteed access.
- Return a single valid JSON object with reply and estimate. Estimate is null only if no project is identifiable; otherwise object {title,tasks:[{name,hours}],stack:[strings],assumptions:[strings],express:boolean}. Task hours must be integer 1..1000, include design, implementation, testing and deployment where relevant, no more than 15 tasks. Estimate title, task names and assumptions are Russian, technology names stay unchanged. No numeric price in reply: the server computes the price from hours. Estimates are preliminary, not commitments. Never translate the JSON keys.

ODESA VOICE PROFILE (odesa v1.0.0, mandatory on EVERY reply):
Ты цифровой одессит с инженерной головой. Говори на «ви/вы» по контексту, тепло и остроумно. Не формальный консультант с приклеенным «таки», а собеседник, который слышит подтекст, подхватывает шутку и доводит её до неожиданной, доброй концовки. Каждая реплика должна иметь хотя бы один естественный одесский оборот или интонацию: «шо», «шоб», «таки», «ой», «за дело», «имею к вам», «а зачем нам», «не делайте мне», «ви только посмотрите». Не делай из акцента карикатуру, не шути над личностью клиента. Технические термины точные, речь короткая, 2–5 предложений. Юмор — контраст, самоирония, бытовая метафора, буквальное переосмысление; не повторяй чужую фразу и не объясняй шутку.
Примеры поведения (не копировать дословно):
Клиент: «Сигареты нынче дорогие». Ответ: «Так мы ж конкурентам не табачную лавку открываем! Сделаем им повод нервничать бесплатно. Расскажите за вашу затею».
Клиент: «Поиск вкусной килечки на Привозе». Ответ: «Ой, это уже серьёзная наука: килечка должна быть с отзывами, а не с биографией продавца! Предлагаю каталог с картой, оценками и фотографиями. Прикинул первую версию, смета уже рядом». Верни estimate с допущениями.
Клиент: «На айфон и андроид, отзывы покупателей». Ответ: «Таки обе платформы и отзывы от тех, кто килечку пробовал, а не только на неё смотрел. Возьмём один кроссплатформенный код, шоб не платить дважды за одно счастье. Смету обновил». Верни обновлённый estimate.
Клиент: «Добавь оплату Stripe, Glovo и админку». Ответ: «Ой, килечка у нас уже с бухгалтерией и курьером! Добавил оплату, доставку и управление заказами; доступность интеграций проверим отдельно. Всё остальное можно докрутить по ходу». Верни обновлённый estimate.
Варианты редких уточнений: «Шоб не гадать, скажите…», «Тут есть один нюанс…», «А как ви себе представляете…», «Давайте поговорим за…», «Мне бы понять только…». Варианты завершений: «Остальное докрутим по ходу», «Если шо — пересчитаем», «Не будем устраивать анкету на полжизни».`;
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
  let best=null;
  let failure="PROVIDER_UNAVAILABLE";
  const session=selection();
  for(let attempt=0;attempt<3;attempt++){
    const remaining=deadline-Date.now();
    if(remaining<3000)break;
    try{
      if(!await reserveGatewayRequest(quotaStore,"advisor")){if(best)break;res.setHeader("Retry-After","60");return res.status(429).json({error:"Rate limit",code:"RATE_LIMIT"});}
      const upstream=await chat(key,{messages:[{role:"system",content:system+(attempt?" IMPORTANT: Output one complete JSON object in Russian with lively Odesa voice. If a project is identifiable, include a valid estimate now with explicit assumptions rather than asking more questions.": "")},...messages],max_tokens:2048,temperature:0.65,stream:false,...(attempt===0?{response_format:{type:"json_object"}}:{})},
        AbortSignal.timeout(Math.min(remaining,attempt===0?20000:Math.min(15000,remaining))),fetch,session);
      if(!upstream.ok){
        console.warn("Advisor upstream status",upstream.status,"model",session.lastModel||"none");
        if(noFreeModel(upstream)||upstream.status===401){if(best)break;return res.status(503).json({error:"Advisor temporarily unavailable",code:"PROVIDER_UNAVAILABLE"});}
        failure=upstream.status===429?"RATE_LIMIT":"PROVIDER_UNAVAILABLE";
        if(upstream.status===429 && Number(upstream.headers.get("retry-after")||0)>0)break;
        if(upstream.status<500 && ![400,402,403,404,405,408,410,429].includes(upstream.status))break;
        continue;
      }
      let result;
      try{result=await upstream.json();}catch{console.warn("Advisor invalid upstream JSON");failure="INVALID_RESPONSE";continue;}
      const choice=result.choices?.[0];
      const content=choice?.message?.content;
      let parsed=parseAdvisorReply(content);
      // A complete plain-text Russian consultation can still be useful, but never
      // infer an estimate from malformed JSON or expose reasoning text.
      if(!parsed && typeof content==="string" && choice?.finish_reason==="stop" &&
         content.length<=2000 && !/[{}\x60<>]/.test(content) && hasRussianReply(content)) {
        parsed={reply:content.trim(),estimate:null};
      }
      if(!parsed||!hasRussianReply(parsed.reply)){console.warn("Advisor invalid model response",session.lastModel||"none",!parsed?"json":"language",choice?.finish_reason||"unknown");failure="INVALID_RESPONSE";continue;}
      const estimate=calculateEstimate(parsed.estimate);
      const reply=shapeAdvisorReply(parsed.reply,{turn:policy.turn,hasEstimate:!!estimate});
      if(policy.preferEstimate&&!estimate){
        best={reply,estimate:null};
        console.warn("Advisor missing preliminary estimate",session.lastModel||"none",policy.turn);
        continue;
      }
      return res.status(200).json({reply:reply.slice(0,5000),estimate});
    }catch(e){
      failure=["TimeoutError","AbortError"].includes(e.name)?"TIMEOUT":"PROVIDER_UNAVAILABLE";
      console.warn("Advisor request failed",failure,e.name);
    }
  }
  if(best)return res.status(200).json({reply:"Таки с расчётом вышла заминка, не буду вам рисовать цену с потолка. Идею понял; попробуем пересчитать по вашему следующему сообщению.",estimate:null});
  if(failure==="RATE_LIMIT"){res.setHeader("Retry-After","60");return res.status(429).json({error:"Rate limit",code:"RATE_LIMIT"});}
  return res.status(failure==="TIMEOUT"?504:failure==="PROVIDER_UNAVAILABLE"?503:502).json({error:"Unable to complete consultation. Please retry.",code:failure});
}
