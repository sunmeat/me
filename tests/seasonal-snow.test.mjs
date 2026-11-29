import test from "node:test";
import assert from "node:assert/strict";
import {SNOW_END,showSeasonalSnow} from "../src/seasonal-snow.js";
test("seasonal snow ends at midnight in Kyiv after February 28, 2027",()=>{
    assert.equal(showSeasonalSnow(Date.parse("2027-02-28T23:59:59+02:00")),true);
    assert.equal(showSeasonalSnow(SNOW_END),false);
    assert.equal(showSeasonalSnow(Date.parse("2027-12-01T00:00:00+02:00")),false);
});
