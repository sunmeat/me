import { publicationDay } from "./config.js";

export const HALF_HOUR = 30 * 60000;
const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Kyiv", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
export const utcSlot = (now, exact = false) => Math.floor((now + (exact ? 0 : 300000)) / HALF_HOUR) * HALF_HOUR;
export function kyivClock(now) {
    const p = Object.fromEntries(clock.formatToParts(now).map(({ type, value }) => [type, value]));
    return { day: publicationDay(now), weekday: p.weekday, hour: Number(p.hour), minute: Number(p.minute) };
}
export const ECONOMY_HOURS = Object.freeze([9, 12, 15, 18]);
export function economyPublicationTime(now) {
    const p = kyivClock(now);
    return ECONOMY_HOURS.includes(p.hour) && p.minute < 30;
}
function scheduled(at) {
    const p = kyivClock(at);
    if (p.minute !== 0) return null;
    const kind = p.weekday === "Sun" && p.hour === 12 ? "weekly" :
        ["Sat","Sun"].includes(p.weekday) ? null : ({ 9: "morning", 15: "afternoon", 21: "evening" })[p.hour];
    return kind ? { id: p.day + ":" + kind, kind, format: kind === "weekly" ? "weekly" : "digest", at,
        day: p.day, windowHours: kind === "weekly" ? 168 : kind === "morning" ? (p.weekday === "Mon" ? 60 : 12) : 6 } : null;
}
export function publicationSchedule(now, state = {}, exact = false, breakingOnly = false) {
    const slot = utcSlot(now, exact);
    if (breakingOnly) return { format: "breaking", kind: "breaking", id: "breaking:" + slot, at: slot, slot, day: publicationDay(slot) };
    const due = scheduled(slot);
    if (due && !(state.editionHistory || []).some(e => e.id === due.id)) return { ...due, slot };
    const pending = state.editorPendingEdition?.edition;
    if (pending && slot >= pending.at && slot - pending.at < (pending.kind === "weekly" ? 24 : 6) * 3600000 &&
        !(state.editionHistory || []).some(e => e.id === pending.id)) return { ...pending, slot };
    return { format: "breaking", kind: "breaking", id: "breaking:" + slot, at: slot, slot, day: publicationDay(slot) };
}
export function publicationGate(state, now, config) {
    const slot = utcSlot(now, config.strictBatchInterval);
    const last = Math.max(state.lastAttemptAt || 0, state.lastSuccessAt || 0);
    // A reservation counts for its slot even if the worker crashes before writing a receipt.
    if (state.lastSlot === slot || (last > 0 && utcSlot(last, config.strictBatchInterval) >= slot))
        return { reason: "slot_already_published" };
    const configured = Math.max(HALF_HOUR, config.minInterval || 0);
    const recovery = state.recoveryHoldAt || 0;
    // Live half-hour editions use calendar slots, not elapsed time after a late delivery.
    // The reservation/lastSlot guard above still prevents a second batch in the same slot.
    // Longer explicitly configured intervals and non-slot callers keep elapsed-time semantics.
    const intervalFrom = config.slotBased && configured === HALF_HOUR ? 0 : config.postsPerSlot > 1 && state.lastBatchAt
        ? (configured === HALF_HOUR && !config.strictBatchInterval ? utcSlot(state.lastBatchAt) : state.lastBatchAt)
        : last;
    const retryMs = Math.max(0, intervalFrom ? intervalFrom + configured - now : 0,
        recovery && !config.slotBased ? recovery + configured - now : 0);
    if (retryMs) return { reason: "minimum_interval", retryMs };
    if (state.day === publicationDay(slot) && state.dailyCount >= (config.limitPerDay || 48))
        return { reason: "daily_limit" };
    return null;
}
