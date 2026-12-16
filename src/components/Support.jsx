import WinterGarland from "./WinterGarland.jsx";
import {useEffect, useState} from "react";
import {getSupportLanguage, getSupportPath, getLanguagePath, isSupportPath} from "../language-routing.js";
import {supportTranslations} from "../support-translations.js";
import SnowGlobe from "./SnowGlobe.jsx";
import WinterVillage from "./WinterVillage.jsx";
import SupportLanguage from "./SupportLanguage.jsx";
import {APPS, COFFEE_URL} from "../data.js";
import "./styles/Support.css";

const PATREON_URL = "https://www.patreon.com/sunmeat";
const GITHUB_URL = "https://github.com/sunmeat";
const PRISM_URL = "https://www.nuget.org/packages/Sunmeat.Prism";
const NUGET_CATALOG_URL = "https://www.nuget.org/packages?q=sunmeat";
const catalogCopy = {
    "en": [
        "More .NET projects",
        "Discover the growing Sunmeat ecosystem: open-source C# libraries and tools that simplify everyday development and help you build cleaner, more reliable software.",
        "Explore all packages on NuGet"
    ],
    "uk": [
        "Більше проєктів .NET",
        "Відкрийте для себе екосистему Sunmeat, яка постійно зростає: бібліотеки C# та інструменти з відкритим кодом, що спрощують повсякденну розробку й допомагають створювати чистіше та надійніше програмне забезпечення.",
        "Переглянути всі пакети на NuGet"
    ],
    "fr": [
        "Plus de projets .NET",
        "Découvrez l’écosystème Sunmeat en pleine croissance : des bibliothèques C# et des outils open source pour simplifier le développement quotidien et créer des logiciels plus clairs et fiables.",
        "Voir tous les packages sur NuGet"
    ],
    "es": [
        "Más proyectos .NET",
        "Descubre el ecosistema Sunmeat, en constante crecimiento: bibliotecas C# y herramientas de código abierto para simplificar el desarrollo diario y crear software más limpio y fiable.",
        "Ver todos los paquetes en NuGet"
    ],
    "pt-BR": [
        "Mais projetos .NET",
        "Conheça o ecossistema Sunmeat em constante expansão: bibliotecas C# e ferramentas de código aberto para simplificar o desenvolvimento cotidiano e criar software mais limpo e confiável.",
        "Ver todos os pacotes no NuGet"
    ],
    "de": [
        "Weitere .NET-Projekte",
        "Entdecken Sie das wachsende Sunmeat-Ökosystem: Open-Source-C#-Bibliotheken und Werkzeuge, die den Entwicklungsalltag vereinfachen und dabei helfen, sauberere und zuverlässigere Software zu erstellen.",
        "Alle Pakete auf NuGet ansehen"
    ],
    "zh": [
        "更多 .NET 项目",
        "探索不断成长的 Sunmeat 生态系统：开源 C# 库和工具，让日常开发更简单，帮助你构建更简洁、更可靠的软件。",
        "在 NuGet 上查看所有软件包"
    ],
    "ja": [
        "その他の .NET プロジェクト",
        "成長を続ける Sunmeat エコシステムをご覧ください。オープンソースの C# ライブラリやツールが日々の開発を簡単にし、より明快で信頼性の高いソフトウェアの構築を支援します。",
        "NuGet ですべてのパッケージを見る"
    ],
    "ar": [
        "المزيد من مشاريع ‎.NET",
        "اكتشف منظومة Sunmeat المتنامية: مكتبات C# وأدوات مفتوحة المصدر تسهّل التطوير اليومي وتساعدك على إنشاء برمجيات أوضح وأكثر موثوقية.",
        "عرض جميع الحزم على NuGet"
    ],
    "ko-KP": [
        "더 많은 .NET 프로젝트",
        "계속 성장하는 Sunmeat 생태계를 살펴보십시오. 공개 원천코드 C# 라이브러리와 도구로 일상적인 개발을 간편하게 하고 더욱 깔끔하고 믿음직한 소프트웨어를 만들 수 있습니다.",
        "NuGet에서 모든 패키지 보기"
    ],
    "sa": [
        "अन्यानि .NET निर्माणकार्याणि",
        "वर्धमानं Sunmeat साधनसमूहं पश्यतु। मुक्तस्रोताः C# ग्रन्थालयाः साधनानि च नित्यं तन्त्रांशविकासं सरलं कुर्वन्ति।",
        "NuGet मध्ये सर्वाणि साधनानि पश्यतु"
    ],
    "hv": [
        "Tolī .NET vāedar",
        "Sunmeat · C# se .NET · iderēptre vāedar. NuGet.",
        "NuGet vāedar"
    ],
    "qya": [
        "Amba .NET carmar",
        "Sunmeat · C# ar .NET · latya carmar. Carmar NuGet-ssë.",
        "Cenë ilyë carmar NuGet-ssë"
    ]
};
const copy = {
    ...supportTranslations,
    en: {
        hardship: "Life in Ukraine is particularly difficult right now. Electricity and internet access are often interrupted, but utility bills and the cost of food remain. I keep creating whenever I can. If you would like to support me and have the means, even a small gesture helps me get through these days and continue my work.",
        shake: "Move your pointer or tap to stir the snow", languageLabel: "Language",
        back: "Portfolio", label: "INDEPENDENT SOFTWARE · SUNMEAT",
        title: "A little kindness.", accent: "A world of ideas.",
        intro: "Behind every line of code is a person who loves making things. I build .NET libraries, Android apps and games to make someone’s day a little easier, or simply a little brighter. If my work has found a place in your world, you can help me keep creating.",
        primary: "Support development", browse: "Explore projects",
        note: "Always voluntary.",
        orbit: "open source", artCaption: "One small spark can become something wonderful.",
        letterLabel: "A NOTE FROM THE DEVELOPER", letterTitle: "The best part of building things is knowing someone uses them.",
        letterText: "A library that saves an evening of work. A little game that makes someone laugh. An app that quietly solves a problem. Those are the moments that make the hours of coding worthwhile. Thank you for helping me make more of them.",
        letterSign: "Oleksandr · independent developer", nuget: "Get it on NuGet",
        appList: "All my apps on Google Play", heartButton: "A little heart", heartThanks: "A little more warmth in the world. Thank you!", finalNote: "Whether you donate, share a project, or simply stop by, I’m glad you’re here.",
        projectsLabel: "01 / THE PROJECTS", projects: "What I create thanks to your support",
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
        thanks: "Thank you for being part of the journey."
    },
    uk: {
        hardship: "Зараз жити в Україні особливо непросто. Часто зникають світло та інтернет, а рахунки за комунальні послуги й витрати на їжу нікуди не зникають. Я продовжую творити, щойно маю таку можливість. Якщо у вас є бажання та змога підтримати мене, навіть невеликий внесок допоможе мені прожити ці дні й продовжувати свою роботу.",
        shake: "Рухайте курсором або торкніться, щоб закружляв сніг", languageLabel: "Мова",
        back: "Портфоліо", label: "НЕЗАЛЕЖНА РОЗРОБКА · SUNMEAT",
        title: "Трохи доброти.", accent: "Цілий світ ідей.",
        intro: "За кожним рядком коду стоїть людина, яка любить творити. Я розробляю бібліотеки .NET, Android-застосунки та ігри, щоб зробити чийсь день трохи простішим або світлішим. Якщо моя робота знайшла місце у вашому світі, ви можете допомогти мені творити далі.",
        primary: "Підтримати розробку", browse: "Переглянути проєкти",
        note: "Цілком добровільно.",
        orbit: "відкритий код", artCaption: "З маленької іскри може народитися щось прекрасне.",
        letterLabel: "КІЛЬКА СЛІВ ВІД РОЗРОБНИКА", letterTitle: "Найприємніше у творчості — знати, що твоєю роботою хтось користується.",
        letterText: "Бібліотека, що заощаджує вечір роботи. Маленька гра, яка дарує сміх. Застосунок, що непомітно розв’язує проблему. Саме заради таких митей варто проводити години за кодом. Дякую, що допомагаєте створювати більше таких моментів.",
        letterSign: "Олександр · незалежний розробник", nuget: "Завантажити з NuGet",
        appList: "Усі мої застосунки в Google Play", heartButton: "Подарувати сердечко", heartThanks: "У світі стало трішки тепліше. Дякую!", finalNote: "Незалежно від того, чи ви зробите внесок, поділитеся проєктом або просто завітаєте, я радий, що ви тут.",
        projectsLabel: "01 / ПРОЄКТИ", projects: "Що я створюю завдяки підтримці",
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
        thanks: "Дякую, що ви є частиною цієї подорожі."
    }
};
function External({href, className, children}) {
    return <a href={href} className={className} target="_blank" rel="noopener noreferrer">{children}<span aria-hidden="true"> ↗</span></a>;
}
export default function Support() {
    const [language, setLanguage] = useState(() => getSupportLanguage(window.location.pathname, window.location.search));
    const t = copy[language] || copy.en;
    const [catalogTitle, catalogDescription, catalogLink] = catalogCopy[language] || catalogCopy.en;
    useEffect(() => {
        const sync = () => {
            if (!isSupportPath(window.location.pathname)) return;
            const next = getSupportLanguage(window.location.pathname, window.location.search);
            const url = new URL(window.location.href);
            url.pathname = getSupportPath(next);
            url.searchParams.delete("lang");
            if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
            setLanguage(next);
        };
        sync();
        window.addEventListener("popstate", sync);
        return () => window.removeEventListener("popstate", sync);
    }, []);
    const direction = language === "ar" ? "rtl" : "ltr";
    const [heart, setHeart] = useState(false);
    useEffect(() => {
        document.title = t.primary + " · sunmeat.dev";
        const url = "https://sunmeat.dev" + getSupportPath(language);
        document.querySelector('link[rel="canonical"]')?.setAttribute("href", url);
        for (const [selector, content] of [
            ['meta[property="og:url"]', url],
            ['meta[name="twitter:url"]', url],
            ['meta[property="og:title"]', document.title],
            ['meta[name="twitter:title"]', document.title],
            ['meta[name="description"]', t.intro],
            ['meta[property="og:description"]', t.intro],
            ['meta[name="twitter:description"]', t.intro],
        ]) document.querySelector(selector)?.setAttribute("content", content);
        document.documentElement.lang = language;
        document.documentElement.dir = direction;
    }, [language, direction, t.primary, t.intro]);
    const changeLanguage = next => {
        setLanguage(next);
        const url = new URL(window.location.href);
        url.pathname = getSupportPath(next);
        url.searchParams.delete("lang");
        if (url.href !== window.location.href) {
            window.history.pushState(null, "", url);
            window.dispatchEvent(new PopStateEvent("popstate"));
        }
    };
    const portfolioUrl = getLanguagePath(language);

    return <div className="sup-page" lang={language} dir={direction} id="top">
        <header className="sup-header">
            <WinterGarland/>
            <a className="sup-brand" href={portfolioUrl}><span className="sup-brand-mark" aria-hidden="true">&lt;/&gt;</span>sunmeat<span>.dev</span></a>
            <div className="sup-header-actions">
                <a className="sup-back" href={portfolioUrl}>← {t.back}</a>
                <SupportLanguage language={language} onChange={changeLanguage} label={t.languageLabel}/>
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
                <div className="sup-visual"><SnowGlobe label={t.shake}/><div className="sup-chip-orbit" aria-hidden="true">{[".NET / C#", "Android", t.orbit, "React", "Python"].map((name,i)=><span className={"sup-chip sup-chip--orbit sup-chip--orbit-"+i} key={i}>{name}</span>)}</div><p className="sup-art-caption">{t.artCaption}</p></div>
            </section>
            <WinterVillage language={language}/>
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
                        <div className="sup-project-item sup-project-item--catalog"><div><strong>{catalogTitle}</strong><p>{catalogDescription}</p></div><div className="sup-project-actions"><External href={NUGET_CATALOG_URL} className="sup-project-link">{catalogLink}</External></div></div>
                    </article>
                    <article className="sup-card sup-card--android">
                        <span className="sup-tag">ANDROID · GOOGLE PLAY</span>
                        <div className="sup-card-icon" aria-hidden="true">▦</div><h3>{t.androidTitle}</h3><p>{t.androidDesc}</p>
                        <div className="sup-apps" id="android-apps" aria-label={t.appList}>{APPS.map(app => <a href={app.url} key={app.id} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">{app.mono}</span><span>{app.name}</span><span aria-hidden="true">↗</span></a>)}</div>
                        <External href="https://play.google.com/store/apps/dev?id=8067905716670430073" className="sup-link">{t.allApps}</External>
                    </article>
                </div>
            </section>
            <section className="sup-section" aria-labelledby="sup-impact"><span className="sup-kicker">{t.impactLabel}</span><h2 id="sup-impact">{t.impact}</h2>
                <div className="sup-impact">{t.impacts.map(([number,title,desc],index) => <article className="sup-impact-card" key={number} onPointerMove={event=>{
                    const rect=event.currentTarget.getBoundingClientRect();
                    event.currentTarget.style.setProperty("--mx",((event.clientX-rect.left)/rect.width*100)+"%");
                    event.currentTarget.style.setProperty("--my",((event.clientY-rect.top)/rect.height*100)+"%");
                }}><svg className="sup-impact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{index===0?<><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2M18 3l3 3"/></>:index===1?<><path d="m12 3 8 4v5c0 4-3.5 7-8 9-4.5-2-8-5-8-9V7z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></>:<><path d="M12 21v-9M12 15C5 15 3 10 3 5c5 0 9 3 9 8M12 12c0-5 4-8 9-8 0 6-3 10-9 10"/></>}</svg><h3>{title}</h3><p>{desc}</p></article>)}</div>
            </section>
            <section className="sup-section sup-give" id="give" aria-labelledby="sup-give-title">
                <span className="sup-kicker">{t.giveLabel}</span><h2 id="sup-give-title">{t.give}</h2><p className="sup-lead">{t.giveIntro}</p><div className="sup-hardship"><span aria-hidden="true">✧</span><p>{t.hardship}</p></div>
                <div className="sup-grid">
                    <article className="sup-pay"><div className="sup-pay-mark sup-pay-mark--mono" aria-hidden="true">mono<span>✦</span></div><span className="sup-tag">{t.mono}</span><h3>Monobank</h3><p>{t.monoDesc}</p><External className="sup-btn sup-btn--primary" href={COFFEE_URL}>{t.monoButton}</External></article>
                    <article className="sup-pay"><div className="sup-pay-mark sup-pay-mark--patreon" aria-hidden="true">P</div><span className="sup-tag">{t.patreon}</span><h3>Patreon</h3><p>{t.patreonDesc}</p><External className="sup-btn" href={PATREON_URL}>{t.patreonButton}</External></article>
                </div><p className="sup-disclaimer">{t.safety}</p>
            </section>
            <section className="sup-free"><span aria-hidden="true" className="sup-free-star">✧</span><div><h2>{t.freeTitle}</h2><p>{t.freeDesc}</p><div className="sup-actions"><External href={GITHUB_URL} className="sup-btn">{t.star}</External><a href="#android-apps" className="sup-btn">{t.review} ↑</a></div></div></section>
            <div className="sup-thanks"><div className="sup-heart-stage"><button type="button" className={heart ? "sup-heart-button is-loved" : "sup-heart-button"} onClick={() => setHeart(value => !value)} aria-pressed={heart} aria-label={t.heartButton}>♥</button><span className="sup-heart-spark" aria-hidden="true">✦</span></div><h2>{t.thanks}</h2><p className="sup-final-note">{t.finalNote}</p><p className="sup-heart-message" aria-live="polite">{heart ? t.heartThanks : ""}</p></div>
        </main>
        <footer className="sup-footer"><WinterGarland bottom/><a className="sup-footer-home" href={portfolioUrl} aria-label={t.back+": sunmeat.dev"}>© {new Date().getFullYear()} sunmeat.dev</a><a href="#top">↑</a></footer>
    </div>;
}
