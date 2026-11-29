import {useEffect, useState} from "react";
import {APPS, COFFEE_URL} from "../data.js";
import "./styles/Support.css";

const PATREON_URL = "https://www.patreon.com/sunmeat";
const GITHUB_URL = "https://github.com/sunmeat";
const PLAY_URL = "https://play.google.com/store/apps/developer?id=sunmeat";
const copy = {
    en: {
        back: "Portfolio", label: "INDEPENDENT SOFTWARE · SUNMEAT",
        title: "Good code deserves", accent: "a little love.",
        intro: "I build .NET libraries, Android apps and games. If something I made has saved you time, made your day easier or simply made you smile, you can help me keep building.",
        primary: "Support development", browse: "Explore projects",
        note: "Entirely voluntary. No subscriptions required for a one-time gift.",
        projectsLabel: "01 / THE PROJECTS", projects: "What you're helping build",
        dotnetTitle: "Developer tools", dotnetDesc: "Practical .NET libraries, clean APIs and open-source tools designed to make everyday development a little better.",
        prism: "One object. Any format. A serialization library for binary and text formats.",
        repo: "View source", allCode: "More on GitHub",
        androidTitle: "Apps & games", androidDesc: "Small, useful mobile tools and imaginative games, from the first line of Kotlin or Java to Google Play.",
        allApps: "Explore Android apps",
        impactLabel: "02 / THE IMPACT", impact: "Every contribution makes room for more.",
        impacts: [["01", "More time to build", "New features, experiments, bug fixes and thoughtful improvements."], ["02", "Better quality", "Tests, documentation, accessibility and compatibility across devices."], ["03", "Sustainable projects", "Help cover hosting, development tools and the costs of maintaining software."]],
        giveLabel: "03 / SUPPORT", give: "Choose how to help",
        giveIntro: "Support the independent work behind Sunmeat. Pick the method that suits you; every amount is appreciated.",
        mono: "One-time contribution", monoDesc: "Send a gift using the existing Monobank donation link.", monoButton: "Open Monobank",
        patreon: "Ongoing support", patreonDesc: "Visit my Patreon page to explore recurring support options.", patreonButton: "Visit Patreon",
        safety: "Payments are handled by the external service you choose. This website does not collect payment details. Contributions support development in general, rather than purchasing a feature or service.",
        freeTitle: "Not spending money? That's wonderful too.",
        freeDesc: "A GitHub star, a useful bug report, a kind review on Google Play or sharing a project with someone who needs it all help.",
        star: "Visit GitHub", review: "Find my apps",
        thanks: "Thank you for being part of the journey.", end: "Independent development · Made with care"
    },
    uk: {
        back: "Портфоліо", label: "НЕЗАЛЕЖНА РОЗРОБКА · SUNMEAT",
        title: "Хороший код заслуговує", accent: "трохи любові.",
        intro: "Я створюю бібліотеки .NET, Android-застосунки та ігри. Якщо мій проєкт заощадив вам час, зробив життя простішим або просто подарував усмішку, ви можете допомогти мені створювати більше.",
        primary: "Підтримати розробку", browse: "Переглянути проєкти",
        note: "Цілком добровільно. Для разової підтримки підписка не потрібна.",
        projectsLabel: "01 / ПРОЄКТИ", projects: "Що ми створюємо завдяки підтримці",
        dotnetTitle: "Інструменти розробника", dotnetDesc: "Практичні бібліотеки .NET, зручні API та інструменти з відкритим кодом для повсякденної розробки.",
        prism: "Один об’єкт. Будь-який формат. Бібліотека серіалізації у двійкові й текстові формати.",
        repo: "Вихідний код", allCode: "Більше на GitHub",
        androidTitle: "Застосунки та ігри", androidDesc: "Корисні мобільні інструменти й незвичайні ігри: від першого рядка Kotlin або Java до Google Play.",
        allApps: "Переглянути Android-застосунки",
        impactLabel: "02 / ВАШ ВНЕСОК", impact: "Кожен внесок допомагає створювати більше.",
        impacts: [["01", "Більше часу на розробку", "Нові можливості, експерименти, виправлення помилок та вдосконалення."], ["02", "Вища якість", "Тести, документація, доступність і сумісність із різними пристроями."], ["03", "Сталий розвиток", "Допомога з витратами на хостинг, інструменти розробки та підтримку програм."]],
        giveLabel: "03 / ПІДТРИМКА", give: "Оберіть спосіб підтримки",
        giveIntro: "Підтримайте незалежну розробку Sunmeat у зручний для вас спосіб. Буду вдячний за будь-яку суму.",
        mono: "Разовий внесок", monoDesc: "Переказ за наявним посиланням Monobank для підтримки проєктів.", monoButton: "Відкрити Monobank",
        patreon: "Регулярна підтримка", patreonDesc: "На моїй сторінці Patreon можна ознайомитися з варіантами регулярної підтримки.", patreonButton: "Перейти на Patreon",
        safety: "Платежі обробляє обраний зовнішній сервіс. Цей сайт не збирає платіжних даних. Внески підтримують розробку загалом, а не є оплатою конкретної функції чи послуги.",
        freeTitle: "Хочете допомогти без грошей? Це теж чудово.",
        freeDesc: "Зірочка на GitHub, корисний звіт про помилку, добрий відгук у Google Play або рекомендація проєкту друзям теж мають значення.",
        star: "Перейти на GitHub", review: "Знайти мої застосунки",
        thanks: "Дякую, що ви є частиною цієї подорожі.", end: "Незалежна розробка · Створено з турботою"
    }
};
function External({href, className, children}) {
    return <a href={href} className={className} target="_blank" rel="noopener noreferrer">{children}<span aria-hidden="true"> ↗</span></a>;
}
function PrismMark() {
    return <svg viewBox="0 0 360 320" fill="none" aria-hidden="true" className="sup-art">
        <defs>
            <linearGradient id="sup-ray" x1="40" y1="250" x2="340" y2="50" gradientUnits="userSpaceOnUse"><stop stopColor="#3ddc84"/><stop offset=".54" stopColor="#a5f3cf"/><stop offset="1" stopColor="#a78bfa"/></linearGradient>
            <linearGradient id="sup-glass" x1="80" y1="40" x2="280" y2="280" gradientUnits="userSpaceOnUse"><stop stopColor="#3ddc84" stopOpacity=".25"/><stop offset="1" stopColor="#a78bfa" stopOpacity=".07"/></linearGradient>
        </defs>
        <g className="sup-orbit"><ellipse cx="180" cy="160" rx="153" ry="65" transform="rotate(-32 180 160)" stroke="#3ddc84" strokeOpacity=".42" strokeDasharray="3 9"/><ellipse cx="180" cy="160" rx="145" ry="86" transform="rotate(35 180 160)" stroke="#a78bfa" strokeOpacity=".32"/><circle cx="46" cy="222" r="5" fill="#3ddc84"/><circle cx="302" cy="77" r="6" fill="#a78bfa"/></g>
        <path d="M180 34 292 226 68 226Z" fill="url(#sup-glass)" stroke="url(#sup-ray)" strokeWidth="2"/>
        <path d="M180 34 180 186 68 226M180 186 292 226M180 186 180 270 68 226M180 270 292 226" stroke="url(#sup-ray)" strokeOpacity=".75" strokeWidth="1.5"/>
        <path d="M12 159H140M219 159 344 112M219 159 344 159M219 159 344 206" stroke="url(#sup-ray)" strokeWidth="2" strokeLinecap="round"/>
        <circle cx="180" cy="160" r="32" fill="#111c19" stroke="#3ddc84" strokeOpacity=".65"/>
        <path d="M180 174s-18-11-18-21c0-10 12-13 18-4 6-9 18-6 18 4 0 10-18 21-18 21Z" fill="#3ddc84"/>
    </svg>;
}
export default function Support() {
    const [language, setLanguage] = useState(() => new URLSearchParams(window.location.search).get("lang") === "en" ? "en" : "uk");
    const t = copy[language];
    useEffect(() => {
        document.title = language === "uk" ? "Підтримати проєкти · sunmeat.dev" : "Support independent development · sunmeat.dev";
        document.documentElement.lang = language;
        document.documentElement.dir = "ltr";
    }, [language]);
    const changeLanguage = next => {
        setLanguage(next);
        const url = new URL(window.location.href);
        if (next === "en") url.searchParams.set("lang", "en");
        else url.searchParams.delete("lang");
        window.history.replaceState(null, "", url);
    };
    const featuredApps = APPS.filter(app => ["com.maxcringe.knottypine", "sunmeat.recorder", "com.sunmeat.qr"].includes(app.id));
    return <div className="sup-page" lang={language} dir="ltr" id="top">
        <header className="sup-header">
            <a className="sup-brand" href={language === "en" ? "/en" : "/"}>sunmeat<span>.dev</span></a>
            <div className="sup-header-actions">
                <a className="sup-back" href={language === "en" ? "/en" : "/"}>← {t.back}</a>
                <div className="sup-lang" role="group" aria-label={language === "uk" ? "Мова" : "Language"}>
                    <button type="button" aria-pressed={language === "uk"} onClick={() => changeLanguage("uk")}>🇺🇦 UA</button>
                    <button type="button" aria-pressed={language === "en"} onClick={() => changeLanguage("en")}>🇬🇧 EN</button>
                </div>
            </div>
        </header>
        <main className="sup-main">
            <section className="sup-hero" aria-labelledby="sup-title">
                <div><span className="sup-kicker"><i/> {t.label}</span>
                    <h1 id="sup-title">{t.title}<br/><span>{t.accent}</span></h1>
                    <p>{t.intro}</p>
                    <div className="sup-actions"><a className="sup-btn sup-btn--primary" href="#give">♥ {t.primary}</a><a className="sup-btn" href="#projects">{t.browse} ↓</a></div>
                    <small>{t.note}</small>
                </div>
                <div className="sup-visual"><PrismMark/><span className="sup-chip sup-chip--one">.NET / C#</span><span className="sup-chip sup-chip--two">Android</span><span className="sup-chip sup-chip--three">open source</span></div>
            </section>
            <section id="projects" className="sup-section" aria-labelledby="sup-projects">
                <span className="sup-kicker">{t.projectsLabel}</span><h2 id="sup-projects">{t.projects}</h2>
                <div className="sup-grid">
                    <article className="sup-card sup-card--dotnet">
                        <span className="sup-tag">.NET · C# · OSS</span>
                        <div className="sup-card-icon" aria-hidden="true">{"{ }"}</div><h3>{t.dotnetTitle}</h3><p>{t.dotnetDesc}</p>
                        <div className="sup-project-item"><div><strong>Sunmeat.Prism</strong><p>{t.prism}</p></div><External href="https://github.com/sunmeat/prism" className="sup-project-link">{t.repo}</External></div>
                        <External href={GITHUB_URL} className="sup-link">{t.allCode}</External>
                    </article>
                    <article className="sup-card sup-card--android">
                        <span className="sup-tag">ANDROID · GOOGLE PLAY</span>
                        <div className="sup-card-icon" aria-hidden="true">▦</div><h3>{t.androidTitle}</h3><p>{t.androidDesc}</p>
                        <div className="sup-apps">{featuredApps.map(app => <a href={app.url} key={app.id} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">{app.mono}</span><span>{app.name}</span><span aria-hidden="true">↗</span></a>)}</div>
                        <External href={PLAY_URL} className="sup-link">{t.allApps}</External>
                    </article>
                </div>
            </section>
            <section className="sup-section" aria-labelledby="sup-impact"><span className="sup-kicker">{t.impactLabel}</span><h2 id="sup-impact">{t.impact}</h2>
                <div className="sup-impact">{t.impacts.map(([number,title,desc]) => <article key={number}><span>{number} /</span><h3>{title}</h3><p>{desc}</p></article>)}</div>
            </section>
            <section className="sup-section sup-give" id="give" aria-labelledby="sup-give-title">
                <span className="sup-kicker">{t.giveLabel}</span><h2 id="sup-give-title">{t.give}</h2><p className="sup-lead">{t.giveIntro}</p>
                <div className="sup-grid">
                    <article className="sup-pay"><div className="sup-pay-mark sup-pay-mark--mono" aria-hidden="true">mono<span>✦</span></div><span className="sup-tag">{t.mono}</span><h3>Monobank</h3><p>{t.monoDesc}</p><External className="sup-btn sup-btn--primary" href={COFFEE_URL}>{t.monoButton}</External></article>
                    <article className="sup-pay"><div className="sup-pay-mark sup-pay-mark--patreon" aria-hidden="true">P</div><span className="sup-tag">{t.patreon}</span><h3>Patreon</h3><p>{t.patreonDesc}</p><External className="sup-btn" href={PATREON_URL}>{t.patreonButton}</External></article>
                </div><p className="sup-disclaimer">{t.safety}</p>
            </section>
            <section className="sup-free"><span aria-hidden="true" className="sup-free-star">✧</span><div><h2>{t.freeTitle}</h2><p>{t.freeDesc}</p><div className="sup-actions"><External href={GITHUB_URL} className="sup-btn">{t.star}</External><External href={PLAY_URL} className="sup-btn">{t.review}</External></div></div></section>
            <div className="sup-thanks"><span aria-hidden="true">♥</span><h2>{t.thanks}</h2><p>sunmeat.dev</p></div>
        </main>
        <footer className="sup-footer"><span>© {new Date().getFullYear()} sunmeat.dev · {t.end}</span><a href="#top">↑</a></footer>
    </div>;
}
