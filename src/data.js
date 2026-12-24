export const BIO = "Orléans-based software engineer and lecturer building native Android applications end to end — " +
    "from first sketch to a live listing on Google Play. " +
    "Also developing full-stack web applications with React on the frontend and Spring Boot / Django / ASP.NET Core / Node.js on the backend. " +
    "Seven published mobile apps so far. " +
    "Over nineteen years of writing and teaching code.";

export const NAV_LINKS = [
    {id: "about", label: "About"},
    {id: "skills", label: "Skills"},
    {id: "websites", label: "Sites"},
    {id: "experience", label: "Experience"},
    {id: "contact", label: "Contact"},
];

export const SKILL_GROUPS = [
    {
        title: "Mobile",
        note: "primary focus",
        items: ["Jetpack Compose", "Flutter", "ML Kit / MediaPipe", "Material Design", "React Native", "Room", ".NET MAUI", "Clean Architecture", "MVI / MVVM"],
    },
    {
        title: "Languages",
        note: "core toolkit",
        items: ["C++", "C#", "Java", "Python", "JavaScript", "TypeScript", "SQL", "PHP", "Kotlin"],
    },
    {
        title: "Frameworks",
        note: "backend & web",
        items: ["ASP.NET Core", "Blazor", "Spring Boot", "Django", "Node.js", "Next.js", "React", "Electron.js", "FastAPI"],
    },
    {
        title: "Tooling",
        note: "day to day",
        items: ["Git & GitHub", "Docker", "PostgreSQL", "REST APIs", "CI/CD", "Figma", "GraphQL / gRPC", "AI Ecosystem", "Redis", "Postman", "Webpack / Vite"],
    },
];

export const APPS = [
    {
        name: "KNOTTY PINE: Fiona in Hell",
        id: "com.maxcringe.knottypine",
        rating: null,
        tag: "3D runner",
        desc: "Play as Fiona: race through a burning pine forest, collect souls, dodge traps and beat your records.",
        url: "https://play.google.com/store/apps/details?id=com.maxcringe.knottypine",
        mono: "🔥",
        icon: "/photo_2026-11-28_20-05-28.jpg",
    },
    {
        name: "Munchkin Level Counter",
        id: "sunmeat.munchkin",
        rating: null,
        tag: "Board Games",
        desc:
            "A digital level and treasure tracker for the Munchkin card game, replacing pen-and-paper scorekeeping at the table.",
        url: "https://play.google.com/store/apps/details?id=sunmeat.munchkin",
        mono: "🎲",
    },
    {
        name: "Vzhuh Cat",
        id: "com.sunmeat.vzhuh",
        rating: "4.3",
        tag: "Casual Game",
        desc:
            "A playful, cat-themed mini game designed for quick, casual sessions and a bit of on-the-go fun.",
        url: "https://play.google.com/store/apps/details?id=com.sunmeat.vzhuh",
        mono: "🐈",
    },
    {
        name: "Voice Recorder",
        id: "sunmeat.recorder",
        rating: "4.9",
        tag: "Utility",
        desc:
            "A lightweight recorder for quick memos, lectures and interviews, built around a clean, distraction-free list of saved recordings.",
        url: "https://play.google.com/store/apps/details?id=sunmeat.recorder",
        mono: "🎙️",
    },
    {
        name: "QR Code Reader: Scan & Create!",
        id: "com.sunmeat.qr",
        rating: null,
        tag: "Utility",
        desc:
            "A fast, no-friction QR scanner that also generates custom codes for links, plain text and contact cards.",
        url: "https://play.google.com/store/apps/details?id=com.sunmeat.qr",
        mono: "📱",
    },
    {
        name: "Gullibility Test",
        id: "alex.gullibility",
        rating: "5.0",
        tag: "Quiz",
        desc:
            "A lighthearted quiz that puts players' gullibility to the test with a series of tricky, tongue-in-cheek questions.",
        url: "https://play.google.com/store/apps/details?id=alex.gullibility",
        mono: "🧠",
    },
    {
        name: "Massage Kyiv",
        id: "massage.kyiv",
        rating: null,
        tag: "Local Business",
        desc:
            "A local-business app presenting services, pricing and booking details for a Kyiv-based massage studio.",
        url: "https://play.google.com/store/apps/details?id=massage.kyiv",
        mono: "💆",
    },
];

