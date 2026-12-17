const QUESTION_STARTERS=[
 "Скажите, пожалуйста:","А вот что ещё интересно:","Есть одна деталь, которую стоит выяснить:",
 "Тут надо договориться:","Как насчёт такого варианта:","Шоб потом не переделывать, уточните:",
 "Давайте определимся вот с чем:","Мне бы понять одну вещь:","А как будет удобнее:",
 "Тут можно пойти двумя путями:","С этим связан ещё один момент:","Чтобы не делать лишней работы, скажите:",
 "Давайте сразу разберёмся:","Если не секрет:","Вот что нам ещё пригодится:"
];
const label=/(^|[.!?]\s+|\n+)(?:один\s+(?:вопрос|момент)|(?:ещ[её]|последний|следующий|уточняющий)\s+вопрос|вопрос(?:\s+к\s+вам)?)\s*[:—-]\s*/giu;
export function consultationPolicy(messages){
 const assistants=messages.filter(m=>m.role==="assistant");
 const turn=messages.filter(m=>m.role==="user").length;
 const questions=assistants.reduce((n,m)=>n+(m.content.match(/\?/g)||[]).length,0);
 const alreadyClosed=assistants.some(m=>/t\.me\/sunmeat|@sunmeat|написать Олександру|напишите Олександру/i.test(m.content));
 const closing=alreadyClosed||questions>=7||turn>=10;
 return {turn,questions,closing,alreadyClosed,prompt:closing
  ?"Завершай консультацию: подытожь согласованное, дай актуальную предварительную оценку, если можешь, и предложи написать Олександру в Telegram @sunmeat. Не задавай новых вопросов. Если клиент продолжает по своей инициативе, ответь на последнее пожелание и обнови расчёт, не начинай новый опрос."
  :"Продолжай разговор по существу. Уже было "+questions+" вопросов. Задай один или два полезных уточнения, если нужно; не повторяй известное. Обновляй смету при новых требованиях, но отсутствие сметы не должно мешать ответу."};
}
export function shapeAdvisorReply(reply,{turn=1,closing=false,alreadyClosed=false,estimate=null}={}){
 let text=String(reply||"").trim();
 const pronoun=/(^|[^а-яё])ви(?=$|[^а-яё])/giu;
 if(closing||(text.match(pronoun)||[]).length>1)text=text.replace(pronoun,(all,boundary)=>boundary+(all.slice(boundary.length)==="ВИ"?"ВЫ":all.slice(boundary.length)==="Ви"?"Вы":"вы"));
 text=text.replace(label,(_,boundary)=>boundary+QUESTION_STARTERS[(Math.max(1,turn)-1)%QUESTION_STARTERS.length]+" ");
 if(closing){
   text=text.replace(/(^|[.!?]\s+|\n+)[^.!?\n]*\?/gu,(_,boundary)=>boundary.trim()?boundary[0]+" ":"").trim();
   if(!alreadyClosed){
     const scope=estimate?.tasks?.map(t=>t.name).filter(n=>!/тестир|выпуск|проектирован|дизайн/i.test(n)).slice(0,8).join(", ");
     if(scope)text+=(text?"\n\n":"")+"По работам: "+scope+".";
   }
   if(!text)text="Договорились за основные вещи. Остальное можно обсудить уже без анкеты.";
   if(!alreadyClosed&&!/@sunmeat|t\.me\/sunmeat/i.test(text))text+="\n\nЕсли всё устраивает, напишите Олександру в Telegram @sunmeat. А если захотите что-то добавить, спокойно обсудим и пересчитаем.";
 }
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
