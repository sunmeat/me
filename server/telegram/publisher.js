import { articleQuality } from "../news/quality.js";
import { createAggregator, newsCacheKey } from "../news/aggregate.js";
import { getTopic } from "../news/topics.js";
import { resolveNewsImages } from "../../src/shared/news-images.js";
import { publicationDay } from "./config.js";
import { formatPublication } from "./message-formatter.js";
import { publicationRepository } from "./publication-repository.js";
import { equivalent, publicationTopic, rankArticles, rotatingTopics, shortlist } from "./ranking.js";
import { sendPublication } from "./telegram-client.js";

const topicAt = index => getTopic(rotatingTopics[index % rotatingTopics.length], "en-US");
const replace = (entries, record) => entries.map(item => item.hash === record.hash ? record : item);

async function cachedArticles(store, cursor) {
    const topics = new Set(Array.from({ length: 4 }, (_, offset) => topicAt(cursor + offset).name));
    const entries = await Promise.all([...topics].map(topic => store.read(newsCacheKey(getTopic(topic, "en-US")))));
    return entries.flatMap(({ value }) => value?.items || []);
}

function queueEntry(article, now) {
    return {
        id: article.id, canonicalUrl: article.canonicalUrl, title: article.title, normalizedTitle: article.normalizedTitle,
        hash: article.hash, storyHash: article.storyHash, tags: article.tags, publishedAt: article.publishedAt,
        article, status: "pending", updatedAt: now, nextAttemptAt: 0, attempts: 0, error: null,
    };
}

