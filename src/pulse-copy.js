// Explicit localized Pulse descriptions shared by portfolio and support.
export const PULSE_URL = "https://www.nuget.org/packages/Sunmeat.Pulse/";
export const PULSE_COPY = {
  "it": "Ascolta il battito della tua applicazione. Libreria di logging open source per .NET 8, 9, 10 e 11 con log strutturati, temi del terminale, esportazione e destinazioni SQLite e HTTP.",
  "en": "Feel the heartbeat of your application. An extensible open-source logging library for .NET 8, 9, 10 and 11, with structured logs, terminal themes, file exports, and optional SQLite and HTTP destinations.",
  "uk": "Відчуйте серцебиття свого застосунку. Розширювана бібліотека логування з відкритим кодом для .NET 8, 9, 10 та 11: структуровані журнали, теми термінала, експорт у файли та додаткові модулі SQLite і HTTP.",
  "fr": "Ressentez le pouls de votre application. Bibliothèque de journalisation extensible et open source pour .NET 8, 9, 10 et 11 : journaux structurés, thèmes de terminal, export de fichiers et modules SQLite et HTTP facultatifs.",
  "pt-BR": "Sinta o pulso da sua aplicação. Biblioteca de logging extensível e de código aberto para .NET 8, 9, 10 e 11, com logs estruturados, temas de terminal, exportação de arquivos e destinos SQLite e HTTP opcionais.",
  "es": "Siente el pulso de tu aplicación. Biblioteca de registro extensible y de código abierto para .NET 8, 9, 10 y 11, con registros estructurados, temas de terminal, exportación a archivos y destinos SQLite y HTTP opcionales.",
  "zh": "感受应用程序的心跳。适用于 .NET 8、9、10 和 11 的可扩展开源日志库，支持结构化日志、终端主题、文件导出，以及可选的 SQLite 和 HTTP 输出模块。",
  "ko-KP": "응용프로그람의 맥박을 느껴보십시오. .NET 8, 9, 10, 11을 위한 확장 가능한 공개원천 기록 라이브라리로, 구조화된 기록, 터미널 테마, 파일 내보내기 및 선택형 SQLite, HTTP 출력 모듈을 제공합니다.",
  "ar": "اشعر بنبض تطبيقك. مكتبة تسجيل مفتوحة المصدر وقابلة للتوسعة لإصدارات .NET 8 و9 و10 و11، تدعم السجلات المنظمة وسمات الطرفية وتصدير الملفات ووحدات SQLite وHTTP الاختيارية.",
  "sa": "स्वस्य अनुप्रयोगस्य हृदयस्पन्दनम् अनुभवत। .NET 8, 9, 10, 11 कृते विस्तारयोग्यः मुक्तस्रोतः अभिलेखग्रन्थालयः। संरचिताभिलेखाः, टर्मिनल्-रूपाणि, सञ्चिकानिर्यातः, वैकल्पिकौ SQLite HTTP च।",
  "de": "Spüren Sie den Herzschlag Ihrer Anwendung. Eine erweiterbare Open-Source-Logging-Bibliothek für .NET 8, 9, 10 und 11 mit strukturierten Logs, Terminal-Themes, Dateiexport und optionalen SQLite- und HTTP-Zielen.",
  "ja": "アプリケーションの鼓動を感じよう。.NET 8、9、10、11 向けの拡張可能なオープンソースログライブラリ。構造化ログ、ターミナルテーマ、ファイル出力、オプションの SQLite・HTTP 出力に対応。",
  "hv": "Ñuha vāedar hen prūmia. Iderēptre .NET dārys, 8, 9, 10 se 11: udra, terminal vēzos, SQLite se HTTP.",
  "qya": "Á lasta i órë i carmallo. Latya tengwi-parma .NET 8, 9, 10 ar 11-n: tengwi, terminal cantari, SQLite ar HTTP."
};
export const pulseDescription = language => PULSE_COPY[language] || PULSE_COPY.en;
