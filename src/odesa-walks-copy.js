// Explicit card translations; High Valyrian and Quenya are experimental adaptations.
export const ODESA_WALKS_COPY = {
  "it": ["Simulatore di città 3D","Esplora una ricostruzione 3D di Odesa nel browser: strade storiche, monumenti, trasporti pubblici e costa del Mar Nero.","Online","Visita"],
    "en": [
        "3D City Simulator",
        "Explore a 3D recreation of Odesa in your browser. Walk through historic streets, discover landmarks, ride public transport and enjoy the Black Sea coast.",
        "Live",
        "Visit"
    ],
    "uk": [
        "3D-симулятор міста",
        "Досліджуйте тривимірну Одесу у браузері. Гуляйте історичними вулицями, відкривайте пам’ятки, подорожуйте громадським транспортом і насолоджуйтеся узбережжям Чорного моря.",
        "Працює",
        "Перейти"
    ],
    "fr": [
        "Simulateur de ville 3D",
        "Explorez une reconstitution 3D d’Odesa dans votre navigateur. Parcourez les rues historiques, découvrez les monuments, empruntez les transports en commun et profitez du littoral de la mer Noire.",
        "En ligne",
        "Visiter"
    ],
    "pt-BR": [
        "Simulador urbano 3D",
        "Explore uma recriação 3D de Odesa no navegador. Caminhe pelas ruas históricas, descubra monumentos, use o transporte público e aproveite a costa do mar Negro.",
        "No ar",
        "Visitar"
    ],
    "es": [
        "Simulador urbano 3D",
        "Explora una recreación 3D de Odesa en tu navegador. Recorre calles históricas, descubre monumentos, viaja en transporte público y disfruta de la costa del mar Negro.",
        "En línea",
        "Visitar"
    ],
    "zh": [
        "3D 城市模拟器",
        "在浏览器中探索三维重建的敖德萨。漫步历史街道，发现地标，乘坐公共交通工具，欣赏黑海海岸。",
        "已上线",
        "访问"
    ],
    "ko-KP": [
        "3차원 도시 모의체험",
        "웨브열람기에서 3차원으로 재현된 오데싸를 탐험하십시오. 력사적인 거리들을 걸으며 명소를 찾아보고 대중교통수단을 리용하며 흑해기슭을 즐길수 있습니다.",
        "운영중",
        "방문"
    ],
    "ar": [
        "محاكي مدينة ثلاثي الأبعاد",
        "استكشف إعادة بناء ثلاثية الأبعاد لمدينة أوديسا في متصفحك. تجوّل في الشوارع التاريخية، واكتشف المعالم، واستقل وسائل النقل العام، واستمتع بساحل البحر الأسود.",
        "متاح",
        "زيارة"
    ],
    "sa": [
        "त्रिविमनगरानुकरणम्",
        "जालदर्शके ओदेसानगरस्य त्रिविमरूपं पश्यतु। ऐतिहासिकमार्गेषु चरतु, स्मारकाणि पश्यतु, सार्वजनिकयानैः यात्रां करोतु, कृष्णसमुद्रस्य तटे आनन्दं लभताम्।",
        "उपलब्धम्",
        "पश्यतु"
    ],
    "de": [
        "3D-Stadtsimulator",
        "Erkunde eine 3D-Nachbildung von Odesa im Browser. Spaziere durch historische Straßen, entdecke Sehenswürdigkeiten, nutze öffentliche Verkehrsmittel und genieße die Schwarzmeerküste.",
        "Online",
        "Besuchen"
    ],
    "ja": [
        "3D 都市シミュレーター",
        "ブラウザで再現された3Dのオデーサを探索しましょう。歴史ある街並みを歩き、名所を訪れ、公共交通機関に乗り、黒海沿岸の景色を楽しめます。",
        "公開中",
        "開く"
    ],
    "hv": [
        "Qelbar jēdar",
        "Odesa qelbar 3D ūndegon. Qelbar lēdys jagon, henkar ūndegon se embar qēlos rȳbagon.",
        "Hēnkirī",
        "Gīmigon"
    ],
    "qya": [
        "Osto 3D",
        "Á cenë Odesa 3D. Á vanta i tiessen, á hirë i marallië ar á cenë i Morë Eär.",
        "Latyaina",
        "Á cenë"
    ]
};

export function odesaWalksCopy(language) {
    return ODESA_WALKS_COPY[language] || ODESA_WALKS_COPY.en;
}
