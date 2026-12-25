import { photographicOriginal } from "../news/images/photo.js";
import { editorialImage, resolveNewsImages } from "../../src/shared/news-images.js";
import { downloadApprovedImage } from "../news/images/image-validator.js";
import { enrich, mayEnrich } from "../news/metadata.js";
import { control, settings } from "../news/editor/budget.js";
import { prepare } from "../news/editor/engine.js";
import { similar, fingerprints } from "../news/editor/history.js";
import { rankArticles, looksEnglish } from "./ranking.js";
import { formatPublication } from "./message-formatter.js";
import { editorialImpact, sourceTier } from "../news/quality.js";
import { hash } from "../news/editor/policy.js";
import { allowed } from "../news/editor/policy.js";
import { readyQueue } from "./prefetch.js";
import { composeRussianNews, validRussianNews } from "./localization.js";
import { extractOpinion } from "./editorial-voice.js";

export const isPrepared = e => e.status === "ready" && e.editorReady && e.edited?.text &&
    e.photoUrl && e.photoUrl === e.article?.imageUrl;

export async function verifyPhoto(article, store, config) {
    async function verify(candidate) {
        const url = editorialImage(candidate.imageUrl);
        if (!url) return null;
        const host = new URL(url).hostname;
        // RSS originals may be supplied to Telegram by URL only. Keep the
        // existing, narrower upload allowlist for all binary uploads.
        const feed = candidate.imageKind === "rss" && ["official-rss","editorial-rss"].includes(candidate.providerId);
        if (!feed && !config.imageHosts.has(host)) return null;
        const photo = await downloadApprovedImage(url, new Set([host]));
        return await photographicOriginal(photo) ? { ...candidate, imageUrl: url } : null;
    }
    const original = await verify(article);
    if (original || !mayEnrich(article)) return original;
    const metadata = await enrich(article, store);
    return verify({ ...article, imageUrl: metadata.imageUrl, imageKind: "metadata" });
}

