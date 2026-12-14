// Explicit localized Guard descriptions shared by portfolio and support.
export const GUARD_URL = "https://www.nuget.org/packages/Sunmeat.Guard/1.0.0";
export const GUARD_COPY = {
  "it": "Convalida tutto senza complicazioni. Libreria open source per .NET 8, 9, 10 e 11 con clausole di guardia e API fluida per convalidare argomenti, oggetti, collezioni, testi, numeri, file e documenti.",
  "en": "Validate everything. Complicate nothing. An open-source .NET 8, 9, 10 and 11 library for guard clauses and fluent validation of arguments, objects, collections, text, numbers, files and documents through one API.",
  "uk": "Перевіряйте все. Не ускладнюйте нічого. Бібліотека з відкритим кодом для .NET 8, 9, 10 та 11: захисні перевірки й декларативна валідація аргументів, об’єктів, колекцій, тексту, чисел, файлів і документів через єдиний API.",
  "fr": "Validez tout. Ne compliquez rien. Bibliothèque open source pour .NET 8, 9, 10 et 11, avec des clauses de garde et une API fluide unique pour valider arguments, objets, collections, textes, nombres, fichiers et documents.",
  "pt-BR": "Valide tudo. Não complique nada. Biblioteca de código aberto para .NET 8, 9, 10 e 11, com cláusulas de guarda e validação fluente de argumentos, objetos, coleções, textos, números, arquivos e documentos por uma única API.",
  "es": "Valídalo todo. No compliques nada. Biblioteca de código abierto para .NET 8, 9, 10 y 11, con cláusulas de guarda y validación fluida de argumentos, objetos, colecciones, textos, números, archivos y documentos mediante una única API.",
  "zh": "验证一切，化繁为简。适用于 .NET 8、9、10 和 11 的开源库，提供守卫子句和流式验证 API，统一验证参数、对象、集合、文本、数字、文件及文档。",
  "ko-KP": "모든것을 검증하고 복잡성을 없애십시오. .NET 8, 9, 10, 11용 공개원천 라이브라리로, 보호절과 련쇄형 검증 API를 통해 인수, 객체, 모음, 문자렬, 수, 파일, 문서를 검증합니다.",
  "ar": "تحقّق من كل شيء دون تعقيد. مكتبة مفتوحة المصدر لإصدارات .NET 8 و9 و10 و11، توفر شروط الحماية والتحقق المتسلسل من الوسائط والكائنات والمجموعات والنصوص والأعداد والملفات والمستندات عبر واجهة برمجية واحدة.",
  "sa": "सर्वं परीक्षताम्। जटिलतां मा करोतु। .NET 8, 9, 10, 11 कृते मुक्तस्रोतः ग्रन्थालयः। एकेन API द्वारा रक्षापरीक्षाः क्रमिकसत्यापनं च: तर्काः, वस्तूनि, संग्रहाः, पाठाः, संख्याः, सञ्चिकाः, लेखपत्राणि च।",
  "de": "Alles validieren. Nichts verkomplizieren. Eine Open-Source-Bibliothek für .NET 8, 9, 10 und 11 mit Guard Clauses und einer einheitlichen Fluent-API zur Validierung von Argumenten, Objekten, Sammlungen, Texten, Zahlen, Dateien und Dokumenten.",
  "ja": "すべてを検証し、複雑さは増やさない。.NET 8、9、10、11 向けのオープンソースライブラリ。ガード節と流れるような API で、引数、オブジェクト、コレクション、テキスト、数値、ファイル、文書を統一的に検証します。",
  "hv": "Tolī henkar urnegon. Sȳz se bantis daor. .NET dārys (8, 9, 10 se 11): mēre API, guard clauses se fluent validation hen henkar, udra, numbers, files se documents.",
  "qya": "Á tirë ilya nat. Á carë ilya nat lissë. Latya .NET parma (8, 9, 10 ar 11): minë API, guard clauses ar fluent validation natin, tengwin, nótin, files ar parmain."
};
export const guardDescription = language => GUARD_COPY[language] || GUARD_COPY.en;
