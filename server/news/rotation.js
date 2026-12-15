import { afterRequest, providerStateKey, reserveProvider } from "./quota.js";
import { update } from "./store.js";
import { creditedProviders } from "./provider-registry.js";

const halfHour = 1800000;
const core = new Set(["OpenAI", "Google AI", "Google DeepMind", "TechCrunch AI", "The Verge AI", "The Decoder",
    "The Guardian AI", "MarkTechPost", "Unite.AI", "Microsoft Research", "NVIDIA", "Mistral AI", "Tech Xplore"]);

export function rotate(feeds, stats, at, mode) {
    const size = { normal: 32, deficit: 48, critical: 64, empty: 80 }[mode];
    const priority = ({ label }) => {
        const h = stats[label] || {};
        const wait = h.checked ? Math.max(0, (at - h.checked) / halfHour) : 4;
        const weight = core.has(label) ? 5 : 1;
        return wait * weight + Math.min(6, h.yield || 0) - Math.min(3, h.failures || 0);
    };
    const candidates = feeds.filter(f => !(stats[f.label]?.retryAt > at));
    // Reserve a quarter of the budget for the oldest checks, including unseen feeds.
    const oldest = candidates.sort((a,b) => (stats[a.label]?.checked || 0) - (stats[b.label]?.checked || 0))
        .slice(0, Math.floor(size / 4));
    return [...new Set([...oldest, ...candidates.sort((a,b) => priority(b) - priority(a))])].slice(0, size);
}

export function recordSource(old = {}, result, at) {
    /** @type {Record<string, number|string> & {failures?:number,successes?:number}} */
    const next = { ...old, checked: at };
    if (result.error) {
        next.errors = (old.errors || 0) + 1;
        next.failures = (old.failures || 0) + 1;
        next.retryAt = Math.max(afterRequest(old, { error: result.error, now: at }).retryAt,
            at + halfHour * Math.min(48, 2 ** next.failures));
        return next;
    }
    next.successes = (old.successes || 0) + 1;
    next.averageMs = Math.round(((old.averageMs || 0) * (next.successes - 1) + result.ms) / next.successes);
    next.lastSuccess = at;
    next.retryAt = next.failures = 0;
    next.yield = (old.yield || 0) * 0.6 + (result.fresh || 0);
    if (!result.unchanged) {
        next.etag = result.etag;
        next.modified = result.modified;
        next.updated = Math.max(old.updated || 0, result.updated || 0);
        for (const key of ["received", "accepted", "rejected", "duplicates", "fresh"])
            next[key] = (old[key] || 0) + result[key];
    }
    return next;
}

// A configured key alone is never evidence of a free production allowance.
export async function discover({ store, slot, mode, topics, source, allowCredits, env, stop, providers = creditedProviders }) {
    const report = { apiCalls: 0, quotaExhausted: 0, configuredApis: providers.filter(p => env[p.env]).length,
        eligibleApis: providers.filter(p => p.production && p.confirmedFree && env[p.env]).length };
    if (!allowCredits || env.NEWS_ZERO_COST_MODE !== "false" || mode === "normal") return report;
    const allowed = providers.filter(p => p.load && p.production && p.confirmedFree && env[p.env]);
    for (let i = 0; i < allowed.length && !stop.aborted && report.apiCalls < 2; i++) {
        const p = allowed[(slot + i) % allowed.length];
        if (!await reserveProvider(store, p, Date.now())) {
            report.quotaExhausted++;
            continue;
        }
        const start = Date.now();
        report.apiCalls++;
        const topic = topics[(slot + i) % topics.length];
        let error, exhausted;
        await source(p.label, async context => {
            context.key = env[p.env];
            try {
                return await p.load(topic, context);
            } catch (failure) {
                error = failure;
                throw failure;
            } finally {
                exhausted = context.exhausted;
            }
        }, topics, p);
        await update(store, providerStateKey(p), old => afterRequest(old, { error, exhausted,
            now: Date.now(), duration: Date.now() - start }));
        if (!error && mode === "deficit") break;
    }
    return report;
}
