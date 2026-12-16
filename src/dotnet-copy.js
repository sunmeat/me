import {synapseCopy} from "./synapse-copy.js";
// Descriptions follow the public READMEs; package names and CLI commands are not translated.
// High Valyrian and Quenya use experimental headings with English technical terminology.
export const packages = [
 ["Diff","diff","1.0.0","⇄","#0078d4"],
 ["Forge","forge","1.0.0","✦","#e56a35"],
 ["Guard","guard","1.0.0","✓","#087f70"],
 ["Lens","lens","1.0.0","◎","#536dce"],
 ["Lens.Raster","lens","1.0.0","▧","#a54fb8"],
 ["Lens.Roslyn","lens","1.0.0","{ }","#0067b8"],
 ["Morph","morph","1.0.0","◇","#b75096"],
 ["Prism","prism","1.0.2","△","#7048ce"],
 ["Pulse","pulse","1.0.0","∿","#ca415b"],
 ["Signal","signal","1.0.0","↗","#c49a39"],
 ["Vault","vault","1.0.0","▣","#26a7a0"],
 ["Nexus","nexus","1.0.0","↔","#398fdb"],
 ["Portal","portal","1.0.0","▱","#38bdf8"],
 ["Flux","flux","1.0.0","⇋","#bc8cff"],
 ["Synapse","synapse","1.0.0","✳","#76e3ba"],
 ["Scribe","scribe","1.0.0","▤","#e5a76c"]
];
const copy = {
 it: [
  "Librerie per lo sviluppo .NET quotidiano|Meno codice ripetitivo, più tempo per creare.|Ho creato questo ecosistema per raccogliere attività di sviluppo comuni in piccoli strumenti riutilizzabili: convalida, trasformazione dei dati, test, analisi dell’architettura e osservabilità delle applicazioni. Ogni libreria può essere utilizzata indipendentemente in progetti .NET nuovi o esistenti.|Esplora i pacchetti|Installazione|Codice e documentazione|Torna alla home|9 pacchetti · MIT · .NET 8–11",
  "Confronto dei dati|Confronta oggetti, testo, JSON, XML, byte, file e directory. Modifiche strutturate, patch reversibili e report HTML facilitano audit, test di regressione e revisione delle configurazioni.",
  "Dati di test sintetici|Genera profili localizzati e popola modelli C# con seed riproducibili. Dataset correlati, casi limite, scenari ed esportazioni permettono di creare demo e test ripetibili senza dati personali reali.",
  "Convalida degli input|Usa clausole di guardia, controlli booleani e validatori fluenti per argomenti, modelli, collezioni e documenti. Le regole condizionali e annidate semplificano la manutenzione delle API e della logica di business.",
  "Analisi dell’architettura|Esamina tipi .NET e metadati degli assembly, esplora API pubbliche e genera diagrammi UML o report offline. Utile per onboarding, documentazione e revisione dell’architettura.",
  "Esportazione raster dei diagrammi|Esporta i diagrammi Lens in PNG o JPEG ad alta risoluzione, preservando geometria e temi. Utile per presentazioni, documentazione e condivisione dei diagrammi UML.",
  "Analisi del codice C#|Analizza codice C#, progetti SDK e soluzioni con Roslyn. Esamina diagnostica, chiamate, dipendenze e metriche; verifica regole architetturali e genera report o schemi di progetto.",
  "Mappatura degli oggetti|Mappa DTO e record, converti tipi, clona grafi supportati e unisci collezioni. Aggiornamenti parziali con campi autorizzati e piani di mappatura riducono il codice ripetitivo e controllano quali campi possono cambiare.",
  "Serializzazione|Usa un’unica API per Prism Binary, JSON, XML, YAML, TOML e CBOR. Scegli il formato per configurazione, scambio o archiviazione dei dati senza mantenere interfacce separate.",
  "Logging strutturato|Registra eventi strutturati su console e file con temi e scope. Rotazione, oscuramento dei dati e report HTML offline aiutano nella diagnostica; pacchetti opzionali aggiungono SQLite, HTTP e integrazione ASP.NET Core."
],
 en: [
 "Libraries for everyday .NET development|Less repetitive code. More time to build.|I created this ecosystem to bring common development tasks into small, reusable tools: validating input, transforming data, testing, inspecting architecture and observing applications. Each library can be used independently in a new or existing .NET project.|Explore the packages|Installation|Source & documentation|Back to home|9 packages · MIT · .NET 8–11",
 "Data comparison|Compare objects, text, JSON, XML, bytes, files and directories. Structured changes, reversible patches and HTML reports help with audits, regression tests and configuration reviews.",
 "Synthetic test data|Generate localized profiles and populate C# models with reproducible seeds. Related datasets, boundary cases, scenarios and exports help build demos and repeatable tests without real personal data.",
 "Input validation|Use guard clauses, boolean checks and fluent validators for arguments, models, collections and documents. Conditional and nested rules make API boundaries and business logic easier to maintain.",
 "Architecture inspection|Inspect .NET types and assembly metadata, explore public APIs and generate UML diagrams or offline reports. Useful for onboarding, documentation and architecture reviews.",
 "Raster diagram export|Export Lens diagrams as high-resolution PNG or JPEG, retaining geometry and themes. Useful for presentations, documentation and sharing UML with people who do not need a diagram editor.",
 "C# source analysis|Analyze C# source, SDK projects and solutions with Roslyn. Examine diagnostics, calls, dependencies and metrics; check architecture rules and generate reports or project blueprints.",
 "Object mapping|Map DTOs and records, convert types, clone supported graphs and merge collections. Allowlisted partial updates and mapping plans help reduce boilerplate and control which fields may change.",
 "Serialization|Use one API for Prism Binary, JSON, XML, YAML, TOML and CBOR. Choose formats for configuration, data exchange or storage without maintaining a separate serialization interface for each.",
 "Structured logging|Log to the console and files with themes, scopes and structured events. Rotation, redaction and offline HTML reports help diagnose behavior; optional packages add SQLite, HTTP and ASP.NET Core integration."
 ],
 uk: [
 "Бібліотеки для щоденної .NET-розробки|Менше повторюваного коду. Більше часу на створення.|Я створив екосистему, щоб об’єднати типові завдання розробки в невеликі повторно використовувані інструменти: валідацію, перетворення даних, тестування, аналіз архітектури та спостереження за застосунками. Кожну бібліотеку можна використовувати незалежно в нових і наявних .NET-проєктах.|Переглянути пакети|Встановлення|Код і документація|На головну|9 пакетів · MIT · .NET 8–11",
 "Порівняння даних|Порівнюйте об’єкти, текст, JSON, XML, байти, файли й каталоги. Структуровані зміни, зворотні патчі та HTML-звіти допомагають в аудиті, регресійних тестах і перевірці конфігурацій.",
 "Генерація тестових даних|Створюйте локалізовані синтетичні профілі й заповнюйте C#-моделі з відтворюваним seed. Пов’язані набори, граничні випадки, сценарії та експорт корисні для демо й тестів без реальних персональних даних.",
 "Валідація|Перевіряйте аргументи, моделі, колекції та документи за допомогою guard clauses, булевих перевірок і fluent-правил. Умовні та вкладені правила спрощують підтримку API й бізнес-логіки.",
 "Аналіз архітектури|Досліджуйте типи .NET, метадані збірок та публічні API; будуйте UML і автономні звіти. Корисно для знайомства з кодом, документації та архітектурного рев’ю.",
 "Растровий експорт UML|Зберігайте діаграми Lens у PNG або JPEG високої роздільності зі збереженням геометрії й тем. Зручно для презентацій, документації та обміну діаграмами.",
 "Аналіз коду C#|Аналізуйте код C#, SDK-проєкти та рішення через Roslyn. Досліджуйте діагностику, виклики, залежності й метрики, перевіряйте архітектурні правила та формуйте звіти чи шаблони проєктів.",
 "Перетворення об’єктів|Мапте DTO й records, конвертуйте типи, клонуйте підтримувані графи та об’єднуйте колекції. Списки дозволених полів і плани мапінгу допомагають скоротити шаблонний код і контролювати оновлення.",
 "Серіалізація|Єдиний API для Prism Binary, JSON, XML, YAML, TOML і CBOR. Обирайте формат для конфігурацій, обміну або зберігання даних без окремого інтерфейсу для кожного.",
 "Структуроване логування|Логи в консоль і файли з темами, контекстом та структурованими подіями. Ротація, маскування секретів і автономні HTML-звіти допомагають діагностиці; додаткові пакети додають SQLite, HTTP та ASP.NET Core."
 ],
 fr: [
 "Des bibliothèques pour le développement .NET|Moins de code répétitif. Plus de temps pour créer.|J’ai créé cet écosystème pour réunir les tâches courantes dans des outils réutilisables : validation, transformation, tests, analyse d’architecture et observation des applications. Chaque bibliothèque s’utilise indépendamment dans un projet .NET nouveau ou existant.|Découvrir les packages|Installation|Code et documentation|Retour à l’accueil|9 packages · MIT · .NET 8–11",
 "Comparaison de données|Comparez objets, texte, JSON, XML, octets, fichiers et dossiers. Les changements structurés, correctifs réversibles et rapports HTML facilitent les audits et tests de régression.",
 "Données de test synthétiques|Générez des profils localisés et des modèles C# avec une graine reproductible. Les jeux de données liés, cas limites, scénarios et exports servent aux démonstrations et aux tests sans données personnelles réelles.",
 "Validation|Vérifiez arguments, modèles, collections et documents avec des clauses de garde, tests booléens et règles fluides. Les règles conditionnelles et imbriquées simplifient les API.",
 "Inspection d’architecture|Inspectez types .NET, métadonnées d’assemblies et API publiques. Produisez des diagrammes UML et des rapports hors ligne pour documenter et examiner le code.",
 "Export raster UML|Exportez les diagrammes Lens en PNG ou JPEG haute résolution en conservant thèmes et géométrie. Idéal pour les présentations et la documentation.",
 "Analyse du code C#|Analysez sources, projets SDK et solutions via Roslyn. Examinez diagnostics, appels, dépendances et métriques ; vérifiez les règles d’architecture et générez des rapports ou plans de projet.",
 "Transformation d’objets|Mappez DTO et records, convertissez les types, clonez les graphes pris en charge et fusionnez les collections. Les mises à jour autorisées et plans de mapping réduisent le code répétitif.",
 "Sérialisation|Une API pour Prism Binary, JSON, XML, YAML, TOML et CBOR. Choisissez un format de configuration, d’échange ou de stockage sans multiplier les interfaces.",
 "Journalisation structurée|Journalisez dans la console et les fichiers avec thèmes et contextes. Rotation, masquage des secrets et rapports HTML hors ligne facilitent le diagnostic ; des extensions ajoutent SQLite, HTTP et ASP.NET Core."
 ],
 de: [
 "Bibliotheken für die tägliche .NET-Entwicklung|Weniger Routinecode. Mehr Zeit zum Entwickeln.|Ich habe dieses Ökosystem entwickelt, um Validierung, Datentransformation, Tests, Architekturanalyse und Anwendungsbeobachtung in wiederverwendbare Werkzeuge zu bündeln. Jede Bibliothek lässt sich eigenständig in neue und bestehende .NET-Projekte integrieren.|Pakete entdecken|Installation|Quellcode und Dokumentation|Zur Startseite|9 Pakete · MIT · .NET 8–11",
 "Datenvergleich|Vergleichen Sie Objekte, Text, JSON, XML, Bytes, Dateien und Verzeichnisse. Strukturierte Änderungen, umkehrbare Patches und HTML-Berichte helfen bei Audits und Regressionstests.",
 "Synthetische Testdaten|Erzeugen Sie lokalisierte Profile und C#-Modelle mit reproduzierbaren Seeds. Verknüpfte Datensätze, Grenzfälle, Szenarien und Exporte erleichtern Tests ohne echte personenbezogene Daten.",
 "Validierung|Prüfen Sie Argumente, Modelle, Sammlungen und Dokumente per Guard Clauses, booleschen Prüfungen und Fluent-Regeln. Bedingte und verschachtelte Regeln vereinfachen APIs.",
 "Architekturanalyse|Untersuchen Sie .NET-Typen, Assembly-Metadaten und öffentliche APIs. UML-Diagramme und Offline-Berichte unterstützen Dokumentation und Architektur-Reviews.",
 "Rasterexport für UML|Exportieren Sie Lens-Diagramme als hochauflösendes PNG oder JPEG mit unverändertem Layout und Farbschema. Ideal für Präsentationen und Dokumentation.",
 "C#-Quellcodeanalyse|Analysieren Sie C#-Quellen, SDK-Projekte und Lösungen mit Roslyn. Prüfen Sie Diagnosen, Aufrufe, Abhängigkeiten, Metriken und Architekturregeln; erzeugen Sie Berichte und Projektvorlagen.",
 "Objekttransformation|Mappen Sie DTOs und Records, konvertieren Sie Typen, klonen Sie unterstützte Graphen und führen Sie Sammlungen zusammen. Erlaubnislisten für Teilupdates und Mapping-Pläne reduzieren Routinecode.",
 "Serialisierung|Eine API für Prism Binary, JSON, XML, YAML, TOML und CBOR. Wählen Sie Formate für Konfiguration, Datenaustausch oder Speicherung ohne separate Schnittstellen.",
 "Strukturiertes Logging|Protokollieren Sie in Konsole und Dateien mit Themen und Kontext. Rotation, Maskierung und Offline-HTML-Berichte helfen bei der Diagnose; Erweiterungen bieten SQLite, HTTP und ASP.NET Core."
 ],
 es: [
 "Bibliotecas para el desarrollo .NET diario|Menos código repetitivo. Más tiempo para crear.|Creé este ecosistema para reunir tareas habituales en herramientas reutilizables: validación, transformación de datos, pruebas, análisis de arquitectura y observación de aplicaciones. Cada biblioteca se puede utilizar de forma independiente en proyectos .NET nuevos o existentes.|Explorar paquetes|Instalación|Código y documentación|Volver al inicio|9 paquetes · MIT · .NET 8–11",
 "Comparación de datos|Compara objetos, texto, JSON, XML, bytes, archivos y carpetas. Los cambios estructurados, parches reversibles e informes HTML ayudan con auditorías y pruebas de regresión.",
 "Datos sintéticos de prueba|Genera perfiles localizados y rellena modelos C# con semillas reproducibles. Los datos relacionados, casos límite, escenarios y exportaciones permiten probar sin datos personales reales.",
 "Validación|Comprueba argumentos, modelos, colecciones y documentos con cláusulas de guarda, comprobaciones booleanas y reglas fluidas. Las reglas condicionales y anidadas simplifican las API.",
 "Inspección de arquitectura|Inspecciona tipos .NET, metadatos de ensamblados y API públicas. Genera UML e informes sin conexión para documentar y revisar la arquitectura.",
 "Exportación raster UML|Exporta diagramas Lens a PNG o JPEG de alta resolución conservando geometría y temas. Útil para presentaciones, documentación y difusión.",
 "Análisis de código C#|Analiza código, proyectos SDK y soluciones mediante Roslyn. Examina diagnósticos, llamadas, dependencias y métricas; verifica reglas de arquitectura y genera informes o plantillas de proyectos.",
 "Transformación de objetos|Mapea DTO y records, convierte tipos, clona grafos compatibles y combina colecciones. Las actualizaciones con campos permitidos y planes de mapeo reducen código repetitivo.",
 "Serialización|Una API para Prism Binary, JSON, XML, YAML, TOML y CBOR. Elige formatos para configuración, intercambio o almacenamiento sin interfaces separadas.",
 "Registro estructurado|Registra en consola y archivos con temas y contexto. La rotación, ocultación de secretos e informes HTML sin conexión ayudan al diagnóstico; extensiones añaden SQLite, HTTP y ASP.NET Core."
 ],
 "pt-BR": [
 "Bibliotecas para o desenvolvimento .NET diário|Menos código repetitivo. Mais tempo para criar.|Criei este ecossistema para reunir tarefas comuns em ferramentas reutilizáveis: validação, transformação, testes, análise de arquitetura e observação de aplicações. Cada biblioteca funciona de forma independente em projetos .NET novos ou existentes.|Explorar pacotes|Instalação|Código e documentação|Voltar ao início|9 pacotes · MIT · .NET 8–11",
 "Comparação de dados|Compare objetos, texto, JSON, XML, bytes, arquivos e diretórios. Alterações estruturadas, patches reversíveis e relatórios HTML ajudam em auditorias e testes de regressão.",
 "Dados sintéticos para testes|Gere perfis localizados e preencha modelos C# com sementes reproduzíveis. Conjuntos relacionados, casos-limite, cenários e exportações permitem testes sem dados pessoais reais.",
 "Validação|Valide argumentos, modelos, coleções e documentos com guard clauses, verificações booleanas e regras fluentes. Regras condicionais e aninhadas simplificam as APIs.",
 "Inspeção de arquitetura|Inspecione tipos .NET, metadados de assemblies e APIs públicas. Gere UML e relatórios offline para documentação e revisão arquitetural.",
 "Exportação raster de UML|Exporte diagramas Lens em PNG ou JPEG de alta resolução preservando geometria e temas. Útil para apresentações e documentação.",
 "Análise de código C#|Analise código, projetos SDK e soluções com Roslyn. Examine diagnósticos, chamadas, dependências e métricas; verifique regras arquiteturais e gere relatórios ou modelos de projeto.",
 "Transformação de objetos|Mapeie DTOs e records, converta tipos, clone grafos compatíveis e combine coleções. Atualizações com campos permitidos e planos de mapeamento reduzem código repetitivo.",
 "Serialização|Uma API para Prism Binary, JSON, XML, YAML, TOML e CBOR. Escolha formatos para configuração, troca ou armazenamento sem interfaces separadas.",
 "Logging estruturado|Registre eventos no console e em arquivos com temas e contexto. Rotação, ocultação de segredos e relatórios HTML offline ajudam no diagnóstico; extensões adicionam SQLite, HTTP e ASP.NET Core."
 ],
 zh: [
 "面向日常 .NET 开发的类库|少写重复代码，多花时间创造。|我创建这个生态系统，是为了将常见开发任务封装为可复用工具：验证、数据转换、测试、架构分析和应用观测。每个库都可独立用于新建或现有的 .NET 项目。|探索软件包|安装|源码与文档|返回首页|9 个软件包 · MIT · .NET 8–11",
 "数据比较|比较对象、文本、JSON、XML、字节、文件和目录。结构化变更、可逆补丁和 HTML 报告便于审计、回归测试和配置检查。",
 "合成测试数据|通过可复现的随机种子生成本地化档案并填充 C# 模型。关联数据集、边界案例、场景和导出功能让演示与测试不必使用真实个人数据。",
 "输入验证|使用保护子句、布尔检查和流式规则验证参数、模型、集合和文档。条件与嵌套规则简化 API 和业务逻辑的维护。",
 "架构检查|检查 .NET 类型、程序集元数据和公共 API，生成 UML 与离线报告，便于理解代码、编写文档和评审架构。",
 "UML 位图导出|将 Lens 图表导出为高分辨率 PNG 或 JPEG，保留布局和主题，适用于演示、文档和分享。",
 "C# 源码分析|使用 Roslyn 分析源码、SDK 项目和解决方案。检查诊断、调用、依赖和度量指标，验证架构规则并生成报告或项目蓝图。",
 "对象转换|映射 DTO 和记录类型、转换类型、克隆受支持的对象图及合并集合。字段白名单和映射计划减少样板代码并控制局部更新。",
 "序列化|通过统一 API 使用 Prism Binary、JSON、XML、YAML、TOML 和 CBOR，无需为配置、交换或存储分别维护序列化接口。",
 "结构化日志|带主题和上下文的控制台及文件日志。日志轮转、敏感信息遮蔽和离线 HTML 报告帮助排查问题；扩展包支持 SQLite、HTTP 和 ASP.NET Core。"
 ],
 ja: [
 "日々の .NET 開発を支えるライブラリ|繰り返しのコードを減らし、創造に時間を。|入力検証、データ変換、テスト、アーキテクチャ分析、アプリの観測といった日常の作業を再利用可能なツールにまとめるため、このエコシステムを開発しました。各ライブラリは新規・既存の .NET プロジェクトで独立して利用できます。|パッケージを見る|インストール|ソースとドキュメント|ホームに戻る|9 パッケージ · MIT · .NET 8–11",
 "データ比較|オブジェクト、テキスト、JSON、XML、バイト、ファイル、ディレクトリを比較。構造化された差分、可逆パッチ、HTML レポートで監査や回帰テストを支援します。",
 "合成テストデータ|再現可能なシードで地域に合わせたプロフィールや C# モデルを生成。関連データ、境界値、シナリオ、エクスポートにより実在する個人データを使わずにテストできます。",
 "入力検証|ガード節、真偽値チェック、流れるような API で引数、モデル、コレクション、文書を検証。条件付き・入れ子のルールで API の保守を簡潔にします。",
 "アーキテクチャ調査|.NET 型、アセンブリのメタデータ、公開 API を調査。UML とオフラインレポートを生成し、文書化やレビューに活用できます。",
 "UML ラスター出力|Lens の図をレイアウトやテーマを保った高解像度 PNG、JPEG として出力。プレゼンやドキュメント、共有に便利です。",
 "C# ソース解析|Roslyn で C# ソース、SDK プロジェクト、ソリューションを解析。診断、呼び出し、依存関係、メトリクス、設計ルールを確認し、レポートやプロジェクト設計図を生成します。",
 "オブジェクト変換|DTO や record をマッピングし、型変換、対応するグラフの複製、コレクションのマージを実行。許可リストとマッピング計画で更新を制御します。",
 "シリアル化|Prism Binary、JSON、XML、YAML、TOML、CBOR を統一 API で扱います。設定、データ交換、保存ごとに別のインターフェースを維持する必要がありません。",
 "構造化ログ|テーマとコンテキストを備えたコンソール・ファイルログ。ローテーション、秘密情報のマスク、オフライン HTML レポートで診断を支援し、拡張で SQLite、HTTP、ASP.NET Core に対応します。"
 ],
 "ko-KP": [
 "일상적인 .NET 개발을 위한 라이브러리|반복 코드는 줄이고 창조에 시간을 쓰십시오.|검증, 자료변환, 시험, 구조분석, 응용프로그람 관찰과 같은 일상적인 작업을 재사용 가능한 도구로 묶기 위해 이 생태계를 만들었습니다. 각 라이브러리는 새 .NET 프로그람과 기존 프로그람에서 독립적으로 쓸 수 있습니다.|꾸러미 살펴보기|설치|원천코드와 문서|첫 페지로|9개 꾸러미 · MIT · .NET 8–11",
 "자료 비교|객체, 본문, JSON, XML, 바이트, 파일, 등록부를 비교합니다. 구조화된 변경사항, 되돌릴 수 있는 패치와 HTML 보고서는 검사와 회귀시험에 도움이 됩니다.",
 "합성 시험자료|재현 가능한 씨앗값으로 지역화된 인물자료와 C# 모델을 생성합니다. 련관 자료집합, 경계값, 시나리오와 내보내기를 통해 실제 개인정보 없이 시험할 수 있습니다.",
 "입력 검증|보호절, 론리검사와 연쇄규칙으로 인수, 모델, 집합과 문서를 검증합니다. 조건부 및 중첩 규칙은 API 보수를 쉽게 합니다.",
 "구조 검사|.NET 형식, 어셈블리 메타자료와 공개 API를 검사하고 UML 및 오프라인 보고서를 생성합니다. 코드 학습과 구조 검토에 유용합니다.",
 "UML 화상 내보내기|Lens 도표를 배치와 색상을 유지한 고해상도 PNG, JPEG로 저장합니다. 발표와 문서 작성에 유용합니다.",
 "C# 원천 분석|Roslyn으로 C# 원천, SDK 프로젝트와 솔루션을 분석합니다. 진단, 호출, 의존성, 측정값과 구조규칙을 검토하고 보고서나 프로젝트 설계도를 생성합니다.",
 "객체 변환|DTO와 record를 매핑하고 형식변환, 지원되는 그래프의 복제와 집합 병합을 수행합니다. 허용된 부분 갱신과 매핑 계획으로 반복 코드를 줄입니다.",
 "직렬화|Prism Binary, JSON, XML, YAML, TOML, CBOR를 하나의 API로 처리합니다. 설정, 자료교환, 저장에 알맞은 형식을 선택합니다.",
 "구조화된 기록|테마와 문맥이 있는 콘솔 및 파일 기록을 제공합니다. 순환저장, 비밀값 가림, 오프라인 HTML 보고서로 진단하며 확장 꾸러미는 SQLite, HTTP, ASP.NET Core를 지원합니다."
 ],
 ar: [
 "مكتبات لتطوير .NET اليومي|شيفرة متكررة أقل، ووقت أكبر للإبداع.|أنشأت هذه المنظومة لجمع مهام التطوير الشائعة في أدوات قابلة لإعادة الاستخدام: التحقق من المدخلات، وتحويل البيانات، والاختبار، وتحليل البنية، ومراقبة التطبيقات. يمكن استخدام كل مكتبة بشكل مستقل في مشاريع .NET الجديدة والقائمة.|استكشف الحزم|التثبيت|الشيفرة والتوثيق|العودة إلى الرئيسية|9 حزم · MIT · .NET 8–11",
 "مقارنة البيانات|قارن الكائنات والنصوص وJSON وXML والبايتات والملفات والمجلدات. تساعد التغييرات المهيكلة والرقع القابلة للعكس وتقارير HTML في التدقيق واختبارات الانحدار.",
 "بيانات اختبار اصطناعية|ولّد ملفات تعريف محلية واملأ نماذج C# ببذور قابلة لإعادة الإنتاج. تتيح مجموعات البيانات المترابطة والحالات الحدية والسيناريوهات والتصدير الاختبار دون بيانات شخصية حقيقية.",
 "التحقق من المدخلات|تحقق من الوسائط والنماذج والمجموعات والمستندات باستخدام شروط الحماية والفحوص المنطقية وقواعد متسلسلة. تبسط القواعد الشرطية والمتداخلة صيانة واجهات API.",
 "فحص البنية|افحص أنواع .NET والبيانات الوصفية للتجميعات وواجهات API العامة. أنشئ مخططات UML وتقارير تعمل دون اتصال لتوثيق البنية ومراجعتها.",
 "تصدير مخططات UML|صدّر مخططات Lens بصيغة PNG أو JPEG عالية الدقة مع الحفاظ على التخطيط والألوان، للعروض والتوثيق والمشاركة.",
 "تحليل شيفرة C#|حلل الشيفرة ومشاريع SDK والحلول باستخدام Roslyn. افحص التشخيصات والاستدعاءات والتبعيات والمقاييس وقواعد البنية، وأنشئ تقارير أو مخططات للمشاريع.",
 "تحويل الكائنات|اربط DTO وrecords وحوّل الأنواع واستنسخ الرسوم المدعومة وادمج المجموعات. تقلل قوائم الحقول المسموح بها وخطط الربط الشيفرة المتكررة.",
 "تسلسل البيانات|واجهة موحدة لـ Prism Binary وJSON وXML وYAML وTOML وCBOR. اختر تنسيق الإعداد أو التبادل أو التخزين دون واجهات منفصلة.",
 "السجلات المهيكلة|سجّل الأحداث في الطرفية والملفات مع السمات والسياق. يساعد تدوير السجلات وإخفاء الأسرار وتقارير HTML دون اتصال في التشخيص؛ وتضيف الحزم الاختيارية SQLite وHTTP وASP.NET Core."
 ],
 sa: [
 ".NET विकासाय ग्रन्थालयाः|पुनरुक्तः कोडः न्यूनः, सर्जनाय अधिकः कालः।|सत्यापनं दत्तांशपरिवर्तनं परीक्षणं रचनाविश्लेषणं च सुकरं कर्तुं मया Sunmeat निर्मितम्। प्रत्येकं ग्रन्थालयं .NET योजनायां स्वतन्त्रतया प्रयोज्यम्।|सङ्कुलानि पश्यतु|स्थापनम्|मूलकोडः विवरणं च|मुखपृष्ठं गच्छतु|९ सङ्कुलानि · MIT · .NET 8–11",
 "दत्तांशतुलना|वस्तूनि पाठं JSON XML सञ्चिकाश्च तुलयतु। परिवर्तनसूची, प्रत्यावर्तनीय patch तथा HTML विवरणं परीक्षणाय उपयोगीनि।",
 "कृत्रिमपरीक्षणदत्तांशः|स्थानीयदत्तांशं C# प्रतिमानानि च समान seed द्वारा पुनः सृजतु। सम्बन्धितदत्तांशः सीमापरीक्षणं निर्यातश्च वास्तविकव्यक्तिदत्तांशं विना परीक्षणाय।",
 "सत्यापनम्|तर्कान् प्रतिमानानि सङ्ग्रहान् पत्राणि च guard तथा fluent नियमैः परीक्षतु। सशर्ताः अन्तर्निहिताश्च नियमाः API रक्षणं सरलं कुर्वन्ति।",
 "रचनाविश्लेषणम्|.NET प्रकारान् assembly विवरणं सार्वजनिक API च परीक्षतु। UML चित्राणि offline विवरणानि च शिक्षणाय दस्तावेजाय।",
 "UML चित्रनिर्यातः|Lens चित्राणि PNG JPEG रूपेण उच्चविभेदने रक्षतु। प्रस्तुतिषु दस्तावेजेषु च उपयोगी।",
 "C# मूलकोडविश्लेषणम्|Roslyn द्वारा C# SDK योजनाः च परीक्षतु। दोषसूची आह्वानानि आश्रयाः मापनानि च; रचनानियमाः विवरणानि च।",
 "वस्तुपरिवर्तनम्|DTO record मानचित्रणं प्रकारपरिवर्तनं प्रतिलिपिं सङ्ग्रहमेलनं च करोतु। अनुमतक्षेत्रसूची आंशिकपरिवर्तनं नियच्छति।",
 "क्रमबद्धीकरणम्|Prism Binary JSON XML YAML TOML CBOR च एकेन API द्वारा। विन्यासाय आदानप्रदानाय सञ्चयाय च रूपं वृणोतु।",
 "संरचितलेखनम्|console सञ्चिकासु च घटनाः लिखतु। rotation रहस्यावरणम् offline HTML विवरणं च निदानाय; विस्तारैः SQLite HTTP ASP.NET Core।"
 ],
 hv: ["Sȳz dārys .NET|Arlie dārys, sȳz kostilus.|Sunmeat: dārys se gīmigon. .NET dārys: validation, data transformation, testing, architecture se logging.|NuGet hen urnegon|Gūrogon|Dārys se udra|Arlī lenton|9 NuGet · MIT · .NET 8–11"],
 qya: ["Carmar an .NET|Mínë carmë, amba lúmë.|Sunmeat carmanyë an danyalë, vista, tyestië, carmangolë ar tengwelë. Ilca carma an .NET.|Á cenë i carmar|Á mapa|Carmë ar tengwar|Nanwenna marenna|9 carmar · MIT · .NET 8–11"]
};
const vaultCopy={
 "it": "Crittografia e segreti|Cifratura autenticata, hashing delle password e archiviazione locale dei segreti per .NET. Usa AES-GCM o ChaCha20-Poly1305, Argon2id, firme digitali e file cifrati tramite un’unica API.",
 "en": "Cryptography and secrets|Authenticated encryption, password hashing and local secret storage for .NET. Use AES-GCM or ChaCha20-Poly1305, Argon2id, signatures and encrypted files through a unified API.",
 "uk": "Криптографія та секрети|Автентифіковане шифрування, хешування паролів і локальне сховище секретів. AES-GCM, ChaCha20-Poly1305, Argon2id, цифрові підписи та шифрування файлів через єдиний API.",
 "fr": "Cryptographie et secrets|Chiffrement authentifié, hachage des mots de passe et stockage local des secrets. AES-GCM, ChaCha20-Poly1305, Argon2id, signatures et fichiers chiffrés via une API.",
 "de": "Kryptografie und Geheimnisse|Authentifizierte Verschlüsselung, Passwort-Hashing und lokaler Geheimnisspeicher. AES-GCM, ChaCha20-Poly1305, Argon2id, Signaturen und Dateiverschlüsselung.",
 "es": "Criptografía y secretos|Cifrado autenticado, hash de contraseñas y almacenamiento local de secretos. AES-GCM, ChaCha20-Poly1305, Argon2id, firmas y cifrado de archivos.",
 "pt-BR": "Criptografia e segredos|Criptografia autenticada, hash de senhas e armazenamento local de segredos. AES-GCM, ChaCha20-Poly1305, Argon2id, assinaturas e arquivos criptografados.",
 "zh": "密码学与机密|认证加密、密码哈希和本地机密存储。统一 API 支持 AES-GCM、ChaCha20-Poly1305、Argon2id、数字签名和文件加密。",
 "ja": "暗号化とシークレット|認証付き暗号化、パスワードハッシュ、ローカルの秘密情報保管。AES-GCM、ChaCha20-Poly1305、Argon2id、署名、ファイル暗号化に対応。",
 "ko-KP": "암호화와 비밀자료|인증된 암호화, 암호 해시 및 로컬 비밀자료 저장. AES-GCM, ChaCha20-Poly1305, Argon2id, 전자서명과 파일 암호화를 지원합니다.",
 "ar": "التشفير والأسرار|تشفير موثّق وتجزئة كلمات المرور وتخزين محلي للأسرار. يدعم AES-GCM وChaCha20-Poly1305 وArgon2id والتوقيعات وتشفير الملفات.",
 "sa": "गूढलेखनं रहस्यानि च|प्रमाणितगूढलेखनं कूटशब्दस्य hash स्थानीयगुप्तसञ्चयश्च। AES-GCM ChaCha20-Poly1305 Argon2id हस्ताक्षराणि सञ्चिकागूढलेखनं च।",
 "hv": "Vīlībazmot se sȳz udra|Vīlībazmot se rȳbagon sȳz udra. AES-GCM, ChaCha20-Poly1305, Argon2id se udra tegun.",
 "qya": "Nurtalë ar muinar|Á nurtë i tengwar ar á varya i muinar. AES-GCM, ChaCha20-Poly1305, Argon2id ar tengwar-máli."
};
const signalCopy = {
 "it": "Notifiche|Invia e pianifica notifiche su più canali. Visualizza in anteprima le decisioni di instradamento e conserva le consegne pianificate in una coda persistente SQLite.",
 "en": "Notifications|Send and schedule notifications across channels. Preview routing decisions and store scheduled deliveries in a durable SQLite queue.",
 "uk": "Сповіщення|Надсилайте й плануйте сповіщення через різні канали. Перевіряйте, куди піде повідомлення, і зберігайте заплановані відправлення в надійній черзі SQLite.",
 "fr": "Notifications|Envoyez et planifiez des notifications sur plusieurs canaux. Vérifiez leur routage et conservez les envois planifiés dans une file persistante SQLite.",
 "de": "Benachrichtigungen|Senden und planen Sie Benachrichtigungen über mehrere Kanäle. Prüfen Sie die Weiterleitung und speichern Sie geplante Zustellungen in einer persistenten SQLite-Warteschlange.",
 "es": "Notificaciones|Envía y programa notificaciones en varios canales. Revisa las decisiones de enrutamiento y guarda los envíos programados en una cola persistente de SQLite.",
 "pt-BR": "Notificações|Envie e agende notificações em vários canais. Confira o roteamento e armazene os envios agendados em uma fila persistente no SQLite.",
 "zh": "通知|通过多个渠道发送和定时推送通知。预览路由结果，并将待发送通知存入持久化 SQLite 队列。",
 "ja": "通知|複数のチャネルに通知を送信し、配信を予約できます。送信先を事前に確認し、予約した通知を永続化された SQLite キューに保存します。",
 "ko-KP": "알림|여러 통로로 알림을 보내거나 발송을 예약합니다. 전송 경로를 미리 확인하고 예약된 알림을 SQLite의 영속 대기렬에 저장합니다.",
 "ar": "الإشعارات|أرسل الإشعارات وجدولها عبر قنوات متعددة. عاين مسارات الإرسال واحفظ الإشعارات المجدولة في طابور SQLite دائم.",
 "sa": "सूचनाः|विविधमार्गैः सूचनाः प्रेषयतु, प्रेषणकालं च नियोजयतु। मार्गं पूर्वं परीक्षताम्, नियोजिताः सूचनाः SQLite इत्यस्य स्थायिन्यां पङ्क्तौ स्थापयतु।",
 "hv": "Udra|Udra arlī jemagon. Tolī ñuqīr, udra gīmigon se SQLite queue hen rȳbagon.",
 "qya": "Aicassë|Á menta tengwar ter ranyar tiër. Á cenë i tië nó i mentië ar á varya i tengwar SQLite-ssë."
};

