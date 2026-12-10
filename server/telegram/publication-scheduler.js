import { publicationDay } from "./config.js";

export const HALF_HOUR = 30 * 60000;
const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Kyiv", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
export const utcSlot = now => Math.floor(now / HALF_HOUR) * HALF_HOUR;
export function kyivClock(now) {
    const p = Object.fromEntries(clock.formatToParts(now).map(({ type, value }) => [type, value]));
    return { day: publicationDay(now), weekday: p.weekday, hour: Number(p.hour), minute: Number(p.minute) };
}
function scheduled(at) {
    const p = kyivClock(at);
    if (p.minute !== 0) return null;
    const kind = p.weekday === "Sun" && p.hour === 12 ? "weekly" :
        !["Sat", "Sun"].includes(p.weekday) ? ({ 9: "morning", 15: "afternoon", 21: "evening" })[p.hour] : null;
    return kind ? { id: p.day + ":" + kind, kind, format: kind === "weekly" ? "weekly" : "digest", at,
        day: p.day, windowHours: kind === "weekly" ? 168 : kind === "morning" ? (p.weekday === "Mon" ? 60 : 12) : 6 } : null;
}
// No retroactive catch-up before the first invocation. A delayed edition is retained
// across subsequent slots, until a newer edition takes precedence or the local day ends.
export function publicationSchedule(now, state = {}) {
    const slot = utcSlot(now);
    const previous = state.previousRunAt ?? state.lastRunAt ?? slot;
    const completed = new Set((state.editionHistory || []).map(e => e.id));
    let due = state.pendingEdition?.day === publicationDay(now) ? state.pendingEdition : null;
    for (let at = Math.max(slot - 24 * 3600000, utcSlot(previous)); at <= slot; at += HALF_HOUR) {
        const edition = scheduled(at);
        if (edition?.day === publicationDay(now) && (!due || edition.at >= due.at)) due = edition;
    }
    if (due && !completed.has(due.id)) return { ...due, slot };
    return { format: "breaking", kind: "breaking", id: "breaking:" + slot, at: slot, slot, day: publicationDay(now) };
}
export function publicationGate(state, now, config) {
    const slot = utcSlot(now);
    const last = Math.max(state.lastAttemptAt || 0, state.lastSuccessAt || 0);
    // A reservation counts for its slot even if the worker crashes before writing a receipt.
    if (state.lastSlot === slot || (last > 0 && utcSlot(last) >= slot))
        return { reason: "slot_already_published" };
    // Default 30-minute cadence tolerates up to two minutes of cron/network jitter.
    // Explicitly longer intervals and uncertain-reservation recovery remain strict.
    const configured = Math.max(HALF_HOUR, config.minInterval || 0);
    const minimum = configured === HALF_HOUR ? HALF_HOUR - 120000 : configured;
    const recovery = state.recoveryHoldAt || 0;
    const retryMs = Math.max(0, last ? last + minimum - now : 0,
        recovery ? recovery + configured - now : 0);
    if (retryMs) return { reason: "minimum_interval", retryMs };
    if (state.day === publicationDay(now) && state.dailyCount >= Math.min(48, config.limitPerDay || 48))
        return { reason: "daily_limit" };
    return null;
}
