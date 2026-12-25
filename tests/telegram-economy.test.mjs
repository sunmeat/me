import test from "node:test";
import assert from "node:assert/strict";
import { economyPublicationTime, publicationSchedule } from "../server/telegram/publication-scheduler.js";
test("economy slots follow Kyiv winter and summer clock",()=>{
 for (const h of [7,10,13,16]) {
  const at=Date.UTC(2026,11,25,h,0);
  assert.equal(economyPublicationTime(at),true);
  assert.equal(economyPublicationTime(at+29*60000),true);
  assert.equal(economyPublicationTime(at+30*60000),false);
 }
 for (const h of [6,9,12,15]) assert.equal(economyPublicationTime(Date.UTC(2026,6,1,h,0)),true);
 for (const h of [0,8,11,14,17,19,21]) assert.equal(economyPublicationTime(Date.UTC(2026,11,25,h,0)),false);
});
test("economy mode ignores digest and pending edition while legacy schedule remains available",()=>{
 const at=Date.UTC(2026,11,25,7,0);
 assert.equal(publicationSchedule(at,{},true).format,"digest");
 assert.equal(publicationSchedule(at,{editorPendingEdition:{edition:{id:"old",kind:"weekly",at:at-3600000}}},true,true).format,"breaking");
});