const nexusCopy = {
 "it": "Richieste HTTP|Invia richieste GET, POST, PUT, PATCH e DELETE tramite un’unica API fluida per .NET. Gestisci JSON, autenticazione, timeout, tentativi automatici e trasferimenti di file; supporta anche WebSocket, SSE e GraphQL.",
 "en": "HTTP requests|Send GET, POST, PUT, PATCH and DELETE requests through one fluent .NET API. Handle JSON, authentication, timeouts, retries and file transfers; also supports WebSockets, SSE and GraphQL.",
 "uk": "HTTP-запити|Надсилайте GET, POST, PUT, PATCH і DELETE через єдиний fluent API для .NET. Працюйте з JSON, автентифікацією, таймаутами, повторними спробами та файлами; також підтримуються WebSockets, SSE і GraphQL.",
 "fr": "Requêtes HTTP|Envoyez des requêtes GET, POST, PUT, PATCH et DELETE via une API fluide .NET. Gérez JSON, l’authentification, les délais, les nouvelles tentatives et les fichiers ; WebSockets, SSE et GraphQL sont aussi pris en charge.",
 "pt-BR": "Requisições HTTP|Envie requisições GET, POST, PUT, PATCH e DELETE com uma API fluente para .NET. Trabalhe com JSON, autenticação, timeouts, novas tentativas e arquivos; inclui WebSockets, SSE e GraphQL.",
 "es": "Solicitudes HTTP|Envía solicitudes GET, POST, PUT, PATCH y DELETE con una API fluida para .NET. Gestiona JSON, autenticación, tiempos de espera, reintentos y archivos; también admite WebSockets, SSE y GraphQL.",
 "zh": "HTTP 请求|通过统一的 .NET 流式 API 发送 GET、POST、PUT、PATCH 和 DELETE 请求。支持 JSON、身份验证、超时、重试、文件传输，以及 WebSocket、SSE 和 GraphQL。",
 "ko-KP": "HTTP 요청|하나의 .NET fluent API로 GET, POST, PUT, PATCH 및 DELETE 요청을 보냅니다. JSON, 인증, 시간초과, 재시도, 파일전송과 WebSocket, SSE, GraphQL을 지원합니다.",
 "ar": "طلبات HTTP|أرسل طلبات GET وPOST وPUT وPATCH وDELETE عبر واجهة ‎.NET سلسة. تعامل مع JSON والمصادقة والمهل وإعادة المحاولة ونقل الملفات؛ وتدعم المكتبة أيضًا WebSocket وSSE وGraphQL.",
 "sa": "HTTP अनुरोधाः|एकेन fluent .NET API द्वारा GET, POST, PUT, PATCH, DELETE अनुरोधान् प्रेषयतु। JSON, प्रमाणीकरणम्, समयसीमा, पुनःप्रयत्नः, सञ्चिकाप्रेषणं च; WebSocket, SSE, GraphQL अपि।",
 "de": "HTTP-Anfragen|Senden Sie GET-, POST-, PUT-, PATCH- und DELETE-Anfragen über eine Fluent API für .NET. Nutzen Sie JSON, Authentifizierung, Timeouts, Wiederholungen und Dateiübertragungen sowie WebSockets, SSE und GraphQL.",
 "ja": "HTTP リクエスト|.NET の fluent API で GET、POST、PUT、PATCH、DELETE リクエストを送信できます。JSON、認証、タイムアウト、再試行、ファイル転送に加え、WebSocket、SSE、GraphQL にも対応します。",
 "hv": "HTTP udra|Mēre .NET API: GET, POST, PUT, PATCH se DELETE. JSON, authentication, timeouts, retries, file transfers, WebSocket, SSE se GraphQL.",
 "qya": "HTTP maquetti|Minë .NET API: GET, POST, PUT, PATCH ar DELETE. JSON, authentication, timeouts, retries, file transfers, WebSocket, SSE ar GraphQL."
};

