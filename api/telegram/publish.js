import { createHash, timingSafeEqual } from "node:crypto";
import { firestoreStore } from "../../server/news/store.js";
import { telegramConfig } from "../../server/telegram/config.js";
import { createPublisher } from "../../server/telegram/publisher.js";

const digest = value => createHash("sha256").update(value).digest();
const config = telegramConfig();
const publish = createPublisher({ config, store: firestoreStore() });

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
        return res.status(200).json(await run());
    };
}

export default createTelegramHandler();
