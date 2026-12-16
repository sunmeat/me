import {packages,dotnetCopy,ecosystemExtra} from "./dotnet-copy.js";

// Editorial order: featured libraries first, then the remaining tools.
export const featuredNames=["Prism","Pulse","Nexus","Lens","Guard","Vault","Morph","Forge","Diff","Signal","Portal","Flux","Synapse"];
const features={
 Prism:"JSON · XML · YAML · TOML · CBOR",
 Pulse:"Console · Files · Structured events",
 Nexus:"HTTP · WebSocket · SSE · GraphQL",
 Lens:"Reflection · UML · API",
 Guard:"Guard clauses · Fluent API",
 Vault:"AES-GCM · Argon2id · ChaCha20",
 Morph:"DTO · Mapping · Deep clone",
 Forge:"Seed · Fixtures · Datasets",
 Diff:"JSON · XML · Patches",
 Signal:"Routing · Scheduling · SQLite",
 Portal:"Streams · SHA-256 · Backup",
 Flux:"Mediator · CQRS · Event Bus",
 Synapse:"AI · Models · Routing"
};
export const featuredPackages=featuredNames.map(name=>{
 const index=packages.findIndex(p=>p[0]===name);
 const [id,repo,version,icon,color]=packages[index];
 return {name:id,repo,version,icon,color,index,published:true,features:features[id],
 logo:"https://api.nuget.org/v3-flatcontainer/sunmeat."+id.toLowerCase()+"/"+version+"/icon",
 fallback:"https://raw.githubusercontent.com/sunmeat/"+repo+"/main/docs/"+repo+".png"};
});
export const roadmapPackages=[
 {name:"Scribe",repo:"scribe",icon:"▤",color:"#e5a76c",features:"PDF · DOCX · XLSX",roadmapIndex:1,published:false}
];
// Preserve the existing orbital indices: Scribe precedes Synapse.
export const ecosystemPackages=[...featuredPackages.slice(0,-1),...roadmapPackages,featuredPackages.at(-1)];
// UI strings, including donation and footer, for every selectable language.
const ui={
 it:["Realizzato con","Sostieni economicamente","Software indipendente, per tutti.","Se questi strumenti ti aiutano, il tuo contributo sostiene il loro sviluppo.","Copia comando","Copiato","Estensioni","Inizia a sviluppare","Open source"],
 en:["Built with","Support financially","Independent software. Shared with everyone.","If these tools help you build, a contribution helps keep them growing and available to everyone.","Copy install command","Copied","Extensions","Start building","Open source"],
 uk:["Зроблено з","Підтримати матеріально","Незалежна розробка. Відкрита для всіх.","Якщо ці інструменти допомагають вам створювати, ваш внесок допоможе розвивати їх і зберігати доступними для всіх.","Копіювати команду встановлення","Скопійовано","Розширення","Почніть створювати","Відкритий код"],
 fr:["Créé avec","Soutenir financièrement","Logiciels indépendants. Accessibles à tous.","Si ces outils vous aident à créer, votre contribution favorise leur développement et leur accessibilité.","Copier la commande","Copié","Extensions","Commencez à créer","Open source"],
 de:["Erstellt mit","Finanziell unterstützen","Unabhängige Software. Für alle.","Wenn diese Werkzeuge Ihnen helfen, unterstützt Ihr Beitrag ihre Weiterentwicklung und freien Zugang.","Installationsbefehl kopieren","Kopiert","Erweiterungen","Jetzt entwickeln","Open Source"],
 es:["Hecho con","Apoyar económicamente","Software independiente. Para todos.","Si estas herramientas te ayudan a crear, tu aporte impulsa su desarrollo y acceso para todos.","Copiar comando","Copiado","Extensiones","Empieza a crear","Código abierto"],
 "pt-BR":["Feito com","Apoiar financeiramente","Software independente. Para todos.","Se estas ferramentas ajudam você a criar, sua contribuição mantém o desenvolvimento e o acesso para todos.","Copiar comando","Copiado","Extensões","Comece a criar","Código aberto"],
 zh:["用心制作","提供资金支持","独立软件，人人可用。","如果这些工具帮助您开发，您的捐助将支持它们持续发展并向所有人开放。","复制安装命令","已复制","扩展","开始开发","开源"],
 ja:["制作","資金面で支援する","独立したソフトウェアを、すべての人へ。","これらのツールが開発に役立つなら、ご支援は継続的な開発と公開を支えます。","インストールコマンドをコピー","コピー済み","拡張機能","開発を始める","オープンソース"],
 "ko-KP":["정성을 담아 제작","재정적으로 지원하기","독립적인 소프트웨어, 모두를 위한 도구.","이 도구들이 개발에 도움이 된다면 후원은 지속적인 발전과 공개에 기여합니다.","설치 명령 복사","복사됨","확장","개발 시작","공개 원천코드"],
 ar:["صُنع بـ","ادعم ماليًا","برمجيات مستقلة ومتاحة للجميع.","إذا ساعدتك هذه الأدوات على التطوير، فإن مساهمتك تدعم استمرار تطويرها وإتاحتها للجميع.","نسخ أمر التثبيت","تم النسخ","الإضافات","ابدأ التطوير","مفتوح المصدر"],
 sa:["निर्मितम्","आर्थिकसहाय्यं करोतु","स्वतन्त्रं तन्त्रांशं सर्वेभ्यः।","यदि एतानि उपकरणानि उपकारकाणि सन्ति तर्हि दानं विकासाय सर्वेषां लाभाय च भवति।","स्थापनादेशं प्रतिलिपिं करोतु","प्रतिलिपिः कृता","विस्ताराः","निर्माणम् आरभताम्","मुक्तमूलकोडः"],
 hv:["Dārys lēda","Sunmeat dohaeragon","Sȳz dārys, tolvio.","Sȳz dārys se dohaeragon. Support helps keep the libraries open to everyone.","Copy","Copied","Extensions","Dārys","Open source"],
 qya:["Carna as","Á anta Sunmeat","Carmar latya ilquenna.","Á resta i carmar. Support helps keep the libraries open to everyone.","Copy","Copied","Extensions","Á carë","Open source"]
};
const libraryLabels={it:"Librerie",en:"Libraries",uk:"Бібліотеки",fr:"Bibliothèques",de:"Bibliotheken",es:"Bibliotecas","pt-BR":"Bibliotecas",zh:"类库",ja:"ライブラリ","ko-KP":"라이브러리",ar:"مكتبات",sa:"ग्रन्थालयाः",hv:"Dārys",qya:"Carmar"};
const ecosystemTitles={it:"L’ecosistema Sunmeat per .NET","en":"The Sunmeat ecosystem for .NET","uk":"Екосистема Sunmeat для .NET","fr":"L’écosystème Sunmeat pour .NET","de":"Das Sunmeat-Ökosystem für .NET","es":"El ecosistema Sunmeat para .NET","pt-BR":"O ecossistema Sunmeat para .NET","zh":"面向 .NET 的 Sunmeat 生态系统","ja":".NET のための Sunmeat エコシステム","ko-KP":".NET을 위한 Sunmeat 생태계","ar":"منظومة Sunmeat لمنصة ‎.NET","sa":".NET कृते Sunmeat तन्त्रसमूहः","hv":"Sunmeat · .NET","qya":"Sunmeat · .NET"};
// Constructed-language editions retain experimental technical vocabulary.
export const sceneLoaderCopy={
 it:["Preparazione di Sunmeatia…","Caricamento di texture, nuvole e orbite","Scena 3D non disponibile"],
 "en": [
  "Preparing Sunmeatia…",
  "Loading textures, clouds and orbits",
  "3D scene unavailable"
 ],
 "uk": [
  "Готуємо Sunmeatia…",
  "Завантажуємо текстури, хмари й орбіти",
  "3D-сцена недоступна"
 ],
 "fr": [
  "Préparation de Sunmeatia…",
  "Chargement des textures, nuages et orbites",
  "Scène 3D indisponible"
 ],
 "de": [
  "Sunmeatia wird vorbereitet…",
  "Texturen, Wolken und Umlaufbahnen werden geladen",
  "3D-Szene nicht verfügbar"
 ],
 "es": [
  "Preparando Sunmeatia…",
  "Cargando texturas, nubes y órbitas",
  "Escena 3D no disponible"
 ],
 "pt-BR": [
  "Preparando Sunmeatia…",
  "Carregando texturas, nuvens e órbitas",
  "Cena 3D indisponível"
 ],
 "zh": [
  "正在准备 Sunmeatia…",
  "正在加载纹理、云层和轨道",
  "3D 场景不可用"
 ],
 "ja": [
  "Sunmeatia を準備中…",
  "テクスチャ、雲、軌道を読み込み中",
  "3D シーンを表示できません"
 ],
 "ko-KP": [
  "Sunmeatia 준비중…",
  "질감, 구름과 궤도를 불러오는 중",
  "3D 장면을 표시할수 없습니다"
 ],
 "ar": [
  "جارٍ تجهيز Sunmeatia…",
  "جارٍ تحميل الخامات والسحب والمدارات",
  "المشهد ثلاثي الأبعاد غير متاح"
 ],
 "sa": [
  "Sunmeatia सज्जीक्रियते…",
  "पृष्ठरूपाणि मेघाः कक्षाश्च लोड् भवन्ति",
  "त्रिविमदृश्यं नोपलभ्यते"
 ],
 "hv": [
  "Sunmeatia, sōvegon…",
  "Textures, clouds se orbits",
  "3D scene unavailable"
 ],
 "qya": [
  "Sunmeatia, á lelya…",
  "Cantannar, fanyar ar orbits",
  "3D scene unavailable"
 ]
};
export function showcaseCopy(language){
 const [loadingTitle,loadingText,loadingError]=sceneLoaderCopy[language]||sceneLoaderCopy.en;
 const [built,donate,supportTitle,supportText,copy,copied,extensions,start,open]=ui[language]||ui.en;
 const additional=ecosystemExtra[language]||ecosystemExtra.en;
 return {...dotnetCopy(language),title:ecosystemTitles[language]||ecosystemTitles.en,roadmapItems:[additional[1]].map(s=>s.split("|")),development:additional[4],roadmap:additional[5],pause:additional[6],play:additional[7],libraryLabel:libraryLabels[language]||libraryLabels.en,loadingTitle,loadingText,loadingError,built,donate,supportTitle,supportText,copy,copied,extensions,start,open};
}
