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
 assert.match(consultationPolicy(messages).prompt,/отсутствие сметы не должно мешать/);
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

import { provisionalEstimate } from "../src/advisor/scope-estimate.js";
import { calculateEstimate } from "../src/advisor/pricing.js";
test("scope changes recalculate server hours, weeks and cost without a model estimate",()=>{
 const m=[{role:"user",content:'Приложение Android 16 «Лучшая килечка»'}];
 const first=calculateEstimate(provisionalEstimate(m));
 const more=[...m,{role:"assistant",content:"Нужны отзывы?"},{role:"user",content:"да"},{role:"assistant",content:"Что ещё?"},{role:"user",content:"Stripe, доставка Glovo, админка, iOS"}];
 const next=calculateEstimate(provisionalEstimate(more));
 assert.ok(next.cost[0]>first.cost[0]);
 assert.ok(next.hours[0]>first.hours[0]);
 assert.ok(next.weeks[0]>first.weeks[0]);
 for(const feature of ["Отзывы","Платежи","Доставка","Панель управления"])assert.ok(next.tasks.some(t=>t.name.includes(feature)));
 assert.equal(provisionalEstimate([{role:"user",content:"Привет"}]),null);
});
test("handoff after seven questions; no artificial dialect prefix",()=>{
 const messages=Array.from({length:7},()=>[{role:"user",content:"Да"},{role:"assistant",content:"Нужна эта функция?"}]).flat().concat({role:"user",content:"Да"});
 const p=consultationPolicy(messages);
 assert.equal(p.closing,true);
 const answer=shapeAdvisorReply("Ви всё решили. Нужны ещё роли?",p);
 assert.doesNotMatch(answer,/Ви|Нужны ещё роли|\?/u);
 assert.match(answer,/@sunmeat/);
 assert.equal(shapeAdvisorReply("Сделаем аккуратно."),"Сделаем аккуратно.");
});

import { ADVISOR_GREETINGS, advisorGreeting } from "../src/advisor/odesa-copy.js";
test("greetings rotate by Kyiv time without repeating",()=>{
 assert.equal(ADVISOR_GREETINGS.length,10);
 const date=new Date("2026-12-17T06:00:00Z");
 const first=advisorGreeting(date,"",()=>.6);
 assert.notEqual(advisorGreeting(date,first,()=>.6),first);
 for(const period of ["morning","day","evening","night"])assert.equal(ADVISOR_GREETINGS.filter(x=>x.period===period).length,2);
});
test("voice navigation and music imply separate priced tasks",()=>{
 const m=[{role:"user",content:"привет, мине надо одесское приложение про одессу, под андроид"}];
 const first=calculateEstimate(provisionalEstimate(m));
 const next=calculateEstimate(provisionalEstimate([...m,{role:"assistant",content:"Расскажите за функции"},{role:"user",content:"чтоб играла музычка одесская, и захотелось на привоз, ты ему говоришь а оно тебе маршрут показывает"}]));
 for(const feature of ["Распознавание речи","Понимание голосовых команд","Построение маршрутов","Музыкальный плеер"])assert.ok(next.tasks.some(t=>t.name.includes(feature)),feature);
 assert.ok(next.cost[0]>first.cost[0]);
 assert.ok(next.weeks[0]>first.weeks[0]);
});
test("occasional dialect pronoun is allowed, repeated is normalized",()=>{
 assert.equal(shapeAdvisorReply("Ви таки придумали!"),"Ви таки придумали!");
 assert.doesNotMatch(shapeAdvisorReply("Ви решили. Ви добавили."),/Ви/);
});
