import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { firestoreStore } from "../../server/news/store.js";
import { collectNews } from "../../server/news/collection.js";
import { telegramConfig } from "../../server/telegram/config.js";
import { createPublisher } from "../../server/telegram/publisher.js";

const digest = value => createHash("sha256").update(value).digest();
const config = telegramConfig();
const publish = createPublisher({ config, store: firestoreStore(process.env, fetch, { resilient: true }), collect: collectNews });

const errors = {
    unconfigured: 503, storage_unavailable: 503, news_unavailable: 502,
    failed: 502, uncertain: 502, paused: 503, pending: 429, telegram_unavailable: 502,
};

const noErrors = new Set(["published", "dry_run", "disabled", "busy", "limited", "queued", "filtered", "no_news"]);

export function createTelegramHandler({ secret = config.secret, run = publish, now = Date.now } = {}) {
    let limitUntil = 0;
    let calls = 0;
    return async function handler(req, res) {
        res.setHeader("Cache-Control", "no-store");
        if (req.method !== "POST") {
            res.setHeader("Allow", "POST");
            return res.status(405).json({ status: "method_not_allowed" });
        }
        const header = req.headers?.authorization;
        if (secret.length < 32 || typeof header !== "string" || header.length > 1024 ||
            !header.startsWith("Bearer ") || !timingSafeEqual(digest(header.slice(7)), digest(secret))) {
            return res.status(401).json({ status: "unauthorized" });
        }
        if (req.body && (typeof req.body !== "object" || Object.keys(req.body).length) ||
            Object.keys(req.query || {}).length) {
            return res.status(400).json({ status: "invalid_request" });
        }
        if (now() >= limitUntil) {
            calls = 0;
            limitUntil = now() + 60000;
        }
        if (++calls > 4) {
            res.setHeader("Retry-After", "60");
            return res.status(429).json({ status: "limited" });
        }
        const runId = randomUUID();
        try {
            const result = await run(runId);
            if (result.retryMs > 0) res.setHeader("Retry-After", String(Math.ceil(result.retryMs / 1000)));
            return res.status(noErrors.has(result.status) ? 200 : (errors[result.status] ?? 500)).json(result);
        } catch {
            console.error(JSON.stringify({ service: "telegram_publish", runId, stage: "handler_error" }));
            return res.status(500).json({ status: "internal_error", runId });
        }
    };
}

export default createTelegramHandler();
