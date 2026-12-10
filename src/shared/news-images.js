import { articleBrand, brandImagePath } from "./news-brands.js";

const descriptors = {
    OpenAI: "openai", Anthropic: "anthropic", "Google AI & DeepMind": "google-deepmind",
    "Microsoft AI": "microsoft-ai", xAI: "xai", "Meta AI": "meta-ai", NVIDIA: "nvidia",
    "Mistral AI": "mistral-ai", DeepSeek: "deepseek", "Alibaba Qwen": "qwen",
    "Hugging Face": "hugging-face", SpaceX: "spacex",
    "Large Language Models": "large-language-models", "Reasoning Models": "reasoning-models",
    "Multimodal AI": "multimodal-ai", "Open-Weight Models": "open-weight-models", "Local AI & LLMs": "local-ai",
    "AI Inference": "ai-inference", "AI Training & Fine-Tuning": "fine-tuning", "AI Benchmarks": "ai-benchmarks",
    "AI Hardware": "ai-hardware", "AI Research": "ai-research", "AI Safety & Alignment": "ai-safety", "AI APIs & SDKs": "ai-sdks",
    "AI Agents": "ai-agents", "Harness Engineering": "harness-engineering", "Agentic Coding": "agentic-coding",
    "Model Context Protocol (MCP)": "mcp", "Multi-Agent Systems & A2A": "multi-agent", "RAG & Vector Search": "rag",
    "AI Workflows & Automation": "ai-automation", "Context Engineering": "context-engineering",
    "Computer Use": "computer-use", "AI Observability & Evals": "ai-observability",
    "AI Image Generation": "ai-image", "AI Video Generation": "ai-video", "AI Music Generation": "ai-music",
    "AI Voice & Speech": "ai-voice", "AI Avatars": "ai-avatars", "AI 3D Generation": "ai-3d",
    "World Models": "world-models", "AI Creative Tools": "ai-creative",
    "Android Development": "android", "Kotlin & Multiplatform": "kotlin", "Jetpack Compose": "jetpack-compose",
    "iOS & SwiftUI": "swiftui", Flutter: "flutter", "React Native": "react-native", "On-Device AI": "on-device-ai",
    "JavaScript & TypeScript": "javascript-typescript", "React & Next.js": "react-next", "Vue & Nuxt": "vue-nuxt",
    "Web Platform & PWA": "web-platform", "UI/UX & Design Systems": "design-systems",
    "Python & Django & FastAPI": "python-backend", "Node.js & Bun": "node-bun", "Java & Spring Boot": "java-spring",
    ".NET & C#": "dotnet", "Databases & PostgreSQL": "databases", "API & Software Architecture": "software-architecture",
    "Firebase & Supabase": "firebase-supabase", "Cloud & Serverless": "serverless",
    "DevOps & CI/CD": "devops", Cybersecurity: "cybersecurity",
};

export const topicImageIds = Object.freeze(descriptors);
export const categoryImageIds = Object.freeze({
    Companies: "companies", "AI Models": "ai-models", "AI Agents": "ai-agents",
    "Generative AI": "generative-ai", Mobile: "mobile", Frontend: "frontend", Backend: "backend", Cloud: "cloud",
});

export function localNewsImages(topic, category, extension = "svg") {
    const format = extension === "png" ? "png" : "svg";
    const tag = Object.hasOwn(topicImageIds, topic) ? topicImageIds[topic] : "";
    const group = Object.hasOwn(categoryImageIds, category) ? categoryImageIds[category] : "ai-models";
    return [
        tag && `/images/news/topics/${tag}.${format}`,
        `/images/news/categories/${group}.${format}`,
    ].filter(Boolean);
}

const nonEditorial = /(?:^|[\/_.-])(?:favicon|sprite|spinner|pixel|tracking|placeholder|avatar|badge|spacer|advert|logo|banner-ad)(?:[\/_.-]|$)/i;
const layoutIllustration = /(?:^|[\/_.-])(?:screenshots?|schematic|diagrams?|infographic|charts?|dashboard|wireframe)(?:[\/_.-]|$)/i;
const credential = /(?:^|[-_])(?:key|token|sig|signature|auth|authorization|credential|secret|password|expires|policy)(?:$|[-_])|^x-(?:amz|goog)-/i;

export function editorialImage(value, base) {
    if (typeof value !== "string" || !value || value.length > 2000) return "";
    try {
        const url = new URL(value, base);
        const target = decodeURIComponent(url.pathname);
        if (url.protocol !== "https:" || url.username || url.password || url.port ||
            !url.hostname.includes(".") || /^\d+(?:\.\d+){3}$/.test(url.hostname) ||
            /\.(?:localhost|local|internal|test|invalid)\.?$/i.test(url.hostname) ||
            /\.(?:svgz?|ico|html?|js)$/i.test(target) || nonEditorial.test(target) ||
            [...url.searchParams.keys()].some(key => credential.test(key) || /^api[-_]?key$/i.test(key))) return "";
        url.hash = "";
        return url.href;
    } catch {
        return "";
    }
}

export function imageDimensionsOkay(width, height) {
    const ratio = width / height;
    return Number.isFinite(ratio) && width >= 240 && height >= 135 &&
        width <= 12000 && height <= 12000 && ratio >= 0.35 && ratio <= 5;
}

export function imageFit(url, width, height) {
    return layoutIllustration.test(url) || width / height < 1.25 || width / height > 2.25 ? "contain" : "cover";
}

export function resolveNewsImages(article, { topic = article.tags?.[0], format = "svg" } = {}) {
    const original = editorialImage(article.imageUrl);
    const local = localNewsImages(topic, article.category, format);
    const brand = articleBrand({ ...article, tags: article.tags?.length ? article.tags : [topic] });
    const branded = brand ? [{ src: brandImagePath(brand, format), alt: brand.label, original: false }] : [];
    return [...original ? [{ src: original, original: true }] : [],
        ...branded, ...local.map(src => ({ src, original: false }))];
}
