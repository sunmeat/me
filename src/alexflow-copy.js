// Explicit translations preserve the project name and avoid automatic transliteration.
export const ALEXFLOW_COPY = {
  "it": ["Lettore musicale","Scopri musica da più cataloghi, ascolta i brani completi disponibili e crea playlist personali.","Online","Visita"],
    "en": [
        "Music Player",
        "Discover music across multiple catalogs, play available full tracks, and create your own playlists.",
        "Live",
        "Visit"
    ],
    "uk": [
        "Музичний плеєр",
        "Знаходьте музику в різних каталогах, слухайте доступні повні треки та створюйте власні плейлисти.",
        "Працює",
        "Перейти"
    ],
    "fr": [
        "Lecteur de musique",
        "Découvrez de la musique dans plusieurs catalogues, écoutez les titres disponibles en intégralité et créez vos propres playlists.",
        "En ligne",
        "Visiter"
    ],
    "pt-BR": [
        "Player de música",
        "Descubra músicas em vários catálogos, ouça as faixas completas disponíveis e crie suas próprias playlists.",
        "No ar",
        "Visitar"
    ],
    "es": [
        "Reproductor de música",
        "Descubre música en varios catálogos, escucha las pistas completas disponibles y crea tus propias listas de reproducción.",
        "En línea",
        "Visitar"
    ],
    "zh": [
        "音乐播放器",
        "在多个音乐目录中发现音乐，播放可完整收听的曲目，并创建自己的播放列表。",
        "已上线",
        "访问"
    ],
    "ko-KP": [
        "음악재생기",
        "여러 음악목록에서 음악을 찾고 리용할수 있는 전곡을 들으며 자체의 재생목록을 만들수 있습니다.",
        "운영중",
        "방문"
    ],
    "ar": [
        "مشغّل موسيقى",
        "اكتشف الموسيقى في عدة فهارس، واستمع إلى المقاطع الكاملة المتاحة، وأنشئ قوائم التشغيل الخاصة بك.",
        "متاح",
        "زيارة"
    ],
    "sa": [
        "सङ्गीतवादकः",
        "विविधसङ्गीतेषु गीतानि अन्विष्य उपलब्धानि पूर्णगीतानि शृणुत, स्वकीयान् गीतसङ्ग्रहांश्च रचयत।",
        "उपलब्धम्",
        "पश्यतु"
    ],
    "de": [
        "Musikplayer",
        "Entdecke Musik in mehreren Katalogen, höre verfügbare Titel in voller Länge und erstelle eigene Playlists.",
        "Online",
        "Besuchen"
    ],
    "ja": [
        "音楽プレーヤー",
        "複数の音楽カタログから楽曲を探し、フル再生できる曲を聴いて、自分だけのプレイリストを作成できます。",
        "公開中",
        "開く"
    ],
    "hv": [
        "Līr gīmigon",
        "Līr tolie hen gīmigon, līr paktot rȳbagon se aōha līr henkar gaomagon.",
        "Hēnkirī",
        "Gīmigon"
    ],
    "qya": [
        "Lindalë-car",
        "Hira lindalë rimbë parmassë, lasta i lindi quanta ar carë listali lindion lyen.",
        "Latyaina",
        "Á cenë"
    ]
};

export function alexflowCopy(language) {
    return ALEXFLOW_COPY[language] || ALEXFLOW_COPY.en;
}
