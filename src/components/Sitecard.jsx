import {useLanguage, withTranslation} from "../i18n.jsx";
import {dotnetCopy,packages} from "../dotnet-copy.js";
import Icon from "./Icon.jsx";
import {formatNugetDownloads} from "../nuget-downloads.js";
import {pulseDescription} from "../pulse-copy.js";
import {guardDescription} from "../guard-copy.js";
import {diffDescription} from "../diff-copy.js";
import {morphDescription} from "../morph-copy.js";
import {forgeDescription} from "../forge-copy.js";
import {alexflowCopy} from "../alexflow-copy.js";
import {alexHarnessCopy} from "../alex-harness-copy.js";
import {odesaWalksCopy} from "../odesa-walks-copy.js";
import {synapseCopy} from "../synapse-copy.js";
import {sanyaGptCopy} from "../sanya-gpt-copy.js";
import {alexTreeCopy} from "../alextree-copy.js";

// Explicit card translations keep technical names intact even in experimental locales.
const PRISM_COPY = {
    "en": [".NET Library","One object. Any format. An open-source C# serialization library with a single API for Prism Binary, JSON, XML, YAML, TOML and CBOR. Available on NuGet for .NET 8, 9, 10 and 11.","Published","Visit"],
    "uk": ["Бібліотека .NET","Один об’єкт. Будь-який формат. Бібліотека серіалізації для C# з відкритим кодом та єдиним API для Prism Binary, JSON, XML, YAML, TOML і CBOR. Доступна на NuGet для .NET 8, 9, 10 та 11.","Опубліковано","Перейти"],
    "fr": ["Bibliothèque .NET","Un objet. Tous les formats. Une bibliothèque de sérialisation C# à code source ouvert, avec une API unique pour Prism Binary, JSON, XML, YAML, TOML et CBOR. Disponible sur NuGet pour .NET 8, 9, 10 et 11.","Publiée","Visiter"],
    "pt-BR": ["Biblioteca .NET","Um objeto. Qualquer formato. Biblioteca de serialização C# de código aberto, com uma única API para Prism Binary, JSON, XML, YAML, TOML e CBOR. Disponível no NuGet para .NET 8, 9, 10 e 11.","Publicado","Visitar"],
    "es": ["Biblioteca .NET","Un objeto. Cualquier formato. Biblioteca de serialización para C# de código abierto, con una API única para Prism Binary, JSON, XML, YAML, TOML y CBOR. Disponible en NuGet para .NET 8, 9, 10 y 11.","Publicado","Visitar"],
    "zh": [".NET 库","一个对象，任意格式。开源 C# 序列化库，通过统一的 API 支持 Prism Binary、JSON、XML、YAML、TOML 和 CBOR。已在 NuGet 发布，支持 .NET 8、9、10 和 11。","已发布","访问"],
    "ko-KP": [".NET 라이브라리","하나의 객체, 어떤 형식이든 가능. Prism Binary, JSON, XML, YAML, TOML 및 CBOR를 통일된 API로 처리하는 공개원천 C# 직렬화 라이브라리입니다. NuGet에서 배포되며 .NET 8, 9, 10, 11을 지원합니다.","공개됨","방문"],
    "ar": ["مكتبة .NET","كائن واحد، أي تنسيق. مكتبة مفتوحة المصدر لتسلسل كائنات C#، بواجهة برمجية موحّدة تدعم Prism Binary وJSON وXML وYAML وTOML وCBOR. متاحة على NuGet لإصدارات .NET 8 و9 و10 و11.","منشور","زيارة"],
    "sa": [".NET ग्रन्थालयः","एकं वस्तु। यत्किमपि प्रारूपम्। C# भाषायां वस्तूनां क्रमबद्धरूपान्तरणाय मुक्तस्रोतः ग्रन्थालयः। एकेन API द्वारा Prism Binary, JSON, XML, YAML, TOML तथा CBOR प्रारूपाणि समर्थितानि। .NET 8, 9, 10, 11 कृते NuGet मध्ये उपलब्धः।","प्रकाशितम्","पश्यतु"],
    "de": [".NET-Bibliothek","Ein Objekt. Jedes Format. Eine quelloffene C#-Serialisierungsbibliothek mit einer einheitlichen API für Prism Binary, JSON, XML, YAML, TOML und CBOR. Auf NuGet für .NET 8, 9, 10 und 11 verfügbar.","Veröffentlicht","Besuchen"],
    "ja": [".NET ライブラリ","一つのオブジェクト、あらゆる形式。Prism Binary、JSON、XML、YAML、TOML、CBOR に対応する統一 API を備えた、オープンソースの C# シリアライズライブラリ。NuGet で公開され、.NET 8、9、10、11 に対応しています。","公開中","開く"],
    "hv": [".NET dārys","Mēre henka. Tolī henkar. C# vēzos dārys: mēre API, Prism Binary, JSON, XML, YAML, TOML se CBOR. NuGet hen sȳz issa, .NET 8, 9, 10 se 11.","Hēnkirī","Gīmigon"],
    "qya": [".NET Parma","Minë nat. Ilya canta. Latyaine C# tengwi-parma: minë API Prism Binary, JSON, XML, YAML, TOML ar CBOR-n. Hírima NuGet-essë, .NET 8, 9, 10 ar 11-n.","Latyaina","Á cenë"],
};