export const ecosystemExtra = {
 "it": ["File system e archiviazione|Trasferisci file tra archivi locali, temporanei e in memoria. Visualizza il piano di sincronizzazione, verifica i backup con SHA-256 e ripristina i dati.","Generazione di documenti|Generazione, elaborazione e conversione modulare di documenti prevista tramite un’unica API.","Messaggistica e CQRS|Mediatore tipizzato in-process, gestione di comandi e query e bus di eventi pianificati.","Integrazione IA|API unificata prevista per modelli IA locali e cloud, con instradamento in base alle capacità.","In sviluppo","Roadmap","Metti in pausa l’animazione","Riproduci l’animazione"],
 "en": [
  "File systems and storage|Stream files across local, temporary and memory stores. Preview synchronization, verify backups with SHA-256 and restore data.",
  "Document generation|Planned modular generation, processing and conversion of documents through one API.",
  "Messaging and CQRS|Planned type-safe in-process mediator, command and query dispatch, and event bus.",
  "AI integration|Planned unified API for cloud and local AI models, with capability-aware routing.",
  "In development",
  "Roadmap",
  "Pause animation",
  "Play animation"
 ],
 "uk": [
  "Файлові системи та сховища|Передавайте файли між локальними, тимчасовими сховищами й пам’яттю. Переглядайте план синхронізації, перевіряйте резервні копії за SHA-256 і відновлюйте дані.",
  "Генерація документів|Запланована модульна генерація, обробка та конвертація документів через єдиний API.",
  "Повідомлення та CQRS|Заплановані типобезпечний медіатор, диспетчеризація команд і запитів та шина подій у межах процесу.",
  "Інтеграція ШІ|Запланований єдиний API для хмарних і локальних моделей ШІ з маршрутизацією за можливостями.",
  "У розробці",
  "Майбутні проєкти",
  "Призупинити анімацію",
  "Відтворити анімацію"
 ],
 "fr": [
  "Systèmes de fichiers et stockage|Transférez des fichiers entre espaces locaux, temporaires et mémoire. Prévisualisez la synchronisation, vérifiez les sauvegardes par SHA-256 et restaurez les données.",
  "Génération de documents|Génération, traitement et conversion modulaires de documents prévus via une API unifiée.",
  "Messagerie et CQRS|Médiateur typé, commandes, requêtes et bus d’événements internes prévus.",
  "Intégration IA|API unifiée prévue pour les modèles IA locaux et cloud, avec routage selon les capacités.",
  "En développement",
  "Feuille de route",
  "Suspendre l’animation",
  "Relancer l’animation"
 ],
 "de": [
  "Dateisysteme und Speicher|Übertragen Sie Dateien zwischen lokalen, temporären und Arbeitsspeichern. Planen Sie Synchronisierungen, prüfen Sie Backups per SHA-256 und stellen Sie Daten wieder her.",
  "Dokumentenerstellung|Geplante modulare Erstellung, Verarbeitung und Konvertierung von Dokumenten über eine API.",
  "Messaging und CQRS|Geplanter typisierter In-Process-Mediator, Befehls- und Abfrageverarbeitung sowie Event-Bus.",
  "KI-Integration|Geplante einheitliche API für lokale und Cloud-KI-Modelle mit fähigkeitsbasiertem Routing.",
  "In Entwicklung",
  "Roadmap",
  "Animation anhalten",
  "Animation starten"
 ],
 "es": [
  "Sistemas de archivos y almacenamiento|Transfiere archivos entre almacenes locales, temporales y en memoria. Previsualiza la sincronización, verifica copias con SHA-256 y restaura datos.",
  "Generación de documentos|Generación, procesamiento y conversión modular de documentos previstos mediante una API.",
  "Mensajería y CQRS|Mediador tipado, despacho de comandos y consultas, y bus de eventos internos previstos.",
  "Integración de IA|API unificada prevista para modelos locales y en la nube, con enrutamiento por capacidades.",
  "En desarrollo",
  "Hoja de ruta",
  "Pausar animación",
  "Reproducir animación"
 ],
 "pt-BR": [
  "Sistemas de arquivos e armazenamento|Transfira arquivos entre armazenamentos locais, temporários e em memória. Confira a sincronização, verifique backups com SHA-256 e restaure dados.",
  "Geração de documentos|Geração, processamento e conversão modular de documentos planejados por uma API.",
  "Mensageria e CQRS|Mediador tipado, despacho de comandos e consultas e barramento de eventos internos planejados.",
  "Integração de IA|API unificada planejada para modelos locais e na nuvem, com roteamento por capacidades.",
  "Em desenvolvimento",
  "Roadmap",
  "Pausar animação",
  "Reproduzir animação"
 ],
 "zh": [
  "文件系统与存储|在本地、临时及内存存储之间传输文件。预览同步计划，通过 SHA-256 验证备份并恢复数据。",
  "文档生成|计划通过统一 API 实现模块化文档生成、处理与转换。",
  "消息传递与 CQRS|计划提供类型安全的进程内中介器、命令与查询调度及事件总线。",
  "AI 集成|计划提供面向云端和本地 AI 模型的统一 API，按能力路由。",
  "开发中",
  "路线图",
  "暂停动画",
  "播放动画"
 ],
 "ja": [
  "ファイルシステムとストレージ|ローカル、一時、メモリ内のストレージ間でファイルを転送。同期計画の確認、SHA-256 によるバックアップ検証、復元に対応。",
  "文書生成|統一 API によるモジュール式の文書生成、処理、変換を計画しています。",
  "メッセージングと CQRS|型安全なプロセス内メディエーター、コマンド・クエリ処理、イベントバスを計画しています。",
  "AI 統合|クラウドとローカルの AI モデルに対応する統一 API と能力ベースのルーティングを計画しています。",
  "開発中",
  "ロードマップ",
  "アニメーションを停止",
  "アニメーションを再生"
 ],
 "ko-KP": [
  "파일체계와 저장소|국부, 임시 및 메모리 저장소 사이에서 파일을 전송합니다. 동기화계획을 미리 보고 SHA-256으로 보관본을 검증하며 자료를 복구합니다.",
  "문서 생성|하나의 API를 통한 모듈식 문서 생성, 처리 및 변환을 계획하고 있습니다.",
  "메쎄지전송과 CQRS|형식안전한 프로쎄스 내부 중개기, 명령과 질의의 전달 및 사건버스를 계획하고 있습니다.",
  "AI 통합|클라우드 및 국부 AI 모델의 통합 API와 능력에 따른 경로설정을 계획하고 있습니다.",
  "개발중",
  "개발계획",
  "동화상 정지",
  "동화상 재생"
 ],
 "ar": [
  "أنظمة الملفات والتخزين|انقل الملفات بين التخزين المحلي والمؤقت وفي الذاكرة. عاين المزامنة وتحقق من النسخ الاحتياطية باستخدام SHA-256 واستعد البيانات.",
  "إنشاء المستندات|إنشاء المستندات ومعالجتها وتحويلها بشكل معياري عبر API موحدة، قيد التخطيط.",
  "المراسلة وCQRS|وسيط داخل العملية آمن الأنواع، وتوزيع الأوامر والاستعلامات وناقل أحداث، قيد التخطيط.",
  "تكامل الذكاء الاصطناعي|واجهة موحدة مخططة للنماذج السحابية والمحلية مع توجيه حسب القدرات.",
  "قيد التطوير",
  "خارطة الطريق",
  "إيقاف الحركة مؤقتًا",
  "تشغيل الحركة"
 ],
 "sa": [
  "सञ्चिकातन्त्रं सञ्चयश्च|स्थानीय-अस्थायी-स्मृतिसञ्चयेषु सञ्चिकाः प्रेषयतु। समन्वयं पूर्वं पश्यतु, SHA-256 द्वारा प्रतिलिपिं परीक्षतु, दत्तांशान् पुनः प्राप्नोतु।",
  "दस्तावेजनिर्माणम्|एकेन API द्वारा दस्तावेजनिर्माणं परिवर्तनं च नियोजितम्।",
  "सन्देशाः CQRS च|प्रक्रियान्तर्गतः mediator, आदेशाः प्रश्नाः event bus च नियोजिताः।",
  "AI समन्वयः|स्थानीय-cloud AI प्रतिमानानाम् एकम् API तथा क्षमतानुसारमार्गः नियोजितः।",
  "विकासाधीनम्",
  "विकासयोजना",
  "चलचित्रं स्थगयतु",
  "चलचित्रं चालयतु"
 ],
 "hv": [
  "Dārys|Local, temporary se memory storage. Synchronization gīmigon, SHA-256 backup gīmigon se restore.",
  "Documents|Planned document generation, processing and conversion.",
  "Messaging · CQRS|Planned typed in-process mediator and event bus.",
  "AI|Planned unified model API and capability-aware routing.",
  "In development",
  "Roadmap",
  "Pause animation",
  "Play animation"
 ],
 "qya": [
  "Varyassë|Á varya tengwar local, temporary ar memory storage-ssë. Á cenë synchronization, á cesta backup SHA-256-nen ar á envinyata tengwar.",
  "Documents|Planned document generation, processing and conversion.",
  "Messaging · CQRS|Planned typed in-process mediator and event bus.",
  "AI|Planned unified model API and capability-aware routing.",
  "In development",
  "Roadmap",
  "Pause animation",
  "Play animation"
 ]
};

