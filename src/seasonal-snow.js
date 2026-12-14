// End of February 28, 2027 in Kyiv (UTC+02:00).
export const SNOW_END = Date.parse("2027-03-01T00:00:00+02:00");
export function showSeasonalSnow(now = Date.now()) {
    return now < SNOW_END;
}
export const WINTER_FLAKES_DESKTOP = 72;
export const WINTER_FLAKES_MOBILE = 28;

// Seeded, irregular depth and trajectories; no runtime randomness or frame loop.
export function createWinterFlakes() {
    let seed = 20261214;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    return Array.from({length: WINTER_FLAKES_DESKTOP}, (_, i) => {
        const depth = i % 6 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
        const edge = i % 4 !== 3;
        const offset = 2 + random() * 21;
        const x = edge ? (i % 2 === 0 ? offset : 100 - offset) : 24 + random() * 52;
        const duration = [18, 12, 8][depth] + random() * 10;
        return {
            x, depth, duration,
            size: [2, 4, 7][depth] + random() * [2, 3, 5][depth],
            delay: -random() * duration,
            drift: (random() - .5) * (depth === 2 ? 125 : 65),
            alpha: (edge ? .36 : .24) + random() * (depth === 2 ? .28 : .24)
        };
    });
}
