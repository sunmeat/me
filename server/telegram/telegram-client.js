import { resolveNewsImages } from "../../src/shared/news-images.js";
import { downloadApprovedImage } from "../news/images/image-validator.js";

const photoError = /(?:photo|image|webpage|wrong type of the web page content|wrong file identifier|failed to get http url content)/i;

async function send(config, fetcher, method, payload, photo) {
    try {
        let body;
        let headers;
        if (photo?.body) {
            body = new FormData();
            for (const [key, value] of Object.entries(payload)) {
                body.set(key, typeof value === "string" ? value : JSON.stringify(value));
            }
            body.set("photo", new Blob([photo.body], { type: photo.mime }), photo.mime === "image/png" ? "news.png" : "news.jpg");
        } else {
            body = JSON.stringify(photo ? { ...payload, photo } : payload);
            headers = { "Content-Type": "application/json" };
        }
        const response = await fetcher(`https://api.telegram.org/bot${config.token}/${method}`, {
            method: "POST", body, headers, signal: AbortSignal.timeout(4500), redirect: "error",
        });
        const data = await response.json();
        if (response.ok && data.ok === true && Number.isInteger(data.result?.message_id)) {
            return { status: "published", messageId: data.result.message_id };
        }
        if (response.status >= 500 || data.ok !== false) return { status: "uncertain", error: "telegram_unknown" };
        const code = data.error_code;
        if (code === 429 && response.status === 429) {
            const retry = Math.max(Number(data.parameters?.retry_after) || 0, Number(response.headers.get("retry-after")) || 0, 60);
            return { status: "pending", error: "telegram_rate_limited", retryMs: retry * 1000 };
        }
        if ([401, 403].includes(code)) return { status: "failed", error: "telegram_access", blocked: true };
        if (method === "sendPhoto" && response.status === 400 && code === 400 && photoError.test(data.description || "")) {
            return { status: "bad-photo" };
        }
        return { status: "failed", error: "telegram_rejected" };
    } catch {
        return { status: "uncertain", error: "telegram_unknown" };
    }
}

export async function sendPublication(article, message, config, {
    fetcher = fetch, download = downloadApprovedImage,
} = {}) {
    const options = resolveNewsImages(article, { format: "png" });
    const { text, ...content } = message;
    const base = { chat_id: config.chatId, ...content };
    for (const option of options) {
        const photo = option.original ? await download(option.src, config.imageHosts)
            : new URL(option.src, "https://sunmeat.dev/").href;
        if (!photo) continue;
        const result = await send(config, fetcher, "sendPhoto", { ...base, caption: text }, photo);
        if (result.status !== "bad-photo") return result;
    }
    return send(config, fetcher, "sendMessage", { ...base, text, link_preview_options: { is_disabled: true } });
}
