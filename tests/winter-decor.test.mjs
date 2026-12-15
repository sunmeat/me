import test from "node:test";
import assert from "node:assert/strict";
import {createWinterFlakes, showSeasonalSnow, showHolidayMusic, SNOW_END, WINTER_FLAKES_DESKTOP, WINTER_FLAKES_MOBILE} from "../src/seasonal-snow.js";
test("winter uses deterministic, bounded particles in three depths", () => {
    const flakes = createWinterFlakes();
    assert.deepEqual(flakes, createWinterFlakes());
    assert.equal(flakes.length, WINTER_FLAKES_DESKTOP);
    assert.equal(WINTER_FLAKES_MOBILE,28);
    assert.deepEqual([...new Set(flakes.map(f=>f.depth))].sort(),[0,1,2]);
    for (const f of flakes) {
        assert.ok(f.x >= 0 && f.x <= 100);
        assert.ok(f.size >= 2 && f.size <= 12);
        assert.ok(f.duration >= 8 && f.duration <= 28);
        assert.ok(f.delay <= 0 && f.delay > -f.duration);
        assert.ok(f.alpha <= .65);
    }
    assert.ok(flakes.slice(0,28).filter(f=>f.x<24||f.x>76).length>=20);
});
test("season shuts off at the Kyiv cutoff", () => {
    assert.equal(SNOW_END, Date.parse("2027-01-14T22:00:00Z"));
    assert.equal(showSeasonalSnow(SNOW_END - 1), true);
    assert.equal(showSeasonalSnow(SNOW_END), false);
});

test("weather interpolates continuously between calm and flurry", async () => {
    const {winterWeatherAt, WINTER_WEATHER_CYCLE, WINTER_CANVAS_DESKTOP, WINTER_CANVAS_MOBILE} = await import("../src/seasonal-snow.js");
    assert.equal(WINTER_CANVAS_DESKTOP,84);
    assert.equal(WINTER_CANVAS_MOBILE,32);
    assert.equal(winterWeatherAt(0).wind,0);
    assert.equal(winterWeatherAt(37).density,1);
    assert.ok(winterWeatherAt(37).wind > 100);
    assert.ok(winterWeatherAt(56).wind < 0);
    assert.deepEqual(winterWeatherAt(WINTER_WEATHER_CYCLE),winterWeatherAt(0));
    for(let t=0;t<WINTER_WEATHER_CYCLE;t+=.25){
        const w=winterWeatherAt(t);
        assert.ok(w.density>=.3&&w.density<=1);
        assert.ok(Math.abs(w.wind-winterWeatherAt(t+.01).wind)<1);
        assert.ok(w.fall>=.7&&w.fall<=1.5);
    }
});

test("holiday music applies to all ordinary editions only before the Kyiv cutoff", async () => {
    const {SUPPORTED_LANGUAGES} = await import("../src/language-routing.js");
    for (const language of SUPPORTED_LANGUAGES) {
        assert.equal(showHolidayMusic(language, SNOW_END - 1), !["ko-KP", "qya"].includes(language));
        assert.equal(showHolidayMusic(language, SNOW_END), false);
        assert.equal(showHolidayMusic(language, SNOW_END + 1), false);
    }
});
