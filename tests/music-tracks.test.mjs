import test from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {showHolidayMusic, SNOW_END} from "../src/seasonal-snow.js";
import {getHolidayTrack, getHolidayPositionKey, QUENYA_TRACK} from "../src/music-tracks.js";

test("locale soundtracks select the numbered files and preserve the piano fallback", () => {
    const expected = {
        uk: "/Котику, буде весна - 1.mp3",
        ja: "/魂の反逆 — Rebellion of the Soul - 2.mp3",
        it: "/O Italia, eterna gloria! - 3.mp3"
    };
    const keys = new Set();
    for (const language of SUPPORTED_LANGUAGES) {
        const track = getHolidayTrack(language);
        assert.equal(decodeURI(track), expected[language] ?? "/5535432.mp3");
        assert.equal(showHolidayMusic(language, SNOW_END - 1), !["ko-KP", "qya"].includes(language));
        assert.equal(showHolidayMusic(language, SNOW_END), false);
        assert.ok(existsSync(new URL("../public" + track, import.meta.url)));
        keys.add(getHolidayPositionKey(track));
    }
    assert.equal(keys.size, 4);
    assert.equal(getHolidayPositionKey("/5535432.mp3"), "sunmeat-holiday-music-position");
    assert.equal(decodeURI(QUENYA_TRACK), "/The Last Spring of the Immortal Forest - 4.mp3");
    assert.ok(existsSync(new URL("../public" + QUENYA_TRACK, import.meta.url)));
});
