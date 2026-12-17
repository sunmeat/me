import test from "node:test";
import assert from "node:assert/strict";
import { PROMPT, hasRussianReply } from "../api/project-advisor.js";

test("advisor language and Odesa voice are independent of visitor locale", () => {
  assert.match(PROMPT, /Always reply in Russian, regardless of the website locale/);
  assert.match(PROMPT, /ODESA VOICE PROFILE/);
  assert.match(PROMPT, /Never translate the JSON keys/);
  assert.doesNotMatch(PROMPT, /Reply in the user's language/);
});
test("advisor accepts Russian replies with technical terms and rejects clearly foreign replies", () => {
  assert.equal(hasRussianReply("Таки хороший вопрос. Вам нужен React или обычный HTML?"), true);
  assert.equal(hasRussianReply("Сделаем MVP на Next.js с PostgreSQL."), true);
  assert.equal(hasRussianReply("Could you tell me more about your project?"), false);
  assert.equal(hasRussianReply("どのようなサイトが必要ですか？"), false);
  assert.equal(hasRussianReply(""), false);
});

import { ADVISOR_GREETING, advisorMeal, advisorFallback } from "../src/advisor/odesa-copy.js";
test("local Odesa greeting and time-based outage messages work without a model",()=>{
 assert.match(ADVISOR_GREETING,/шо будем делать/);
 for(const [hour,meal] of [[6,"завтрак"],[12,"обед"],[18,"ужин"]]){
   const date=new Date("2026-12-17T"+String(hour-2).padStart(2,"0")+":00:00Z");
   assert.equal(advisorMeal(date),meal);
   assert.match(advisorFallback("PROVIDER_UNAVAILABLE",[{role:"user"}],date),new RegExp(meal));
 }
 assert.doesNotMatch(advisorFallback("TIMEOUT",[{role:"assistant"}]),/у меня сейчас/);
 assert.match(advisorFallback("HOURLY_LIMIT"),/50 сообщений/);
 assert.equal(hasRussianReply("Конечно!"),true);
});

import { consultationPolicy, shapeAdvisorReply, recoverAdvisorReply } from "../src/advisor/dialogue.js";
test("questions survive with or without an estimate and repeated labels vary",()=>{
 const messages=[{role:"user",content:"ой вей"},{role:"assistant",content:"Расскажите за дело"},{role:"user",content:"Приложение под Android 16"}];
 assert.match(consultationPolicy(messages).prompt,/estimate may be null/);
 const a=shapeAdvisorReply("Один вопрос: нужна ли доставка?",{turn:1,hasEstimate:false});
 const b=shapeAdvisorReply("Один вопрос: нужна ли доставка?",{turn:2,hasEstimate:true});
 assert.notEqual(a,b);
 assert.doesNotMatch(a,/Один вопрос/);
 assert.match(b,/нужна ли доставка\?/);
 assert.match(shapeAdvisorReply("Добавил отзывы. Нужна ли админка?",{turn:3,hasEstimate:true}),/Нужна ли админка\?/);
});
test("recover useful reply even if optional estimate is omitted or truncated",()=>{
 assert.deepEqual(recoverAdvisorReply('{"reply":"Ой, шо будем делать?"}'),{reply:"Ой, шо будем делать?",estimate:null});
 assert.deepEqual(recoverAdvisorReply('{"reply":"Таки начнём с Android. Нужны отзывы?","estimate":{'),{reply:"Таки начнём с Android. Нужны отзывы?",estimate:null});
 assert.equal(recoverAdvisorReply('{"reply":"unfinished'),null);
});
