import {deskText, DESK_LANGUAGES} from "./desk-locales.js";
const $ = (s) => document.querySelector(s),
  main = $("#desk-main"),
  nav = $("#desk-nav");
let auth, authSdk,
  state,
  page = 0;
let language = new URLSearchParams(location.search).get("lang") || "uk";
if(!DESK_LANGUAGES.includes(language)) language="uk";
const t = (s) => deskText(s.split("|")[0],language);
const localeForFormatting=()=>["hv","qya"].includes(language)?"en":language;
function node(parent, tag, label = "", cls = "") {
  const e = document.createElement(tag);
  e.textContent = label;
  if (["button","label","h1","h2","p","small","b","span","a","div"].includes(tag) && (deskText(label,language)!==label || deskText(label,"en")!==label || deskText(label,"uk")!==label)) {
    e.dataset.deskLabel = label;
    e.textContent = t(label);
  }
  e.className = cls;
  parent.append(e);
  return e;
}
const rawNode=(parent,tag,value)=>{const e=document.createElement(tag);e.textContent=value??"";parent.append(e);return e;};
const box = (parent = main) => node(parent, "section");
function button(parent, name, fn, cls = "") {
  const b = node(parent, "button", name, cls);
  b.onclick = async () => {
    b.disabled = true;
    try {
      await fn();
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
function field(parent, name, value = "", type = "text", options = []) {
  const l = node(parent, "label", name);
  const el = node(l, options.length ? "select" : type === "area" ? "textarea" : "input");
  if (type === "number") el.step = "any";
  if (options.length) for (const opt of options) el.add(new Option(state?.categories?.[opt] || opt, opt));
  else if (type !== "area") el.type = type;
  if (type === "checkbox") el.checked = value;
  else el.value = value ?? "";
  return el;
}
const msg = (s) => { $("#status").dataset.deskLabel = s; $("#status").textContent = t(s); };
async function api(action, data = {}) {
  msg("Зачекайте…");
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw Error("Sign in required");
    const r = await fetch("/api/ai-news", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...data }),
    });
    if (r.status === 401) { await authSdk.signOut(auth); throw Error("Unauthorized"); }
    if (!r.ok) throw Error();
    const value = await r.json();
    msg("");
    return value;
  } catch {
    msg("Перевірте доступ, поля або стан черги");
    throw Error("Request unavailable");
  }
}
async function refresh() {
  state = await api("overview");
  render();
}
const names = [
  "Огляд",
  "Редакція",
  "Черга",
  "Написати статтю",
  "Рекомендації",
  "Мої правила",
  "Джерела",
  "Архів випусків",
  "Виправлення",
  "Бюджет",
  "Аналітика",
  "Стан системи",
  "Сховище",
  "Налаштування",
];
function login() {
  main.replaceChildren();
  nav.replaceChildren();
  $("#desk-layout").classList.add("is-login");
  const b = node(main, "section", "", "desk-login");
  node(b,"div","ALEX NEWS","desk-wordmark");
  node(b,"h1","Редакція нового покоління");
  node(b,"p","Керуйте новинами, дайджестами та редакційною політикою в одному просторі. Вхід доступний лише авторизованому редактору.");
  const signIn = button(b, "Увійти через Google", async () => {
    msg("");
    try {
      const provider = new authSdk.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await authSdk.signInWithPopup(auth, provider);
    } catch (error) {
      const messages = {
        "auth/popup-closed-by-user":"Вікно входу закрито. Спробуйте ще раз.",
        "auth/popup-blocked":"Дозвольте спливні вікна в браузері.",
        "auth/unauthorized-domain":"Домен sunmeat.dev не авторизований у Firebase Authentication.",
        "auth/operation-not-allowed":"Увімкніть Google у Firebase Authentication.",
      };
      msg(messages[error?.code] || ("Не вдалося увійти через Google" + (error?.code ? " ("+error.code+")" : "")));
    }
  }, "google-signin");
  const img = document.createElement("img");
  img.src="/google-signin.svg";img.alt="";img.width=22;img.height=22;
  signIn.prepend(img);
  signIn.disabled = !auth;
}
async function initAuth() {
  login();
  try {
    const r = await fetch("/api/ai-news", { cache: "no-store" });
    if (!r.ok) throw Error("Configuration");
    const config = await r.json();
    if (config.projectId !== "sunmeat-news" || config.authDomain !== "sunmeat-news.firebaseapp.com") throw Error("Wrong project");
    const sdk = "https://www.gstatic.com/firebasejs/11.10.0/";
    const appSdk = await import(sdk + "firebase-app.js");
    authSdk = await import(sdk + "firebase-auth.js");
    auth = authSdk.getAuth(appSdk.initializeApp(config));
    auth.languageCode = language === "ko-KP" ? "ko" : ["hv","qya","sa"].includes(language) ? "en" : language;
    await authSdk.setPersistence(auth, authSdk.browserSessionPersistence);
    authSdk.onAuthStateChanged(auth, async user => {
      if (!user) { state = null; login(); return; }
      try { await refresh(); }
      catch { state = null; login(); msg("Немає доступу або сервер недоступний"); }
    });
  } catch { msg("Конфігурація Firebase sunmeat-news недоступна. Перевірте вебзастосунок у налаштуваннях проєкту."); }
}
function exportJson(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const inspect = (parent, obj) => node(parent, "pre", JSON.stringify(obj, null, 2));
function preview(parent, a) {
  const b = node(parent, "section", "", "phone");
  if (a.imageUrl?.startsWith("https://")) {
    const img = node(b, "img");
    img.referrerPolicy = "no-referrer";
    img.src = a.imageUrl;
  }
  node(b, "p", state.categories[a.category] || a.category);
  rawNode(b, "b", a.headline);
  rawNode(b, "p", a.summary);
  rawNode(b, "p", a.editorialTake);
  if (a.url?.startsWith("https://")) {
    const link = node(b, "a", "📖 Read full article");
    link.href = a.url;
    link.target = "_blank";
    link.rel = "noreferrer";
  }
}
const agree = () => confirm(t("Підтвердити дію?"));
function editor(doc = {}, item) {
  const b = box(),
    a = doc.data || {},
    inputs = {},
    tool = {};
  const add = (k, n, type, opts, def = "") => (inputs[k] = field(b, n, a[k] ?? def, type, opts));
  add(
    "kind",
    "Формат",
    "text",
    [
      "Article",
      "Quick Thought",
      "Submit URL",
      "Tool",
      "Minor correction",
      "Material correction",
      "Major correction",
      "Retraction",
    ],
    page === 8 ? "Material correction" : page === 4 ? "Tool" : "Article",
  );
  add(
    "category",
    "Рубрика",
    "text",
    [...Object.keys(state.categories), ...state.formats],
    page === 4 ? state.formats[1] : page === 8 ? state.formats[4] : "AI_TOOLS",
  );
  add("url", "URL", "url");
  button(b, "Завантажити опис", async () => {
    const d = await api("extract", { url: inputs.url.value });
    if (d.excerpt) inputs.summary.value = d.excerpt;
    if (d.imageUrl) inputs.imageUrl.value = d.imageUrl;
  });
  add("headline", "Заголовок");
  add("summary", "Текст", "area");
  add("editorialTake", "Думка редакції", "area");
  add("imageUrl", "Зображення", "url");
  add("priority", "Пріоритет", "number", [], "80");
  add("originalId", "Telegram ID для виправлення", "number", [], "0");
  if (!item) {
    for (const [k, n] of Object.entries({
      purpose: "Призначення",
      interest: "Чим зацікавив",
      advantages: "Переваги",
      limitations: "Обмеження",
      free: "Безкоштовний тариф",
      price: "Ціна",
      audience: "Аудиторія",
      experience: "Досвід",
    }))
      tool[k] = field(b, n, a.tool?.[k]);
  }
  add("notes", "Приватні нотатки", "area");
  const read = (obj) =>
    Object.fromEntries(Object.entries(obj).map(([k, e]) => [k, e.type === "number" ? Number(e.value) : e.value]));
  const data = () => ({ ...read(inputs), tool: read(tool) });
  const when = field(b, "Місцевий час або найближчий слот", "", "datetime-local");
  const at = () => (when.value ? new Date(when.value).getTime() : 0);
  const output = node(b, "div");
  button(b, "Перегляд", () => {
    output.replaceChildren();
    preview(output, data());
  });
  button(b, "AI · English ($)", async () => {
    if (!agree()) return;
    const r = await api("rewrite", { confirm: true, data: data() });
    for (const k of ["headline", "summary", "editorialTake"]) inputs[k].value = r[k];
  });
  if (item) {
    button(b, "Зберегти й призупинити", async () => {
      await api("revise", { id: item.id, data: data() });
      await refresh();
    });
  } else if (!doc.approved) {
    button(b, "Зберегти чернетку", async () => {
      const saved = await api("save", { id: doc.id, revision: doc.revision, data: data() });
      b.remove();
      editor(saved);
    });
    if (doc.id)
      button(b, "Затвердити збережену версію", async () => {
        if (Object.keys(a).some((k) => JSON.stringify(data()[k]) !== JSON.stringify(a[k])))
          return msg("Збережіть зміни");
        if (agree()) {
          await api("approve", { id: doc.id, revision: doc.revision, at: at(), confirm: true });
          page = 2;
          await refresh();
        }
      });
  } else {
    node(b, "b", "Затверджено");
    button(b, "Відновити запис у черзі", async () => {
      if (agree()) {
        await api("approve", { id: doc.id, revision: doc.revision, at: doc.at, confirm: true });
        page = 2;
        await refresh();
      }
    });
  }
}
function render() {
  $("#desk-layout").classList.remove("is-login");
  nav.replaceChildren();
  main.replaceChildren();
  names.forEach((n, i) =>
    button(
      nav,
      n,
      () => {
        page = i;
        render();
      },
      page === i ? "active" : "",
    ),
  );
  button(nav, "Вийти", async () => {
    state = null;
    await authSdk.signOut(auth);
    login();
  });
  node(main, "h1", names[page]);
  const s = state.settings,
    b = state.budget;
  if ([0, 9].includes(page)) {
    const g = node(main, "div", "", "grid");
    for (const [name, v] of [
      ["Режим", (s.effectiveMode || (s.reason ? "classic" : s.mode)).toUpperCase()],
      ["Черга", state.queue.length],
      ["Черга · готові", state.health.counts.ready],
      ["Черга · обробка", state.health.counts.processing],
      ["Черга · помилки", state.health.counts.failed],
      ["Черга · наступний слот", new Date(state.health.nextSlot).toLocaleString(localeForFormatting())],
      ["Черга · остання помилка моделі", state.health.lastModelError ?
        state.health.lastModelError.model + " " + state.health.lastModelError.reason + " · " + new Date(state.health.lastModelError.at).toLocaleString(localeForFormatting()) : "—"],
      ["Сьогодні", b.today],
      ["7 днів", b.week],
      ["Місяць", b.month],
      ["Прогноз", b.projection],
      ["Резерв", b.held],
      ["Невідомі", b.unknown],
      ["Доступно сьогодні", b.remainingToday],
      ["До кінця місяця", b.remainingMonth],
    ]) {
      const card = box(g);
      node(card, "small", name);
      node(card, "b", name === "Режим" || name.startsWith("Черга") ? String(v) : "$" + (v / 1e6).toLocaleString(localeForFormatting(), {minimumFractionDigits:2,maximumFractionDigits:6}), "desk-metric");
    }
    const explanations = {
      classic:"Обрано класичний режим.",
      unverified_tariff:"Тариф моделі не підтверджено в налаштуваннях сервера.",
      missing_key:"Ключ Deploy API не налаштовано.",
      disabled:"Платна обробка вимкнена.",
      balance:"Недостатньо коштів або проблема з оплатою.",
      rate_limit:"Досягнуто ліміту запитів провайдера.",
      budget:"Вичерпано бюджет редакції.",
      unknown_charge:"Не вдалося підтвердити вартість запиту.",
      provider:"Помилка провайдера."
    };
    const status = box();
    node(status,"p","Обраний режим: "+s.mode.toUpperCase());
    node(status,"p","Модель: "+(s.model || "—"));
    node(status,"p","Поточний режим: "+(s.effectiveMode || s.mode).toUpperCase());
    if(s.reason) node(status,"p",explanations[s.reason] || s.reason);
    if(s.lastFallback && s.lastFallback!==s.reason) node(status,"p","Остання причина резервного режиму: "+(explanations[s.lastFallback] || s.lastFallback));
    node(status,"p","AI-публікації: "+(state.analytics.aiPublished || 0)+" · API-запити сьогодні: "+(b.todayUsage?.requests || 0));
    if (page === 9) {
      inspect(box(), {
        usage: b.todayUsage,
        averageArticleUSD: b.averageArticleUSD,
        perThousandUSD: b.perThousandUSD,
      });
      for (const [date, d] of Object.entries(b.days)) {
        node(main, "span", date + " · $" + d.spent / 1e6);
        const bar = node(main, "meter");
        bar.max = s.daily || 1;
        bar.value = d.spent;
      }
    }
  }
  if ([0, 9, 13].includes(page)) {
    const c = box();
    const mode = field(c, "Режим", s.mode, "text", ["classic", "auto", "ai"]),
      daily = field(c, "USD / day", String(s.daily / 1e6), "number"),
      monthly = field(c, "USD / month", String(s.monthly / 1e6), "number");
    const stop = field(c, "Заборонити платні запити", s.stop, "checkbox"),
      pause = field(c, "Пауза", s.paused, "checkbox");
    const save = async () => {
      await api("settings", {
        values: {
          mode: mode.value,
          stop: stop.checked,
          paused: pause.checked,
          daily: Math.round(daily.value * 1e6),
          monthly: Math.round(monthly.value * 1e6),
        },
      });
      await refresh();
    };
    button(c, "Зберегти", save);
    button(
      c,
      "Emergency stop",
      () => {
        stop.checked = true;
        return save();
      },
      "danger",
    );
    button(c, "Оновити", refresh);
  }
  if ([1, 2].includes(page))
    for (const item of state.queue) {
      const c = box(),
        a = item.article;
      node(
        c,
        "small",
        item.status + " · " + (item.error || "") + " · " + a.source +
          " · " +
          (item.held ? "HOLD" : item.nextAttemptAt ? new Date(item.nextAttemptAt).toLocaleString(localeForFormatting()) : "Next"),
      );
      rawNode(c, "h2", item.copy?.title || item.title);
      rawNode(c, "p", item.edited?.text || a.excerpt);
      if (item.manual || page === 2) continue;
      const when = field(c, "Час", "", "datetime-local");
      button(c, "Затвердити", async () => {
        if (agree()) {
          await api("accept", { id: item.id, at: when.value ? new Date(when.value).getTime() : 0 });
          await refresh();
        }
      });
      const reason = field(c, "Причина", "", "text", state.reasons);
      button(c, "Відхилити", async () => {
        await api("reject", { id: item.id, reason: reason.value });
        await refresh();
      });
      button(c, "Редагувати", () => {
        main.replaceChildren();
        editor(
          {
            data: item.review || {
              headline: a.title,
              summary: a.excerpt,
              url: a.originalUrl,
              imageUrl: a.imageUrl,
            },
          },
          item,
        );
      });
      button(c, "Classic", () => node(c, "pre", item.message.text));
      button(c, "AI ($)", async () => {
        if (agree()) {
          const r = await api("preview", { id: item.id, confirm: true });
          if (r.result) preview(c, { ...r.result, url: a.originalUrl, imageUrl: a.imageUrl });
          inspect(c, r);
        }
      });
    }
  if ([3, 4, 8].includes(page)) {
    const c = box();
    for (const [id, ts] of Object.entries(state.authors))
      button(c, new Date(ts).toLocaleString(localeForFormatting()), async () => {
        main.replaceChildren();
        editor(await api("load", { id }));
      });
    editor();
  }
  if (page === 5) {
    const c = box(),
      fields = {};
    for (const [k, v] of Object.entries(state.profile.editorialWeights)) fields[k] = field(c, k, v, "number");
    for (const v of state.versions)
      button(c, "↶ " + v.profileVersion, () => {
        for (const k in fields) fields[k].value = v.editorialWeights[k];
      });
    button(c, "Затвердити", async () => {
      if (agree()) {
        await api("profile", {
          values: Object.fromEntries(Object.entries(fields).map(([k, e]) => [k, Number(e.value)])),
          confirm: true,
        });
        await refresh();
      }
    });
    inspect(c, state.analytics.suggestions);
  }
  if (page === 6) for (const u of state.sources) node(main, "p", u);
  if (page === 7) {
    const c = box(),
      month = field(c, "Місяць", new Date().toISOString().slice(0, 7), "month");
    button(c, "Відкрити", async () => {
      const data = await api("archive", { month: month.value });
      button(c, "JSON", () => exportJson(month.value, data));
      inspect(c, data);
    });
  }
  if (page === 10) {
    const c = box();
    const { recentSlots, ...summary } = state.analytics;
    inspect(c, summary);
    for (const row of recentSlots) {
      node(c, "span", new Date(row.at).toLocaleString(localeForFormatting()) + " · " + row.posts);
      const bar = node(c, "meter");
      bar.max = 5;
      bar.value = row.posts;
    }
  }
  if (page === 11) inspect(box(), state.health);
  if (page === 12) {
    const c = box();
    inspect(c, state.storage);
    button(c, "Dry run", async () => {
      const result = await api("previewCleanup");
      inspect(c, result);
      button(
        c,
        "Очистити",
        async () => {
          if (agree()) inspect(c, await api("cleanup", { confirm: true }));
        },
        "danger",
      );
    });
    button(c, "Profile JSON", () => exportJson("profile", state.profile));
    button(c, "Author JSON", async () => exportJson("authors", await api("authors")));
  }
}
initAuth();

window.addEventListener("alex-news-language",event=>{
 if(!(event instanceof CustomEvent) || !DESK_LANGUAGES.includes(event.detail))return;
 language=event.detail;
 if(auth) auth.languageCode=language==="ko-KP"?"ko":["hv","qya","sa"].includes(language)?"en":language;
 document.querySelectorAll("[data-desk-label]").forEach(el=>{
   const value=t(el.getAttribute("data-desk-label"));
   const textNode=[...el.childNodes].find(n=>n.nodeType===Node.TEXT_NODE);
   if(textNode)textNode.nodeValue=value;else el.append(document.createTextNode(value));
 });
});
