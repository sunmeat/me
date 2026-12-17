// The site advisor should not turn a consultation into an interrogation.
const QUESTION_STARTERS = [
 "Таки уточните одну вещь:",
 "А теперь имею к вам маленькую просьбу:",
 "Скажите мне за",
 "Давайте разберёмся вот с чем:",
 "Тут есть один нюанс:",
 "Шоб не гадать на кофейной гуще, скажите:",
 "А как вы себе представляете",
 "Мне бы только понять",
 "Тут надо договориться за",
 "Давайте сразу определимся:",
 "Есть смысл выяснить",
 "Шоб потом не переделывать, уточните:",
 "Я бы для начала разобрался с тем,",
 "Вот что нам ещё пригодится:",
 "Если знаете, расскажите за"
];
const VOICE = [
 "Таки давайте по делу.",
 "Ой, тут есть за шо поговорить.",
 "Вот это уже разговор!",
 "Давайте без лишнего шума и пыли.",
 "Шоб не строить лишнего, предлагаю вот что.",
 "Смотрите, какая получается история.",
 "Не будем делать из маленькой задачи большой ремонт.",
 "Таки можно сделать с умом.",
 "Давайте устроим делу порядок, а не наоборот.",
 "Вот шо я вам предложу.",
 "Тут главное — не перепутать аппетит с объёмом работ.",
 "Давайте сэкономим себе лишние приключения.",
 "Имеем дело не с чудом, а с нормальной разработкой.",
 "Ой, тут надо сделать красиво, а не дорого ради дорогого.",
 "Таки есть разумный вариант."
];
const marker = /(?:^|[^а-яё])(?:таки|шо|шоб|ой|ви|имею|за дело)(?:$|[^а-яё])/iu;
const questionLabel = /(?:^|[.!?]\s+|\n+)\s*(?:один\s+(?:вопрос|момент)|(?:ещ[её]|последний|следующий)\s+вопрос|уточняющий\s+вопрос|вопрос(?:\s+к\s+вам)?)\s*[:—-]\s*/giu;
export function consultationPolicy(messages) {
 const turn=messages.filter(m=>m.role==="user").length;
 return {turn, prompt:"Visitor message "+turn+". Continue the actual conversation. Clarify useful requirements, propose concrete options, and vary the Odesa phrasing. Questions are welcome. An estimate may be null; never sacrifice a helpful reply just to produce an estimate."};
}
function pick(items,turn){return items[(Math.max(1,turn)-1)%items.length]}
export function shapeAdvisorReply(reply,{turn=1}={}){
 let text=String(reply||"").trim();
 text=text.replace(questionLabel,(match)=>{
  const boundary=/^[.!?]/.test(match)?match[0]+" ":"";
  return boundary+pick(QUESTION_STARTERS,turn)+" ";
 });
 if(!marker.test(text))text=pick(VOICE,turn)+" "+text;
 return text.trim();
}
// Recover a complete reply string when only the optional estimate is missing or
// truncated. Never derive a price or an estimate from a broken JSON document.
export function recoverAdvisorReply(content){
 if(typeof content!=="string"||content.length>100000)return null;
 const clean=content.replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi,"").trim();
 const match=clean.match(/^\s*(?:\x60{3}(?:json)?\s*)?\{\s*"reply"\s*:\s*("(?:[^"\\\x00-\x1f]|\\.)*")/i);
 if(!match)return null;
 try{
  const reply=JSON.parse(match[1]);
  return typeof reply==="string"&&reply.trim()?{reply,estimate:null}:null;
 }catch{return null;}
}
