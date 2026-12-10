import { NEWS_LOCALES, topicCategory } from "../../src/shared/news-topics.js";
import { topicImageIds } from "../../src/shared/news-images.js";
import { ambiguousTerms, editorialExclusions, topicTerms } from "./topic-terms.js";
import { feedCatalog } from "./feed-catalog.js";

const devTags = {
    "AI Agents": "ai", "Model Context Protocol (MCP)": "mcp", "Agentic Coding": "ai",
    "Android Development": "android", "Kotlin & Multiplatform": "kotlin", "Jetpack Compose": "jetpackcompose",
    "iOS & SwiftUI": "swift", Flutter: "flutter", "React Native": "reactnative",
    "JavaScript & TypeScript": "javascript", "React & Next.js": "react", "Vue & Nuxt": "vue",
    "Web Platform & PWA": "webdev", "UI/UX & Design Systems": "design",
    "Python & Django & FastAPI": "python", "Node.js & Bun": "node", "Java & Spring Boot": "java",
    ".NET & C#": "dotnet", "Databases & PostgreSQL": "postgres", "API & Software Architecture": "architecture",
    "Firebase & Supabase": "firebase", "Cloud & Serverless": "serverless", "DevOps & CI/CD": "devops",
    Cybersecurity: "security",
};
const repositories = {
    OpenAI: "openai/openai-python", Anthropic: "anthropics/anthropic-sdk-python",
    "Hugging Face": "huggingface/transformers", "Model Context Protocol (MCP)": "modelcontextprotocol/typescript-sdk",
    "AI APIs & SDKs": "openai/openai-node", "Local AI & LLMs": "ollama/ollama",
    "AI Agents": "openai/openai-agents-python", Flutter: "flutter/flutter", "React Native": "facebook/react-native",
    "JavaScript & TypeScript": "microsoft/TypeScript", "React & Next.js": "vercel/next.js",
    "Vue & Nuxt": "nuxt/nuxt", "Python & Django & FastAPI": "fastapi/fastapi",
    "Node.js & Bun": "nodejs/node", "Java & Spring Boot": "spring-projects/spring-boot",
    ".NET & C#": "dotnet/runtime", "Firebase & Supabase": "supabase/supabase", "DevOps & CI/CD": "kubernetes/kubernetes",
};
const hour = 3600000;

const quote = phrase => `"${phrase}"`;
const disambiguate = {
    "Android Development": "developer|sdk|release|studio|app|platform|kotlin",
    "iOS & SwiftUI": "developer|swiftui|ios|xcode|language|compiler|app|apple",
    "React & Next.js": "javascript|framework|web|frontend|typescript|component|developer",
    "RAG & Vector Search": "retrieval|vector|llm|generative|language model",
    "Model Context Protocol (MCP)": "agent|ai|llm|tool|protocol|developer",
    "AI Video Generation": "ai|video generation|text to video|generative|model",
    "Java & Spring Boot": "jvm|jdk|programming|backend|runtime|framework|developer",
    "Node.js & Bun": "javascript|typescript|node|runtime|npm",
};
const technicalContext = "developer|software|engineering|programming|code|framework|sdk|api|model|ai|version|release|library|platform|runtime";
const githubFallback = {
    backend: "django/django", frontend: "vitejs/vite", mobile: "android/nowinandroid",
    "ai-models": "huggingface/transformers", "ai-agents": "modelcontextprotocol/typescript-sdk",
    "generative-ai": "huggingface/diffusers", cloud: "kubernetes/kubernetes",
};
const addRepositories = {
    "Android Development": "android/nowinandroid", "Kotlin & Multiplatform": "JetBrains/kotlin",
    "iOS & SwiftUI": "swiftlang/swift", "AI Inference": "vllm-project/vllm",
    "AI Hardware": "NVIDIA/TensorRT", "AI Benchmarks": "EleutherAI/lm-evaluation-harness",
    "RAG & Vector Search": "pgvector/pgvector", "AI Observability & Evals": "langfuse/langfuse",
    "Cloud & Serverless": "cloudflare/workers-sdk", "Databases & PostgreSQL": "duckdb/duckdb",
    "AI Workflows & Automation": "n8n-io/n8n", "AI Image Generation": "huggingface/diffusers",
    "Open-Weight Models": "huggingface/transformers", "Alibaba Qwen": "QwenLM/Qwen3",
    DeepSeek: "deepseek-ai/DeepSeek-V3", "Meta AI": "meta-llama/llama-models",
    "Microsoft AI": "microsoft/semantic-kernel", NVIDIA: "NVIDIA/TensorRT", "Mistral AI": "mistralai/client-python",
    xAI: "xai-org/xai-sdk-python", SpaceX: "nasa/fprime",
    "Google AI & DeepMind": "googleapis/python-genai", "On-Device AI": "pytorch/executorch",
};

export function getTopic(name, locale) {
    const category = topicCategory(name);
    const id = topicImageIds[name];
    const phrases = topicTerms[name].split("|");
    const primary = phrases.slice(0, 3);
    const extra = phrases.slice(3);
    const contextTerms = (disambiguate[name] || technicalContext).split("|");
    const balanced = phrases.filter(word => !ambiguousTerms.has(word.toLowerCase())).slice(0, 6);
    const feeds = feedCatalog.filter(feed => feed.topics.includes(name));
    const primaryQuery = (balanced.length ? balanced.slice(0, 3) : primary).map(quote).join(" OR ");
    const expanded = (balanced.length ? balanced : primary).map(quote).join(" OR ");
    const repository = addRepositories[name] || repositories[name];
    return {
        id, name, category, locale, ...NEWS_LOCALES[locale], primary, aliases: phrases, synonyms: extra,
        products: extra, exclude: editorialExclusions, officialSources: feeds.map(feed => feed.label), feeds,
        repositories: repository ? [repository] : [githubFallback[category.toLowerCase().replaceAll(" ", "-")]].filter(Boolean),
        repository: name === "SpaceX" ? undefined : repository, devTag: devTags[name],
        contextTerms, ambiguous: phrases.filter(word => ambiguousTerms.has(word.toLowerCase())),
        search: (balanced[0] || primary[0]), googleQuery: `(${primaryQuery}) when:30d`,
        expandedGoogleQuery: `(${expanded}) when:90d`,
        maxAgeDays: 90,
        ttl: ["OpenAI", "Anthropic", "Google AI & DeepMind"].includes(name) ? hour * 0.75
            : ["Mobile", "Frontend", "Backend", "Cloud"].includes(category) ? hour * 4 : hour * 1.5,
    };
}
