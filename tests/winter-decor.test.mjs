import test from "node:test";
import assert from "node:assert/strict";
import {createWinterFlakes, showSeasonalSnow, SNOW_END, WINTER_FLAKES_DESKTOP, WINTER_FLAKES_MOBILE} from "../src/seasonal-snow.js";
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
    assert.equal(showSeasonalSnow(SNOW_END - 1), true);
    assert.equal(showSeasonalSnow(SNOW_END), false);
});
