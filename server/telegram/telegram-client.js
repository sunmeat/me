import { channelUsername } from "./config.js";
import { resolveNewsImages } from "../../src/shared/news-images.js";
import { downloadApprovedImage } from "../news/images/image-validator.js";
import { publicUrl } from "../news/articles.js";
import { enrich, mayEnrich } from "../news/metadata.js";

const photoError = /(?:photo|image|webpage|wrong type of the web page content|wrong file identifier|failed to get http url content|file is too big|file size|dimensions|\bmedia\b)/i;

async function request(config, fetcher, method, payload, photo, log) {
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
            method: "POST", body, headers, signal: AbortSignal.timeout(Math.max(1, Math.min(4500, (config.deadline || Infinity) - Date.now()))), redirect: "error",
        });
        const data = await response.json().catch(() => null);
        const code = response.ok && data?.ok === false && Number.isInteger(data.error_code) ? data.error_code : response.status;
        log("telegram_response", { method, httpStatus: response.status, code, ok: data?.ok === true });
        if (response.status >= 500) return { status: "uncertain", error: "telegram_server" };
        if (response.ok && data?.ok === true) return { status: "ok", result: data.result };
        if (code === 429) {
            const retry = [data?.parameters?.retry_after, response.headers.get("retry-after")]
                .map(Number).filter(value => Number.isSafeInteger(value) && value > 0);
            return { status: "pending", error: "telegram_rate_limited", retryMs: Math.max(60, ...retry) * 1000 };
        }
        if ([401, 403].includes(code)) {
            return { status: "failed", error: code === 401 ? "telegram_unauthorized" : "telegram_forbidden", blocked: true };
        }
        if (code === 400) {
            if (method === "sendPhoto" && photoError.test(data?.description || "")) {
                return { status: "bad-photo" };
            }
            if (method === "sendMessage" && payload.link_preview_options?.url && /(?:webpage|web page|link preview)/i.test(data?.description || "")) {
                return { status: "bad-preview" };
            }
            return { status: "failed", error: "telegram_bad_request" };
        }
        if (data?.ok === false) return { status: "failed", error: "telegram_rejected" };
        return { status: "uncertain", error: "telegram_unknown" };
    } catch {
        log("telegram_transport_error", { method });
        return { status: "uncertain", error: "telegram_transport" };
    }
}

export async function checkTelegramAccess(config, { fetcher = fetch, log = () => {} } = {}) {
    const bot = await request(config, fetcher, "getMe", {}, null, log);
    if (bot.status !== "ok") return bot;
    if (!Number.isInteger(bot.result?.id) || bot.result.is_bot !== true) {
        return { status: "failed", error: "telegram_invalid_bot" };
    }
    const member = await request(config, fetcher, "getChatMember", {
        chat_id: config.chatId, user_id: bot.result.id,
    }, null, log);
    if (member.status !== "ok") return member;
    if (member.result?.status === "creator" ||
        (member.result?.status === "administrator" && member.result.can_post_messages === true)) {
        let username = channelUsername(config.chatId);
        if (!username) {
            // Numeric chat IDs need a username lookup. Failure must not block a news post.
            const chat = await request(config, fetcher, "getChat", { chat_id: config.chatId }, null, log);
            if (chat.status === "ok" && chat.result?.type === "channel") username = channelUsername(chat.result.username);
            if (!username) log("channel_hashtags_omitted", { reason: "public_username_unavailable" });
        }
        return { status: "ok", username };
    }
    return { status: "failed", error: "telegram_missing_post_permission", blocked: true };
}

