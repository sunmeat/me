import { active, readyQueue, replenish, buildEdition } from "./prefetch.js";
import { randomUUID } from "node:crypto";
import { articleQuality } from "../news/quality.js";
import { createAggregator } from "../news/aggregate.js";
import { FirestoreError, update } from "../news/store.js";
import { getTopic } from "../news/topics.js";
import { resolveNewsImages } from "../../src/shared/news-images.js";
import { TOPICS } from "../../src/shared/news-topics.js";
import { publicationDay } from "./config.js";
import { formatPublication } from "./message-formatter.js";
import { captionFits } from "./digest-formatter.js";
import { localizeMessages, validLocalized, digestFromLocalized, validRussianNews, composeRussianNews, refreshRussianOpinion } from "./localization.js";
import { opinionHistory } from "./editorial-voice.js";
import { eventIdentity, publicationRepository } from "./publication-repository.js";
import { ECONOMY_HOURS, kyivClock, publicationSchedule, publicationGate, utcSlot } from "./publication-scheduler.js";
import { prepareDigest, readTopicCache } from "./digest-publisher.js";
import { prepareWeekly } from "./weekly-publisher.js";
import { equivalent, publicationTopic, rankArticles, rotatingTopics } from "./ranking.js";
import { isPrepared, prepareReserve } from "./preparation.js";
import {control,settings} from "../news/editor/budget.js"
import {synthesis} from "../news/editor/synthesis.js"
import {recordPublic} from "../news/editor/history.js"
import {brief,archive} from "../news/editor/archive.js"
import {formatPost} from "../news/editor/policy.js"
import { checkTelegramAccess, sendPublication, sendEdition } from "./telegram-client.js";

const topicAt = index => getTopic(rotatingTopics[index % rotatingTopics.length], "en-US");
const replace = (entries, record) => entries.map(item => item.hash === record.hash ? record : item);
const compact = ({ localized:_localized,copy:_copy,edited:_edited, review:_review, article, message: _message, illustration: _illustration, ...record }) => ({ ...record, topic: record.topic || publicationTopic(article || record) });
const logEvent = event => console[event.level === "error" ? "error" : "info"](JSON.stringify(event));
const hour = 3600000;
const ageBucket = (item, now) => [6, 12, 24, 48].findIndex(hours => now - Date.parse(item.publishedAt) <= hours * hour);
const queueTarget = 20;

function queueEntry(article, now) {
    return {
        id: article.id, canonicalUrl: article.canonicalUrl, title: article.title, normalizedTitle: article.normalizedTitle,
        hash: article.hash, storyHash: article.storyHash, tags: article.tags, publishedAt: article.publishedAt,
        modelVersions: article.modelVersions,
        article, status: "pending", updatedAt: now, nextAttemptAt: 0, attempts: 0, error: null,
    };
}

