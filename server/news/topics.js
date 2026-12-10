import { TOPIC_QUERIES, NEWS_LOCALES, topicCategory } from "../../src/shared/news-topics.js";

const aliases = {
    OpenAI: ["openai", "chatgpt", "codex"], Anthropic: ["anthropic", "claude"],
    "Google AI & DeepMind": ["deepmind", "gemini", "google ai"],
    "Microsoft AI": ["microsoft ai", "azure ai", "microsoft copilot"],
    xAI: ["xai", "grok"], "Meta AI": ["meta ai", "llama"],
    NVIDIA: ["nvidia", "cuda"], "Mistral AI": ["mistral ai", "mistral model", "magistral", "codestral"],
    DeepSeek: ["deepseek"], "Alibaba Qwen": ["qwen"], "Hugging Face": ["hugging face", "huggingface"],
    SpaceX: ["spacex", "starship", "starlink", "falcon 9"],
    "Large Language Models": ["llm", "large language model"],
    "Open-Weight Models": ["open weight", "open source llm"],
    "Local AI & LLMs": ["local ai", "local llm", "ollama", "llama.cpp"],
    "AI Training & Fine-Tuning": ["fine tuning", "finetuning", "model training", "lora"],
    "AI APIs & SDKs": ["ai api", "ai sdk", "openai sdk", "anthropic sdk"],
    "Harness Engineering": ["harness engineering", "agent harness", "coding harness"],
    "Agentic Coding": ["agentic coding", "coding agent", "ai coding", "claude code", "codex"],
    "Model Context Protocol (MCP)": ["model context protocol", "mcp server", "mcp client", "mcp"],
    "Multi-Agent Systems & A2A": ["multi agent", "agent to agent", "a2a"],
    "RAG & Vector Search": ["rag", "retrieval augmented generation", "vector search"],
    "AI Workflows & Automation": ["ai workflow", "agent workflow", "ai automation"],
    "AI Observability & Evals": ["ai observability", "llm eval", "agent evaluation"],
    "AI Image Generation": ["image generation", "image model", "midjourney", "stable diffusion"],
    "AI Video Generation": ["video generation", "video model", "text to video"],
    "AI Music Generation": ["music generation", "ai music", "suno", "udio"],
    "AI Voice & Speech": ["speech synthesis", "text to speech", "ai voice", "elevenlabs"],
    "AI 3D Generation": ["3d generation", "text to 3d", "ai 3d"],
    "On-Device AI": ["on device ai", "edge ai", "ml kit", "gemini nano"],
    "Web Platform & PWA": ["web platform", "pwa", "progressive web app"],
    "UI/UX & Design Systems": ["ui design", "ux design", "design system"],
    "API & Software Architecture": ["software architecture", "rest api", "graphql", "grpc"],
    "Cloud & Serverless": ["cloud computing", "serverless", "aws", "cloudflare workers"],
    "DevOps & CI/CD": ["devops", "ci/cd", "github actions", "kubernetes"],
};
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

export function getTopic(name, locale) {
    const category = topicCategory(name);
    return {
        name, category, locale, ...NEWS_LOCALES[locale],
        googleQuery: `${TOPIC_QUERIES[name] || name} when:30d`,
        search: name.replace(/ & /g, " ").replace(/\s*\([^)]*\)/g, ""),
        aliases: aliases[name] || name.split(/\s+&\s+/).map(value => value.toLowerCase()),
        repository: repositories[name],
        devTag: devTags[name],
        ttl: ["OpenAI", "Anthropic", "Google AI & DeepMind"].includes(name) ? hour * 0.75
            : ["Mobile", "Frontend", "Backend", "Cloud"].includes(category) ? hour * 4 : hour * 1.5,
    };
}