export async function sendPublication(article, message, config, {
    fetcher = fetch, download = downloadApprovedImage, loadMetadata = enrich, store, log = () => {},
} = {}) {
    const remaining = () => (config.deadline || Infinity) - Date.now();
    let candidate = article;
    if (remaining() > 8500 && mayEnrich(article)) {
        const metadata = await loadMetadata(article, store).catch(() => ({}));
        if (metadata?.imageUrl) candidate = { ...article, imageUrl: metadata.imageUrl, imageKind: "metadata" };
    }
    const options = resolveNewsImages(candidate, { format: "png" });
    const { text, ...content } = message;
    const base = { chat_id: config.chatId, ...content };
    const send = async (method, payload, photo) => {
        const outcome = await request(config, fetcher, method, payload, photo, log);
        if (outcome.status !== "ok") return outcome;
        const messageId = outcome.result?.message_id;
        if (!Number.isInteger(messageId) || messageId <= 0) {
            return { status: "uncertain", error: "telegram_missing_message_id" };
        }
        return { status: "published", messageId };
    };
    const original = options.find(option => option.original);
    const directFeedImage = candidate.imageKind === "rss" && ["official-rss", "editorial-rss"].includes(candidate.providerId);
    if (original && remaining() > 5500) {
        const host = new URL(original.src).hostname;
        let uploadRejected = false;
        if (!config.imageHosts.has(host)) {
            log("image_download_skipped", { reason: "unapproved_host", host });
        } else {
            const photo = await download(original.src, config.imageHosts, undefined, {
                timeoutMs: Math.min(6000, Math.max(1, remaining() - 5000)), log,
            }).catch(() => null);
            if (photo) {
                const result = await send("sendPhoto", { ...base, caption: text }, photo);
                if (result.status !== "bad-photo") {
                    log("image_delivery", { mode: "original_upload", host, status: result.status });
                    return result;
                }
                uploadRejected = true;
                log("photo_fallback", { reason: "telegram_bad_photo", host });
            } else log("image_skipped", { reason: "download_rejected", host });
        }
        // Publisher-provided RSS media goes directly to Telegram, not to our server.
        if (!uploadRejected && (directFeedImage || config.imageHosts.has(host)) && remaining() > 5000) {
            const result = await send("sendPhoto", { ...base, caption: text }, original.src);
            log("image_delivery", { mode: "original_url", host, status: result.status });
            if (result.status !== "bad-photo") return result;
            log("photo_fallback", { reason: "telegram_bad_photo_url", host });
        }
    } else log("image_skipped", { reason: original ? "deadline" : "missing_original" });
    // Telegram's own link preview can display the publisher's cover without reuploading it.
    // A successful or ambiguous send is never retried: only a confirmed preview rejection permits fallback.
    const url = publicUrl(article.originalUrl);
    if (url) {
        log("image_fallback", { reason: "publisher_link_preview", host: new URL(url).hostname });
        const result = await send("sendMessage", { ...base, text, link_preview_options: {
            url, prefer_large_media: true, show_above_text: true,
        } });
        if (result.status !== "bad-preview") return result;
        log("image_fallback", { reason: "telegram_bad_preview" });
    }
    const illustration = options.find(option => !option.original);
    if (illustration && remaining() > 5000) {
        const photo = new URL(illustration.src, "https://sunmeat.dev/").href;
        const result = await send("sendPhoto", { ...base, caption: text }, photo);
        if (result.status !== "bad-photo") return result;
    }
    return send("sendMessage", { ...base, text, link_preview_options: { is_disabled: true } });
}

// Text-only editions deliberately have no keyboard, image, or link preview.
export async function sendEdition(message, config, { fetcher = fetch, log = () => {} } = {}) {
    const { text, parse_mode } = message;
    const outcome = await request(config, fetcher, "sendMessage", {
        chat_id: config.chatId, text, parse_mode, allow_paid_broadcast: false, link_preview_options: { is_disabled: true },
    }, null, log);
    if (outcome.status !== "ok") return outcome;
    const messageId = outcome.result?.message_id;
    return Number.isInteger(messageId) && messageId > 0 ? { status: "published", messageId } :
        { status: "uncertain", error: "telegram_missing_message_id" };
}