export const REPOS = [
    {
        name: "alex-lessons",
        url: "https://alex-lessons.me/",
        desc: "An interactive educational platform featuring programming and AI lessons, presentations, practical exercises, and student progress tracking.",
        lang: "React"
    },
    {
        name: "me",
        desc: "Source code of my personal single-page portfolio website.",
        lang: "JavaScript"
    },
    {
        name: "card",
        desc: "My interactive digital business card (npx sunmeat) right in your terminal",
        lang: "JavaScript Library"
    },
    {
        name: "maze",
        desc: "A dynamic, classic text-based roguelike game implemented in C++ using the Windows API to navigate a procedurally generated 40x10 maze. Control your hero to collect gold coins, evade roaming enemies that drain your health, and find the exit before it's too late.",
        lang: "C++"
    },
    {
        name: "alex-harness",
        url: "https://github.com/sunmeat/alex-harness",
        desc: "An independent Windows extension pack for DeepSeek Harness Desktop: 9 preview plugins, 12 engineering skills, Ukrainian localization, prompt library and local usage statistics. Requires the original app.",
        lang: "AI Developer Tools"
    },
    {
        name: "HamiltonianSnake",
        desc: "A C# console Snake game that uses Hamiltonian cycles to generate perfect, non-colliding paths across the entire board.",
        lang: "C#"
    },
    {
        name: "oop",
        desc: "A comprehensive collection of clean Object-Oriented Programming examples in C++: classes, inheritance, polymorphism, abstract classes and more.",
        lang: "C++"
    },
    {
        name: "STL",
        desc: "Practical C++ Standard Template Library examples covering containers, iterators, algorithms, adapters and functors.",
        lang: "C++"
    },
    {
        name: "O-Notation",
        desc: "C++ examples demonstrating algorithmic complexity and Big O Notation.",
        lang: "C++"
    }

];

