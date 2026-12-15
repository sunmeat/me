export const TOPIC_GROUPS = [
    {
        "name": "Companies",
        "tags": [
            "OpenAI",
            "Anthropic",
            "Google AI & DeepMind",
            "Microsoft AI",
            "xAI",
            "Meta AI",
            "NVIDIA",
            "Mistral AI",
            "DeepSeek",
            "Alibaba Qwen",
            "Hugging Face",
            "SpaceX"
        ]
    },
    {
        "name": "AI Models",
        "tags": [
            "Large Language Models",
            "Reasoning Models",
            "Multimodal AI",
            "Open-Weight Models",
            "Local AI & LLMs",
            "AI Inference",
            "AI Training & Fine-Tuning",
            "AI Benchmarks",
            "AI Hardware",
            "AI Research",
            "AI Safety & Alignment",
            "AI APIs & SDKs"
        ]
    },
    {
        "name": "AI Agents",
        "tags": [
            "AI Agents",
            "Harness Engineering",
            "Agentic Coding",
            "Model Context Protocol (MCP)",
            "Multi-Agent Systems & A2A",
            "RAG & Vector Search",
            "AI Workflows & Automation",
            "Context Engineering",
            "Computer Use",
            "AI Observability & Evals"
        ]
    },
    {
        "name": "Generative AI",
        "tags": [
            "AI Image Generation",
            "AI Video Generation",
            "AI Music Generation",
            "AI Voice & Speech",
            "AI Avatars",
            "AI 3D Generation",
            "World Models",
            "AI Creative Tools"
        ]
    },
    {
        "name": "Mobile",
        "tags": [
            "Android Development",
            "Kotlin & Multiplatform",
            "Jetpack Compose",
            "iOS & SwiftUI",
            "Flutter",
            "React Native",
            "On-Device AI"
        ]
    },
    {
        "name": "Frontend",
        "tags": [
            "JavaScript & TypeScript",
            "React & Next.js",
            "Vue & Nuxt",
            "Web Platform & PWA",
            "UI/UX & Design Systems"
        ]
    },
    {
        "name": "Backend",
        "tags": [
            "Python & Django & FastAPI",
            "Node.js & Bun",
            "Java & Spring Boot",
            ".NET & C#",
            "Databases & PostgreSQL",
            "API & Software Architecture"
        ]
    },
    {
        "name": "Cloud",
        "tags": [
            "Firebase & Supabase",
            "Cloud & Serverless",
            "DevOps & CI/CD",
            "Cybersecurity"
        ]
    }
];
export const TOPICS = TOPIC_GROUPS.flatMap(group => group.tags);
export const DEFAULT_TOPIC = "OpenAI";
export const NEWS_LOCALES = {
    "en-US": { language: "en", region: "US" },
    "fr-FR": { language: "fr", region: "FR" },
    "it-IT": { language: "it", region: "IT" },
    "ja-JP": { language: "ja", region: "JP" },
};
export const newsLocale = language => ({ fr: "fr-FR", it: "it-IT", ja: "ja-JP" })[language] || "en-US";
export const newsKey = (topic, locale) => `${locale}:${topic}`;
export const topicCategory = topic => TOPIC_GROUPS.find(group => group.tags.includes(topic))?.name;
export const newsPageSize = mobile => mobile ? 7 : 15;

// Pick categories uniformly, then choose a topic within that category.
export function randomNewsTopic(group, random = Math.random) {
    const choose = list => list[Math.min(list.length - 1, Math.max(0, Math.floor(random() * list.length)))];
    return choose((group || choose(TOPIC_GROUPS)).tags);
}
// Flattening preserves category order and makes both ends cyclic.
export function adjacentNewsTopic(topic, direction) {
    const index = TOPICS.indexOf(topic);
    if (index < 0) return direction < 0 ? TOPICS.at(-1) : TOPICS[0];
    return TOPICS[(index + (direction < 0 ? -1 : 1) + TOPICS.length) % TOPICS.length];
}
export function newsStep(topic, index, length, direction) {
    const last = Math.max(0, length - 1);
    const current = Math.min(Math.max(0, index), last);
    if (direction > 0 && current < last) return {topic,index:current+1};
    if (direction < 0 && current > 0) return {topic,index:current-1};
    return {topic:adjacentNewsTopic(topic,direction),index:direction < 0 ? Infinity : 0};
}
