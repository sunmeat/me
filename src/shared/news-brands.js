// Neutral editorial names use a composition with no third-party mark.
export const newsBrands = [
    ["chatgpt", "ChatGPT", "product", "chatgpt", "", "74f0d0"],
    ["codex", "Codex", "product", "codex|openai codex", "", "8beee5"],
    ["claude-code", "Claude Code", "product", "claude code", "", "ffb894"],
    ["claude", "Claude", "product", "claude|claude sonnet|claude opus", "", "ffbc9f"],
    ["gemini", "Gemini", "product", "gemini|google ai studio", "", "88a8fa"],
    ["copilot", "Copilot", "product", "copilot|microsoft copilot|github copilot", "", "9fbafd"],
    ["grok", "Grok", "product", "grok", "", "c6cad5"],
    ["llama", "Llama", "product", "llama|meta llama", "", "a8a6ff"],
    ["qwen", "Qwen", "product", "qwen|tongyi qianwen", "", "b49cff"],
    ["suno", "Suno", "product", "suno", "", "f29bbc"],
    ["udio", "Udio", "product", "udio", "", "f5a5ca"],
    ["ace-studio", "ACE Studio", "product", "ace studio", "", "8fb8ff"],
    ["sora", "Sora", "product", "sora", "", "f1a5d9"],
    ["veo", "Veo", "product", "veo", "", "a2baff"],
    ["kling", "Kling", "product", "kling", "", "a4eaec"],
    ["seedance", "Seedance", "product", "seedance", "", "c4a6ff"],
    ["openai", "OpenAI", "company", "openai", "", "75f3c3"],
    ["anthropic", "Anthropic", "company", "anthropic", "", "ffb590"],
    ["google", "Google AI", "company", "google|deepmind|google ai", "", "94affe"],
    ["microsoft", "Microsoft AI", "company", "microsoft|azure ai", "", "92baff"],
    ["nvidia", "NVIDIA", "company", "nvidia|cuda|tensorrt", "", "a8ea5e"],
    ["meta", "Meta AI", "company", "meta ai|meta", "", "8eb5ff"],
    ["deepseek", "DeepSeek", "company", "deepseek|deep seek", "", "81b7ff"],
    ["xai", "xAI", "company", "xai", "", "d3e2ff"],
    ["mistral", "Mistral AI", "company", "mistral|mistral ai|codestral|magistral", "", "ffa663"],
    ["huggingface", "Hugging Face", "company", "hugging face|huggingface", "huggingface", "ffd21e"],
    ["spacex", "SpaceX", "company", "spacex|starship|falcon 9", "", "9dc7fa"],
    ["android", "Android", "technology", "android|android studio|androidx|jetpack", "android", "72f5a4"],
    ["compose", "Jetpack Compose", "technology", "jetpack compose|compose ui|android compose", "", "7badff"],
    ["kotlin", "Kotlin", "technology", "kotlin|kotlin multiplatform|kmp", "kotlin", "c198ff"],
    ["swift", "Swift", "technology", "swiftui|swift developer|swift language|xcode|swift export", "swift", "f6a577"],
    ["flutter", "Flutter", "technology", "flutter|flutter sdk", "flutter", "7bdbff"],
    ["dart", "Dart", "technology", "dart sdk|dart language|dart compiler", "dart", "63cbf0"],
    ["react-native", "React Native", "technology", "react native|expo sdk", "react", "78e4ff"],
    ["react", "React", "technology", "react|reactjs|react compiler", "react", "78dffc"],
    ["javascript", "JavaScript", "technology", "javascript|ecmascript|tc39", "javascript", "f7dd76"],
    ["typescript", "TypeScript", "technology", "typescript|tsc", "typescript", "8bbbff"],
    ["nextjs", "Next.js", "technology", "next.js|nextjs", "nextdotjs", "b7caff"],
    ["vue", "Vue", "technology", "vue.js|vuejs|vue framework", "vuedotjs", "6cf0ba"],
    ["nuxt", "Nuxt", "technology", "nuxt|nuxt.js", "nuxt", "5ce5a7"],
    ["python", "Python", "technology", "python|cpython|pypi", "python", "8abeea"],
    ["django", "Django", "technology", "django", "django", "78ddb3"],
    ["fastapi", "FastAPI", "technology", "fastapi", "fastapi", "70e6d2"],
    ["nodejs", "Node.js", "technology", "node.js|nodejs|node runtime", "nodedotjs", "9be484"],
    ["bun", "Bun", "technology", "bun runtime|bun javascript|bun v", "bun", "f8cfae"],
    ["java", "Java / OpenJDK", "technology", "openjdk|jdk|java developer|java language|jvm", "openjdk", "ffb092"],
    ["spring", "Spring Boot", "technology", "spring boot|spring framework", "springboot", "9fe38c"],
    ["dotnet", ".NET", "technology", ".net|asp.net|dotnet|blazor|c#", "dotnet", "cba9ff"],
    ["postgresql", "PostgreSQL", "technology", "postgresql|postgres", "postgresql", "8cc9ff"],
    ["firebase", "Firebase", "technology", "firebase|firestore", "", "ffd386"],
    ["supabase", "Supabase", "technology", "supabase", "supabase", "75ebb7"],
    ["docker", "Docker", "technology", "docker", "", "83bfff"],
    ["kubernetes", "Kubernetes", "technology", "kubernetes|k8s", "kubernetes", "88adff"],
    ["github", "GitHub", "technology", "github|github actions", "", "b6b9fe"],
    ["vercel", "Vercel", "technology", "vercel", "vercel", "bfc7eb"],
].map(([id, label, kind, tokens, logo, accent]) => ({ id, label, kind, aliases: tokens.split("|"), logo, accent }));

const slug = { company: "companies", product: "products", technology: "technologies" };
const normalize = value => String(value || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}.+#]+/gu, " ").trim();
const place = (value, term) => ` ${value} `.indexOf(` ${term} `);

export function articleBrand(article) {
    const fields = [article.title, article.source, article.excerpt || article.description, article.tags?.join(" ")].map(normalize);
    let winner;
    let best = 0;
    for (const brand of newsBrands) {
        for (const alias of brand.aliases) {
            const term = normalize(alias);
            const at = fields.findIndex(field => place(field, term) >= 0);
            if (at < 0) continue;
            const ambiguous = ["react", "meta", "codex", "gemini", "llama", "jetpack", "github", "mistral", "veo", "sora"].includes(term);
            if (ambiguous && at !== 3 && !/\b(?:ai|openai|google|meta|coding|sdk|app|developer|model|software|web|react|framework|npm|release|github|javascript|typescript|android|research)\b/.test(fields.join(" "))) continue;
            const score = [100, 55, 38, 15][at] + term.length * 0.7 +
                (brand.kind === "product" ? 13 : 0) - Math.min(20, place(fields[at], term) / 8);
            if (score > best) { best = score; winner = brand; }
        }
    }
    return winner;
}

export const brandImagePath = (brand, extension) => `/images/news/${slug[brand.kind]}/${brand.id}.${extension}`;
