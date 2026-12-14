import {mkdir, readFile, writeFile} from "node:fs/promises";
import {dirname, resolve} from "node:path";
import {SUPPORTED_LANGUAGES, getLanguagePath, getDotnetPath, getSupportPath} from "../src/language-routing.js";
import {dotnetCopy} from "../src/dotnet-copy.js";
import {supportTranslations} from "../src/support-translations.js";
import {copyFor} from "../src/promo-copy.js";

const origin = "https://sunmeat.dev";
const alternateLanguages = SUPPORTED_LANGUAGES.filter(language => language.length === 2 || language.includes("-"));
const supportMetadata = {
    en: {primary: "Support development", intro: "Support independent .NET libraries, Android apps and games by Oleksandr Zahoruiko."},
    uk: {primary: "Підтримати розробку", intro: "Підтримайте незалежні .NET-бібліотеки, Android-застосунки та ігри Олександра Загоруйка."},
    ...supportTranslations,
};

const escape = value => value.replace(/[&<>"]/g, character => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[character]);

function renderPage(template, {path, language, localizedPath, title, description}) {
    const alternates = localizedPath ? [
        ["x-default", localizedPath("en")],
        ...alternateLanguages.map(locale => [locale, localizedPath(locale)]),
    ] : [];
    const links = alternates.map(([locale, href]) =>
        `<link rel="alternate" hreflang="${locale}" href="${origin}${href}" />`).join("\n  ");
    let html = template
        .replace(/<html lang="[^"]+">/, `<html lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}">`)
        .replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]+" \/>\s*/g, "")
        .replace(/<link rel="canonical" href="[^"]+" \/>/,
            `<link rel="canonical" href="${origin}${path}" />${links ? "\n  " + links : ""}`)
        .replace(/(<meta (?:property="og:url"|name="twitter:url") content=")[^"]+/, `$1${origin}${path}`)
        .replace(/(<meta property="og:locale" content=")[^"]+/, `$1${language.replace("-", "_")}`);
    if (title) html = html
        .replace(/<title>[^<]+<\/title>/, () => `<title>${escape(title)}</title>`)
        .replace(/(<meta (?:name="(?:title|twitter:title)"|property="og:title") content=")[^"]+/g,
            (_, prefix) => prefix + escape(title));
    if (description) html = html.replace(/(<meta (?:name="(?:description|twitter:description)"|property="og:description") content=")[^"]+/g,
        (_, prefix) => prefix + escape(description));
    return html;
}

export function routePagesPlugin() {
    let output;
    return {
        name: "portfolio-route-html",
        apply: "build",
        configResolved(config) {
            if (config.build.write !== false) output = resolve(config.root, config.build.outDir);
        },
        async closeBundle() {
            if (!output) return;
            const template = await readFile(resolve(output, "index.html"), "utf8");
            const pages = SUPPORTED_LANGUAGES.flatMap(language => {
                const dotnet = dotnetCopy(language);
                const support = supportMetadata[language] || supportMetadata.en;
                return [
                    {path: getLanguagePath(language), language, localizedPath: getLanguagePath,
                        ...(language === "uk" ? {
                            title: "Олександр Загоруйко — розробник Android-застосунків і вебсайтів | Орлеан, Франція",
                            description: "Інженер-програміст і викладач в Орлеані. Створюю Android-застосунки та full-stack вебпроєкти.",
                        } : language === "it" ? {title:"Oleksandr Zahoruiko — Sviluppatore Android e Full-Stack | Orléans, Francia",description:"Ingegnere del software e docente. Applicazioni Android, sviluppo web e progetti open source."} : {})},
                    {path: getDotnetPath(language), language, localizedPath: getDotnetPath,
                        title: "Sunmeat .NET | " + dotnet.title, description: dotnet.intro},
                    {path: getSupportPath(language), language, localizedPath: getSupportPath,
                        title: support.primary + " · sunmeat.dev", description: support.intro},
                ];
            });
            pages.push({
                path: "/knotty-pine", language: "uk", title: "KNOTTY PINE: Fiona in Hell | Sunmeat",
                description: copyFor("uk").description,
            });
            await Promise.all(pages.filter(page => page.path !== "/").map(async page => {
                const file = resolve(output, "__pages" + page.path + ".html");
                await mkdir(dirname(file), {recursive: true});
                await writeFile(file, renderPage(template, page));
            }));
            const urls = [...pages.map(page => page.path), "/knotty-pine/privacy"];
            await Promise.all([
                writeFile(resolve(output, "sitemap.xml"),
                    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
                    urls.map(path => `  <url><loc>${origin}${path}</loc></url>`).join("\n") + "\n</urlset>\n"),
                writeFile(resolve(output, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`),
            ]);
        },
    };
}
