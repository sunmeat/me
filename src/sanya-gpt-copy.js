// Explicit card translations; High Valyrian and Quenya are experimental adaptations.
export const SANYA_GPT_COPY = {
  "it": ["Canale di notizie sull’IA","Segui su Telegram le notizie sull’IA in inglese: modelli, ricerca, strumenti di sviluppo e aggiornamenti del settore. Il sistema seleziona le notizie, elimina i duplicati e collega le fonti originali.","Online","Apri il canale"],
    "en": [
        "Alex News Channel",
        "Follow AI news in English on Telegram: model releases, research, coding tools and industry updates. An automated pipeline selects relevant stories, filters duplicates and links to original sources.",
        "Live",
        "Open channel"
    ],
    "uk": [
        "Канал новин про ШІ",
        "Стежте за англомовними новинами про ШІ в Telegram: випусками моделей, дослідженнями, інструментами для програмування та подіями індустрії. Автоматизована система відбирає актуальні матеріали, відсіює дублікати й додає посилання на першоджерела.",
        "Працює",
        "Відкрити канал"
    ],
    "fr": [
        "Chaîne d’actualités IA",
        "Suivez en anglais les actualités de l’IA sur Telegram : nouveaux modèles, recherche, outils de programmation et actualité du secteur. Un système automatisé sélectionne les articles pertinents, filtre les doublons et renvoie aux sources originales.",
        "En ligne",
        "Ouvrir la chaîne"
    ],
    "pt-BR": [
        "Canal de notícias de IA",
        "Acompanhe notícias de IA em inglês no Telegram: lançamentos de modelos, pesquisas, ferramentas de programação e novidades do setor. Um sistema automatizado seleciona notícias relevantes, filtra duplicatas e inclui links para as fontes originais.",
        "No ar",
        "Abrir canal"
    ],
    "es": [
        "Canal de noticias de IA",
        "Sigue en Telegram las noticias de IA en inglés: nuevos modelos, investigación, herramientas de programación y novedades del sector. Un sistema automatizado selecciona noticias relevantes, filtra duplicados y enlaza a las fuentes originales.",
        "En línea",
        "Abrir canal"
    ],
    "zh": [
        "AI 新闻频道",
        "在 Telegram 上关注英语人工智能新闻：模型发布、研究进展、编程工具和行业动态。自动化系统筛选相关报道、过滤重复内容，并提供原始来源链接。",
        "已上线",
        "打开频道"
    ],
    "ko-KP": [
        "인공지능 소식 통로",
        "Telegram에서 영어로 인공지능 소식을 보십시오. 모형 공개, 연구, 프로그람작성 도구와 산업동향을 다룹니다. 자동화체계가 관련 소식을 선별하고 중복을 걸러내며 원자료 련결을 제공합니다.",
        "운영중",
        "통로 열기"
    ],
    "ar": [
        "قناة أخبار الذكاء الاصطناعي",
        "تابع أخبار الذكاء الاصطناعي باللغة الإنجليزية على Telegram: إصدارات النماذج والأبحاث وأدوات البرمجة ومستجدات القطاع. يختار نظام آلي الأخبار ذات الصلة ويستبعد التكرار ويضيف روابط المصادر الأصلية.",
        "متاح",
        "فتح القناة"
    ],
    "sa": [
        "कृत्रिमबुद्धिवार्ताः",
        "Telegram मध्ये आङ्ग्लभाषायां कृत्रिमबुद्धिवार्ताः पठतु। नवीनप्रतिमानानि, अनुसन्धानं, प्रोग्रामलेखनसाधनानि उद्योगवार्ताश्च। स्वचालितव्यवस्था प्रासङ्गिकवार्ताः चिनोति, पुनरुक्तीः निष्कासयति, मूलस्रोतसां सूत्राणि ददाति।",
        "उपलब्धम्",
        "पश्यतु"
    ],
    "de": [
        "KI-Nachrichtenkanal",
        "Verfolge englischsprachige KI-Nachrichten auf Telegram: neue Modelle, Forschung, Programmierwerkzeuge und Branchenmeldungen. Ein automatisiertes System wählt relevante Artikel aus, filtert Duplikate und verlinkt die Originalquellen.",
        "Online",
        "Kanal öffnen"
    ],
    "ja": [
        "AI ニュースチャンネル",
        "Telegram で英語の AI ニュースをチェック。モデルの公開、研究、開発ツール、業界の動向を紹介します。自動化システムが関連記事を選び、重複を除外し、情報源へのリンクを掲載します。",
        "公開中",
        "チャンネルを開く"
    ],
    "hv": [
        "AI āeksios",
        "Telegram hen AI āeksios ūndegon: model, gūrēñagon se coding tools. System āeksios iēdrosa, hen ñuhor henkar gīmigon.",
        "Hēnkirī",
        "Gīmigon"
    ],
    "qya": [
        "AI sinyar",
        "Á cenë AI sinyar Telegram-essë: vinya modelar, cestië ar coding tools. I system ciltë sinyar ar tana i minyar ehteli.",
        "Latyaina",
        "Á cenë"
    ]
};

export function sanyaGptCopy(language) {
    return SANYA_GPT_COPY[language] || SANYA_GPT_COPY.en;
}
