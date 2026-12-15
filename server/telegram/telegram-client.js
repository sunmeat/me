import { digestCover } from "./digest-cover.js";
import { captionFits } from "./digest-formatter.js";
import { channelUsername } from "./config.js";
import { resolveNewsImages } from "../../src/shared/news-images.js";
import { downloadApprovedImage } from "../news/images/image-validator.js";
import { enrich, mayEnrich } from "../news/metadata.js";

const photoError = /(?:photo|image|webpage|wrong type of the web page content|wrong file identifier|failed to get http url content|file is too big|file size|dimensions|\bmedia\b)/i;

async function request(config, fetcher, method, payload, photo, log) {
    try {
        if ((config.deadline || Infinity) - Date.now() < 1000) return { status: "pending", error: "telegram_deadline", retryMs: 60000 };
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
            method: "POST", body, headers, signal: AbortSignal.timeout(Math.max(1, Math.min(method === "sendPhoto" ? 12000 : 4500, (config.deadline || Infinity) - Date.now()))), redirect: "error",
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
            return { status: "failed", error: "telegram_bad_request" };
        }
        if (data?.ok === false) return { status: "failed", error: "telegram_rejected" };
        return { status: "uncertain", error: "telegram_unknown" };
    } catch {
        log("telegram_transport_error", { method });
        return { status: "uncertain", error: "telegram_transport" };
    }
}

// Only read-only Telegram methods may be retried after an ambiguous response.
export async function checkTelegramAccess(config, { fetcher = fetch, log = (..._args) => {}, sleep = ms => new Promise(resolve => setTimeout(resolve, ms)) } = {}) {
    const probe = async (method, payload) => {
        for (let attempt = 0; ; attempt++) {
            const outcome = await request(config, fetcher, method, payload, null, log);
            const delay = 500 * 2 ** attempt;
            if (outcome.status !== "uncertain" || attempt >= 3 ||
                (config.deadline || Infinity) - Date.now() < delay + 5000) return outcome;
            log("telegram_probe_retry", { method, attempt: attempt + 2, delayMs: delay, reason: outcome.error });
            await sleep(delay);
        }
    };
    const bot = await probe("getMe", {});
    if (bot.status !== "ok") return bot;
    if (!Number.isInteger(bot.result?.id) || bot.result.is_bot !== true) {
        return { status: "failed", error: "telegram_invalid_bot" };
    }
    const member = await probe("getChatMember", {
        chat_id: config.chatId, user_id: bot.result.id,
    });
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
    fetcher = fetch, download = downloadApprovedImage, loadMetadata = enrich, store=undefined, log = (..._args) => {},
} = {}) {
    const remaining = () => (config.deadline || Infinity) - Date.now();
    let candidate = article.imageKind === "editorial-fallback" ? { ...article, imageUrl: "" } : article;
    if (!config.preparedPhoto && !config.requireOriginal && remaining() > 8500 && mayEnrich(article)) {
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
    if(Number.isSafeInteger(article.editId)&&article.editId>0){
        const payload={...base,message_id:article.editId}
        const edited=await send("editMessageCaption",{...payload,caption:text})
        if(edited.status==="failed"&&edited.error==="telegram_bad_request"){
            return send("editMessageText",{...payload,text,link_preview_options:{is_disabled:true}})
        }
        return edited
    }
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
    if (config.requireOriginal) return { status: "failed", error: "original_photo_unavailable" };
    // Use our own existing brand/topic/category PNGs. Only definitive photo
    // rejection may advance to another image; uncertainty must never duplicate a post.
    if (Number.isInteger(article.authorFormat) && article.authorFormat>=0 && article.authorFormat<=5) {
        const result=await send("sendPhoto",{...base,caption:text},"https://sunmeat.dev/images/news/editions/author"+article.authorFormat+".png")
        if(result.status!=="bad-photo")return result
    }
    for (const option of options.filter(option => !option.original)) {
        if (remaining() <= 1200) break;
        const result = await send("sendPhoto", { ...base, caption: text }, new URL(option.src, "https://sunmeat.dev").href);
        log("image_delivery", { mode: "branded_fallback", status: result.status });
        if (result.status !== "bad-photo") return result;
    }
    // Last resort only: never attach a webpage preview, which repeats the article.
    log("image_fallback", { reason: "all_photos_unavailable" });
    if (config.preparedPhoto) return { status: "failed", error: "all_photos_unavailable" };
    return send("sendMessage", { ...base, text, link_preview_options: { is_disabled: true } });
}

// Editions have a dedicated cover, no keyboard and no link preview.
export async function sendEdition(message, config, { fetcher = fetch, log = (..._args) => {} } = {}) {
    const { text, parse_mode } = message;
    const base = { chat_id: config.chatId, parse_mode, allow_paid_broadcast: false };
    let outcome;
    if (captionFits(text)) {
        outcome = await request(config, fetcher, "sendPhoto", { ...base, caption: text }, digestCover(({morning:"Morning Brief",afternoon:"Midday Brief",evening:"Evening Brief",weekly:"Weekly Review"})[message.cover] || text), log);
        if (outcome.status === "bad-photo") outcome = undefined;
    }
    if (!outcome) outcome = await request(config, fetcher, "sendMessage", {
        ...base, text, link_preview_options: { is_disabled: true },
    }, null, log);
    if (outcome.status !== "ok") return outcome;
    const messageId = outcome.result?.message_id;
    return Number.isInteger(messageId) && messageId > 0 ? { status: "published", messageId } :
        { status: "uncertain", error: "telegram_missing_message_id" };
}
