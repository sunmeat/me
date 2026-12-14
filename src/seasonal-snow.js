// End of February 28, 2027 in Kyiv (UTC+02:00).
export const SNOW_END = Date.parse("2027-03-01T00:00:00+02:00");
export function showSeasonalSnow(now = Date.now()) {
    return now < SNOW_END;
}

// Stable positions: mobile keeps the first 12 flakes (all near the margins).
export function createWinterFlakes() {
    return Array.from({length: 30}, (_, i) => {
        const edge = i < 24;
        const offset = 2 + ((i * 7 + 3) % 16);
        const x = edge ? (i % 2 === 0 ? offset : 100 - offset) : 25 + ((i * 13) % 50);
        const crystal = edge && i % 5 === 0;
        const duration = 18 + (i * 7) % 15;
        return {
            x, crystal, duration,
            size: crystal ? 8 + i % 3 : 2 + i % 4,
            delay: -((i * 11 + 4) % duration),
            drift: (i % 2 === 0 ? 1 : -1) * (8 + i % 23),
            alpha: edge ? .24 + (i % 4) * .07 : .11 + (i % 3) * .03
        };
    });
}
