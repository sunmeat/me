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
export const TOPIC_QUERIES = {
    "OpenAI": "OpenAI (ChatGPT OR GPT OR Codex OR API OR model OR agents)",
    "Anthropic": "Anthropic (Claude OR model OR API OR agents)",
    "Google AI & DeepMind": "(\"Google AI\" OR DeepMind OR Gemini) (model OR AI OR release OR research)",
    "Microsoft AI": "(\"Microsoft AI\" OR Copilot OR \"Azure AI\") (model OR release OR developer OR agents)",
    "xAI": "xAI (Grok OR model OR API OR agents)",
    "Meta AI": "(\"Meta AI\" OR Llama) (model OR AI OR research OR release)",
    "NVIDIA": "NVIDIA (AI OR GPU OR CUDA OR inference OR robotics)",
    "Alibaba Qwen": "Qwen (AI OR model OR LLM)",
    "SpaceX": "SpaceX (Starship OR Falcon OR Starlink OR launch OR satellite OR technology) -politics -election",
    "Large Language Models": "(\"large language model\" OR LLM) AI",
    "Open-Weight Models": "(\"open-weight model\" OR \"open source LLM\")",
    "Local AI & LLMs": "(\"local LLM\" OR \"local AI\" OR Ollama OR llama.cpp OR \"LM Studio\")",
    "AI Training & Fine-Tuning": "AI (\"model training\" OR \"fine-tuning\" OR LoRA)",
    "AI Safety & Alignment": "AI (\"AI safety\" OR \"AI alignment\")",
    "AI APIs & SDKs": "AI (API OR SDK) developer",
    "Harness Engineering": "(\"harness engineering\" OR \"agent harness\" OR \"coding agent harness\") AI",
    "Agentic Coding": "(\"agentic coding\" OR \"AI coding\" OR Codex OR \"Claude Code\" OR OpenCode OR Cursor)",
    "Model Context Protocol (MCP)": "(\"Model Context Protocol\" OR \"MCP server\") AI",
    "Multi-Agent Systems & A2A": "(\"multi-agent systems\" OR \"agent-to-agent\" OR \"A2A protocol\") AI",
    "RAG & Vector Search": "(\"retrieval augmented generation\" OR RAG OR \"vector search\") AI",
    "AI Workflows & Automation": "AI (workflow OR automation) agents",
    "Computer Use": "(\"computer use\" OR \"browser agent\" OR \"GUI agent\") AI",
    "AI Observability & Evals": "AI (observability OR evals OR \"agent evaluation\")",
    "AI Image Generation": "(\"AI image generation\" OR Midjourney OR \"GPT Image\" OR FLUX OR Ideogram)",
    "AI Video Generation": "(\"AI video generation\" OR Veo OR Sora OR Kling OR Seedance OR Runway OR Wan)",
    "AI Music Generation": "(\"AI music generation\" OR Suno OR Udio OR \"ACE Studio\")",
    "AI Voice & Speech": "(\"AI voice\" OR \"speech synthesis\" OR ElevenLabs OR Whisper)",
    "AI Avatars": "(\"AI avatar\" OR HeyGen OR Synthesia)",
    "AI 3D Generation": "(\"AI 3D generation\" OR Meshy OR Hunyuan3D OR Tripo)",
    "World Models": "(\"world model\" OR \"world models\" OR \"spatial AI\") AI",
    "AI Creative Tools": "(\"generative AI\" OR \"AI creative tools\") (design OR creative OR art)",
    "Android Development": "Android (developer OR SDK OR Jetpack OR Kotlin)",
    "Kotlin & Multiplatform": "(Kotlin OR \"Kotlin Multiplatform\" OR \"Compose Multiplatform\")",
    "iOS & SwiftUI": "(SwiftUI OR \"iOS development\" OR Swift) Apple",
    "Flutter": "Flutter (Dart OR SDK OR developer)",
    "On-Device AI": "(\"on-device AI\" OR \"edge AI\" OR \"ML Kit\" OR \"Gemini Nano\")",
    "JavaScript & TypeScript": "(JavaScript OR TypeScript) developer",
    "React & Next.js": "(React OR Next.js) frontend",
    "Vue & Nuxt": "(Vue.js OR Nuxt) frontend",
    "Web Platform & PWA": "(\"web platform\" OR PWA OR \"progressive web app\") developer",
    "UI/UX & Design Systems": "(\"UI design\" OR \"UX design\" OR \"design system\") developer",
    "Python & Django & FastAPI": "(Python OR Django OR FastAPI) developer",
    "Node.js & Bun": "(Node.js OR \"Bun runtime\") JavaScript",
    "Java & Spring Boot": "(Java OR \"Spring Boot\") developer",
    ".NET & C#": "(.NET OR C# OR dotnet) developer",
    "Databases & PostgreSQL": "(PostgreSQL OR database) developer",
    "API & Software Architecture": "(\"software architecture\" OR \"REST API\" OR GraphQL OR gRPC) developer",
    "Firebase & Supabase": "(Firebase OR Supabase) developer",
    "Cloud & Serverless": "(\"cloud computing\" OR serverless OR Vercel OR \"Google Cloud\" OR AWS) developer",
    "DevOps & CI/CD": "(DevOps OR \"CI/CD\" OR \"GitHub Actions\" OR Kubernetes)",
    "Cybersecurity": "cybersecurity (software OR developer OR vulnerability OR patch)"
};

export const DEFAULT_TOPIC = "OpenAI";
export const NEWS_LOCALES = {
    "en-US": { language: "en", region: "US" },
    "fr-FR": { language: "fr", region: "FR" },
    "ja-JP": { language: "ja", region: "JP" },
};
export const newsLocale = language => ({ fr: "fr-FR", ja: "ja-JP" })[language] || "en-US";
export const newsKey = (topic, locale) => `${locale}:${topic}`;
export const topicCategory = topic => TOPIC_GROUPS.find(group => group.tags.includes(topic))?.name;
export const newsPageSize = mobile => mobile ? 7 : 15;