export const fluxCopy = {
 "it": "Messaggistica e CQRS|Invia comandi e query tipizzati, ricevi risultati in streaming e pubblica eventi locali tramite un’unica API .NET con pipeline di elaborazione e dependency injection.",
 "en": "Messaging and CQRS|Dispatch typed commands and queries, stream results, and publish local events through a single .NET API with pipeline behaviors and dependency injection.",
 "uk": "Обмін повідомленнями та CQRS|Передавайте типізовані команди й запити, отримуйте результати потоком і публікуйте локальні події через єдиний API .NET з конвеєром обробки та впровадженням залежностей.",
 "fr": "Messagerie et CQRS|Distribuez des commandes et requêtes typées, recevez les résultats en flux et publiez des événements locaux via une API .NET unique avec pipeline de traitement et injection de dépendances.",
 "de": "Messaging und CQRS|Verarbeiten Sie typisierte Befehle und Abfragen, streamen Sie Ergebnisse und veröffentlichen Sie lokale Ereignisse über eine einheitliche .NET-API mit Verarbeitungspipeline und Dependency Injection.",
 "es": "Mensajería y CQRS|Envía comandos y consultas tipados, recibe resultados en flujo y publica eventos locales mediante una API .NET unificada con canalización de procesamiento e inyección de dependencias.",
 "pt-BR": "Mensageria e CQRS|Envie comandos e consultas tipados, receba resultados em fluxo e publique eventos locais por uma API .NET unificada com pipeline de processamento e injeção de dependências.",
 "zh": "消息传递与 CQRS|通过统一的 .NET API 分发类型安全的命令和查询、流式接收结果并发布本地事件，支持处理管道和依赖注入。",
 "ja": "メッセージングと CQRS|統一された .NET API で型付きコマンドとクエリを処理し、結果をストリーミングしてローカルイベントを発行します。処理パイプラインと依存性注入に対応。",
 "ko-KP": "메쎄지전송과 CQRS|통일된 .NET API로 형식안전한 명령과 질의를 전달하고 결과를 흐름으로 받으며 국부 사건을 발행합니다. 처리흐름과 의존성주입을 지원합니다.",
 "ar": "المراسلة وCQRS|أرسل الأوامر والاستعلامات محددة الأنواع، واستقبل النتائج تدفقيًا، وانشر الأحداث المحلية عبر واجهة .NET موحدة تدعم مسار المعالجة وحقن التبعيات.",
 "sa": "सन्देशप्रेषणं CQRS च|एकेन .NET API द्वारा प्रकारनिर्दिष्टान् आदेशान् प्रश्नांश्च प्रेषयतु, फलानि प्रवाहरूपेण प्राप्नोतु, स्थानीयघटनाः प्रकाशयतु। प्रक्रियाशृङ्खला निर्भरताप्रवेशनं च समर्थिते।",
 "hv": "Udir se CQRS|Mēre .NET API: typed commands se queries, streaming results se local events. Pipeline behaviors se dependency injection.",
 "qya": "Tengwar ar CQRS|Minë .NET API: á menta typed commands ar queries, á cama streaming results ar á nyarna local events. Pipeline behaviors ar dependency injection."
};