export function createPublisher({
    config, store, collect, prepareBatch = prepareReserve, prepareDigestCopy = synthesis, aggregator = createAggregator({ store }), send = sendPublication,
    checkAccess = checkTelegramAccess, sendText = sendEdition, now = Date.now, logger = logEvent,
}) {
    const batchSize = collect ? (config.postsPerSlot || 5) : 1;
    const dailyLimit = config.limitPerDay;
    const live = Boolean(collect && !config.dryRun);
    const gateConfig = { ...config, slotBased: live, postsPerSlot: batchSize, limitPerDay: dailyLimit };
    return async function publish(runId = randomUUID(), { prepareOnly = false, publishOnly = false } = {}) {
        const started = now();
        const longEditor = live && config.newsEditor;
        const sendDeadline = longEditor ? 100000 : 45000;
        const deadline = prepareOnly ? Math.min(started + 235000, started - started % 1800000 + 1680000) : started + (longEditor ? 260000 : 46000);
        const deliveryCutoff = longEditor ? 85000 : 30000;
        const transportConfig = live ? { ...config, deadline: Date.now() + sendDeadline } : config;
        const log = (stage, fields = {}) => logger({ service: "telegram_publish", runId, stage,
            elapsedMs: now() - started, ...fields });
        const publishedIds = [];
        const resultOf = (status, fields = {}) => {
            if (collect) fields = {
                posts: publishedIds.length, message_ids: publishedIds,
                ...(publishedIds.length && { message_id: publishedIds[0] }), ...fields,
            };

            return { status, runId, ...fields };
        };
        const finish = (status, fields) => {
            const result = resultOf(status, fields);
            log("complete", result);
            return result;
        };
        log("start", { startedAt: started, dryRun: config.dryRun, enabled: config.enabled, sharedStorage: Boolean(store?.shared), worker: prepareOnly ? "prepare" : publishOnly ? "publish" : "auto" });
        if (!config.enabled && !config.dryRun) return finish("disabled");
        if (!config.configured) return finish("unconfigured");
        if (!store?.shared) return finish("storage_unavailable");
        if (prepareOnly && live && config.publicationLanguage === "ru") {
            const elapsed = started % 1800000;
            if (elapsed < 120000 || elapsed > 1560000) return finish("queued", { reason:"publication_priority" });
        }

        const repository = publicationRepository(store);
        let owner;
        let attempted = false;
        let messageId;
        let access;
        let stage = "acquire";
        try {
            let state = config.dryRun ? await repository.state() : await repository.acquire(started, publicationDay(utcSlot(started, config.strictBatchInterval)), prepareOnly ? Math.max(60000, deadline - started + 35000) : longEditor ? 315000 : 90000);
            if (!state) {
                const latest = await repository.state();
                log("lease_skipped", { activeLease: latest.leaseUntil > started, cooldown: latest.lastRunAt + 60000 > started });
                return finish("busy");
            }
            owner = config.dryRun ? null : state.owner;
            const desk=live && config.newsEditor
            let policy=desk?(await store.read(control)).value||{}:{}
            if (desk && config.editorialFallback && policy.transportRevision !== 2 && !policy.paused && !policy.stop) {
                // One bounded retry after the transport upgrade, without changing quota, billing, or admin controls.
                policy = await update(store, control, s => s?.transportRevision === 2 ? null : ({ ...s, transportRevision: 2,
                    ...(s?.reason === "provider" && !s.stop && !s.paused ? { until: 0, failures: 0 } : {}) })) || (await store.read(control)).value || {};
            }
            const editorConfig = desk ? settings(process.env,policy) : null;
            const strictEditor = Boolean(desk && editorConfig.mode !== "classic");
            if(desk) log("editor_mode",{selected:editorConfig.mode,effective:strictEditor && editorConfig.reason ? "waiting" : editorConfig.mode,reason:editorConfig.reason||null});
            if(policy.paused)return finish("disabled")
            // Separate workers share the durable CAS lease; a failed scheduler falls back to the legacy combined cycle.
            if (live && !config.economySchedule && !prepareOnly && state.lastPrepareWorkerAt > started - 15 * 60000) publishOnly = true;
            if (live && config.editorialFallback && state.entries.some(e => e.status === "failed" && e.error === "source_or_photo" && !e.attempts)) {
                state = await repository.change(owner, now(), latest => ({ ...latest, entries: latest.entries.filter(e => !(e.status === "failed" && e.error === "source_or_photo" && !e.attempts)) }));
                if (!state) return finish("storage_unavailable", { stage: "reopen_photo_rejections" });
            }
            // Reconsider legacy editor-only failures once, never delivery receipts.
            if (live && strictEditor && state.editorRepairMigration !== 1) {
                state = await repository.change(owner, now(), latest => ({
                    ...latest, editorRepairMigration: 1, collectedSlot: null,
                    entries: latest.entries.filter(e => !(e.status === "failed" && e.error === "editorial_rejection" &&
                        !e.attempts && !e.messageId && !e.sentAt && Date.parse(e.publishedAt) + config.maxAge > now())),
                }));
                if (!state) return finish("storage_unavailable", { stage: "reopen_editor_rejections" });
            }
            if (live && strictEditor && config.editorialFallback && state.editorPendingMigration !== 1) {
                state = await repository.change(owner, now(), latest => ({ ...latest, editorPendingMigration: 1, collectedSlot: null,
                    entries: latest.entries.filter(e => !(e.status === "failed" && e.error === "editor_pending" &&
                        !e.attempts && !e.messageId && !e.sentAt && Date.parse(e.publishedAt) + config.maxAge > now())) }));
                if (!state) return finish("storage_unavailable", { stage: "reopen_provider_pending" });
            }
            const scheduleFor = (at, snapshot) => publicationSchedule(at, config.publicationLanguage === "ru" && snapshot.editorPendingEdition?.edition?.at < utcSlot(at, config.strictBatchInterval) ? { ...snapshot, editorPendingEdition: null } : snapshot, config.strictBatchInterval, config.economySchedule);
            let edition = scheduleFor(started, state);
            log("schedule", { format: edition.format, kind: edition.kind, slot: edition.slot,
                kyiv: kyivClock(started), previousSuccessAt: state.lastSuccessAt || state.entries.filter(e => e.sentAt).reduce((m,e) => Math.max(m,e.sentAt), 0) || null });
            const gate = !config.dryRun && publicationGate(state, started, gateConfig);
            if (config.economySchedule && gate) return finish(gate.reason === "daily_limit" ? "limited" : "queued", { reason: gate.reason });
            const rejected = {};
            let ready = live ? readyQueue(state, config, started, rejected) : [];
            const stats = { slot: edition.slot, queueBefore: ready.length, rejectedPending: rejected,
                previousSuccessAt: state.lastSuccessAt || null };
            const completed = live && state.completedSlot === edition.slot && state.collectedSlot === edition.slot;
            if (completed && !prepareOnly && gate?.reason === "slot_already_published") return finish("queued", { ...stats, queued: ready.length, reason: gate?.reason || "slot_already_processed" });
            const russian = live && config.publicationLanguage === "ru";
            const localizedReady = e => isPrepared(e) && (!russian || validRussianNews(e.localized));
            async function localizeReserve(maxMs, target = config.reserveTarget || 12) {
                if (!russian || maxMs < 5000) return;
                const end = Math.min(deadline - 3000, now() + maxMs);
                let queue = readyQueue(state, config, now(), {});
                const tried = new Set();
                let single = true;
                while (queue.filter(localizedReady).length < target && end - now() > 5000) {
                    const batch = queue.filter(e => isPrepared(e) && !validRussianNews(e.localized) && !tried.has(e.hash)).slice(0, Math.min(single ? 1 : 2, target - queue.filter(localizedReady).length));
                    if (!batch.length) break;
                    const translated = await composeRussianNews(store, batch, { deadline: Date.now() + Math.min(42000, end - now()), opinionHistory: state.editorialOpinionHistory || [] }).catch(() => []);
                    const changes = new Map(batch.flatMap((e,i) => translated[i] ? [[e.hash, translated[i]]] : []));
                    if (!changes.size) { log("translation_pending", { language: "ru", requested: batch.length }); for(const e of batch) tried.add(e.hash); if(end-now()>16000)continue; break; }
                    for (const e of batch) tried.add(e.hash);
                    state = await repository.change(owner, now(), latest => ({ ...latest, entries: latest.entries.map(e => changes.has(e.hash) ? { ...e, localized: changes.get(e.hash) } : e) }));
                    if (!state) throw Error("translation_lease");
                    queue = readyQueue(state, config, now(), {});
                    log("translation_reserve", { language: "ru", ready: queue.filter(localizedReady).length, target: config.reserveTarget || 12 });
                }
                ready = queue;
            }
            if (russian && !gate && !prepareOnly && !publishOnly && ready.filter(localizedReady).length === 0) await localizeReserve(47000, batchSize);
            if (russian && prepareOnly) await localizeReserve(45000);
            if (live && prepareOnly) {
                state = await repository.change(owner, now(), latest => ({ ...latest, lastPrepareWorkerAt: now() }));
                if (!state) return finish("storage_unavailable", { stage: "reserve_heartbeat" });
                const next = scheduleFor(edition.slot + 1800000, state);
                const pending = state.editorPendingEdition;
                const needsEdition = next.format !== "breaking" && !(state.preparedEdition?.id === next.id && state.preparedEdition.editorReady) && !(pending?.edition?.id === next.id && pending.prepared?.editorReady);
                if (ready.filter(localizedReady).length >= (config.reserveTarget || 10) && state.collectedSlot === edition.slot && !needsEdition && (!russian || !pending?.prepared || validLocalized(pending.prepared.localized))) {
                    log("reserve", { ready: ready.filter(isPrepared).length, target: config.reserveTarget || 10, failures: {}, editionReady: Boolean(state.preparedEdition?.editorReady) });
                    return finish("queued", { reason: "reserve_full", queued: ready.length });
                }
            }
            const overflow = [];
            let collected = state.collectedSlot === edition.slot;
            async function refill() {
                collected = true;
                stage = "prefetch";
                state = await replenish({ store, repository, state, collect, config, slot: edition.slot,
                    now, deadline: strictEditor ? deadline : started + 28000, log, stats, overflow });
                ready = readyQueue(state, config, now(), {});
            }
            if (!prepareOnly && !publishOnly && !strictEditor && live && !gate && !collected && !ready.length && edition.format === "breaking") await refill();
            const deliveryStart = now();
            const collectedBeforeDelivery = collected;
            let result;
            try {
                result = prepareOnly ? resultOf("queued", { reason: "reserve_worker" }) : await publishStage();
            } catch (error) {
                if (!live) throw error;
                const details = error instanceof FirestoreError ? { operation: error.operation, upstreamStatus: error.status, storageReason: error.reason } : {};
                log("stage_error", { failedStage: stage, level: "error", ...details });
                result = resultOf(attempted ? "uncertain" : "storage_unavailable", { stage, ...details });
            }
            if (!live) {
                log("complete", { status: result.status, posts: publishedIds.length });
                return result;
            }
            stats.publicationMs = now() - deliveryStart - (collectedBeforeDelivery ? 0 : stats.collectionMs || 0);
            state = await repository.state();
            stats.remaining = state.entries.filter(active).length;
            if (!publishOnly && (prepareOnly || !collected) && now() < (strictEditor ? deadline - 25000 : started + 28000)) await refill();
            else if (!publishOnly && !strictEditor && now() - started < 28000 && result.status === "published" && ["digest", "weekly"].includes(result.format)) {
                // Cold bootstrap only. The digest was assembled during this request.
                // Finish the sweep with a separate RSS slice, never a second credit call.
                state = await replenish({ store, repository, state, collect, config: { ...config, allowCredits: false },
                    slot: edition.slot, now, deadline: strictEditor ? deadline : started + 28000, log, stats, continuation: true });
            }
            if (!publishOnly && strictEditor && (!editorConfig.reason || config.editorialFallback && !policy.stop && editorConfig.reason !== "disabled") && now() < deadline) {
                stage = "prepare_next";
                const pending = state.editorPendingEdition;
                const next = pending?.edition && !pending.prepared?.editorReady && pending.edition.at <= edition.slot && (russian ? pending.edition.at === edition.slot : edition.slot - pending.edition.at < (pending.edition.kind === "weekly" ? 24 : 6) * hour) ? pending.edition : scheduleFor(edition.slot + 1800000, state);
                const source = pending?.edition?.id === next.id && pending.prepared ? pending.prepared : state.preparedEdition;
                if (source && source.id === next.id && !source.editorReady && deadline - now() > 15000) {
                    const prepared = await prepareDigestCopy(store, next, source, now(), {
                        required: true, allowSourceFallback: config.editorialFallback, deadline: Date.now() + Math.min(60000, deadline - now()),
                    }).catch(() => null);
                    if (prepared) {
                        state = await repository.change(owner, now(), latest => ({
                            ...latest, preparedEdition: prepared, editorPendingEdition: { edition: next, prepared },
                        }));
                        if (!state) throw Error("edition_lease");
                    }
                }
                try {
                    // Prioritize Russian copies over producing more untranslated English reserve.
                    if (russian && ready.filter(isPrepared).length >= 5 && ready.filter(localizedReady).length < (config.reserveTarget || 12)) {
                        await localizeReserve(Math.min(65000, deadline-now()-45000));
                    }
                    // Cold recovery leaves time to deliver the newly validated reserve.
                    const recoverSlot = !prepareOnly && !gate && edition.format === "breaking" &&
                        !publishedIds.length && (result.reason === "editor_pending" || config.editorialFallback && result.reason?.startsWith("editor_"));
                    state = await prepareBatch({ state, repository, store, config, now,
                        deadline: russian ? Math.min(deadline - (prepareOnly || publishedIds.length ? 50000 : 75000), now() + (prepareOnly ? 175000 : 125000)) : recoverSlot ? deadline - 50000 : deadline, log, overflow });
                } catch (error) {
                    log("preparation_failed", { level: "error", reason: error.name });
                    // Completed deliveries already have durable receipts. Leave the
                    // unfinished batch recoverable without changing their outcome.
                    stats.preparationFailed = true;
                    state = await repository.state();
                }
            }
            if (russian && !publishOnly && deadline - now() > 15000) {
                // Leave a delivery window when the first localized story is ready.
                await localizeReserve(Math.min(45000, deadline - now() - 35000), prepareOnly || publishedIds.length ? config.reserveTarget || 12 : batchSize);
            }
            // Do not wait another half hour if an empty ordinary slot has acquired
            // ready items. Never retry an ambiguous send or a completed slot.
            if (!prepareOnly && !publishOnly && strictEditor && !gate &&
                (edition.format === "breaking" || russian) && !publishedIds.length && (result.reason === "editor_pending" || result.reason === "translation_pending" || config.editorialFallback && result.reason?.startsWith("editor_")) &&
                utcSlot(now(), config.strictBatchInterval) === edition.slot && deadline - now() > 35000 &&
                state.leaseUntil - now() > 45000 && !publicationGate(state, now(), gateConfig)) {
                ready = readyQueue(state, config, now(), {});
                if (ready.some(localizedReady)) {
                    log("recover_ready_slot", { ready: ready.filter(localizedReady).length });
                    // Delivery transport budget begins when recovered material is actually ready.
                    transportConfig.deadline = Date.now() + Math.min(sendDeadline, deadline - now() - 5000);
                    result = await publishStage(true);
                    state = await repository.state();
                }
            }
            // Translate the edition before its delivery slot, without discarding the validated English copy.
            if (russian && !publishOnly && deadline - now() > 12000) {
                const pending = state.editorPendingEdition;
                const source = pending?.prepared || state.preparedEdition;
                if (source?.editorReady && !validLocalized(source.localized)) {
                    const localized = digestFromLocalized(source, readyQueue(state, config, now(), {})) ||
                        (await localizeMessages(store, [source.message], { deadline: Date.now() + Math.min(35000, deadline - now() - 4000) }).catch(() => []))[0];
                    if (localized) {
                        state = await repository.change(owner, now(), latest => ({
                            ...latest,
                            preparedEdition: latest.preparedEdition?.id === source.id ? { ...latest.preparedEdition, localized } : latest.preparedEdition || null,
                            editorPendingEdition: latest.editorPendingEdition?.prepared?.id === source.id ? { ...latest.editorPendingEdition, prepared: { ...latest.editorPendingEdition.prepared, localized } } : latest.editorPendingEdition || null,
                        }));
                        if (!state) throw Error("edition_translation_lease");
                        log("translation_edition_ready", { language: "ru", edition: source.id });
                    }
                }
            }
            // One real digest preparation probe after the transport migration. It never enters the delivery queue.
            if (prepareOnly && !russian && strictEditor && config.editorialFallback && !policy.stop && !policy.paused &&
                !policy.digestTransportProbe && deadline - now() > 35000 && !settings(process.env, (await store.read(control)).value || {}).reason) {
                try {
                    let nextDigest;
                    for (let i = 1; i <= 48; i++) {
                        const candidate = publicationSchedule(edition.slot + i * 1800000, { editionHistory: state.editionHistory }, true);
                        if (candidate.format === "digest") { nextDigest = candidate; break; }
                    }
                    const sample = nextDigest && await buildEdition(nextDigest, state, repository, readyQueue(state, config, now(), {}).filter(e => !e.manual).map(e => e.article), config, now());
                    const checked = sample && await prepareDigestCopy(store, nextDigest, sample, now(), { required: true, allowSourceFallback: false, deadline: Date.now() + Math.min(30000, deadline - now() - 5000) });
                    log("editor_digest_probe", { status: checked?.editorReady ? "usable" : sample ? "unusable" : "no_material", edition: nextDigest?.id });
                    if (checked?.editorReady) await update(store, control, s => ({ ...s, digestTransportProbe: { at: now(), edition: nextDigest.id, status: "usable" } }));
                } catch { log("editor_digest_probe", { status: "error" }); }
            }
            if (!prepareOnly && !stats.preparationFailed && state.collectedSlot === edition.slot && (result.status === "published" || result.status === "uncertain" || gate?.reason === "slot_already_published")) {
                state = await repository.change(owner, now(), latest => ({ ...latest, completedSlot: edition.slot }));
                if (!state) return finish("storage_unavailable", { stage: "complete_slot" });
            }
            const queued = state.entries.filter(active).length;
            if (strictEditor) {
                const readyAfter = readyQueue(state, config, now(), {}).filter(e => !e.manual && !e.held && !e.review && localizedReady(e)).length;
                const target = config.reserveTarget || 10;
                Object.assign(stats, { readyReserve: readyAfter, reserveTarget: target, reserveDeficit: Math.max(0, target - readyAfter) });
                log("reserve_status", { ready: readyAfter, target, deficit: stats.reserveDeficit });
            }
            if (russian) log("translation_status", { ready: state.entries.filter(localizedReady).length, target: config.reserveTarget || 12 });
            if (strictEditor && result.status === "no_news" && queued) {
                result.status = "queued";
                result.reason = "editor_pending";
            }
            if (result.status === "no_news" && stats.collectionReason) {
                result.reason = stats.collectionReason;
                if (["all_duplicates", "editorial_rejection"].includes(result.reason)) result.status = "filtered";
                if (["storage_error", "collection_timeout", "sources_unavailable", "quota_exhausted"].includes(result.reason))
                    result.status = result.reason === "storage_error" ? "storage_unavailable" : "news_unavailable";
            }
            return finish(result.status, { ...result, ...stats, queued, queueAfter: queued, nextReady: strictEditor ? state.entries.some(localizedReady) : queued > 0,
                lastPublicationAt: state.lastSuccessAt || null, lastCollectionAt: state.lastCollectionAt || null,
                endedAt: now(), durationMs: now() - started });

            async function publishStage(recovery = false) {
                const stageStarted = now();
                if (gate) return resultOf(gate.reason === "daily_limit" ? "limited" : "queued", { format: edition.format, ...gate });
                let refreshFailures = 0;
                const counts = {};
                for (const entry of state.entries) counts[entry.status] = (counts[entry.status] || 0) + 1;
                log("queue_loaded", { counts, cursor: state.cursor, dailyCount: state.dailyCount, dailyLimit,
                    blocked: Boolean(state.blocked), retryAt: state.retryAt || null, lastAttemptAt: state.lastAttemptAt || null });
                if (!config.dryRun && state.retryAt > started) {
                    return resultOf("pending", { reason: "telegram_cooldown", retryMs: state.retryAt - started });
                }
                if (!config.dryRun && state.dailyCount >= dailyLimit) return resultOf("limited");
                if (!config.dryRun && state.blocked) {
                    stage = "check_blocked_access";
                    access = await checkAccess(transportConfig, { log });
                    log("bot_access", { status: access.status, reason: access.error });
                    if (access.status !== "ok") return resultOf("paused", { reason: access.error, retryMs: access.retryMs });
                    if (!await repository.change(owner, now(), latest => ({ ...latest, blocked: false }))) {
                        return resultOf("storage_unavailable", { stage });
                    }
                }

                let fallback = null;
                let deferredEdition;
                let deliveredEdition = null;
                const scheduledEdition = edition.format !== "breaking";
                if (!strictEditor && scheduledEdition && live && !collected && !ready.length && state.preparedEdition?.id !== edition.id) {
                    const archived = await buildEdition(edition, state, repository, [], config, now()).catch(() => null);
                    if (archived) state.preparedEdition = archived;
                    else await refill();
                }
                let ordinaryLimit = batchSize;
                if (live) {
                    const { hour, minute } = kyivClock(edition.slot);
                    const remainingSlots = config.economySchedule ? ECONOMY_HOURS.filter(h => h > hour).length : 47 - hour * 2 - Number(minute >= 30);
                    const spare = dailyLimit - state.dailyCount - remainingSlots;
                    ordinaryLimit = Math.min(batchSize, dailyLimit - state.dailyCount, Math.max(1, spare),
                        strictEditor ? 5 : ready.length > 14 ? 5 : ready.length >= 8 ? 3 : 1);
                }
                if (scheduledEdition) {
                    stage = "edition_selection";
                    const context = { edition, state, repository, store, aggregator, config, now, log, precollected: Boolean(collect) };
                    const result = live ? { failures:0,advance:0,prepared: state.preparedEdition?.id === edition.id && captionFits(state.preparedEdition.message.text) ? state.preparedEdition :
                        await buildEdition(edition, state, repository, ready.map(e => e.article), config, now()).catch(() => null) } :
                        await (edition.format === "weekly" ? prepareWeekly(context) : prepareDigest(context));
                    let prepared = state.editorPendingEdition?.edition?.id === edition.id && strictEditor ? state.editorPendingEdition.prepared || result.prepared : result.prepared;
                    if (config.dryRun) return resultOf("dry_run", { format: edition.format, kind: edition.kind,
                        candidates: prepared ? prepared.articles.map(a => ({ title: a.title, source: a.source })) : [],
                        text: prepared?.message.text || null, configured: true });
                    // A missing/untranslated digest must not starve ready Russian ordinary posts.
                    // Keep the digest pending with its original identity for the next slot.
                    if (russian && (!prepared?.editorReady || !validLocalized(prepared.localized))) {
                        const localized = prepared?.editorReady && (digestFromLocalized(prepared, ready) ||
                            (publishOnly || ready.some(localizedReady) ? null : (await localizeMessages(store, [prepared.message], { deadline: Date.now() + 20000 }).catch(() => []))[0]));
                        if (localized) prepared = { ...prepared, localized };
                        else {
                            const saved = await repository.change(owner, now(), latest => ({ ...latest, editorPendingEdition: { edition, prepared: prepared || null } }));
                            if (!saved) return resultOf("storage_unavailable", { stage: "defer_russian_edition" });
                            state = saved;
                            log("edition_translation_deferred", { edition: edition.id, ready: ready.filter(localizedReady).length });
                            edition = { ...edition, format: "breaking", kind: "breaking", id: "breaking:" + edition.slot, at: edition.slot };
                            prepared = null;
                        }
                    }
                    if (edition.format === "breaking" && russian) {
                        // Ordinary delivery below uses the already prepared Russian reserve.
                    } else if (!prepared) {
                        if (strictEditor && config.editorialFallback) {
                            if (!await repository.change(owner, now(), latest => ({ ...latest, editorPendingEdition: { edition, prepared: null } }))) return resultOf("storage_unavailable", { stage: "save_pending_edition" });
                            return resultOf("queued", { format: edition.format, reason: "editor_pending" });
                        }
                        // Finish this edition even on source errors. Reuse collected material
                        // for one ordinary post in this slot, without another provider sweep.
                        if (!await repository.change(owner, now(), latest => ({
                            ...latest, pendingEdition: null,
                            editionHistory: [...latest.editionHistory, { id: edition.id, at: edition.at,
                                kind: edition.kind, format: edition.format, status: "skipped", events: [] }],
                        }))) return resultOf("storage_unavailable", { stage: "edition_skip" });
                        log("edition_fallback", { format: edition.format, reason: "insufficient_edition_material", refreshFailures: result.failures });
                        if (!live && batchSize === 1) {
                            fallback = result;
                            edition = { ...edition, format: "breaking", kind: "breaking", id: "breaking:" + edition.slot, at: edition.slot };
                        }
                    } else if (live) {
                        deferredEdition = prepared;
                        ordinaryLimit = Math.min(ordinaryLimit, batchSize - 1, dailyLimit - state.dailyCount - 1);
                        if (russian) {
                            const digestResult = await deliverEdition(prepared);
                            if (digestResult.status !== "published") return digestResult;
                            deliveredEdition = digestResult;
                            // The loop counts all delivered IDs, including the digest.
                            ordinaryLimit = Math.min(batchSize, dailyLimit-state.dailyCount);
                            state = await repository.state();
                        } else if (desk || state.preparedEdition?.id === edition.id) {
                            // The prepared edition owns this slot's first delivery. A small queue
                            // must not prevent it or cause a second copy of a featured story.
                            return await deliverEdition(prepared);
                        }
                    } else {
                        if (!await repository.change(owner, now(), latest => ({
                            ...latest, cursor: (latest.cursor + Math.max(1, result.advance)) % rotatingTopics.length,
                        }))) return resultOf("storage_unavailable", { stage });
                        return await deliverEdition(prepared);
                    }
                }

                async function deliverEdition(prepared, queued) {
                    if (desk) {
                        if (strictEditor) {
                            if (!prepared.editorReady) {
                                if (!await repository.change(owner, now(), latest => ({ ...latest, editorPendingEdition: { edition, prepared } })))
                                    return resultOf("storage_unavailable", { stage: "save_editor_edition" });
                                return resultOf("queued", { format: edition.format, reason: "editor_pending" });
                            }
                            if (config.editorialFallback && !await repository.change(owner, now(), latest => ({ ...latest, editorPendingEdition: { edition, prepared } }))) return resultOf("storage_unavailable", { stage: "preserve_prepared_edition" });
                        } else prepared=brief(prepared,edition.kind);
                    }
                    if (russian) {
                        const localized = validLocalized(prepared.localized) ? prepared.localized : digestFromLocalized(prepared, ready) ||
                            (!publishOnly ? (await localizeMessages(store, [prepared.message], { deadline: Date.now() + Math.min(35000, Math.max(1000, deadline - now() - 20000)) }).catch(() => []))[0] : null);
                        if (!localized) {
                            log("translation_pending", { language: "ru", format: edition.format });
                            return resultOf("queued", { format: edition.format, reason: "translation_pending" });
                        }
                        prepared = { ...prepared, message: localized.message, localized };
                    }
                    stage = "edition_access";
                    access ||= await checkAccess(transportConfig, { log });
                    if (access.status !== "ok") {
                        if (!await repository.change(owner, now(), latest => ({ ...latest, blocked: Boolean(access.blocked),
                            retryAt: access.retryMs ? now() + access.retryMs : 0 }))) return resultOf("storage_unavailable", { stage });
                        return resultOf(access.retryMs ? "pending" : "telegram_unavailable", { reason: access.error, retryMs: access.retryMs });
                    }
                    stage = "edition_reserve";
                    const at = now();
                    if (utcSlot(at, config.strictBatchInterval) !== edition.slot || edition.slot + 1800000 - at < 30000)
                        return resultOf("queued", { reason: "slot_boundary", format: edition.format });
                    const record = { id: edition.id, format: edition.format, kind: edition.kind, at: edition.at,
                        status: "reserved", events: prepared.articles.map(eventIdentity), reservedAt: at };
                    const locked = await repository.change(owner, at, latest => {
                        const slotAvailable = !publishedIds.length ? !publicationGate(latest, at, gateConfig) :
                            latest.lastSlot === edition.slot && publishedIds.length <= ordinaryLimit && latest.dailyCount < dailyLimit;
                        if (!slotAvailable || latest.leaseUntil - at < 30000 ||
                            latest.editionHistory.some(e => e.id === record.id)) return null;
                        return { ...latest, lastAttemptAt: at, ...(config.strictBatchInterval && { lastBatchAt: at }), dailyCount: latest.dailyCount + 1,
                            editionHistory: [...latest.editionHistory, record] };
                    });
                    if (!locked) return resultOf("storage_unavailable", { stage });
                    const before = await repository.state();
                    if (before.owner !== owner || before.leaseUntil - now() < 30000)
                        return resultOf("storage_unavailable", { stage: "edition_verify_lease" });
                    if(desk){
                        await archive(store,edition,prepared,"reserved",null,at)
                    }
                    stage = "edition_send";
                    attempted = true;
                    const delivery = await sendText(prepared.message, transportConfig, { log })
                        .catch(() => ({ status: "uncertain", error: "telegram_transport" }));
                    messageId = delivery.status === "published" ? delivery.messageId : undefined;
                    if (messageId) publishedIds.push(messageId);
                    const accepted = ["published", "uncertain"].includes(delivery.status);
                    const ended = now();
                    stage = "edition_receipt";
                    if(desk)await archive(store,edition,prepared,delivery.status,messageId,ended)
                    const saved = await repository.change(owner, ended, latest => ({
                        ...latest, lastAttemptAt: !accepted && config.strictBatchInterval ? state.lastAttemptAt || 0 : ended, ...(!accepted && config.strictBatchInterval && { lastBatchAt: state.lastBatchAt || 0 }), lastSuccessAt: messageId ? ended : latest.lastSuccessAt || 0,
                        lastSlot: accepted ? edition.slot : latest.lastSlot ?? null,
                        dailyCount: accepted ? latest.dailyCount : latest.dailyCount - 1,
                        pendingEdition: accepted ? null : latest.pendingEdition,
                        editorPendingEdition: accepted && latest.editorPendingEdition?.edition?.id===edition.id ? null : latest.editorPendingEdition || null,
                        editionHistory: latest.editionHistory.flatMap(e => e.id !== record.id ? [e] : accepted ?
                            [{ ...e, status: delivery.status, sentAt: ended, messageId: messageId || null }] : []),
                        retryAt: delivery.retryMs ? ended + delivery.retryMs : 0, blocked: Boolean(delivery.blocked),
                    }));
                    log("delivery", { format: edition.format, status: delivery.status, message_id: messageId, reason: delivery.error });
                    if (!saved) return resultOf("uncertain", { stage, message_id: messageId });
                    attempted = false;
                    return resultOf(delivery.status, { format: edition.format, kind: edition.kind, articles: prepared.articles.length,
                        message_id: messageId, reason: delivery.error, retryMs: delivery.retryMs, queued });
                }

                let eligible;
                if (live) {
                    eligible = ready.filter(e => !e.held && e.nextAttemptAt <= now() &&
                        !deferredEdition?.articles.some(other => equivalent(e, other)));
                } else {
                    stage = "selection";
                    const previous = state.entries.filter(item => item.status !== "pending").map(compact);
                    const published = collect ? [
                        ...previous,
                        ...state.editionHistory.filter(e => ["published", "uncertain"].includes(e.status)).flatMap(e => e.events),
                    ] : previous;
                    const rejectedPending = {};
                    const pending = state.entries.filter(item => {
                        if (item.status !== "pending") return false;
                        const reason = !articleQuality(item.article) ? "quality" :
                            Date.parse(item.publishedAt) + config.maxAge <= started ? "freshness" :
                            published.some(entry => equivalent(item, entry)) ? "duplicate" :
                            !formatPublication(item.article, started, config.chatId) ? "invalid_caption" : null;
                        if (reason) rejectedPending[reason] = (rejectedPending[reason] || 0) + 1;
                        return !reason;
                    }).map(item => {
                        const article = rankArticles([item.article], { ...config, allowCredits: true, technology: Boolean(collect) }, started)[0];
                        return article ? { ...item, article } : null;
                    }).filter(Boolean);
                    log("queue_screened", { pending: pending.length, rejected: rejectedPending });
                    const last = previous.filter(entry => ["published", "uncertain"].includes(entry.status))
                        .sort((a, b) => (b.sentAt || b.updatedAt) - (a.sentAt || a.updatedAt))[0];
                    const lastTopic = last?.topic;
                    const different = item => Boolean(lastTopic && publicationTopic(item.article || item) !== lastTopic);
                    const priority = item => (item.article?.score || item.score || 0) + (different(item) ? 16 : 0);
                    const byPriority = (a, b) => priority(b) - priority(a);
                    const byWindow = (a, b) => ageBucket(a, started) - ageBucket(b, started) || byPriority(a, b);
                    let advance = fallback?.advance || 0;
                    let selected = [];
                    let archiveItems = [];

                    async function candidates(items, source, topic) {
                        const rejected = {};
                        archiveItems.push(...items);
                        // Reading already-cached news consumes no provider credits. Live refreshes remain free-only.
                        const ranked = rankArticles(items, source === "cache" || source === "cache_fallback"
                            ? { ...config, allowCredits: true, technology: Boolean(collect) } : config, now(), rejected)
                            .sort(collect ? byWindow : byPriority);
                        const accepted = [];
                        let duplicates = 0;
                        let deferred = 0;
                        for (const article of ranked) {
                            if ([...published, ...pending, ...selected, ...accepted].some(entry => equivalent(article, entry))) {
                                duplicates++;
                            } else if (!formatPublication(article, now(), config.chatId)) {
                                rejected.invalid_caption = (rejected.invalid_caption || 0) + 1;
                            } else if (accepted.length >= (collect ? queueTarget : config.limitPerRun)) {
                                deferred++;
                            } else if (!collect && await repository.known(article)) {
                                duplicates++;
                            } else {
                                accepted.push(queueEntry(article, now()));
                            }
                        }
                        log("candidates_screened", { source, topic, found: items.length, rejected, duplicates, deferred, candidates: accepted.length });
                        return accepted;
                    }

                    // Compare all cached AI topics; rotation is only for live refresh.
                    selected = await candidates(fallback ? fallback.items : await readTopicCache(store, collect ? TOPICS : undefined), "cache_fallback");
                    const due = !publicationGate(state, started, gateConfig);
                    const hasEligible = () => [...pending, ...selected].some(item => item.nextAttemptAt <= now());
                    const hasAlternative = () => [...pending, ...selected].some(item => different(item) && item.nextAttemptAt <= now());
                    refreshFailures = fallback?.failures || 0;
                    if (!collect && !fallback && !config.dryRun && due) {
                        const deadline = now() + 17000;
                        for (let requests = 0; requests < 3 && now() < deadline; requests++) {
                            if (hasEligible() && (!lastTopic || hasAlternative())) break;
                            let topic = topicAt(state.cursor + advance++);
                            if (topic.name === lastTopic) topic = topicAt(state.cursor + advance++);
                            const timeout = Math.min(8500, Math.max(1, deadline - now()));
                            log("topic_refresh", { topic: topic.name, request: requests + 1, timeoutMs: timeout });
                            let generated;
                            try {
                                generated = await aggregator(topic, { refresh: true, allowCredits: false,
                                    signal: AbortSignal.timeout(timeout) });
                            } catch {
                                log("topic_refresh_error", { topic: topic.name, reason: "refresh_failed" });
                                refreshFailures++;
                                continue;
                            }
                            log("topic_refresh_result", { topic: topic.name, found: generated.items.length,
                                unavailable: Boolean(generated.unavailable), quota: Boolean(generated.quota),
                                pending: Boolean(generated.pending), stale: Boolean(generated.stale) });
                            if (generated.unavailable && !generated.quota && !generated.pending) refreshFailures++;
                            const extra = await candidates(generated.items, "refresh", topic.name);
                            selected = [...selected, ...extra].sort(byPriority)
                                .slice(0, config.limitPerRun);
                        }
                    }

                    if (config.dryRun) {
                        const preview = [...pending, ...selected].slice(0, config.limitPerRun).flatMap(item => {
                            const message = formatPublication(item.article, started, config.chatId);
                            if (!message) return [];
                            const options = resolveNewsImages(item.article, { format: "png" });
                            return [{
                                title: item.title, source: item.article.source, caption: message.text,
                                length: message.text.length, buttons: message.reply_markup.inline_keyboard.map(([button]) => button.text),
                                image: options.some(option => option.original && config.imageHosts.has(new URL(option.src).hostname))
                                    ? "approved_original" : options.some(option => option.original) &&
                                        item.article.imageKind === "rss" && ["official-rss", "editorial-rss"].includes(item.article.providerId)
                                        ? "publisher_rss_original" : "branded_fallback",
                            }];
                        });

                        return { status: "dry_run", runId, format: "breaking", candidates: preview, configured: true };
                    }

                    stage = "archive_write";
                    if (!scheduledEdition) await repository.saveArchive(archiveItems, now(), config);
                    stage = "queue_write";
                    const queue = [...pending, ...selected];
                    const next = await repository.change(owner, now(), latest => ({
                        ...latest, cursor: (latest.cursor + Math.max(1, advance)) % rotatingTopics.length,
                        entries: [...previous, ...queue].slice(batchSize > 1 ? -550 : -240),
                    }));
                    if (!next) return resultOf("storage_unavailable", { stage });
                    log("queue_saved", { queued: queue.length, candidates: selected.length, cursor: next.cursor });
                    const nextGate = publicationGate(next, now(), gateConfig);
                    if (nextGate) return resultOf("queued", { queued: queue.length, ...nextGate });
                    eligible = queue.filter(item => item.nextAttemptAt <= now())
                        .sort(collect ? byWindow : byPriority);
                    log("candidate_selection", { eligible: eligible.length, batchSize });
                }
                if(desk){
                    const personal=eligible.filter(e=>(e.manual||e.reviewed)&&process.env.AI_NEWS_MANUAL_EDITOR_ENABLED!=="false").sort((a,b)=>b.priority-a.priority)
                    const automatic=eligible.filter(e=>!e.manual && !(e.reviewed && (!strictEditor || e.review)));
                    if (!strictEditor) {
                        eligible=[...personal,...automatic.slice(0,5).map(({edited:_edited,copy:_copy,editorReady:_ready,...e})=>e)];
                    } else {
                        eligible = [...personal.filter(e => e.manual || e.review), ...automatic.filter(localizedReady)];
                        if (!eligible.length && (automatic.length || editorConfig.reason))
                            return resultOf("queued", { reason: russian && automatic.some(isPrepared) ? "translation_pending" : editorConfig.reason ? "editor_" + editorConfig.reason : "editor_pending" });
                    }
                }
                if (live && strictEditor) {
                    // Count only deliverable prepared news, not pending articles or untranslated copies.
                    const preparedCount = eligible.filter(e => !e.manual && localizedReady(e)).length;
                    const target = config.reserveTarget || 10;
                    const allowance = Math.min(batchSize, preparedCount);
                    const manualCount = eligible.filter(e => e.manual || e.review).length;
                    ordinaryLimit = Math.min(ordinaryLimit, publishedIds.length + allowance + manualCount);
                    log("reserve_delivery_plan", { ready: preparedCount, target, allowance, manualCount, limit: ordinaryLimit, alreadyPublished: publishedIds.length, level: "info" });
                }
                let attemptedInSlot = false;
                const duplicates = new Set();
                let queued = eligible.length;

                for (const candidate of eligible) {
                    if (publishedIds.length >= ordinaryLimit || live && (recovery ? now() - stageStarted > 35000 || deadline - now() < 15000 : now() - started > (russian ? 120000 : deferredEdition ? 11000 : deliveryCutoff) || deadline - now() < 15000)) break;
                    stage = "candidate_history";
                    if(candidate.eventKey&&state.entries.some(e=>e.eventKey===candidate.eventKey&&["published","uncertain"].includes(e.status))){duplicates.add(candidate.hash);continue}
                    const known = await repository.known(candidate,now());
                    if (known && !(known.hash === candidate.hash && known.status === "pending" && known.nextAttemptAt <= now())) {
                        duplicates.add(candidate.hash);
                        queued--;
                        continue;
                    }

                    stage = "bot_access";
                    if (!access) {
                        access = await checkAccess(transportConfig, { log });
                        log("bot_access", { status: access.status, reason: access.error });
                    }
                    if (access.status !== "ok") {
                        if ((access.blocked || access.retryMs) && !await repository.change(owner, now(), latest => ({
                            ...latest, blocked: Boolean(access.blocked), retryAt: access.retryMs ? now() + access.retryMs : 0,
                        }))) return resultOf("storage_unavailable", { stage, queued });
                        return resultOf(access.retryMs ? "pending" : "telegram_unavailable", { reason: access.error, retryMs: access.retryMs, queued });
                    }

                    stage = "reserve";
                    const at = now();
                    if (utcSlot(at, config.strictBatchInterval) !== edition.slot || edition.slot + 1800000 - at < 30000) {
                        return resultOf(publishedIds.length ? "published" : "queued", { reason: "slot_boundary", queued });
                    }
                    const channel = access.username || config.chatId;
                    let message = candidate.manual?candidate.message:candidate.review?formatPost(candidate.review,candidate.review.url):candidate.edited||(!strictEditor?formatPublication(candidate.article, at, channel):null);
                    if (russian && !candidate.manual) {
                        const localized = validRussianNews(candidate.localized) ? candidate.localized :
                            (!publishOnly && message && (await composeRussianNews(store, [{ ...candidate, edited: message }], { deadline: Date.now() + Math.min(30000, Math.max(1000, deadline - now() - 20000)), opinionHistory: state.editorialOpinionHistory || [] }).catch(() => []))[0]);
                        if (!localized) { log("translation_pending", { language: "ru", articleId: candidate.id }); continue; }
                        message = localized.message;
                    }
                    if(candidate.review?.imageUrl)candidate.article={...candidate.article,imageUrl:candidate.review.imageUrl}
                    if(!message)continue
                    const reserved = { ...candidate, attempts: candidate.attempts + 1, status: "reserved", updatedAt: at };
                    const day = publicationDay(edition.slot);
                    const first = publishedIds.length === 0;
                    const locked = await repository.change(owner, at, latest => {
                        const count = latest.day === day ? latest.dailyCount : 0;
                        if ((first && !attemptedInSlot && publicationGate(latest, at, gateConfig)) || count >= dailyLimit ||
                            latest.leaseUntil - at < 30000 || !latest.entries.some(entry => entry.hash === candidate.hash)) return null;
                        return {
                            ...latest, day, dailyCount: count + 1, lastAttemptAt: at,
                            ...(batchSize > 1 && first && { lastBatchAt: at }),
                            entries: replace(latest.entries, reserved),
                        };
                    });
                    if (!locked || !await repository.protect(reserved, at)) return resultOf("storage_unavailable", { stage, queued });
                    log("reserved", { attempts: reserved.attempts, dailyCount: locked.dailyCount });

                    stage = "verify_lease";
                    const beforeSend = await repository.state();
                    if (beforeSend.owner !== owner || beforeSend.leaseUntil - now() < 30000) {
                        return resultOf("storage_unavailable", { stage, queued });
                    }
                    if (russian && !candidate.manual) message = refreshRussianOpinion(message,candidate.article,beforeSend.editorialOpinionHistory || []);
                    stage = "send";
                    attempted = true;
                    /** @type {{status:string,blocked?:boolean,retryMs?:number,messageId?:number,error?:string}} */
                    const result = await send(reserved.article, message, strictEditor && !candidate.manual ? { ...transportConfig, requireOriginal: !config.editorialFallback, preparedPhoto: true } : transportConfig, { log, store })
                        .catch(() => ({ status: "uncertain", error: "telegram_transport" }));
                    if (live && result.blocked && result.status === "failed") result.status = "pending";
                    messageId = result.status === "published" ? result.messageId : undefined;
                    if (messageId) publishedIds.push(messageId);
                    log("delivery", { status: result.status, reason: result.error, message_id: messageId, retryMs: result.retryMs });
                    const outcome = {
                        ...reserved, status: result.status === "pending" && reserved.attempts >= 3 && !config.strictBatchInterval ? "failed" : result.status,
                        error: result.error || null, updatedAt: now(), sentAt: messageId ? now() : null,
                        messageId: messageId || null, nextAttemptAt: result.retryMs ? now() + result.retryMs : 0,
                    };
                    stage = "persist_receipt";
                    if (!await repository.writeOutcome(outcome)) return resultOf("uncertain", { stage, message_id: messageId, queued });
                    stage = "persist_queue";
                    const persisted = await repository.change(owner, now(), latest => ({
                        ...latest, channel, ...(messageId && russian && !candidate.manual && { editorialOpinionHistory: opinionHistory(latest.editorialOpinionHistory,messageId,message) }), entries: replace(latest.entries, outcome.status === "pending" ? { ...outcome, status: isPrepared(candidate) ? "ready" : "pending" } : compact(outcome)),
                        retryAt: outcome.nextAttemptAt,
                        dailyCount: ["published", "uncertain"].includes(outcome.status) ? latest.dailyCount : latest.dailyCount - 1,
                        lastAttemptAt: config.strictBatchInterval && !["published", "uncertain"].includes(outcome.status) && !publishedIds.length && !attemptedInSlot ? state.lastAttemptAt || 0 : now(),
                        ...(config.strictBatchInterval && !["published", "uncertain"].includes(outcome.status) && !publishedIds.length && !attemptedInSlot && { lastBatchAt: state.lastBatchAt || 0 }),
                        lastSuccessAt: messageId ? now() : latest.lastSuccessAt || 0,
                        lastSlot: ["published", "uncertain"].includes(outcome.status) ? edition.slot : latest.lastSlot ?? null,
                        blocked: Boolean(result.blocked),
                    }));
                    if (!persisted) return resultOf("uncertain", { stage, message_id: messageId, queued });
                    if(desk&&messageId)await recordPublic(store,outcome,now()).catch(()=>log("public_cache_failed"))
                    queued -= Number(outcome.status !== "pending");
                    log("outcome_saved", { status: outcome.status, dailyCount: persisted.dailyCount, message_id: messageId });
                    attempted = false;
                    if (strictEditor && outcome.status === "failed" && ["original_photo_unavailable", "all_photos_unavailable"].includes(outcome.error)) {
                        attemptedInSlot = true;
                        continue;
                    }
                    if (batchSize === 1 || outcome.status !== "published") {
                        return resultOf(outcome.status, { format: "breaking", queued,
                            reason: outcome.error || undefined, message_id: messageId, retryMs: result.retryMs });
                    }
                }

                if (duplicates.size) {
                    if (!await repository.change(owner, now(), latest => ({
                        ...latest, entries: latest.entries.filter(item => !duplicates.has(item.hash)),
                    }))) return resultOf("storage_unavailable", { stage, queued });
                    log("history_duplicates", { duplicates: duplicates.size });
                }
                if (!publishedIds.length && duplicates.size && !deferredEdition && !queued && live)
                    return resultOf("filtered", { reason: "all_duplicates", queued });
                if (deliveredEdition) return resultOf("published", { format: deliveredEdition.format, kind: deliveredEdition.kind, articles: deliveredEdition.articles, queued });
                if (deferredEdition) return await deliverEdition(deferredEdition, queued);
                if (publishedIds.length) return resultOf("published", { format: "breaking", queued,
                    ...(scheduledEdition && { edition: edition.kind, reason: deferredEdition ? "insufficient_ordinary_news" : "insufficient_edition_material" }),
                });
                return resultOf(queued ? "queued" : refreshFailures ? "news_unavailable" : "no_news", {
                    queued, reason: queued ? "retry_pending" : "no_eligible_unpublished_material",
                });
            }
        } catch (error) {
            const details = error instanceof FirestoreError ? { operation: error.operation, upstreamStatus: error.status, storageReason: error.reason } : { storageReason: "unexpected_error" };
            log("stage_error", { failedStage: stage, level: "error", ...details });
            return finish(attempted ? "uncertain" : "storage_unavailable", { stage, message_id: messageId, ...details });
        } finally {
            if (owner) {
                try {
                    log("lease_release", { released: Boolean(await repository.release(owner)) });
                } catch (error) {
                    log("lease_release", { released: false, level: "error",
                        upstreamStatus: error instanceof FirestoreError ? error.status : undefined });
                }
            }
        }
    };
}