// Extractive recovery is not an AI editorial opinion. Never invent significance or facts.
export function sourceOnlyEntry(entry, config, at) {
    const [a] = rankArticles([entry.article], { ...config, allowCredits: false }, at);
    if (!a || !allowed(a) || !sourceTier(a) || editorialImpact(a) < 12 ||
        /\b(?:rumou?rs?|unconfirmed|reportedly|alleged|leaks?|sources (?:say|said)|people familiar)\b/i.test(a.title + " " + a.excerpt) ||
        !looksEnglish(a.title + " " + a.excerpt)) return null;
    const sentences = [...new Intl.Segmenter("en", { granularity: "sentence" }).segment(a.excerpt)]
        .map(x => x.segment.trim()).filter(Boolean);
    const complete = [];
    for (const s of sentences) {
        if (!/[.!?][\"’”)]?$/.test(s) || /https?:|#\w|[<>]|\b(?:subscribe|sign up|buy now|read more)\b/i.test(s)) break;
        if ([...complete, s].join(" ").length > 520) break;
        complete.push(s);
        if (complete.length === 2) break;
    }
    const excerpt = complete.join(" ");
    if (excerpt.split(/\s+/).length < 20 || excerpt.length < 100 || a.title.length > 180 ||
        !a.source || a.source.length > 75 || /[<>#\n]/.test(a.source)) return null;
    const article = { ...a, excerpt: `Source: ${a.source}.\n\n${excerpt}` };
    const edited = formatPublication(article, at, config.chatId);
    if (!edited) return null;
    return { ...entry, ...fingerprints(a), article: a, edited, editorReady: true,
        editorMode: "source_only", eventKey: hash(a.normalizedTitle),
        importance: a.score, copy: { title: a.title, excerpt, insight: "", category: a.category || "AI" } };
}

export async function prepareReserve({ state, repository, store, config, now, deadline, log,
    photo = verifyPhoto, edit = prepare, overflow = [] }) {
    const save = async changes => {
        const saved = await repository.change(state.owner, now(), latest => {
            const entries = latest.entries.map(e => changes.get(e.hash) || e);
            for (const row of changes.values()) {
                if (row.status === "processing" && !entries.some(e => e.hash === row.hash)) entries.push(row);
            }
            return { ...latest, entries };
        });
        if (!saved) throw Error("lost_preparation_lease");
        state = saved;
    };
    const queue = readyQueue(state, config, now(), {}).filter(e => !e.manual && !e.held && !e.review);
    const ready = queue.filter(isPrepared);
    const failures = {}, screening = {};
    const candidates = queue.filter(e => !isPrepared(e) && e.nextAttemptAt <= now())
        .sort((a,b) => (a.editAttempts || 0) - (b.editAttempts || 0));
    // A missing photograph must not disqualify a verified story.
    candidates.push(...overflow.filter(e => config.editorialFallback || e.article.imageUrl || mayEnrich(e.article)));
    const reserveTarget = config.reserveTarget || 10;
    const limit = Math.min(config.preparationBatchLimit || 5, Math.max(1, Number(process.env.AI_NEWS_BATCH_SIZE) || 5));
    let priorDenial, transportUnavailable = false;
    while (ready.length < reserveTarget && candidates.length && deadline - now() > 15000) {
        const policy = (await store.read(control)).value || {};
        const cfg = settings(process.env, policy);
        if (policy.paused || policy.stop || cfg.reason === "disabled" || cfg.reason === "classic") break;
        if (cfg.reason && !config.editorialFallback) break;
        if (!config.editorialFallback && priorDenial !== undefined && policy.denied && policy.denied !== priorDenial) break;
        priorDenial = policy.denied || null;
        const batch = [], valid = [];
        const target = Math.min(limit, reserveTarget - ready.length);
        const existing = new Set(state.entries.map(e => e.hash));
        while (valid.length < target && candidates.length && deadline - now() > 15000) {
            const slice = candidates.splice(0, target - valid.length);
            const checked = await Promise.all(slice.map(async e => {
                if (!allowed(e.article)) {
                    screening.source = (screening.source || 0) + 1;
                    return null;
                }
                const known = await repository.known(e, now());
                if (known && !(known.hash === e.hash && known.status === "pending")) {
                    screening.duplicate = (screening.duplicate || 0) + 1;
                    return null;
                }
                let article = await photo(e.article, store, config).catch(() => null);
                if (!article && config.editorialFallback) {
                    const fallback = resolveNewsImages(e.article, { format: "png" }).find(x => !x.original);
                    if (fallback) {
                        article = { ...e.article, imageUrl: new URL(fallback.src, "https://sunmeat.dev").href, imageKind: "editorial-fallback" };
                        screening.photo_fallback = (screening.photo_fallback || 0) + 1;
                    }
                }
                if (!article) {
                    screening.photo_unavailable = (screening.photo_unavailable || 0) + 1;
                    return null;
                }
                return { ...e, article };
            }));
            for (const [i, item] of checked.entries()) {
                if (item) valid.push(item);
                if (item || existing.has(slice[i].hash)) batch.push(slice[i]);
                else failures.source_or_photo = (failures.source_or_photo || 0) + 1;
            }
        }
        if (!batch.length) break;
        // Commit ownership before the first chargeable operation. A crash
        // during free screening leaves the source candidates untouched.
        await save(new Map(batch.map(e => [e.hash, { ...e, status: "processing", updatedAt: now() }])));
        const results = [];
        const deferred = new Set();
        // Russian publication needs one editorial pass, not English generation followed
        // by a second generation. Only already ranked, trusted, non-speculative source
        // material with a valid caption and verified/fallback photo enters this route.
        const directRussian = config.publicationLanguage === "ru" && config.editorialFallback;
        if (directRussian) {
            const trusted = valid.flatMap(e => {
                const [a] = rankArticles([e.article], { ...config, allowCredits: true }, now());
                if (!a || !allowed(a) || !sourceTier(a) ||
                    /\b(?:rumou?rs?|unconfirmed|reportedly|alleged|leaks?|sources (?:say|said)|people familiar)\b/i.test(a.title + " " + a.excerpt)) return [];
                const edited = formatPublication(a, now(), config.chatId);
                return edited ? [{ ...e, ...fingerprints(a), article: a, edited, editorReady: true,
                    editorMode: "direct_russian", eventKey: hash(a.normalizedTitle), importance: a.score,
                    copy: { title: a.title, excerpt: a.excerpt, insight: "", category: a.category || "AI" } }] : [];
            });
            for (const row of trusted) {
                if (deadline - now() < 10000) { deferred.add(row.hash); continue; }
                const localized = (await composeRussianNews(store, [row], {
                    deadline: Date.now() + Math.min(42000, deadline - now() - 4000),
                    opinionHistory: [...(state.editorialOpinionHistory || []),...ready.map(e=>extractOpinion(e.localized?.message)).filter(Boolean),...results.map(e=>extractOpinion(e.localized?.message)).filter(Boolean)].slice(-50),
                }).catch(() => []))[0];
                if (validRussianNews(localized)) {
                    results.push({ ...row, localized });
                    log("direct_russian_ready", { articleId: row.id });
                } else results.push({ ...row, editorReady: false });
            }
            // An unavailable generation remains retryable, never a permanent rejection.
            for (const e of valid) if (!trusted.some(row => row.hash === e.hash)) results.push(e);
        }
        for (const group of directRussian ? [] : [valid.filter(e => !e.editAttempts), ...valid.filter(e => e.editAttempts).map(e => [e])]) {
            if (!group.length) continue;
            if (deadline - now() < 10000) { group.forEach(e => deferred.add(e.hash)); continue; }
            try {
                const attemptedEditor = !cfg.reason && !transportUnavailable;
                const edited = attemptedEditor ? await edit(store, group, { deadline: Date.now() + Math.min(30000, deadline - now() - 5000) }) : group;
                if (config.editorialFallback && attemptedEditor && edited.length === group.length && edited.every(row => !row.editorReady && !row.editorRejection)) transportUnavailable = true;
                results.push(...edited.map(row => {
                    // An explicit model rejection (omitted row or evidence rejection) is never overridden.
                    if (!config.editorialFallback || row.editorReady || row.editorRejection) return row;
                    const fallback = sourceOnlyEntry(row, config, now());
                    if (fallback) log("editor_source_only", { articleId: row.id });
                    return fallback || row;
                }));
            } catch {
                if (config.editorialFallback) transportUnavailable = true;
                results.push(...group.map(row => config.editorialFallback ? sourceOnlyEntry(row, config, now()) || row : row));
                log("editor_error", { level: "error" });
            }
        }
        const changes = new Map();
        for (const e of batch) {
            if (deferred.has(e.hash)) { changes.set(e.hash, e); continue; }
            const row = results.find(r => r.hash === e.hash);
            const attempts = (e.editAttempts || 0) + 1;
            const duplicate = row?.eventKey && [...ready, ...state.entries.filter(x => ["published","reserved","uncertain"].includes(x.status))]
                .some(x => x.hash !== e.hash && (x.eventKey === row.eventKey || similar(x,row)));
            const error = !valid.some(x => x.hash === e.hash) ? "source_or_photo" :
                !row || duplicate ? "editorial_rejection" : !row.editorReady || !row.edited ? "editor_pending" : null;
            if (error) failures[error] = (failures[error] || 0) + 1;
            if (!error) {
                const item = { ...row, status: "ready", photoUrl: row.article.imageUrl, updatedAt: now(), error: null };
                changes.set(e.hash, item);
                ready.push(item);
            } else if (error === "editor_pending") {
                // Provider failure is not an editorial rejection. Preserve the article until its normal freshness deadline.
                const retryMs = Math.min(30 * 60000, 5 * 60000 * Math.max(1, attempts));
                changes.set(e.hash, { ...e, status: "pending", error, editAttempts: attempts, nextAttemptAt: now() + retryMs, updatedAt: now() });
            } else {
                const { article:_article, message:_message, edited:_edited, copy:_copy, ...identity } = e;
                changes.set(e.hash, { ...identity, status: "failed", error, updatedAt: now() });
            }
        }
        await save(changes);
    }
    log("reserve", { ready: ready.length, target: reserveTarget, failures, screening, editionReady: state.preparedEdition?.editorReady === true });
    return state;
}
