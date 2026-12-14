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

import { reserveAdvisorMessage, HOUR_MS } from "../server/advisor/rate-limit.js";
function mockQuota(){
 const records=new Map();
 return {shared:true,async read(key){return records.get(key)||{value:null,version:null}},async write(key,value,version){const old=records.get(key);if((old?.version??null)!==version)return false;records.set(key,{value,version:(version||0)+1});return true;}};
}
test("15 messages per IP in a rolling hour, no reset loophole",async()=>{
 const store=mockQuota(), now=100000000;
 for(let i=0;i<15;i++)assert.equal((await reserveAdvisorMessage(store,"ip-a",now+i)).allowed,true);
 assert.deepEqual(await reserveAdvisorMessage(store,"ip-a",now+1000),{allowed:false,retryAfter:3599});
 assert.equal((await reserveAdvisorMessage(store,"ip-b",now+1000)).allowed,true);
 assert.equal((await reserveAdvisorMessage(store,"ip-a",now+HOUR_MS)).allowed,true);
});
test("concurrent reservations cannot exceed limit",async()=>{
 const store=mockQuota(),now=100000000;
 for(let i=0;i<14;i++)await reserveAdvisorMessage(store,"ip-a",now);
 const outcomes=await Promise.all([reserveAdvisorMessage(store,"ip-a",now),reserveAdvisorMessage(store,"ip-a",now)]);
 assert.equal(outcomes.filter(x=>x.allowed).length,1);
});
test("quota fails closed without shared storage",async()=>{
 await assert.rejects(()=>reserveAdvisorMessage(null,"ip-a"),/Shared quota store/);
});
