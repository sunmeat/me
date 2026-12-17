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
const CONTINUATIONS = [
 "Если захочется чего-то ещё — добавим и пересчитаем, без анкеты на полжизни.",
 "Детали можно докинуть по ходу дела, мы же не на экзамене.",
 "Если шо поменяется, поправим смету, а не будем начинать всю историю сначала.",
 "Остальное уточним, когда вам будет удобно.",
 "Начать можно с этого, а дальше уже посмотрим за ваши пожелания."
];
const marker = /\b(?:одесс[а-яё]*|привоз[а-яё]*)\b|(?:^|[^а-яё])(?:таки|шо|шоб|ой|ви|имею|за дело)(?:$|[^а-яё])/iu;
const questionLabel = /(?:^|[.!?]\s+|\n+)\s*(?:один\s+(?:вопрос|момент)|(?:ещ[её]|последний|следующий)\s+вопрос|уточняющий\s+вопрос|вопрос(?:\s+к\s+вам)?)\s*[:—-]\s*/giu;
export function consultationPolicy(messages) {
 const users=messages.filter(m=>m.role==="user");
 const turn=users.length;
 const text=users.map(m=>m.content).join(" ");
 // This is a retry hint, not an intent classifier. The model still reads all languages.
 const concrete=/(?:проект|приложен|мобильн|магазин|вебсайт|сайт|бот|платформ|каталог|айфон|андроид|разработ|интеграц|доставк|оплат|админк|застосун|розроб|додаток|вебсайт|project|app(?:lication)?|website|store|platform|ios|android|stripe|glovo|アプリ|サイト|应用|网站|aplicativo|sitio web)/iu.test(text);
 return {turn, preferEstimate:turn>=2&&concrete, prompt:turn===1
   ? "This is the first visitor message. If a project is identifiable, give a preliminary estimate now with sensible assumptions. If it is only a greeting or banter, respond to the joke naturally and invite a project idea. Ask at most one useful question only if it genuinely helps."
   : "This is visitor message "+turn+". Do not conduct an interview. If any project idea is identifiable, return a non-null preliminary estimate now; assume reasonable defaults, explicitly list them, and revise as new facts arrive. Do not ask for details merely to postpone an estimate. If there is genuinely no project, estimate may be null. Respond to the latest message, do not repeat the entire scope. Prefer a useful statement or an optional invitation, not a question. Only ask a question when a critical ambiguity cannot reasonably be assumed. Never begin a sentence with 'Один вопрос:'."};
}
function pick(items,turn){return items[(Math.max(1,turn)-1)%items.length]}
export function shapeAdvisorReply(reply,{turn=1,hasEstimate=false}={}){
 let text=String(reply||"").trim();
 // For a priced proposal, discard the stock follow-up question and everything
 // after it; the customer can voluntarily add details in the next turn.
 if(hasEstimate){
   const suffix=/(?:^|[.!?]\s+|\n+)\s*(?:один\s+(?:вопрос|момент)|(?:ещ[её]|последний|следующий)\s+вопрос|уточняющий\s+вопрос|вопрос(?:\s+к\s+вам)?)\s*[:—-]/iu.exec(text);
   if(suffix&&suffix.index>0){const boundary=/^[.!?]/.test(suffix[0])?1:0;text=text.slice(0,suffix.index+boundary).trim();}
   else if(suffix&&suffix.index===0)text="";
   // A trailing ordinary question is also optional once an estimate exists.
   // Keep earlier explanatory sentences, including rhetorical questions.
   if(text.endsWith("?")){
     const prior=text.slice(0,-1).match(/[.!?](?=\s|$)/g);
     if(prior?.length){const last=Math.max(text.lastIndexOf(". ",text.length-2),text.lastIndexOf("! ",text.length-2),text.lastIndexOf("? ",text.length-2));if(last>=0)text=text.slice(0,last+1).trim();}
     else text="";
   }
   if(!text)text="Таки предварительный расчёт уже на карточке рядом.";
   text+=" "+pick(CONTINUATIONS,turn);
 }else{
   text=text.replace(questionLabel,(match)=>{const boundary=/^[.!?]/.test(match)?match[0]+" ":"";return boundary+pick(QUESTION_STARTERS,turn)+" ";});
 }
 // Do not silently ship generic corporate Russian; add a varied Odesa bridge
 // when a free model ignored the style. The original technical content stays.
 if(!marker.test(text))text=pick(VOICE,turn)+" "+text;
 return text.trim();
}
