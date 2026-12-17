// Provisional hours for common project scopes; no external services or monetary input.
const features=[
 ["catalog",/каталог|карточк|товар|catalog|product listing|商品|カタログ/iu,"Каталог и карточки",28],
 ["reviews",/отзыв|рейтинг|оценк|reviews?|ratings?|відгук|レビュー|评价/iu,"Отзывы, оценки и модерация",28],
 ["search",/поиск|фильтр|search|filter|пошук|検索|搜索/iu,"Поиск и фильтры",16],
 ["auth",/регистрац|авторизац|аккаунт|личн[а-яё]* кабинет|логин|auth|login|sign.?up|account|реєстрац/iu,"Аккаунты и авторизация",20],
 ["maps",/геолокац|карт[ауые]|maps?|location|地図/iu,"Карта и геолокация",20],
 ["photos",/фото|изображен|photos?|images?|зображен|写真/iu,"Загрузка и хранение фотографий",12],
 ["orders",/заказ|корзин|orders?|cart|checkout|замовлен/iu,"Корзина и оформление заказов",32],
 ["payment",/оплат|плат[её]ж|stripe|paypal|payments?|checkout|платіж|決済/iu,"Платежи и обработка статусов",28],
 ["delivery",/доставк|курьер|glovo|delivery|shipping|配送/iu,"Доставка и статусы отправлений",32],
 ["admin",/админ|панел[ьи].{0,15}управлен|admin|dashboard|адмін|管理画面/iu,"Панель управления",36],
 ["notify",/уведомлен|пуш|push notifications?|сповіщен|通知/iu,"Уведомления",16],
 ["ai",/искусственн[а-яё]* интеллект|ии[- ]|чат[- ]бот|chatbot|artificial intelligence|ai integration|штучн[а-яё]* інтелект/iu,"Интеграция ИИ",32],
 ["voice",/голосов[а-яё]*|голосом|распозна[а-яё]* реч[ьи]|распозна[а-яё]* голос|speech.to.text|voice commands?|voice input|голосов[а-яё]* команд|(?:ты|вы|я|пользователь)\s+(?:ему|ей|приложению)\s+говор[а-яё]*/iu,"Распознавание речи и голосовой ввод (STT)",28],
 ["intent",/понимани[а-яё]* намерен|понима[а-яё]* команд|голосов[а-яё]* управлен|голосов[а-яё]* команд|natural language commands?|intent recognition/iu,"Понимание голосовых команд и поиск места (ИИ/NLU)",28],
 ["routing",/маршрут|навигац|routing|directions|navigation|маршрут|経路/iu,"Построение маршрутов и навигация",36],
 ["music",/музык[а-яё]*|музыч[а-яё]*|плейлист|плеер|(?:^|\s)трек[а-яё]*|music|playlist|audio playback/iu,"Музыкальный плеер и плейлисты",24]
];
const platforms=[
 ["android",/android|андроид|андроїд|アンドロイド/iu],
 ["ios",/\bios\b|iphone|айфон|айпад|ipad/iu],
 ["mobile",/мобильн[а-яё]* приложен|мобільн[а-яё]* застосун|mobile app|app for phones|アプリ/iu],
 ["web",/сайт|веб[- ]?приложен|website|web app|вебсайт|sitio web|网站/iu],
 ["bot",/телеграм[- ]?бот|telegram bot|discord bot|бот для telegram/iu]
];
const yes=/^(?:да|ага|конечно|yes|sure|так|звісно)(?:$|[\s,.!])|^(?:вс[её]|ус[её])(?:\s*(?:надо|нужно|давай|хочу))?[.! ]*$/iu;
const negative=/(?:^|[\s,;])(?:не надо|не нужен|не нужна|не нужны|без|убери|отмен[аи]ть|отменяем|исключи|не хочу|не потрібно|no|without)(?:$|[\s,;:])/iu;
const lastQuestion=s=>String(s).match(/[^.!?\n]*\?/g)?.at(-1)||"";
export function scopeFromMessages(messages){
 const selected=new Set(),kinds=new Set();let prev="",title="";
 for(const m of messages){
  if(m.role==="assistant"){prev=m.content;continue;}
  if(m.role!=="user")continue;
  const content=m.content.trim(),quoted=content.match(/["«“]([^"»”\n]{3,120})["»”]/u);
  if(quoted&&!title)title=quoted[1];
  const clauses=content.split(/[;,\n.!?]+/);
  if(yes.test(content)){
   const question=lastQuestion(prev);
   // Don't interpret a yes to an either/or question as choosing both options.
   if(!/(?:^|\s)(?:или|or|або)(?:\s|$)/iu.test(question))clauses.push(question);
  }
  for(const clause of clauses){
   if(!clause.trim())continue;
   const no=negative.test(clause);
   for(const [id,pattern] of platforms)if(pattern.test(clause))no?kinds.delete(id):kinds.add(id);
   for(const [id,pattern] of features)if(pattern.test(clause))no?selected.delete(id):selected.add(id);
  }
  if(kinds.has("ios")||kinds.has("android"))kinds.delete("mobile");
  prev="";
 }
 if(selected.has("voice")&&selected.has("routing"))selected.add("intent");
 return {title,platforms:[...kinds],features:[...selected]};
}
export function provisionalEstimate(messages){
 const s=scopeFromMessages(messages),p=s.platforms,f=new Set(s.features);
 const mobile=p.some(x=>["android","ios","mobile"].includes(x));
 if(!mobile&&!p.includes("web")&&!p.includes("bot"))return null;
 const tasks=[{name:"Уточнение требований и проектирование",hours:12},{name:"Дизайн и основные пользовательские сценарии",hours:mobile?24:16}],stack=[];
 if(mobile){const both=p.includes("ios")&&p.includes("android");tasks.push({name:both?"Мобильная основа iOS и Android":"Мобильная основа приложения",hours:both?56:40});stack.push(both?"Flutter":p.includes("ios")?"Swift":"Kotlin");}
 if(p.includes("web")){tasks.push({name:"Веб-интерфейс и адаптивная вёрстка",hours:32});stack.push("React");}
 if(p.includes("bot")){tasks.push({name:"Сценарии и команды бота",hours:24});stack.push("Node.js");}
 if(f.size){tasks.push({name:"Серверная логика и модель данных",hours:24});stack.push("PostgreSQL");}
 for(const [id,,name,hours] of features)if(f.has(id))tasks.push({name,hours});
 const core=tasks.reduce((n,t)=>n+t.hours,0);
 if(tasks.length>13){const rest=tasks.splice(12);tasks.push({name:rest.map(x=>x.name).join("; ").slice(0,140),hours:rest.reduce((n,t)=>n+t.hours,0)});}
 tasks.push({name:"Тестирование и исправления",hours:Math.max(12,Math.ceil(core*.18))},{name:"Подготовка к выпуску",hours:8});
 const assumptions=["Базовая предварительная оценка распознанных требований, не окончательное ТЗ; сложность и неизвестные функции требуют отдельной оценки.","Один разработчик, без стоимости сторонних сервисов и комиссий."];
 if(p.includes("mobile"))assumptions.push("Пока оценена одна мобильная платформа; выбор уточняется.");
 if(f.has("voice"))assumptions.push("Распознавание речи: Android SpeechRecognizer или облачный STT; доступность языков, офлайн-режим и стоимость API уточняются.");
 if(f.has("intent"))assumptions.push("Понимание команд: NLU/LLM или ограниченный набор намерений, в зависимости от сложности.");
 if(f.has("routing"))assumptions.push("Маршрутизация: картографический API, тарифы и покрытие проверяются отдельно.");
 if(f.has("music"))assumptions.push("Музыка: права на аудиозаписи и источники воспроизведения согласуются отдельно.");
 if(f.has("payment")||f.has("delivery"))assumptions.push("Доступ к API, условия подключения и договоры с платёжными/логистическими сервисами проверяются отдельно.");
 return {title:s.title||(mobile?"Мобильное приложение":p.includes("web")?"Веб-проект":"Бот"),tasks,stack:[...new Set(stack)],assumptions,express:false};
}
