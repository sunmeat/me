// Explicit portfolio copy; High Valyrian and Quenya are experimental adaptations.
export const ALEX_HARNESS_COPY = {
    "en": [
        "AI Developer Tools",
        "An independent Windows extension pack for DeepSeek Harness Desktop: 9 preview plugins, 12 engineering skills, Ukrainian localization, prompt library and local usage statistics. Requires the original app.",
        "Preview",
        "View on GitHub"
    ],
    "uk": [
        "Інструменти AI-розробки",
        "Незалежний набір розширень для DeepSeek Harness Desktop на Windows: 9 плагінів у Preview, 12 інженерних навичок, українська локалізація, бібліотека промптів і локальна статистика використання. Потрібен оригінальний застосунок.",
        "Попередня версія",
        "Відкрити GitHub"
    ],
    "fr": [
        "Outils de développement IA",
        "Un pack indépendant d’extensions Windows pour DeepSeek Harness Desktop : 9 plugins en préversion, 12 compétences d’ingénierie, interface ukrainienne, bibliothèque de prompts et statistiques locales d’utilisation. L’application d’origine est requise.",
        "Préversion",
        "Voir sur GitHub"
    ],
    "it": [
        "Strumenti di sviluppo IA",
        "Un pacchetto indipendente di estensioni Windows per DeepSeek Harness Desktop: 9 plugin in anteprima, 12 competenze ingegneristiche, localizzazione ucraina, libreria di prompt e statistiche locali di utilizzo. Richiede l’app originale.",
        "Anteprima",
        "Apri GitHub"
    ],
    "es": [
        "Herramientas de desarrollo con IA",
        "Un paquete independiente de extensiones para DeepSeek Harness Desktop en Windows: 9 plugins en versión preliminar, 12 habilidades de ingeniería, interfaz en ucraniano, biblioteca de prompts y estadísticas locales de uso. Requiere la aplicación original.",
        "Vista previa",
        "Ver en GitHub"
    ],
    "pt-BR": [
        "Ferramentas de desenvolvimento com IA",
        "Um pacote independente de extensões para DeepSeek Harness Desktop no Windows: 9 plugins em prévia, 12 habilidades de engenharia, localização em ucraniano, biblioteca de prompts e estatísticas locais de uso. Requer o aplicativo original.",
        "Prévia",
        "Ver no GitHub"
    ],
    "zh": [
        "AI 开发工具",
        "适用于 Windows 上 DeepSeek Harness Desktop 的独立扩展包：9 个预览版插件、12 项工程技能、乌克兰语本地化、提示词库及本地使用统计。需单独安装原应用。",
        "预览版",
        "在 GitHub 查看"
    ],
    "ko-KP": [
        "인공지능 개발도구",
        "Windows용 DeepSeek Harness Desktop의 독립적인 확장묶음으로 시험판 플러그인 9개, 공학기술 12개, 우크라이나어 인터페이스, 프롬프트 자료집과 국부적 리용통계를 제공합니다. 원래 응용프로그람이 필요합니다.",
        "시험판",
        "GitHub에서 보기"
    ],
    "ar": [
        "أدوات تطوير بالذكاء الاصطناعي",
        "حزمة إضافات مستقلة لتطبيق DeepSeek Harness Desktop على Windows: 9 إضافات تجريبية، و12 مهارة هندسية، وواجهة أوكرانية، ومكتبة أوامر نصية، وإحصاءات استخدام محلية. تتطلب التطبيق الأصلي.",
        "نسخة معاينة",
        "عرض على GitHub"
    ],
    "sa": [
        "कृत्रिमबुद्धिविकासोपकरणानि",
        "Windows मध्ये DeepSeek Harness Desktop कृते स्वतन्त्रविस्तारसङ्ग्रहः। ९ परीक्षणविस्ताराः, १२ अभियान्त्रिककौशलानि, युक्रेनीभाषा, निर्देशसङ्ग्रहः, स्थानीयप्रयोगसङ्ख्या च। मूलानुप्रयोगः आवश्यकः।",
        "परीक्षणसंस्करणम्",
        "GitHub मध्ये पश्यतु"
    ],
    "de": [
        "KI-Entwicklungswerkzeuge",
        "Ein unabhängiges Windows-Erweiterungspaket für DeepSeek Harness Desktop: 9 Plugins in der Vorschau, 12 Engineering-Skills, ukrainische Lokalisierung, Prompt-Bibliothek und lokale Nutzungsstatistiken. Die Originalanwendung wird benötigt.",
        "Vorschau",
        "Auf GitHub ansehen"
    ],
    "ja": [
        "AI 開発ツール",
        "Windows 版 DeepSeek Harness Desktop 向けの独立した拡張パック。プレビュー版プラグイン9個、エンジニアリングスキル12個、ウクライナ語対応、プロンプト集、ローカル利用統計を収録。本体アプリが別途必要です。",
        "プレビュー",
        "GitHub で見る"
    ],
    "hv": [
        "AI gōntan henkar",
        "DeepSeek Harness Desktop se Windows: 9 plugins (Preview), 12 engineering skills, Ukrainian UI, prompt library se local usage statistics. Original DeepSeek Harness required.",
        "Preview",
        "GitHub gīmigon"
    ],
    "qya": [
        "AI carmar",
        "Alex Harness ná an DeepSeek Harness Desktop mi Windows: 9 plugins (Preview), 12 engineering skills, Ukrainian UI, prompt library ar local usage statistics. I yesta carma DeepSeek Harness ná maura.",
        "Preview",
        "Á cenë GitHub"
    ]
};

export function alexHarnessCopy(language) {
    return ALEX_HARNESS_COPY[language] || ALEX_HARNESS_COPY.en;
}
