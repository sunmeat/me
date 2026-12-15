const $ = (s) => document.querySelector(s),
  main = $("main"),
  nav = $("nav");
let ru = false,
  auth, authSdk,
  state,
  page = 0;
const t = (s) => s.split("|")[Number(ru)] || s.split("|")[0];
function node(parent, tag, label = "", cls = "") {
  const e = document.createElement(tag);
  e.textContent = label;
  e.className = cls;
  parent.append(e);
  return e;
}
const box = (parent = main) => node(parent, "section");
function button(parent, name, fn, cls = "") {
  const b = node(parent, "button", t(name), cls);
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
  const l = node(parent, "label", t(name));
  const el = node(l, options.length ? "select" : type === "area" ? "textarea" : "input");
  if (options.length) for (const opt of options) el.add(new Option(state?.categories?.[opt] || opt, opt));
  else if (type !== "area") el.type = type;
  if (type === "checkbox") el.checked = value;
  else el.value = value ?? "";
  return el;
}
const msg = (s) => ($("#status").textContent = t(s));
async function api(action, data = {}) {
  msg("Зачекайте…|Подождите…");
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
    msg("Перевірте доступ, поля або стан черги|Проверьте доступ, поля или состояние очереди");
    throw Error("Request unavailable");
  }
}
async function refresh() {
  state = await api("overview");
  render();
}
const names = [
  "Огляд|Обзор",
  "Редакція|Редакция",
  "Черга|Очередь",
  "Написати статтю|Написать статью",
  "Рекомендації|Рекомендации",
  "Мої правила|Мои правила",
  "Джерела|Источники",
  "Архів випусків|Архив выпусков",
  "Виправлення|Исправления",
  "Бюджет|Бюджет",
  "Аналітика|Аналитика",
  "Стан системи|Состояние системы",
  "Сховище|Хранилище",
  "Налаштування|Настройки",
];
function login() {
  main.replaceChildren();
  nav.replaceChildren();
  const b = box();
  node(b, "h1", t("Вхід редактора|Вход редактора"));
  node(b, "p", t("Приватна редакція Alex News. Увійдіть дозволеним Google-акаунтом.|Частная редакция Alex News. Войдите разрешённым Google-аккаунтом."));
  const signIn = button(b, "G · Увійти через Google|G · Войти через Google", async () => {
    try {
      const provider = new authSdk.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await authSdk.signInWithPopup(auth, provider);
    } catch { msg("Не вдалося увійти через Google|Не удалось войти через Google"); }
  });
  signIn.disabled = !auth;
}
async function initAuth() {
  login();
  try {
    const r = await fetch("/api/ai-news", { cache: "no-store" });
    if (!r.ok) throw Error("Configuration");
    const config = await r.json();
    const sdk = "https://www.gstatic.com/firebasejs/11.10.0/";
    const appSdk = await import(sdk + "firebase-app.js");
    authSdk = await import(sdk + "firebase-auth.js");
    auth = authSdk.getAuth(appSdk.initializeApp(config));
    await authSdk.setPersistence(auth, authSdk.browserSessionPersistence);
    authSdk.onAuthStateChanged(auth, async user => {
      if (!user) { state = null; login(); return; }
      try { await refresh(); }
      catch { state = null; login(); msg("Немає доступу або сервер недоступний|Нет доступа или сервер недоступен"); }
    });
  } catch { msg("Firebase недоступний. Перевірте налаштування.|Firebase недоступен. Проверьте настройки."); }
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
  node(b, "b", a.headline);
  node(b, "p", a.summary);
  node(b, "p", a.editorialTake);
  if (a.url?.startsWith("https://")) {
    const link = node(b, "a", "📖 Read full article");
    link.href = a.url;
    link.target = "_blank";
    link.rel = "noreferrer";
  }
}
const agree = () => confirm(t("Підтвердити дію?|Подтвердить действие?"));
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
  button(b, "Завантажити опис|Загрузить описание", async () => {
    const d = await api("extract", { url: inputs.url.value });
    if (d.excerpt) inputs.summary.value = d.excerpt;
    if (d.imageUrl) inputs.imageUrl.value = d.imageUrl;
  });
  add("headline", "Заголовок");
  add("summary", "Текст", "area");
  add("editorialTake", "Думка редакції|Мнение редакции", "area");
  add("imageUrl", "Зображення|Изображение", "url");
  add("priority", "Пріоритет|Приоритет", "number", [], "80");
  add("originalId", "Telegram ID для виправлення|Telegram ID для исправления", "number", [], "0");
  if (!item) {
    for (const [k, n] of Object.entries({
      purpose: "Призначення|Назначение",
      interest: "Чим зацікавив|Чем заинтересовал",
      advantages: "Переваги|Преимущества",
      limitations: "Обмеження|Ограничения",
      free: "Безкоштовний тариф|Бесплатный тариф",
      price: "Ціна|Цена",
      audience: "Аудиторія|Аудитория",
      experience: "Досвід|Опыт",
    }))
      tool[k] = field(b, n, a.tool?.[k]);
  }
  add("notes", "Приватні нотатки|Личные заметки", "area");
  const read = (obj) =>
    Object.fromEntries(Object.entries(obj).map(([k, e]) => [k, e.type === "number" ? Number(e.value) : e.value]));
  const data = () => ({ ...read(inputs), tool: read(tool) });
  const when = field(b, "Місцевий час або найближчий слот|Местное время или ближайший слот", "", "datetime-local");
  const at = () => (when.value ? new Date(when.value).getTime() : 0);
  const output = node(b, "div");
  button(b, "Перегляд|Предпросмотр", () => {
    output.replaceChildren();
    preview(output, data());
  });
  button(b, "AI · English ($)", async () => {
    if (!agree()) return;
    const r = await api("rewrite", { confirm: true, data: data() });
    for (const k of ["headline", "summary", "editorialTake"]) inputs[k].value = r[k];
  });
  if (item) {
    button(b, "Зберегти й призупинити|Сохранить и приостановить", async () => {
      await api("revise", { id: item.id, data: data() });
      await refresh();
    });
  } else if (!doc.approved) {
    button(b, "Зберегти чернетку|Сохранить черновик", async () => {
      const saved = await api("save", { id: doc.id, revision: doc.revision, data: data() });
      b.remove();
      editor(saved);
    });
    if (doc.id)
      button(b, "Затвердити збережену версію|Утвердить сохранённую версию", async () => {
        if (Object.keys(a).some((k) => JSON.stringify(data()[k]) !== JSON.stringify(a[k])))
          return msg("Збережіть зміни|Сохраните изменения");
        if (agree()) {
          await api("approve", { id: doc.id, revision: doc.revision, at: at(), confirm: true });
          page = 2;
          await refresh();
        }
      });
  } else {
    node(b, "b", t("Затверджено|Утверждено"));
    button(b, "Відновити запис у черзі|Восстановить запись в очереди", async () => {
      if (agree()) {
        await api("approve", { id: doc.id, revision: doc.revision, at: doc.at, confirm: true });
        page = 2;
        await refresh();
      }
    });
  }
}
function render() {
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
  button(nav, "Вийти|Выйти", async () => {
    state = null;
    await authSdk.signOut(auth);
    login();
  });
  node(main, "h1", t(names[page]));
  const s = state.settings,
    b = state.budget;
  if ([0, 9].includes(page)) {
    const g = node(main, "div", "", "grid");
    for (const [name, v] of [
      ["Режим", s.reason ? "Classic" : s.mode],
      ["Черга|Очередь", state.queue.length],
      ["Сьогодні|Сегодня", b.today],
      ["7 днів|7 дней", b.week],
      ["Місяць|Месяц", b.month],
      ["Прогноз", b.projection],
      ["Резерв", b.held],
      ["Невідомі|Неизвестные", b.unknown],
      ["Доступно сьогодні|Доступно сегодня", b.remainingToday],
      ["До кінця місяця|До конца месяца", b.remainingMonth],
    ]) {
      const card = box(g);
      node(card, "small", t(name));
      node(card, "b", name === "Режим" || name.startsWith("Черга") ? String(v) : "$" + (v / 1e6).toFixed(6));
    }
    if (s.reason) node(main, "p", s.reason);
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
    const stop = field(c, "Заборонити платні запити|Запретить платные запросы", s.stop, "checkbox"),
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
    button(c, "Зберегти|Сохранить", save);
    button(
      c,
      "Emergency stop",
      () => {
        stop.checked = true;
        return save();
      },
      "danger",
    );
    button(c, "Оновити|Обновить", refresh);
  }
  if ([1, 2].includes(page))
    for (const item of state.queue) {
      const c = box(),
        a = item.article;
      node(
        c,
        "small",
        a.source +
          " · " +
          (item.held ? "HOLD" : item.nextAttemptAt ? new Date(item.nextAttemptAt).toLocaleString() : "Next"),
      );
      node(c, "h2", item.title);
      node(c, "p", a.excerpt);
      if (item.manual || page === 2) continue;
      const when = field(c, "Час|Время", "", "datetime-local");
      button(c, "Затвердити|Утвердить", async () => {
        if (agree()) {
          await api("accept", { id: item.id, at: when.value ? new Date(when.value).getTime() : 0 });
          await refresh();
        }
      });
      const reason = field(c, "Причина", "", "text", state.reasons);
      button(c, "Відхилити|Отклонить", async () => {
        await api("reject", { id: item.id, reason: reason.value });
        await refresh();
      });
      button(c, "Редагувати|Редактировать", () => {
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
      button(c, new Date(ts).toLocaleString(), async () => {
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
    button(c, "Затвердити|Утвердить", async () => {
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
      month = field(c, "Місяць|Месяц", new Date().toISOString().slice(0, 7), "month");
    button(c, "Відкрити|Открыть", async () => {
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
      node(c, "span", new Date(row.at).toLocaleString() + " · " + row.posts);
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
        "Очистити|Очистить",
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
$("#lang").onclick = () => {
  ru = !ru;
  document.documentElement.lang = ru ? "ru" : "uk";
  $("#lang").textContent = ru ? "UA" : "RU";
  if (state) render();
  else login();
};
initAuth();