export const SITES = [
    {
        id: "alextree",
        name: "Alexander and His Family Tree",
        url: "https://alextree.vercel.app/",
        domain: "alextree.vercel.app",
        mono: "🌳",
        tag: "Family history",
        status: "live",
        desc: "A private digital family archive with an interactive family tree, biographies, historical records and memories across generations.",
    },
    {
        id: "alex-lessons",
        name: "Alex Lessons",
        url: "https://alex-lessons.me/",
        domain: "alex-lessons.me",
        mono: "🎓",
        tag: "Learning Platform",
        status: "live",
        desc: "A multilingual learning platform for programming and AI, featuring structured lessons, interactive exercises, and presentation-style slide navigation.",
    },
    {
        id: "alex-fm",
        name: "Alex FM",
        url: "https://alexfm.vercel.app/",
        domain: "alexfm.vercel.app",
        mono: "📻",
        tag: "Web Audio",
        status: "live",
        desc: "An in-browser radio player with a live audio-reactive visualizer, built on the Web Audio API for real-time frequency analysis.",
    },
    {
        id: "odesa-walks",
        name: "Odesa Walks",
        url: "https://odesa-walks.vercel.app/",
        domain: "odesa-walks.vercel.app",
        mono: "🚋",
        tag: "3D City Simulator",
        status: "live",
        desc: "Explore a 3D recreation of Odesa in your browser. Walk through historic streets, discover landmarks, ride public transport and enjoy the Black Sea coast.",
    },
    {
        id: "u-viktorii",
        name: "Solenya",
        url: "https://uviktorii.vercel.app/",
        domain: "uviktorii.vercel.app",
        mono: "🥒",
        tag: "Korean Pickles",
        status: "live",
        desc: "A bright website for an authentic Korean pickles brand in Odesa, featuring product showcases, market locations, and nationwide delivery details.",
    },
    {
        id: "sanya-gpt",
        name: "sanyaGPT",
        url: "https://t.me/sanyaGPT",
        domain: "t.me/sanyaGPT",
        mono: "🤖",
        tag: "Alex News Channel",
        status: "live",
        desc: "Follow AI news in English on Telegram: model releases, research, coding tools and industry updates. An automated pipeline selects relevant stories, filters duplicates and links to original sources.",
    },
    {
        id: "alex-harness",
        name: "Alex Harness",
        url: "https://github.com/sunmeat/alex-harness",
        domain: "github.com/sunmeat/alex-harness",
        mono: "⚡",
        tag: "AI Developer Tools",
        status: "wip",
        desc: "An independent Windows extension pack for DeepSeek Harness Desktop: 9 preview plugins, 12 engineering skills, Ukrainian localization, prompt library and local usage statistics. Requires the original app.",
    },
    {
        id: "alexflow",
        name: "AlexFlow",
        url: "https://alexflow.vercel.app/",
        domain: "alexflow.vercel.app",
        mono: "🎧",
        tag: "Music Player",
        status: "live",
        desc: "Discover music across multiple catalogs, play available full tracks, and create your own playlists.",
    },
    {
        id: "natadenium",
        name: "Natadenium",
        url: "https://natadenium.vercel.app/",
        domain: "natadenium.vercel.app",
        mono: "🌵",
        tag: "Plant Collection",
        status: "live",
        desc: "A multilingual botanical showcase dedicated to desert roses, featuring a collection gallery, flowering atlas, and practical plant-care guidance.",
    },    {
        id: "pisanina",
        name: "Pisanina",
        url: "https://pisanina.vercel.app/",
        domain: "pisanina.vercel.app",
        mono: "✍️",
        tag: "Poetry Blog",
        status: "live",
        desc: "A minimal personal poetry blog with a clean reading experience and a simple admin CMS powered by React and Firebase.",
    },
    {
        id: "aerodion",
        name: "Aerodion",
        url: "https://aerodion.vercel.app/",
        domain: "aerodion.vercel.app",
        mono: "🖐️",
        tag: "Music Learning",
        status: "live",
        desc: "An interactive hand-tracking music app that turns finger gestures into notes and chords, letting you make music without a physical instrument.",
    },
    {
        id: "duo-stats",
        name: "Duo Stats",
        url: "https://duostat.vercel.app/",
        domain: "duostat.vercel.app",
        mono: "🦉",
        tag: "Stats Card",
        status: "live",
        desc: "A minimal tool for viewing and sharing public Duolingo profile statistics. Displays avatar, XP, streaks and top courses, and generates a shareable PNG card — no login required.",
    },
    {
        id: "sunmeat-prism",
        name: "Sunmeat.Prism",
        url: "https://www.nuget.org/packages/Sunmeat.Prism",
        domain: "nuget.org/packages/Sunmeat.Prism",
        mono: "💎",
        tag: ".NET Library",
        status: "live",
        desc: "One object. Any format. An open-source C# serialization library with a single API for Prism Binary, JSON, XML, YAML, TOML and CBOR. Available on NuGet for .NET 8, 9, 10 and 11.",
    },
    {
        id: "sunmeat-pulse",
        name: "Sunmeat.Pulse",
        url: "https://www.nuget.org/packages/Sunmeat.Pulse/",
        domain: "nuget.org/packages/Sunmeat.Pulse",
        mono: "💓",
        tag: ".NET Library",
        status: "live",
        desc: "Feel the heartbeat of your application. An extensible open-source logging library for .NET 8, 9, 10 and 11, with structured logs, terminal themes, file exports, and optional SQLite and HTTP destinations.",
    },
    {
        id: "sunmeat-nexus",
        name: "Sunmeat.Nexus",
        url: "https://www.nuget.org/packages/Sunmeat.Nexus/",
        domain: "nuget.org/packages/Sunmeat.Nexus",
        mono: "🌐",
        tag: ".NET Library",
        status: "live",
        desc: "Send GET, POST, PUT, PATCH and DELETE requests through one fluent .NET API. Handle JSON, authentication, timeouts, retries and file transfers; also supports WebSockets, SSE and GraphQL.",
    },
    {
        id: "sunmeat-lens",
        name: "Sunmeat.Lens",
        url: "https://www.nuget.org/packages/Sunmeat.Lens",
        domain: "nuget.org/packages/Sunmeat.Lens",
        mono: "🔍",
        tag: ".NET Library",
        status: "live",
        desc: "Inspect .NET types and assembly metadata, explore public APIs and generate UML diagrams or offline reports.",
    },
    {
        id: "sunmeat-guard",
        name: "Sunmeat.Guard",
        url: "https://www.nuget.org/packages/Sunmeat.Guard/1.0.0",
        domain: "nuget.org/packages/Sunmeat.Guard",
        mono: "🛡️",
        tag: ".NET Library",
        status: "live",
        desc: "Validate everything. Complicate nothing. An open-source .NET 8, 9, 10 and 11 library for guard clauses and fluent validation of arguments, objects, collections, text, numbers, files and documents through one API.",
    },
    {
        id: "sunmeat-diff",
        name: "Sunmeat.Diff",
        url: "https://www.nuget.org/packages/Sunmeat.Diff",
        domain: "nuget.org/packages/Sunmeat.Diff",
        mono: "🔀",
        tag: ".NET Library",
        status: "live",
        desc: "Every change tells a story. An open-source library for .NET 8, 9, 10 and 11 that compares objects, text, JSON, XML, binary data, files and directories, with reversible patches and structured reports.",
    },
    {
        id: "sunmeat-synapse",
        name: "Sunmeat.Synapse",
        url: "https://www.nuget.org/packages/Sunmeat.Synapse/",
        domain: "nuget.org/packages/Sunmeat.Synapse",
        mono: "✳",
        tag: ".NET Library",
        status: "live",
        desc: "One API. Every intelligence. An open-source .NET library for cloud and local AI models, with streaming, structured output, tool calling, model routing and budget control.",
    },
    {
        id: "sunmeat-scribe",
        name: "Sunmeat.Scribe",
        url: "https://www.nuget.org/packages/Sunmeat.Scribe/1.0.0",
        domain: "nuget.org/packages/Sunmeat.Scribe",
        mono: "▤",
        tag: ".NET Library",
        status: "live",
        desc: "Your data. Beautiful documents. Generate PDF, DOCX, XLSX, PPTX, HTML, Markdown, CSV and TSV, with templates, charts, certificates and reports through one .NET package.",
    },
    {
        id: "sunmeat-morph",
        name: "Sunmeat.Morph",
        url: "https://www.nuget.org/packages/Sunmeat.Morph/1.0.0",
        domain: "nuget.org/packages/Sunmeat.Morph",
        mono: "🦋",
        tag: ".NET Library",
        status: "live",
        desc: "Change the shape. Keep the essence. An open-source library for .NET 8, 9, 10 and 11 for object mapping, type conversion, deep and shallow cloning, merging and protected partial updates.",
    },
    {
        id: "sunmeat-forge",
        name: "Sunmeat.Forge",
        url: "https://www.nuget.org/packages/Sunmeat.Forge/1.0.0",
        domain: "nuget.org/packages/Sunmeat.Forge",
        mono: "⚒️",
        tag: ".NET Library",
        status: "live",
        desc: "Forge your data. Fuel your ideas. An open-source library for .NET 8, 9, 10 and 11 that generates localized synthetic profiles, populates models and creates related test fixtures with reproducible seeds.",
    },
    {
        id: "sunmeat-signal",
        name: "Sunmeat.Signal",
        url: "https://www.nuget.org/packages/Sunmeat.Signal",
        domain: "nuget.org/packages/Sunmeat.Signal",
        mono: "📣",
        tag: ".NET Library",
        status: "live",
        desc: "Send and schedule notifications across channels. Preview routing decisions and store scheduled deliveries in a durable SQLite queue.",
    },
    {
        id: "sunmeat-vault",
        name: "Sunmeat.Vault",
        url: "https://www.nuget.org/packages/Sunmeat.Vault",
        domain: "nuget.org/packages/Sunmeat.Vault",
        mono: "🔐",
        tag: ".NET Library",
        status: "live",
        desc: "Authenticated encryption, password hashing and local secret storage for .NET.",
    },
    {
        id: "sunmeat-portal",
        name: "Sunmeat.Portal",
        url: "https://www.nuget.org/packages/Sunmeat.Portal/",
        domain: "nuget.org/packages/Sunmeat.Portal",
        mono: "📁",
        tag: ".NET Library",
        status: "live",
        desc: "Stream files across local, temporary and memory stores. Preview synchronization, verify backups with SHA-256 and restore data.",
    },
    {
        id: "sunmeat-flux",
        name: "Sunmeat.Flux",
        url: "https://www.nuget.org/packages/Sunmeat.Flux/1.0.0",
        domain: "nuget.org/packages/Sunmeat.Flux",
        mono: "⇋",
        tag: ".NET Library",
        status: "live",
        desc: "Type-safe in-process messaging, CQRS, streaming and local events through one .NET API.",
    },
    {
        id: "tykho-poruch",
        name: "Тихо поруч",
        url: "https://tyho.vercel.app/",
        domain: "tyho.vercel.app",
        mono: "✨",
        tag: "Mindfulness",
        status: "live",
        desc: "A gentle 60-second pause for people living through the war in Ukraine. Write down a worry, watch a glowing star drift away, and listen to calming music. No account required.",
    },
    {
        id: "happy-lena",
        name: "Happy Lena",
        url: "https://happy-lena.netlify.app/",
        domain: "happy-lena.netlify.app",
        mono: "🎂",
        tag: "Interactive",
        status: "live",
        desc: "A personal interactive birthday greeting page with playful animations and a small surprise built in.",
    },
    {
        id: "freechka",
        name: "Freya",
        url: "https://freechka.vercel.app/",
        domain: "freechka.vercel.app",
        mono: "🐾",
        tag: "Pet Memorial",
        status: "Forever alive",
        desc: "A lightweight interactive page built as a personal project — a playground for small UI and animation ideas.",
    },
    {
        id: "no-rent",
        name: "No Rent",
        url: "https://no-rent.vercel.app/",
        domain: "no-rent.vercel.app",
        mono: "🏠",
        tag: "Calculator",
        status: "live",
        desc: "A rent-vs-buy savings calculator that visualizes how money saved on rent could grow over time if invested instead.",
    },
    {
        id: "shrimp-watch",
        name: "ShrimpWatch",
        url: "https://shrimp-watch.vercel.app/",
        domain: "shrimp-watch.vercel.app",
        mono: "🦐",
        tag: "Price Tracker",
        status: "live",
        desc: "A shrimp price radar for Silpo with email alerts when royal shrimp drop below 40 UAH per 100 g, plus shrimp facts, recipes, and a little Odesa-style humor.",
    },
    {
        id: "sunmeat-io",
        name: "Sunmeat.io",
        url: "https://sunmeat-io.vercel.app/",
        domain: "sunmeat-io.vercel.app",
        mono: "🗺️",
        tag: "Browser Game",
        status: "wip",
        desc: "An experimental browser game currently in development. Work in progress, with more features and improvements on the way.",
    },
    {
        id: "munchess",
        name: "Munchess",
        url: "https://munchess.vercel.app/",
        domain: "munchess.vercel.app",
        mono: "♟️",
        tag: "Chess & Munchkin",
        status: "wip",
        desc: "An early-stage browser game blending Munchkin-inspired fantasy chaos with chess strategy. Still very rough, with plenty of development work ahead.",
    },
    {
        id: "aqualife",
        name: "AquaLife",
        url: "https://www.tiktok.com/@alex.stream.games",
        domain: "tiktok.com/@alex.stream.games",
        mono: "🐠",
        tag: "TikTok LIVE Game",
        status: "wip",
        desc: "An interactive underwater arena built for TikTok LIVE Studio. Viewers become named fish, swim through a living reef, and compete through likes, gifts, growth and battles. Still in development.",
    },

];

