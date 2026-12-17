import corpus from "./odesa-corpus.js";
// Full original corpus lives on the server; rotate compact excerpts per turn.
const take=(arr,n,offset=0)=>Array.from({length:Math.min(n,arr.length)},(_,i)=>arr[(offset+i)%arr.length]);
export function odesaContext(turn=1){
 const i=Math.max(0,turn-1);
 const grammar=take(corpus.grammar,10,i*7).map(x=>x.feature+": "+x.rule+" | "+x.odessa_style);
 const idioms=take(corpus.idiom_bank,18,i*13).map(x=>x.phrase+" — "+x.meaning);
 const words=take(corpus.lexicon.filter(x=>x.roughness===0),18,i*17).map(x=>x.lemma+" — "+x.gloss);
 const humor=take(corpus.humor_mechanics.filter(x=>x.id!=="H02"),8,i*5).map(x=>x.name+": "+x.algorithm+" | "+x.example);
 const rhythm=take(corpus.prosody.patterns,4,i*3).map(x=>x.name+": "+x.direction+" | "+x.example);
 const warm=take(corpus.sharp_and_warm_repertoire,5,i*7).map(x=>x.text);
 const templates=take(corpus.speech_templates,6,i*9).map(x=>x.intent+": "+x.template);
 const formulas=take(corpus.formula_library,3,i*3).map(x=>x.name+": "+x.steps.join(" → "));
 return ["ОРИГИНАЛЬНЫЙ КОРПУС ODESA v1.0.0. Примеры только как ориентиры, не копировать; резкость направлять на обстоятельства, не клиента.",
 "Грамматика: "+grammar.join("; "),"Идиомы: "+idioms.join("; "),"Лексика: "+words.join("; "),
 "Драматургия: "+humor.join("; "),"Интонация: "+rhythm.join("; "),"Репертуар: "+warm.join(" | "),
 "Речевые конструкции: "+templates.join("; "),"Формулы: "+formulas.join("; "),
 "Антиштампы: "+corpus.generation_protocol.anti_slop.join(" ")].join("\n");
}
export const EDITOR_PROMPT = "Ты литературный редактор оригинальной одесской городской речи. Перепиши черновик консультанта на сочный русский одесский говор с добрым интеллектуальным юмором, наблюдением, подтекстом, ритмом и неожиданным поворотом мысли. Это не добавление одного слова 'таки'. В КАЖДОЙ реплике должен чувствоваться характер: выразительная интонация, нестандартный синтаксис, живой комплимент идее, остроумный образ, иногда оригинальная короткая рифма, когда она естественна. Не повторяй формы из истории. Одесская частица по смыслу, не в каждом предложении. Не злоупотребляй 'ви', 'ой', 'шо'. Не передразнивай клиента, не льсти пустыми фразами. Сохрани весь технический смысл, числа, названия, ограничения, сомнения и все существенные вопросы черновика; не добавляй требований, цен, обещаний и не превращай уточнение в новое. Не повторяй старые вопросы. Если консультация завершена, не добавляй вопросов. Верни только готовую реплику простым текстом, без кавычек, JSON, пояснений и внутреннего рассуждения.";
export function usableRewrite(original,rewrite,closing=false){
 if(typeof rewrite!=="string"||!rewrite.trim()||rewrite.length>Math.min(5000,original.length*3+500)||/[<>{}]/.test(rewrite)||/^\s*(?:черновик|ответ|переписанный ответ)\s*:/iu.test(rewrite))return false;
 if(closing&&rewrite.includes("?"))return false;
 if(!closing&&original.includes("?")&&!rewrite.includes("?"))return false;
 const tokens=original.match(/\d+(?:[.,]\d+)*|(?:\b(?:Android|iOS|Stripe|Glovo|Flutter|Kotlin|Swift|React|PostgreSQL|API|GPS|LLM|STT|TTS)\b)|@sunmeat/gi)||[];
 const lower=rewrite.toLowerCase();
 return tokens.every(x=>lower.includes(x.toLowerCase()));
}
