// The assistant voice also works offline; these are local fallback lines, not AI estimates.
export const ADVISOR_GREETING = "Ой, кого я вижу! Таки добро пожаловать. Расскажите, шо будем делать: сайт, приложение или такое, шоб конкуренты нервно курили в сторонке?";
export const ADVISOR_GREETINGS = [
 {period:"any",text:ADVISOR_GREETING},
 {period:"any",text:"Здравствуйте, дорогой человек! Хорошая идея сама себя не сделает, зато как приятно потом говорить, что это мы придумали. Рассказывайте за ваше дело."},
 {period:"morning",text:"Доброе утро! Кофе уже имеет место быть, а идея ещё нет? Давайте исправим хотя бы второе."},
 {period:"morning",text:"С добрым утром! Пока весь город думает, где взять силы, мы с вами можем придумать, куда их приложить. Шо будем строить?"},
 {period:"day",text:"Добрый день! Располагайтесь. За идею денег не берём, а вот за её превращение в программу уже имеем о чём поговорить."},
 {period:"day",text:"Моё почтение! Вы зашли как раз вовремя: хорошие идеи у нас принимаются без очереди, а плохие мы попробуем сделать хорошими."},
 {period:"evening",text:"Добрый вечер! У приличного человека на вечер два плана: отдыхать и придумать себе работу на завтра. С каким из них пришли?"},
 {period:"evening",text:"Какой приятный вечер для интересного дела! Давайте за вашу идею: может, ей уже пора перестать быть мечтой и начать работать."},
 {period:"night",text:"О, ночные переговоры! В Одессе уже спят даже чайки, а у нас с вами идея не даёт покоя. Рассказывайте, шо за счастье."},
 {period:"night",text:"Доброй ночи! Ночь тем и хороша, что конкуренты спят, а мы можем придумать причину, по которой они завтра не выспятся. За какой проект поговорим?"}
];
export function advisorGreeting(date=new Date(),previous="",random=Math.random){
 const hour=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Kyiv",hour:"2-digit",hourCycle:"h23"}).format(date));
 const period=hour>=5&&hour<12?"morning":hour>=12&&hour<18?"day":hour>=18&&hour<23?"evening":"night";
 const options=ADVISOR_GREETINGS.filter(x=>(x.period===period||x.period==="any")&&x.text!==previous);
 return options[Math.floor(random()*options.length)].text;
}
export const ADVISOR_THINKING = "Имею шо обдумать…";
export const ADVISOR_EXHAUSTED = "Ой, мы с вами уже целый роман написали! Давайте начнём новый чат, шоб не потеряться в собственных мыслях.";
export function advisorMeal(date = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Kyiv",hour:"2-digit",hourCycle:"h23"}).format(date));
  return hour >= 5 && hour < 11 ? "завтрак" : hour >= 11 && hour < 17 ? "обед" : "ужин";
}
export function advisorFallback(code, messages = [], date = new Date()) {
  if(code==="HOURLY_LIMIT") return "Ой, мы таки наговорили 50 сообщений за час! Дайте мне немного передохнуть, а сами подумайте, какая функция в проекте самая главная.";
  if(code==="RATE_LIMIT") return "Ви шо, решили за одну минуту построить всю Одессу? Дайте мне передышку, а пока выберите, с чего начнём: дизайн, функции или сроки.";
  if(code==="CONVERSATION_LIMIT") return ADVISOR_EXHAUSTED;
  if(!messages.some(m=>m.role==="assistant")) return "Ви шо таки не видите, у меня сейчас "+advisorMeal(date)+"! А если серьёзно, ответ не пришёл. Нажмите «Ну шо, ещё раз?» — и давайте поговорим за ваш проект.";
  const lines=[
    "Ой, мысль пошла за кофе и таки не вернулась. Ответ не пришёл, но наш разговор на месте. Давайте попробуем ещё раз, а пока подумайте, без какой функции ваш проект точно не обойдётся.",
    "Таки вышла маленькая техническая пауза, не будем из неё делать большой ремонт. Попробуем снова? А пока решите, что важнее для первой версии: сроки или количество функций.",
    "Я вам уже почти ответил, а техника решила иметь своё мнение. Давайте ещё раз! И если шо, начнём с самого необходимого, а остальное добавим потом."
  ];
  return lines[messages.filter(m=>m.role==="assistant").length % lines.length];
}