export const STATS = [
    {value: String(SITES.length), label: "Sites & projects"},
    {value: "7", label: "Published Android apps"},
    {value: "19+", label: "Years in software & teaching"},
    {value: "275+", label: "GitHub repositories"},
];

export const EXPERIENCE = [
    {
        role: "Freelance Full-Stack & Android Developer",
        org: "Independent",
        time: "Jul 2023 — Present",
        desc:
            "Designing, building, and deploying end-to-end software products. Developing native Android apps and full-stack web applications using React + Spring Boot / Django / ASP.NET Core / Node.js + Firebase / PostgreSQL / MySQL, including database setup, API integrations, and Google Play publishing."
    },
    {
        role: "Technical Project Consultant",
        org: "GastroLab",
        time: "May 2017 — Dec 2017",
        desc:
            "Provided architectural guidance, code reviews, and technical consulting for web and mobile solutions. Assisted in optimizing system performance, streamlining API design, and advising engineering teams on best software practices."
    },
    {
        role: "Independent Software Engineer & R&D",
        org: "Open Source / Side Projects",
        time: "Jun 2022 — Present",
        desc:
            "Building and maintaining custom developer tooling, exploratory mobile modules, and open-source utility libraries. Experimenting with modern web frameworks, algorithm optimization, and UI/UX patterns."
    },
    {
        role: "Leading Teacher Specialist",
        org: "IT Step Academy, Odesa",
        time: "Sep 2007 — Present (Remote)",
        desc:
            "Educating and mentoring future software engineers in C++ / C# / Python Web / Android development / Databases; OOP, algorithms, data structures, design patterns / SOLID. Developing custom proprietary educational materials, conducting student code reviews, and supervising capstone software projects using SCRUM."
    },
    {
        role: "Night Shift Venue Logistics & Facility Specialist",
        org: "ASTRA Club, Orléans",
        time: "Aug 2026 — Present",
        desc:
            "I help run large music venues on night shifts. I coordinate venue setup, maintain cleanliness and safety, and make sure everything is ready for the next event even on a tight schedule."
    }
];

