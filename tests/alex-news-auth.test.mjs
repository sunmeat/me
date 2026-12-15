import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { authorizedGoogle, firebaseWebConfig } from "../server/news/editor/auth.js";
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const now = 1800000000000, sec = now / 1000;
const env = { ALEX_NEWS_FIREBASE_PROJECT_ID: "test-project", ALEX_NEWS_ADMIN_EMAIL: "admin@example.test" };
const fetcher = async () => new Response(JSON.stringify({ test: publicKey.export({type:"spki",format:"pem"}) }), { headers: {"cache-control":"max-age=300"} });
const enc = v => Buffer.from(JSON.stringify(v)).toString("base64url");
function token(extra = {}) {
  const h = enc({alg:"RS256",kid:"test"});
  const p = enc({aud:"test-project",iss:"https://securetoken.google.com/test-project",sub:"abc",exp:sec+3600,iat:sec,auth_time:sec,email:"admin@example.test",email_verified:true,firebase:{sign_in_provider:"google.com"},...extra});
  return "Bearer "+h+"."+p+"."+sign("RSA-SHA256",Buffer.from(h+"."+p),privateKey).toString("base64url");
}
test("editor accepts only signed verified Google account for its own project",async()=>{
  assert.equal(await authorizedGoogle(token(),env,fetcher,now),true);
  for(const extra of [{email:"other@example.test"},{email_verified:false},{aud:"other"},{iss:"https://wrong.test"},{exp:sec},{firebase:{sign_in_provider:"password"}}])
    assert.equal(await authorizedGoogle(token(extra),env,fetcher,now),false);
  const valid=token();
  assert.equal(await authorizedGoogle(valid.slice(0,valid.lastIndexOf(".")+1)+"AAAA",env,fetcher,now),false);
  assert.equal(await authorizedGoogle("Bearer telegram-secret",env,fetcher,now),false);
  assert.equal(await authorizedGoogle(token(),{},fetcher,now),false);
});

test("Alex News config never falls back to the portfolio Firebase project",async()=>{
  const good={projectId:"sunmeat-news",authDomain:"sunmeat-news.firebaseapp.com",apiKey:"public-key",appId:"1:123:web:abc"};
  const bad={...good,projectId:"cppserver-8ce2e",authDomain:"cppserver-8ce2e.firebaseapp.com"};
  assert.deepEqual(await firebaseWebConfig({ALEX_NEWS_FIREBASE_CONFIG:JSON.stringify(good)}),good);
  assert.equal(await firebaseWebConfig({ALEX_NEWS_FIREBASE_CONFIG:JSON.stringify(bad)}),null);
  assert.equal(await firebaseWebConfig({VITE_FIREBASE_PROJECT_ID:"cppserver-8ce2e"},async()=>new Response(JSON.stringify(bad))),null);
  assert.deepEqual(await firebaseWebConfig({},async()=>new Response(JSON.stringify(good))),good);
});