const catalogCardNames = {"sunmeat-nexus":"Nexus","sunmeat-lens":"Lens","sunmeat-signal":"Signal","sunmeat-vault":"Vault","sunmeat-portal":"Portal","sunmeat-flux":"Flux","sunmeat-scribe":"Scribe"};

function SiteCard({site,downloads}) {
    const {language} = useLanguage();
    const isAlexTree = site.id === "alextree";
    const isAlexFlow = site.id === "alexflow";
    const isAlexHarness = site.id === "alex-harness";
    const isOdesaWalks = site.id === "odesa-walks";
    const isSanyaGpt = site.id === "sanya-gpt";
    const isSynapse = site.id === "sunmeat-synapse";
    const flowCopy = isAlexTree ? alexTreeCopy(language) : isSynapse ? synapseCopy(language) : isAlexHarness ? alexHarnessCopy(language) : isSanyaGpt ? sanyaGptCopy(language) : isOdesaWalks ? odesaWalksCopy(language) : isAlexFlow ? alexflowCopy(language) : null;
    const isPrism = site.id === "sunmeat-prism";
    const isPulse = site.id === "sunmeat-pulse";
    const isGuard = site.id === "sunmeat-guard";
    const isDiff = site.id === "sunmeat-diff";
    const isMorph = site.id === "sunmeat-morph";
    const isForge = site.id === "sunmeat-forge";
    const catalogCardIndex = packages.findIndex(([name])=>name===catalogCardNames[site.id]);
    const isLibrary = isSynapse || isPrism || isPulse || isGuard || isDiff || isMorph || isForge || catalogCardIndex!==-1;
    const libraryLabels = PRISM_COPY[language] || PRISM_COPY.en;
    const prismCopy = catalogCardIndex!==-1 ? [libraryLabels[0], dotnetCopy(language).items[catalogCardIndex][1], libraryLabels[2], libraryLabels[3]] : isForge ? [libraryLabels[0], forgeDescription(language), libraryLabels[2], libraryLabels[3]] : isMorph ? [libraryLabels[0], morphDescription(language), libraryLabels[2], libraryLabels[3]] : isDiff ? [libraryLabels[0], diffDescription(language), libraryLabels[2], libraryLabels[3]] : isGuard ? [libraryLabels[0], guardDescription(language), libraryLabels[2], libraryLabels[3]] : isPulse ? [libraryLabels[0], pulseDescription(language), libraryLabels[2], libraryLabels[3]] : isPrism ? libraryLabels : null;
    const status = isLibrary ? "live" : site.status;

    return (
        <a className="site-card" translate={isAlexTree || isLibrary || isAlexFlow || isAlexHarness || isOdesaWalks || isSanyaGpt || isSynapse ? "no" : undefined} href={site.url} target="_blank" rel="noopener noreferrer">
            <div className="site-card__top">
                <div className="site-card__icon">{site.mono}</div>
                <div className="site-card__heading">
                    <h3>{isAlexTree ? flowCopy[4] : isOdesaWalks ? "Odesa Walks" : isAlexFlow ? "AlexFlow" : site.name}</h3>
                    <span className="site-card__domain">{isLibrary ? formatNugetDownloads(downloads?.[site.name.toLowerCase()],language) : isOdesaWalks ? "odesa-walks.vercel.app" : isAlexFlow ? "alexflow.vercel.app" : site.domain}</span>
                </div>
            </div>
            <p className="site-card__desc">{flowCopy ? flowCopy[1] : prismCopy ? prismCopy[1] : site.desc}</p>
            <div className="site-card__foot">
                <span className="tag tag--soft">{flowCopy ? flowCopy[0] : prismCopy ? prismCopy[0] : site.tag}</span>
                <span className={`site-card__status site-card__status--${status}`}>
                    <span className="site-card__status-dot" />
                    {flowCopy ? flowCopy[2] : prismCopy ? prismCopy[2] : status === "live" ? "Live" : status === "wip" ? "In development" : "Forever alive"}
                </span>
                <span className="site-card__link">
                    {flowCopy ? flowCopy[3] : prismCopy ? prismCopy[3] : "Visit"} <Icon name="external" size={13} />
                </span>
            </div>
        </a>
    );
}

export default withTranslation(SiteCard);