export function createPublisher({ config, store, aggregator = createAggregator({ store }), send = sendPublication, now = Date.now }) {
    return async function publish() {
        if (!config.enabled && !config.dryRun) return { status: "disabled" };
        if (!config.configured) return { status: "unconfigured", dryRun: config.dryRun };
        if (!store?.shared) return { status: "storage_unavailable", dryRun: config.dryRun };

        const repository = publicationRepository(store);
        let owner;
        let attempted = false;
        try {
            const started = now();
            const state = config.dryRun ? await repository.state() : await repository.acquire(started, publicationDay(started));
            if (!state) return { status: "busy" };
            owner = config.dryRun ? null : state.owner;
            if (!config.dryRun && (state.blocked || state.retryAt > started || state.dailyCount >= config.limitPerDay)) {
                return { status: state.blocked ? "paused" : "limited", queued: state.entries.filter(item => item.status === "pending").length };
            }
            const previous = state.entries.filter(item => item.status !== "pending");
            const pending = state.entries.filter(item => item.status === "pending" && articleQuality(item.article) &&
                Date.parse(item.publishedAt) + config.maxAge > started);
            const unavailable = [...previous, ...pending];
            const last = previous.filter(entry => ["published", "uncertain"].includes(entry.status))
                .sort((a, b) => (b.sentAt || b.updatedAt) - (a.sentAt || a.updatedAt))[0];
            const lastTopic = publicationTopic(last?.article || last);
            const different = item => Boolean(lastTopic && publicationTopic(item.article || item) !== lastTopic);
            let advance = 1;

            async function candidates(items) {
                const ranked = rankArticles(items, config, now()).sort((a, b) => Number(different(b)) - Number(different(a)));
                const selected = shortlist(ranked, unavailable, Math.max(5, config.limitPerRun));
                const accepted = [];
                for (const article of selected) {
                    if (accepted.length === config.limitPerRun) break;
                    if (!await repository.known(article)) accepted.push(queueEntry(article, now()));
                }
                return accepted;
            }

            let selected = await candidates(await cachedArticles(store, state.cursor));
            const available = [...pending, ...selected];
            const due = !(state.lastAttemptAt + config.minInterval > started);
            const hasAlternative = available.some(item => different(item) && item.nextAttemptAt <= started);
            if (!config.dryRun && due && (!available.length || (lastTopic && !hasAlternative))) {
                // Refresh at most one rotating topic, not every company or OpenAI on every run.
                const offset = topicAt(state.cursor).name === lastTopic ? 1 : 0;
                advance += offset;
                const generated = await aggregator(topicAt(state.cursor + offset), {
                    refresh: true, allowCredits: config.allowCredits, signal: AbortSignal.timeout(10000),
                }).catch(() => null);
                const extra = await candidates(generated?.items || []);
                selected = [...selected, ...extra.filter(item => !selected.some(entry => equivalent(item, entry)))]
                    .sort((a, b) => Number(different(b)) - Number(different(a)))
                    .slice(0, config.limitPerRun);
            }

            if (config.dryRun) {
                const preview = [...pending, ...selected].slice(0, config.limitPerRun).flatMap(item => {
                    const message = formatPublication(item.article, started);
                    if (!message) return [];
                    const options = resolveNewsImages(item.article, { format: "png" });
                    return [{
                        title: item.title, source: item.article.source, caption: message.text,
                        length: message.text.length, buttons: message.reply_markup.inline_keyboard.map(([button]) => button.text),
                        image: options.some(option => option.original && config.imageHosts.has(new URL(option.src).hostname))
                            ? "approved_original" : options.length ? "illustration" : "text",
                    }];
                });
                return { status: "dry_run", candidates: preview, configured: true };
            }

            const next = await repository.change(owner, now(), latest => ({
                ...latest, cursor: (latest.cursor + advance) % rotatingTopics.length,
                entries: [...previous, ...pending, ...selected].slice(-240),
            }));
            if (!next) return { status: "storage_unavailable" };
            const queue = [...pending, ...selected];
            if (next.lastAttemptAt + config.minInterval > now()) return { status: "queued", queued: queue.length };
            const eligible = queue.filter(item => item.nextAttemptAt <= now() &&
                !previous.some(entry => equivalent(item, entry)));
            const candidate = eligible.find(different) || eligible[0];
            if (!candidate) return { status: queue.length ? "queued" : "no_news", queued: queue.length };
            const message = formatPublication(candidate.article, now());
            if (!message) {
                await repository.change(owner, now(), latest => ({
                    ...latest, entries: replace(latest.entries, { ...candidate, status: "failed", error: "invalid_caption", updatedAt: now() }),
                }));
                return { status: "no_news" };
            }

            const reserved = { ...candidate, attempts: candidate.attempts + 1, status: "reserved", updatedAt: now() };
            const day = publicationDay(now());
            const locked = await repository.change(owner, now(), latest => {
                const count = latest.day === day ? latest.dailyCount : 0;
                if (count >= config.limitPerDay) return null;
                return {
                    ...latest, day, dailyCount: count + 1, lastAttemptAt: now(),
                    entries: replace(latest.entries, reserved),
                };
            });
            if (!locked || !await repository.protect(reserved, now())) return { status: "storage_unavailable" };

            const beforeSend = await repository.state();
            if (beforeSend.owner !== owner || beforeSend.leaseUntil - now() < 30000) {
                return { status: "storage_unavailable" };
            }
            let result;
            try {
                attempted = true;
                result = await send(reserved.article, message, config);
            } catch {
                result = { status: "uncertain", error: "telegram_unknown" };
            }
            const outcome = {
                ...reserved, status: result.status === "pending" && reserved.attempts >= 3 ? "failed" : result.status,
                error: result.error || null, updatedAt: now(), sentAt: result.status === "published" ? now() : null,
                messageId: result.messageId || null, nextAttemptAt: result.retryMs ? now() + result.retryMs : 0,
            };
            if (!await repository.writeOutcome(outcome)) return { status: "uncertain" };
            const persisted = await repository.change(owner, now(), latest => ({
                ...latest, entries: replace(latest.entries, outcome), retryAt: outcome.nextAttemptAt,
                dailyCount: ["published", "uncertain"].includes(outcome.status) ? latest.dailyCount : latest.dailyCount - 1,
                lastAttemptAt: now(), blocked: Boolean(result.blocked),
            }));
            return { status: persisted ? outcome.status : "uncertain", queued: Math.max(0, queue.length - 1) + Number(outcome.status === "pending") };
        } catch {
            return { status: attempted ? "uncertain" : "storage_unavailable", dryRun: config.dryRun };
        } finally {
            if (owner) await repository.release(owner).catch(() => null);
        }
    };
}
