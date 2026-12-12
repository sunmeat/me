const minute = 60000;
const hour = 60 * minute;
const bounded = (value, min, max, fallback) => /^\d+$/.test(value || "") && Number.isSafeInteger(Number(value))
    ? Math.min(max, Math.max(min, Number(value))) : fallback;

export function channelUsername(value) {
    const username = typeof value === "string" ? value.replace(/^@/, "") : "";
    return /^[a-zA-Z][a-zA-Z0-9_]{3,31}$/.test(username) ? username : "";
}

export function telegramConfig(env = process.env) {
    const token = env.TELEGRAM_BOT_TOKEN || "";
    const chatId = env.TELEGRAM_CHAT_ID || "";
    const secret = env.TELEGRAM_PUBLISH_SECRET || "";
    return {
        enabled: env.TELEGRAM_ENABLED === "true",
        dryRun: env.TELEGRAM_DRY_RUN !== "false" || env.TELEGRAM_LIVE_APPROVED !== "true",
        token, chatId, secret,
        configured: /^\d{5,20}:[\w-]{20,120}$/.test(token) && /^(-100\d{6,}|@[a-zA-Z][\w]{4,31})$/.test(chatId)
            && secret.length >= 32 && (env.TELEGRAM_LANGUAGE || "en") === "en",
        allowCredits: env.TELEGRAM_ALLOW_CREDIT_APIS === "true",
        postsPerSlot: bounded(env.TELEGRAM_MAX_POSTS_PER_RUN, 1, 5, 5),
        limitPerRun: bounded(env.TELEGRAM_MAX_POSTS_PER_RUN, 1, 2, 2),
        limitPerDay: bounded(env.TELEGRAM_MAX_POSTS_PER_DAY, 1, 240, 48),
        maxAge: 48 * hour,
        minInterval: bounded(env.TELEGRAM_MIN_POST_INTERVAL_MINUTES, 30, 1440, 30) * minute,
        imageHosts: new Set((env.NEWS_IMAGE_REUSE_APPROVED_HOSTS || "").split(",").map(host => host.toLowerCase().trim()).filter(Boolean)),
    };
}

const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit" });
export const publicationDay = now => date.format(now);
