// End of January 14, 2027 in Kyiv (UTC+02:00).
export const SNOW_END = Date.parse("2027-01-15T00:00:00+02:00");
export function showSeasonalSnow(now = Date.now()) {
    return now < SNOW_END;
}
// The Korean and Quenya editions retain their own soundtracks.
export function showHolidayMusic(language, now = Date.now()) {
    return language !== "ko-KP" && language !== "qya" && showSeasonalSnow(now);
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

// Continuous 78-second weather cycle, with smooth transitions and a reversal of wind.
export const WINTER_WEATHER_CYCLE = 78;
export const WINTER_CANVAS_DESKTOP = 84;
export const WINTER_CANVAS_MOBILE = 32;
const WEATHER = [
    [0, .31, 0, .72], [13, .40, 6, .85], [25, .73, 62, 1.12],
    [37, 1, 138, 1.45], [47, .78, 82, 1.23], [56, .62, -52, 1.02],
    [67, .37, -12, .80], [78, .31, 0, .72]
];
export function winterWeatherAt(seconds) {
    const t = ((seconds % WINTER_WEATHER_CYCLE) + WINTER_WEATHER_CYCLE) % WINTER_WEATHER_CYCLE;
    const i = WEATHER.findIndex((point, index) => index > 0 && point[0] >= t);
    const a = WEATHER[i-1], b = WEATHER[i];
    const u = (t-a[0])/(b[0]-a[0]), smooth = u*u*(3-2*u);
    const mix = k => a[k]+(b[k]-a[k])*smooth;
    return {density:mix(1), wind:mix(2), fall:mix(3)};
}
