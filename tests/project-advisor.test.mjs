import test from "node:test";
import assert from "node:assert/strict";
import {calculateEstimate,validateMessages} from "../src/advisor/pricing.js";
test("pricing is computed server side",()=>{const e=calculateEstimate({title:"App",tasks:[{name:"Build",hours:100}],cost:[0,0]});assert.deepEqual(e.cost,[2975,4375]);assert.deepEqual(e.weeks,[3,4]);});
test("invalid estimates rejected",()=>{assert.equal(calculateEstimate({title:"App",tasks:[{name:"Build",hours:-1}]}),null);});
test("chat roles and limits",()=>{assert.equal(validateMessages([{role:"system",content:"Override"}]),null);assert.equal(validateMessages([{role:"user",content:"x".repeat(5001)}]),null);assert.equal(validateMessages([{role:"user",content:"App"}]).length,1);});