export const scribeCopy = {
 "it": "Generazione di documenti|Genera PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV e TSV, con modelli, grafici, certificati e report in un unico pacchetto .NET.",
 "en": "Document generation and processing|Generate PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV and TSV, with templates, charts, certificates and reports through one .NET package.",
 "uk": "Створення та обробка документів|Створюйте PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV і TSV, використовуйте шаблони, діаграми, сертифікати та звіти в одному пакеті .NET.",
 "fr": "Création et traitement de documents|Générez PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV et TSV, avec modèles, graphiques, certificats et rapports dans un seul package .NET.",
 "de": "Dokumenterstellung und -verarbeitung|Erstellen Sie PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV und TSV mit Vorlagen, Diagrammen, Zertifikaten und Berichten in einem .NET-Paket.",
 "es": "Generación y procesamiento de documentos|Genera PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV y TSV con plantillas, gráficos, certificados e informes en un único paquete .NET.",
 "pt-BR": "Geração e processamento de documentos|Gere PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV e TSV com modelos, gráficos, certificados e relatórios em um único pacote .NET.",
 "zh": "文档生成与处理|通过一个 .NET 包生成 PDF、DOCX、XLSX、PPTX、HTML、Markdown、CSV 和 TSV，支持模板、图表、证书和报告。",
 "ja": "文書生成と処理|単一の .NET パッケージで PDF、DOCX、XLSX、PPTX、HTML、Markdown、CSV、TSV を生成し、テンプレート、グラフ、証明書、レポートを利用できます。",
 "ko-KP": "문서 생성과 처리|하나의 .NET 패키지로 PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV, TSV를 생성하며 형판, 도표, 증명서와 보고서를 지원합니다.",
 "ar": "إنشاء المستندات ومعالجتها|أنشئ ملفات PDF وDOCX وXLSX وPPTX وHTML وMarkdown وCSV وTSV مع القوالب والمخططات والشهادات والتقارير ضمن حزمة .NET واحدة.",
 "sa": "दस्तावेजनिर्माणं संसाधनं च|एकेन .NET संकुलेन PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV, TSV निर्मातुं शक्यन्ते; प्रारूपाणि, आलेखाः, प्रमाणपत्राणि प्रतिवेदनानि च।",
 "hv": "Documents|Mēre .NET dārys: PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV se TSV. Templates, charts, certificates se reports.",
 "qya": "Tengwar ar parmar|Minë .NET parma: PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV ar TSV. Templates, charts, certificates ar reports."
};