export const EDUCATION = [
    {
        role: "Master's degree, Programming",
        org: "IT Academy Step, Odesa",
        time: "2005 — 2010",
    },
    {
        role: "Bachelor's degree, Economics",
        org: "Open International University of Human Development “Ukraine”, Mykolaiv",
        time: "2005 — 2010",
    },
    {
        role: "Continuous Education & Professional Certifications",
        org: "Cisco, Microsoft, Google Play Academy, IBM, Prometheus, ITVDN, HackerRank, etc.",
        time: "Ongoing",
        desc: "Constantly expanding technical expertise through specialized courses, hands-on skill validations, and industry certifications in software engineering, networking, and cloud services.",
    },
];

export const COFFEE_URL = "https://send.monobank.ua/2YRyvEGWAn";

export const SOCIALS = [
    {label: "Telegram", href: "https://t.me/sunmeat", icon: "telegram"},
    {label: "GitHub", href: "https://github.com/sunmeat", icon: "github"},
    {label: "LinkedIn", href: "https://www.linkedin.com/in/sunmeat/", icon: "linkedin"},
    {label: "Credly", href: "https://www.credly.com/users/sunmeat/badges/credly", icon: "credly"},
    {label: "Microsoft Learn", href: "https://learn.microsoft.com/en-us/users/sunmeat/achievements", icon: "microsoft"},
    {label: "Google Developer", href: "https://g.dev/sunmeat", icon: "google"},
    {label: "HackerRank", href: "https://www.hackerrank.com/sunmeat", icon: "code"},
    {label: "Duolingo", href: "https://duolingo.com/profile/taemnus", icon: "duolingo"},
    {label: "Linktree", href: "https://linktr.ee/sunmeat", icon: "linktree"},
    {label: "My Android Apps", href: "https://sunmeat.dev/#apps", icon: "star"},
];

export const TERMINAL_LINES = [
    {k: "name", v: "Oleksandr Zahoruiko"},
    {k: "role", v: "Android / Full-Stack Developer"},
    {k: "base", v: "Orléans, France"},
    {k: "focus", v: "Kotlin \u00B7 Java \u00B7 React \u00B7 Node.js"},
    {k: "status", v: "available for freelance work"},
];
