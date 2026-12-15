import test from "node:test";
import assert from "node:assert/strict";
import {TOPIC_GROUPS,TOPICS,randomNewsTopic,adjacentNewsTopic,newsStep,newsPageSize} from "../src/shared/news-topics.js";
test("random category and topic are independently selected",()=>{
 for(const [i,g] of TOPIC_GROUPS.entries()){
  const values=[(i+.1)/TOPIC_GROUPS.length,.999];
  assert.equal(randomNewsTopic(undefined,()=>values.shift()),g.tags.at(-1));
  assert.equal(randomNewsTopic(g,()=>0),g.tags[0]);
  assert.equal(randomNewsTopic(g,()=>.999),g.tags.at(-1));
 }
});
test("next and previous traverse every topic and wrap across categories",()=>{
 for(const [i,topic] of TOPICS.entries()){
  assert.equal(adjacentNewsTopic(topic,1),TOPICS[(i+1)%TOPICS.length]);
  assert.equal(adjacentNewsTopic(topic,-1),TOPICS[(i+TOPICS.length-1)%TOPICS.length]);
  for(const mobile of [true,false]){
   const n=newsPageSize(mobile);
   assert.deepEqual(newsStep(topic,n-2,n,1),{topic,index:n-1});
   assert.deepEqual(newsStep(topic,n-1,n,1),{topic:adjacentNewsTopic(topic,1),index:0});
   assert.deepEqual(newsStep(topic,0,n,-1),{topic:adjacentNewsTopic(topic,-1),index:Infinity});
   assert.deepEqual(newsStep(topic,Infinity,n,-1),{topic,index:n-2});
  }
 }
 assert.deepEqual(newsStep(TOPICS[0],0,0,-1),{topic:TOPICS.at(-1),index:Infinity});
 assert.deepEqual(newsStep(TOPICS.at(-1),0,0,1),{topic:TOPICS[0],index:0});
});
