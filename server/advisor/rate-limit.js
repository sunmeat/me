// A rolling one-hour quota shared by all Vercel instances through the existing
// server-only Firestore store. A failed quota reservation must not call the AI.
export const HOURLY_LIMIT = 50;
export const HOUR_MS = 60 * 60 * 1000;

export async function reserveAdvisorMessage(store, ip, now = Date.now()) {
    if (!store?.shared) throw new Error("Shared quota store unavailable");
    const key = "advisor:v1:hourly:" + ip;
    for (let attempt = 0; attempt < 4; attempt++) {
        const { value, version } = await store.read(key);
        const previous = value?.timestamps ?? [];
        if (!Array.isArray(previous) || previous.some(t => !Number.isFinite(t))) {
            throw new Error("Invalid quota record");
        }
        const timestamps = previous.filter(t => t > now - HOUR_MS).sort((a,b)=>a-b);
        if (timestamps.length >= HOURLY_LIMIT) {
            return { allowed: false, retryAfter: Math.max(1, Math.ceil((timestamps[0] + HOUR_MS - now)/1000)) };
        }
        const next = { timestamps: [...timestamps, now] };
        if (await store.write(key, next, version)) return { allowed: true, remaining: HOURLY_LIMIT - next.timestamps.length };
    }
    throw new Error("Quota reservation contention");
}