export function dotnetCopy(language) {
 const entries = copy[language] || copy.en;
 const [title,tagline,intro,explore,install,source,home,summary] = entries[0].split("|");
 const extra = {
  Signal: signalCopy[language] || signalCopy.en,
  Vault: vaultCopy[language] || vaultCopy.en,
  Nexus: nexusCopy[language] || nexusCopy.en,
  Portal: (ecosystemExtra[language] || ecosystemExtra.en)[0],
  Flux: fluxCopy[language] || fluxCopy.en,
  Synapse: (ecosystemExtra[language] || ecosystemExtra.en)[3].split("|")[0] + "|" + synapseCopy(language)[1],
  Scribe: scribeCopy[language] || scribeCopy.en
 };
 if (language === "hv") extra.Lens = "Gīmigon|.NET vēzos gīmigon, public API ūndegon se UML dārys tegon.";
 if (language === "qya") extra.Lens = "Carmangolë|Á cenda .NET cantannar ar latya API. Á carë UML cantannar ar tengwar.";

 return {title,tagline,intro,explore,install,source,home,summary:summary.replace(/[9९]/,String(packages.length)),technicalEnglish:entries.length===1,items:packages.map((p,i)=>(extra[p[0]]||entries[i+1]||copy.en[i+1]).split("|"))};
}
