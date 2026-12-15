import { photographicOriginal } from "../news/images/photo.js";
import { editorialImage, resolveNewsImages } from "../../src/shared/news-images.js";
import { downloadApprovedImage } from "../news/images/image-validator.js";
import { enrich, mayEnrich } from "../news/metadata.js";
import { control, settings } from "../news/editor/budget.js";
import { prepare } from "../news/editor/engine.js";
import { similar } from "../news/editor/history.js";
import { allowed } from "../news/editor/policy.js";
import { readyQueue } from "./prefetch.js";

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
    const limit = Math.min(5, Math.max(1, Number(process.env.AI_NEWS_BATCH_SIZE) || 5));
    let priorDenial;
    while (ready.length < reserveTarget && candidates.length && deadline - now() > 15000) {
        const policy = (await store.read(control)).value || {};
        if (policy.paused || settings(process.env, policy).reason) break;
        if (priorDenial !== undefined && policy.denied && policy.denied !== priorDenial) break;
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
        for (const group of [valid.filter(e => !e.editAttempts), ...valid.filter(e => e.editAttempts).map(e => [e])]) {
            if (!group.length) continue;
            if (deadline - now() < 10000) { group.forEach(e => deferred.add(e.hash)); continue; }
            try {
                results.push(...await edit(store, group, { deadline: Date.now() + deadline - now() }));
            } catch {
                results.push(...group);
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
            } else if (error === "editor_pending" && attempts < 3) {
                changes.set(e.hash, { ...e, status: "pending", error, editAttempts: attempts, updatedAt: now() });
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
