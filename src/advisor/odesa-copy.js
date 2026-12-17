// The assistant voice also works offline; these are local fallback lines, not AI estimates.
export const ADVISOR_GREETING = "Ой, кого я вижу! Таки добро пожаловать. Расскажите, шо будем делать: сайт, приложение или такое, шоб конкуренты нервно курили в сторонке?";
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
