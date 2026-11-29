import {useEffect, useState} from "react";
import {APPS, COFFEE_URL} from "../data.js";
import "./styles/Support.css";

const PATREON_URL = "https://www.patreon.com/sunmeat";
const GITHUB_URL = "https://github.com/sunmeat";
const PRISM_URL = "https://www.nuget.org/packages/Sunmeat.Prism";
const copy = {
    en: {
        back: "Portfolio", label: "INDEPENDENT SOFTWARE · SUNMEAT",
        title: "A little kindness.", accent: "A world of ideas.",
        intro: "Behind every line of code is a person who loves making things. I build .NET libraries, Android apps and games to make someone’s day a little easier, or simply a little brighter. If my work has found a place in your world, you can help me keep creating.",
        primary: "Support development", browse: "Explore projects",
        note: "Always voluntary. No subscription needed for a one-time gift.",
        orbit: "open source", artCaption: "One small spark can become something wonderful.",
        letterLabel: "A NOTE FROM THE DEVELOPER", letterTitle: "The best part of building things is knowing someone uses them.",
        letterText: "A library that saves an evening of work. A little game that makes someone laugh. An app that quietly solves a problem. Those are the moments that make the hours of coding worthwhile. Thank you for helping me make more of them.",
        letterSign: "Oleksandr · independent developer", nuget: "Get it on NuGet",
        appList: "All my apps on Google Play", heartButton: "A little heart", heartThanks: "A little more warmth in the world. Thank you!", heartHint: "Just for fun. Nothing is sent or charged.", finalNote: "Whether you donate, share a project, or simply stop by, I’m glad you’re here.",
        projectsLabel: "01 / THE PROJECTS", projects: "What you're helping build",
        dotnetTitle: "Developer tools", dotnetDesc: "Practical .NET libraries, clean APIs and open-source tools designed to make everyday development a little better.",
        prism: "One object. Any format. Open-source C# serialization for Prism Binary, JSON, XML, YAML, TOML and CBOR. Supports .NET 8, 9, 10 and 11.",
        repo: "View source", allCode: "More on GitHub",
        androidTitle: "Apps & games", androidDesc: "Small, useful mobile tools and imaginative games, from the first line of Kotlin or Java to Google Play.",
        allApps: "Explore Android apps",
        impactLabel: "02 / THE IMPACT", impact: "Every contribution makes room for more.",
        impacts: [["01", "More time to build", "New features, experiments, bug fixes and thoughtful improvements."], ["02", "Better quality", "Tests, documentation, accessibility and compatibility across devices."], ["03", "Sustainable projects", "Help cover hosting, development tools and the costs of maintaining software."]],
        giveLabel: "03 / SUPPORT", give: "Choose how to help",
        giveIntro: "Support the independent work behind Sunmeat. Pick the method that suits you; every amount is appreciated.",
        mono: "One-time contribution", monoDesc: "A one-time gift to help cover the little everyday costs of making software.", monoButton: "Open Monobank",
        patreon: "Ongoing support", patreonDesc: "Visit my Patreon page to explore recurring support options.", patreonButton: "Visit Patreon",
        safety: "Payments are handled by the external service you choose. This website does not collect payment details. Contributions support development in general, rather than purchasing a feature or service.",
        freeTitle: "Not spending money? That's wonderful too.",
        freeDesc: "A GitHub star, a useful bug report, a kind review on Google Play or sharing a project with someone who needs it all help.",
        star: "Visit GitHub", review: "Find my apps",
        thanks: "Thank you for being part of the journey.", end: "Independent development · Made with care"
    },
    uk: {
        back: "Портфоліо", label: "НЕЗАЛЕЖНА РОЗРОБКА · SUNMEAT",
        title: "Трохи доброти.", accent: "Цілий світ ідей.",
        intro: "За кожним рядком коду стоїть людина, яка любить творити. Я розробляю бібліотеки .NET, Android-застосунки та ігри, щоб зробити чийсь день трохи простішим або світлішим. Якщо моя робота знайшла місце у вашому світі, ви можете допомогти мені творити далі.",
        primary: "Підтримати розробку", browse: "Переглянути проєкти",
        note: "Цілком добровільно. Для разової підтримки підписка не потрібна.",
        orbit: "відкритий код", artCaption: "З маленької іскри може народитися щось прекрасне.",
        letterLabel: "КІЛЬКА СЛІВ ВІД РОЗРОБНИКА", letterTitle: "Найприємніше у творчості — знати, що твоєю роботою хтось користується.",
        letterText: "Бібліотека, що заощаджує вечір роботи. Маленька гра, яка дарує сміх. Застосунок, що непомітно розв’язує проблему. Саме заради таких митей варто проводити години за кодом. Дякую, що допомагаєте створювати більше таких моментів.",
        letterSign: "Олександр · незалежний розробник", nuget: "Завантажити з NuGet",
        appList: "Усі мої застосунки в Google Play", heartButton: "Подарувати сердечко", heartThanks: "У світі стало трішки тепліше. Дякую!", heartHint: "Просто для усмішки. Нічого не надсилається й не списується.", finalNote: "Незалежно від того, чи ви зробите внесок, поділитеся проєктом або просто завітаєте, я радий, що ви тут.",
        projectsLabel: "01 / ПРОЄКТИ", projects: "Що ми створюємо завдяки підтримці",
        dotnetTitle: "Інструменти розробника", dotnetDesc: "Практичні бібліотеки .NET, зручні API та інструменти з відкритим кодом для повсякденної розробки.",
        prism: "Один об’єкт. Будь-який формат. Бібліотека серіалізації C# з відкритим кодом для Prism Binary, JSON, XML, YAML, TOML і CBOR. Підтримує .NET 8, 9, 10 та 11.",
        repo: "Вихідний код", allCode: "Більше на GitHub",
        androidTitle: "Застосунки та ігри", androidDesc: "Корисні мобільні інструменти й незвичайні ігри: від першого рядка Kotlin або Java до Google Play.",
        allApps: "Переглянути Android-застосунки",
        impactLabel: "02 / ВАШ ВНЕСОК", impact: "Кожен внесок допомагає створювати більше.",
        impacts: [["01", "Більше часу на розробку", "Нові можливості, експерименти, виправлення помилок та вдосконалення."], ["02", "Вища якість", "Тести, документація, доступність і сумісність із різними пристроями."], ["03", "Сталий розвиток", "Допомога з витратами на хостинг, інструменти розробки та підтримку програм."]],
        giveLabel: "03 / ПІДТРИМКА", give: "Оберіть спосіб підтримки",
        giveIntro: "Підтримайте незалежну розробку Sunmeat у зручний для вас спосіб. Буду вдячний за будь-яку суму.",
        mono: "Разовий внесок", monoDesc: "Разовий подарунок, який допоможе покривати щоденні витрати на створення програм.", monoButton: "Відкрити Monobank",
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
    return <svg viewBox="0 0 440 380" fill="none" aria-hidden="true" className="sup-art">
        <defs>
            <linearGradient id="sup-ray" x1="45" y1="300" x2="365" y2="50" gradientUnits="userSpaceOnUse"><stop stopColor="#8b5cf6"/><stop offset=".48" stopColor="#f9a8d4"/><stop offset="1" stopColor="#f5e5ff"/></linearGradient>
            <linearGradient id="sup-face-a" x1="80" y1="50" x2="220" y2="305" gradientUnits="userSpaceOnUse"><stop stopColor="#b7a0ff" stopOpacity=".8"/><stop offset="1" stopColor="#6d28d9" stopOpacity=".15"/></linearGradient>
            <linearGradient id="sup-face-b" x1="210" y1="50" x2="350" y2="305" gradientUnits="userSpaceOnUse"><stop stopColor="#f5d0fe" stopOpacity=".75"/><stop offset="1" stopColor="#db2777" stopOpacity=".28"/></linearGradient>
            <linearGradient id="sup-face-c" x1="80" y1="220" x2="330" y2="350" gradientUnits="userSpaceOnUse"><stop stopColor="#a78bfa" stopOpacity=".42"/><stop offset=".65" stopColor="#ec4899" stopOpacity=".25"/><stop offset="1" stopColor="#f9a8d4" stopOpacity=".52"/></linearGradient>
            <radialGradient id="sup-halo"><stop stopColor="#f472b6" stopOpacity=".32"/><stop offset="1" stopColor="#a78bfa" stopOpacity="0"/></radialGradient>
            <linearGradient id="sup-heart" x1="198" y1="165" x2="242" y2="225" gradientUnits="userSpaceOnUse"><stop stopColor="#fff0f8"/><stop offset=".5" stopColor="#f9a8d4"/><stop offset="1" stopColor="#d946ef"/></linearGradient>
        </defs>
        <ellipse cx="220" cy="195" rx="205" ry="172" fill="url(#sup-halo)" className="sup-halo"/>
        <g className="sup-orbit"><ellipse cx="220" cy="190" rx="188" ry="78" transform="rotate(-29 220 190)" stroke="#e9b4ff" strokeOpacity=".55" strokeDasharray="2 11"/><circle cx="53" cy="275" r="4" fill="#f9a8d4"/><circle cx="389" cy="103" r="3" fill="#c4b5fd"/></g>
        <ellipse cx="220" cy="190" rx="181" ry="106" transform="rotate(33 220 190)" stroke="#b7a0ff" strokeOpacity=".24"/>
        <g className="sup-crystal">
            <path d="M220 38 75 260 220 323Z" fill="url(#sup-face-a)"/>
            <path d="M220 38 365 260 220 323Z" fill="url(#sup-face-b)"/>
            <path d="M75 260 220 223 365 260 220 323Z" fill="url(#sup-face-c)"/>
            <path d="M220 38 365 260 220 323 75 260Z M220 38V323 M75 260 220 223 365 260" stroke="url(#sup-ray)" strokeWidth="1.65" strokeLinejoin="round"/>
            <path d="M114 200 220 230 326 200 M150 145 220 165 290 145 M87 242 220 285 353 242" stroke="#f5d0fe" strokeOpacity=".37" strokeWidth="1.2"/>
            <path d="M16 194H185" stroke="#f5e5ff" strokeOpacity=".65" strokeWidth="1.8" strokeLinecap="round" className="sup-light-in"/>
            <g className="sup-rays" strokeWidth="1.8" strokeLinecap="round"><path d="M246 194 425 115" stroke="#c4b5fd"/><path d="M246 194 432 161" stroke="#e9b4ff"/><path d="M246 194 432 207" stroke="#f9a8d4"/><path d="M246 194 420 259" stroke="#f472b6"/></g>
            <circle cx="220" cy="194" r="37" fill="#24182f" fillOpacity=".88" stroke="#f9a8d4" strokeOpacity=".7"/>
            <g className="sup-core"><path d="M220 215s-24-14-24-27c0-13 15-17 24-5 9-12 24-8 24 5 0 13-24 27-24 27Z" fill="url(#sup-heart)"/></g>
        </g>
        <g className="sup-sparks" fill="#fce7f3"><path d="M91 89v20m-10-10h20" stroke="#fce7f3" strokeWidth="1.4" strokeLinecap="round"/><path d="M350 57v18m-9-9h18" stroke="#c4b5fd" strokeWidth="1.4" strokeLinecap="round"/><path d="M353 314v14m-7-7h14" stroke="#f9a8d4" strokeWidth="1.4" strokeLinecap="round"/><circle cx="55" cy="148" r="2"/><circle cx="388" cy="289" r="2"/><circle cx="140" cy="337" r="2"/></g>
    </svg>;
}
export default function Support() {
    const [language, setLanguage] = useState(() => new URLSearchParams(window.location.search).get("lang") === "en" ? "en" : "uk");
    const t = copy[language];
    const [heart, setHeart] = useState(false);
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
    const portfolioUrl = language === "en" ? "/en" : "/";
    return <div className="sup-page" lang={language} dir="ltr" id="top">
        <header className="sup-header">
            <a className="sup-brand" href={portfolioUrl}><span className="sup-brand-mark" aria-hidden="true">&lt;/&gt;</span>sunmeat<span>.dev</span></a>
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
                <div className="sup-visual"><PrismMark/><span className="sup-chip sup-chip--one">.NET / C#</span><span className="sup-chip sup-chip--two">Android</span><span className="sup-chip sup-chip--three">{t.orbit}</span><p className="sup-art-caption">{t.artCaption}</p></div>
            </section>
            <section className="sup-letter" aria-labelledby="sup-letter-title">
                <div className="sup-letter-mark" aria-hidden="true">✧</div>
                <div><span className="sup-kicker">{t.letterLabel}</span><h2 id="sup-letter-title">{t.letterTitle}</h2><p>{t.letterText}</p><span className="sup-signature">{t.letterSign}</span></div>
            </section>
            <section id="projects" className="sup-section" aria-labelledby="sup-projects">
                <span className="sup-kicker">{t.projectsLabel}</span><h2 id="sup-projects">{t.projects}</h2>
                <div className="sup-grid">
                    <article className="sup-card sup-card--dotnet">
                        <span className="sup-tag">.NET · C# · OSS</span>
                        <div className="sup-card-icon" aria-hidden="true">{"{ }"}</div><h3>{t.dotnetTitle}</h3><p>{t.dotnetDesc}</p>
                        <div className="sup-project-item"><div><strong>Sunmeat.Prism</strong><p>{t.prism}</p></div><div className="sup-project-actions"><External href={PRISM_URL} className="sup-project-link">{t.nuget}</External><External href="https://github.com/sunmeat/prism" className="sup-project-link sup-project-link--secondary">{t.repo}</External></div></div>
                        <External href={GITHUB_URL} className="sup-link">{t.allCode}</External>
                    </article>
                    <article className="sup-card sup-card--android">
                        <span className="sup-tag">ANDROID · GOOGLE PLAY</span>
                        <div className="sup-card-icon" aria-hidden="true">▦</div><h3>{t.androidTitle}</h3><p>{t.androidDesc}</p>
                        <div className="sup-apps" id="android-apps" aria-label={t.appList}>{APPS.map(app => <a href={app.url} key={app.id} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">{app.mono}</span><span>{app.name}</span><span aria-hidden="true">↗</span></a>)}</div>
                        <a href={portfolioUrl + "#apps"} className="sup-link">{t.allApps} →</a>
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
            <section className="sup-free"><span aria-hidden="true" className="sup-free-star">✧</span><div><h2>{t.freeTitle}</h2><p>{t.freeDesc}</p><div className="sup-actions"><External href={GITHUB_URL} className="sup-btn">{t.star}</External><a href="#android-apps" className="sup-btn">{t.review} ↑</a></div></div></section>
            <div className="sup-thanks"><div className="sup-heart-stage"><button type="button" className={heart ? "sup-heart-button is-loved" : "sup-heart-button"} onClick={() => setHeart(value => !value)} aria-pressed={heart} aria-label={t.heartButton}>♥</button><span className="sup-heart-spark" aria-hidden="true">✦</span></div><h2>{t.thanks}</h2><p className="sup-final-note">{t.finalNote}</p><p className="sup-heart-message" aria-live="polite">{heart ? t.heartThanks : t.heartHint}</p></div>
        </main>
        <footer className="sup-footer"><span>© {new Date().getFullYear()} sunmeat.dev · {t.end}</span><a href="#top">↑</a></footer>
    </div>;
}
