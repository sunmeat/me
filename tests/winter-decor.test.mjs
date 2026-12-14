import test from "node:test";
import assert from "node:assert/strict";
import {createWinterFlakes, showSeasonalSnow, SNOW_END} from "../src/seasonal-snow.js";

test("winter uses a deterministic and bounded particle budget", () => {
    const flakes = createWinterFlakes();
    assert.deepEqual(flakes, createWinterFlakes());
    assert.equal(flakes.length, 30);
    for (const f of flakes) {
        assert.ok(f.x >= 0 && f.x <= 100);
        assert.ok(f.size >= 2 && f.size <= 10);
        assert.ok(f.duration >= 18 && f.duration <= 32);
        assert.ok(f.delay <= 0 && f.delay > -f.duration);
        assert.ok(f.alpha <= .45);
    }
    assert.ok(flakes.slice(0, 12).every(f => f.x <= 18 || f.x >= 82));
    assert.ok(flakes.slice(24).every(f => f.alpha < .2));
});
test("season shuts off at the Kyiv cutoff", () => {
    assert.equal(showSeasonalSnow(SNOW_END - 1), true);
    assert.equal(showSeasonalSnow(SNOW_END), false);
});
