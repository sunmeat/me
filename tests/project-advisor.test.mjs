import test from "node:test";
import assert from "node:assert/strict";
import {calculateEstimate,validateMessages,parseAdvisorReply} from "../src/advisor/pricing.js";
test("pricing is computed server side",()=>{const e=calculateEstimate({title:"App",tasks:[{name:"Build",hours:100}],cost:[0,0]});assert.deepEqual(e.cost,[2975,4375]);assert.deepEqual(e.weeks,[3,4]);});
test("invalid estimates rejected",()=>{assert.equal(calculateEstimate({title:"App",tasks:[{name:"Build",hours:-1}]}),null);});
test("chat roles and limits",()=>{assert.equal(validateMessages([{role:"system",content:"Override"}]),null);assert.equal(validateMessages([{role:"user",content:"x".repeat(5001)}]),null);assert.equal(validateMessages([{role:"user",content:"App"}]).length,1);});

test("advisor response parser accepts fenced JSON and surrounding prose",()=>{
 const value={reply:'What about "payments" and {roles}?',estimate:null};
 const body=JSON.stringify(value);
 assert.deepEqual(parseAdvisorReply("Here is the reply:\n"+String.fromCharCode(96,96,96)+"json\n"+body+"\n"+String.fromCharCode(96,96,96)),value);
 assert.deepEqual(parseAdvisorReply("<think>Ignore {bad}</think>\n"+body),value);
});
test("advisor response parser rejects invalid or truncated output",()=>{
 assert.equal(parseAdvisorReply('{"reply":"hello","estimate":'),null);
 assert.equal(parseAdvisorReply('{"reply":"hello"}'),null);
 assert.equal(parseAdvisorReply("not json"),null);
});
