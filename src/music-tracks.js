// Files are served from Vite's public directory. Encode Unicode and spaces in URLs.
const url = filename => encodeURI("/" + filename);
const DEFAULT_HOLIDAY_TRACK = "/5535432.mp3";
const HOLIDAY_TRACKS = new Map([
    ["uk", url("Котику, буде весна - 1.mp3")],
    ["ja", url("魂の反逆 — Rebellion of the Soul - 2.mp3")],
    ["it", url("O Italia, eterna gloria! - 3.mp3")]
]);

export const QUENYA_TRACK = url("The Last Spring of the Immortal Forest - 4.mp3");
export function getHolidayTrack(language) {
    return HOLIDAY_TRACKS.get(language) ?? DEFAULT_HOLIDAY_TRACK;
}

// Retain the piano's saved position; each new song has its own position.
export function getHolidayPositionKey(track) {
    const base = "sunmeat-holiday-music-position";
    return track === DEFAULT_HOLIDAY_TRACK ? base : `${base}:${track}`;
}
