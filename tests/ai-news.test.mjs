import { test } from "node:test";
import assert from "node:assert/strict";
import { memoryStore, update } from "../server/news/store.js";
import { editorModel as model, chat, gatewayBase, reserveGatewayRequest } from "../server/deploy.js";
import { settings, cost, control, reserve, generate as rawGenerate, settle, estimate, parseEditorResponse } from "../server/news/editor/budget.js";
import { validate, formatPost, importance, allowed } from "../server/news/editor/policy.js";
import { edit as rawEdit, normalizeArticleRow } from "../server/news/editor/engine.js";
import { archive, brief } from "../server/news/editor/archive.js";
import { cleanup, day } from "../server/news/editor/retention.js";
import { saveDraft, approve, queueKey } from "../server/news/editor/desk.js";
import { handler, command } from "../api/ai-news.js";
import { createPublisher } from "../server/telegram/publisher.js";
import { telegramConfig } from "../server/telegram/config.js";
const store = () => ({ ...memoryStore(), shared: true });
const env = { DEPLOY_API_KEY: "fake", AI_NEWS_VERIFIED_MODEL: model };
const body = { messages: [], max_completion_tokens: 400 };
const catalogEntry = { id:model, isFree:true, pricing:{prompt:"0",completion:"0"}, architecture:{output_modalities:["text"]}, supported_parameters:["max_tokens","reasoning","temperature"] };
const mockGateway = handler => (url, opt) => url === gatewayBase + "/models"
  ? new Response(JSON.stringify({data:[catalogEntry]}))
  : handler(url,opt);
const generate = (s,type,m,o,e,f,...rest) => rawGenerate(s,type,m,o,e,mockGateway(f),...rest);
const edit = (s,a,e,f,...rest) => rawEdit(s,a,e,mockGateway(f),...rest);
const usage = { prompt_tokens: 100, completion_tokens: 50, prompt_tokens_details: { cached_tokens: 50 } };
const articles = Array.from({ length: 5 }, (_, i) => ({
  id: "id" + i,
  title: "A lab releases an offline AI model",
  originalUrl: "https://example.org/post/" + i,
  excerpt: "The lab released weights for a speech model.",
}));
const row = (a) => ({
  articleId: a.id,
  headline: "Speech recognition moves offline",
  summary: "The lab has published the weights for a speech model.",
  category: "AI_MODELS",
  secondary: [],
  factors: Array(7).fill(90),
  sourceQuality: 80,
  evidenceConfidence: 80,
  whyItMatters: "Audio can stay on the device.",
  developerInsight: null,
  editorialTake: null,
  keyFacts: [],
  keyNumbers: [],
  keywords: [],
  entities: [],
  evidenceReferences: [a.originalUrl],
  eventFingerprint: a.id,
  duplicateOf: null,
  isUnconfirmed: false,
  shouldPublish: true,
  advertising: false,
  rejectionReason: null,
  tryItUrl: null,
});
const api = (data) =>
  new Response(JSON.stringify({ usage, choices: [{ message: { content: JSON.stringify(data) } }] }));
test("free requests have zero monetary cost and release holds even on transport failure", async () => {
  const s=store();
  const r=await reserve(s,env,body,"test");
  assert.equal(r.amount,0);
  const state=await settle(s,r,null,500);
  assert.equal(state.days[r.day].held,0);
  assert.equal(state.days[r.day].spent,0);
  assert.equal(state.holds[r.id],undefined);
  assert.equal(cost(100,50,50),0);
  assert.equal(await settle(s,r,usage,200),null);
});
test("shared gateway quota reserves separate capacities and resets after one hour", async () => {
  const s=store(), now=Date.now();
  for(let i=0;i<120;i++) assert.equal(await reserveGatewayRequest(s,"news",now),true);
  assert.equal(await reserveGatewayRequest(s,"news",now),false);
  for(let i=0;i<60;i++) assert.equal(await reserveGatewayRequest(s,"advisor",now),true);
  assert.equal(await reserveGatewayRequest(s,"advisor",now),false);
  assert.equal(await reserveGatewayRequest(s,"news",now+3600001),true);
});
test("gateway sends key only to free inference, rejects paid or missing catalog", async () => {
  let posts=0;
  const request={model,messages:[],max_completion_tokens:400,reasoning_effort:"none"};
  const send=entry=>async(url,opt)=>{
    if(url.endsWith("/models")){assert.equal(opt.headers,undefined);return new Response(JSON.stringify({data:entry?[entry]:[]}));}
    posts++;assert.equal(url,gatewayBase+"/chat/completions");
    assert.equal(opt.headers.Authorization,"Bearer fake");
    assert.equal(JSON.parse(opt.body).max_tokens,400);
    return new Response("{}");
  };
  assert.equal((await chat("fake",request,undefined,send({...catalogEntry,pricing:{prompt:"0.01",completion:"0"}}))).status,403);
  assert.equal((await chat("fake",request,undefined,send(null))).status,403);
  assert.equal((await chat("fake",request,undefined,send(catalogEntry))).status,200);
  assert.equal(posts,1);
});
test("classic, missing key, disabled AI and exhausted budget cannot call Deploy", async () => {
  let calls = 0;
  for (const cfg of [
    { ...env, AI_NEWS_MODE: "classic" },
    {},
    { ...env, AI_NEWS_EDITOR_ENABLED: "false" },
    { ...env, AI_NEWS_DAILY_BUDGET_USD: 0 },
  ]) {
    await generate(store(), "test", [], 400, cfg, () => calls++);
  }
  assert.equal(calls, 0);
  assert.equal(settings(env, { until: Date.now() + 10000, reason: "balance" }).reason, "balance");
  assert.equal(settings(env, { until: 1 }).reason, "");
});
test("legacy paid fallback cannot run even with the old key and flag enabled", async () => {
  const s = store();
  const cfg = { ...env, DEPLOY_API_KEY2: "legacy-paid", AI_NEWS_PAID_FALLBACK: "true", AI_NEWS_MAX_RETRIES: "0" };
  assert.equal(settings({ DEPLOY_API_KEY2: "legacy-paid" }).reason, "missing_key");
  assert.equal(await reserve(s, cfg, body, "articles", Date.now(), 45000, true), null);
  const urls = [];
  const result = await rawGenerate(s, "digest", [], 400, cfg, async (url, opt) => {
    urls.push(url);
    if (url === gatewayBase + "/models") return new Response(JSON.stringify({data:[catalogEntry]}));
    assert.equal(url, gatewayBase + "/chat/completions");
    assert.equal(opt.headers.Authorization, "Bearer fake");
    return new Response("{}", { status: 429 });
  });
  assert.equal(result, null);
  assert.deepEqual(urls, [gatewayBase + "/models", gatewayBase + "/chat/completions"]);
  assert.equal(Object.values((await s.read(control)).value.days)[0].spent, 0);
});
test("retry consumes another request quota without a monetary hold", async () => {
  const s = store();
  let n = 0;
  assert.deepEqual(
    await generate(s, "test", [], 400, env, () =>
      ++n === 1 ? new Response("{}", { status: 429 }) : api({ ok: true }),
    ),
    { ok: true },
  );
  const state = (await s.read(control)).value;
  assert.equal(Object.values(state.days)[0].requests, 2);
  assert.equal(Object.keys(state.holds).length, 0);
});
test("strict five item batch keeps four valid items and avoids repeated requests", async () => {
  const s = store(),
    rows = articles.map(row);
  delete rows[2].evidenceConfidence;
  let calls = 0;
  const invoke = (_url, opt) => {
    calls++;
    assert.equal(JSON.parse(opt.body).reasoning, undefined);
    assert.ok(JSON.parse(opt.body).max_tokens >= 4000);
    assert.equal(JSON.parse(opt.body).model, model);
    return api({ articles: rows });
  };
  for (let i = 0; i < 2; i++) assert.equal(Object.keys(await edit(s, articles, env, invoke)).length, 4);
  assert.equal(calls, 1);
});
test("evidence, ads, GitHub, numbers, attribution, independence", () => {
  const a = articles[0],
    p = row(a);
  for (const kind of ["releases", "issues", "discussions"])
    assert.equal(allowed({ ...a, originalUrl: "https://github.com/a/b/" + kind }), false);
  assert.equal(importance(p.factors), 90);
  for (const fields of [
    { advertising: true },
    { evidenceReferences: ["https://fake.org"] },
    { summary: "Alex recommends it" },
    { summary: "Costs $190" },
    { isUnconfirmed: true },
    { evidenceConfidence: 5 },
  ])
    assert.equal(validate({ ...p, ...fields }, a).publicationType, "REJECTED");
  const verifiedOrigins = [
    { origin: "one", url: a.originalUrl },
    { origin: "two", url: "https://other.org/report" },
  ];
  const leak = { ...p, isUnconfirmed: true, evidenceReferences: verifiedOrigins.map((o) => o.url) };
  assert.equal(validate(leak, { ...a, verifiedOrigins }).publicationType, "UNCONFIRMED REPORT");
  verifiedOrigins[1].origin = "one";
  assert.equal(validate(leak, { ...a, verifiedOrigins }).publicationType, "REJECTED");
  assert.equal(validate({ ...p, rogue: true }, a), null);
  const m = formatPost({ ...p, headline: "<A & B>" }, a.originalUrl);
  assert.match(m.text, /&lt;A &amp; B&gt;/);
  assert.doesNotMatch(m.text, /Source:|Join discussion|#\w/i);
  assert.equal(formatPost({ ...p, summary: "x".repeat(1200) }, a.originalUrl), null);
});
test("cleanup preview and repeated CAS preserve four independent editions and author", async () => {
  const s = store(),
    now = Date.now();
  const feed = "feed:en-US:OpenAI",
    cache = "editor:cache:a";
  await s.write(
    feed,
    {
      items: [
        { firstSavedAt: now - 14 * day, fetchedAt: new Date(now).toISOString() },
        { firstSavedAt: now - day },
      ],
    },
    null,
  );
  await s.write(cache, { a: { expires: now - 1, result: "expired" } }, null);
  const kinds = ["morning", "afternoon", "evening", "weekly"];
  for (const kind of kinds) {
    const prepared = brief({ articles, message: { text: "test" } }, kind);
    assert.equal(prepared.message.cover, kind);
    assert.match(prepared.message.text, /• <a href=/);
    assert.doesNotMatch(prepared.message.text, /\n<a href=/);
    await archive(s, { id: "2026-12-10:" + kind, kind }, prepared, "published", 12, now);
  }
  await s.write("author:1", { title: "permanent" }, null);
  const keys = [feed, cache, "edition:2026-12", "author:1"];
  assert.equal((await cleanup(s, now, false, keys)).expired, 2);
  assert.equal((await s.read(feed)).value.items.length, 2);
  assert.equal((await cleanup(s, now, true, keys)).removed, 2);
  assert.equal((await cleanup(s, now, true, keys)).removed, 0);
  assert.equal((await s.read("author:1")).value.title, "permanent");
  const docs = Object.values((await s.read("edition:2026-12")).value);
  assert.equal(docs.length, 4);
  assert.ok(docs.every((d) => d.stories[0].title && d.messageId === 12));
});
test("server authorization rejects invalid key, policy requires approval", async () => {
  let code;
  const s = store();
  await handler(s, async () => false)(
    { method: "POST", headers: { "content-type": "application/json" } },
    {
      setHeader() {},
      status(n) {
        code = n;
        return this;
      },
      json() {},
    },
  );
  assert.equal(code, 401);
  await assert.rejects(command(s, { action: "profile", values: {} }));
  const policy = (await command(s, { action: "overview" })).profile;
  await command(s, { action: "profile", values: { ...policy.editorialWeights, humor: 50 }, confirm: true });
  assert.equal((await s.read(control)).value.versions[0].editorialWeights.humor, 85);
});
test("only approved revision can be scheduled and sent once across mode switches", async () => {
  const s = store(),
    now = Date.parse("2026-12-10T06:00Z");
  const draft = await saveDraft(s, {
    headline: "My offline workflow",
    summary: "Turn off Wi-Fi and test the transcript.",
    editorialTake: "",
    category: "AI_TOOLS",
    url: "",
    imageUrl: "",
    notes: "private",
    priority: 95,
    kind: "Tool",
    originalId: 0,
    tool: { purpose: "transcription" },
  });
  const revised = await saveDraft(s, draft.data, draft.id, 1);
  assert.equal((await s.read(queueKey)).value, null);
  await assert.rejects(approve(s, draft.id, 1, now, now));
  await approve(s, draft.id, revised.revision, now, now);
  let sends = 0;
  const publish = createPublisher({
    config: { ...telegramConfig({}), newsEditor: true, enabled: true, dryRun: false, configured: true },
    store: s,
    now: () => now,
    logger() {},
    collect: async () => [],
    checkAccess: async () => ({ status: "ok" }),
    send: async (_, m) => {
      assert.doesNotMatch(m.text, /private/);
      sends++;
      return { status: "published", messageId: 42 };
    },
  });
  await update(s, control, () => ({ mode: "classic" }));
  const r = await publish();
  assert.equal(r.status, "published", JSON.stringify(r));
  await update(s, control, () => ({ mode: "auto" }));
  await publish();
  assert.equal(sends, 1);
  assert.equal((await s.read(queueKey)).value.entries[0].messageId, 42);
});

test("legacy tariff pins are ignored; live catalog determines eligibility",()=>{
 assert.equal(settings({...env,AI_NEWS_VERIFIED_MODEL:"deepseek-ai/deepseek-v4.1-flash-1017"}).reason,"");
 assert.equal(settings(env).reason,"");
});


test("valid editor JSON without usage remains usable at zero cost", async () => {
  const s = store();
  const payload = { articles: [row(articles[0])] };
  let calls = 0;
  const result = await generate(s, "articles", [{ role: "user", content: JSON.stringify([articles[0]]) }], 400, env, () => {
    calls++;
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }));
  });
  assert.deepEqual(result, payload);
  const state = (await s.read(control)).value;
  const d = Object.values(state.days)[0];
  assert.equal(d.spent, 0);
  assert.equal(d.articles, 1);
  assert.equal(d.requests, 1);
  assert.equal(d.held, 0);
  assert.equal(Object.keys(state.holds).length, 0);
  assert.equal(settings(env, state).reason, "");
  assert.equal(await generate(s, "test", [], 400, { ...env, AI_NEWS_DAILY_BUDGET_USD: 0 }, () => { calls++; }), null);
  assert.equal(calls, 1);
});
test("invalid usage does not create a charge or discard valid JSON", async () => {
  const s = store();
  const result = await generate(s, "test", [], 400, env, () =>
    new Response(JSON.stringify({
      usage: { prompt_tokens: 100, completion_tokens: 401 },
      choices: [{ message: { content: JSON.stringify({ ok: true }) } }],
    })));
  assert.deepEqual(result, { ok: true });
  const state = (await s.read(control)).value;
  assert.notEqual(state.stop, true);
  assert.equal(settings(env, state).reason, "");
  assert.equal(Object.keys(state.holds).length, 0);
});
test("editor accepts fenced JSON but rejects malformed content", async () => {
  const s = store();
  const response = content => new Response(JSON.stringify({ usage, choices: [{ message: { content } }] }));
  assert.deepEqual(await generate(s, "test", [], 400, env, () => response("```json\n{\"ok\":true}\n```")), { ok: true });
  assert.equal(await generate(s, "test", [], 400, env, () => response("{not json}")), null);
});

test("DeepSeek headline aliases and unused metadata are normalized without weakening evidence checks", async () => {
  const a = articles[0], canonical = row(a);
  const alternate = { ...canonical, headline: null, title: canonical.headline, importance: 100, publicationType: "BREAKING NEWS" };
  assert.deepEqual(normalizeArticleRow(alternate, a), canonical);
  assert.equal(validate(normalizeArticleRow({ ...alternate, evidenceReferences: ["https://fake.org"] }, a), a).publicationType, "REJECTED");
  assert.equal(validate(normalizeArticleRow({ ...alternate, shouldPublish: false }, a), a).publicationType, "REJECTED");
  const incomplete = { ...alternate };
  delete incomplete.evidenceConfidence;
  assert.equal(validate(normalizeArticleRow(incomplete, a), a), null);
  assert.equal(normalizeArticleRow({ ...canonical, headline: null }, a).headline, a.title);
  const s = store();
  const result = await edit(s, [a], env, () => api({ articles: [alternate] }));
  assert.equal(result[a.id].headline, canonical.headline);
  assert.equal(result[a.id].importance, 90);
});

import { siteLoader } from "../api/news.js";
test("unavailable primary retries only the same verified free model", async () => {
  for (const failure of [() => new Response("{}", {status:500}),
      () => {throw new DOMException("deadline","TimeoutError");},
      () => new Response("invalid")]) {
    const s = store(), requests = [];
    const result = await generate(s, "digest", [{role:"system",content:"editorial profile"}],400,env,(_,options) => {
      requests.push(JSON.parse(options.body));
      return requests.length === 1 ? failure() : api({perspective:"ready"});
    });
    assert.equal(result?.perspective,"ready");
    assert.deepEqual(requests.map(r => r.model),[model,model]);
    assert.deepEqual(requests[0].messages,requests[1].messages);
    const ledger = (await s.read(control)).value;
    assert.equal(Object.values(ledger.days)[0].requests,2);
    assert.equal(Object.keys(ledger.holds).length,0);
    assert.equal(ledger.lastModelError.model,model);
  }
});
test("website fills a cold cache independently, keeps stale items on errors and never requests credits",async () => {
  const stale = {items:[1],stale:true}, fresh = {items:[2]};
  const load = siteLoader(async topic => {
    if (topic === "missing") throw Error("offline");
    return topic === "fresh" ? fresh : stale;
  }, async (topic, options) => {
    assert.equal(options.allowCredits,false);
    if (topic === "missing") return fresh;
    if (topic === "fresh") assert.fail("warm cache");
    throw Error("providers");
  });
  assert.equal(await load("missing",{}),fresh);
  assert.equal(await load("fresh",{}),fresh);
  assert.equal(await load("expired",{}),stale);
});
test("editorial caption contains significance and commentary only once", () => {
  const p = {...row(articles[0]),editorialTake:"Local processing changes the tradeoff for privacy."};
  const text = formatPost(p,articles[0].originalUrl).text;
  for (const part of ["<b>"+p.headline+"</b>",p.summary,p.whyItMatters,p.editorialTake])
    assert.equal(text.split(part).length,2);
});

test("weekly layout reserves room for a single AI perspective and preserves all sources", () => {
  const articles = Array.from({length:15}, (_,i) => ({
    canonicalUrl:"https://example.org/news/" + i,
    title:"Research teams publish a new model for testing offline speech recognition on mobile devices " + i,
  }));
  const take = "The biggest constraint here is the cost of testing on real devices. Buyers should ask how teams verified performance across hardware generations.";
  const result = brief({articles,message:{}}, "weekly", take);
  const text = result.message.text;
  assert.equal(text.split(take).length,2);
  assert.equal(text.match(/<a href=/g).length,15);
  assert.ok(text.replace(/<[^>]*>/g,"").length <= 1024);
});

test("long exact source URLs remain verifiable and oversize input cannot poison the batch",async () => {
  const a = {...articles[0],originalUrl:"https://example.org/" + "a".repeat(270)};
  const b = {...articles[1],originalUrl:"https://example.org/" + "b".repeat(1990)};
  assert.equal(validate(row(a),a).publicationType,"BREAKING NEWS");
  assert.equal(validate({...row(a),evidenceReferences:[a.originalUrl+"x"]},a).publicationType,"REJECTED");
  let sent;
  const result = await edit(store(),[a,b],env,(_,options) => {
    sent = JSON.parse(JSON.parse(options.body).messages.at(-1).content);
    return api({articles:[row(a)]});
  });
  assert.deepEqual(sent.map(item=>item.url),[a.originalUrl]);
  assert.equal(result[a.id].publicationType,"BREAKING NEWS");
});

test("repairable unsupported numbers are rewritten under the same fact checking contract", async () => {
  const a = articles[0], s = store();
  let calls = 0;
  const result = await edit(s, [a], env, (_url, options) => {
    const input = JSON.parse(JSON.parse(options.body).messages.at(-1).content);
    calls++;
    if (calls === 1) return api({articles:[{...row(a), summary:"The lab spent $900 on the model."}]});
    assert.equal(input[0].repairReason, "unsupported_number");
    return api({articles:[row(a)]});
  });
  assert.equal(calls, 2);
  assert.equal(result[a.id].publicationType, "BREAKING NEWS");
  assert.equal(validate({...row(a), summary:"The lab spent $900 on the model."},a).rejectionCode,"unsupported_number");
});

test("repair cannot bypass missing evidence or invented references", async () => {
  const a = articles[0];
  let calls = 0;
  const result = await edit(store(), [a], env, () => {
    calls++;
    return api({articles:[{...row(a), evidenceConfidence: 20, evidenceReferences:["https://fabricated.example"]}]});
  });
  assert.equal(calls,2);
  assert.equal(result[a.id].publicationType,"REJECTED");
});

test("Kilo rotates on model errors and malformed output, keeping the existing quota", async () => {
  const backup = {...catalogEntry,id:"example/backup:free"};
  for (const fail of [() => new Response("{}",{status:402}), () => new Response("{}",{status:403}), () => api({wrong:true})]) {
    const s=store(), sent=[];
    const result=await rawGenerate(s,"digest",[],400,{...env,AI_NEWS_VERIFIED_MODEL:"old-paid"},async(url,opt)=>{
      if(url.endsWith("/models"))return new Response(JSON.stringify({data:[catalogEntry,backup]}));
      sent.push(JSON.parse(opt.body).model);
      return sent.length===1?fail():api({perspective:"ready"});
    });
    assert.deepEqual(result,{perspective:"ready"});
    assert.deepEqual(sent,[model,backup.id]);
    const state=(await s.read(control)).value;
    assert.equal(state.lastSuccessfulModel,backup.id);
    assert.equal(Object.values(state.days)[0].requests,2);
    assert.equal(Object.keys(state.holds).length,0);
  }
});
test("promotion ending pauses safely; a later free model resumes without env changes", async () => {
  const s=store(), sent=[];
  let available=false;
  const backup={...catalogEntry,id:"example/new:free"};
  const catalog=[
    {...catalogEntry,pricing:{prompt:"0.01",completion:"0"}},
    {...backup,id:"nvidia/trial:free"},
    {...backup,id:"kilo-auto/free"},
    {...backup,id:"example/trial:free",description:"Trial use only"},
    {...backup,id:"example/expired:free",expiration_date:"2020-01-01"},
    {...backup,id:"example/paid:free",pricing:{prompt:"0",completion:"0",request:"0.01"}},
  ];
  const fetcher=async(url,opt)=>{
    if(url.endsWith("/models"))return new Response(JSON.stringify({data:available?[...catalog,backup]:catalog}));
    sent.push(JSON.parse(opt.body).model);return api({perspective:"ready"});
  };
  assert.equal(await rawGenerate(s,"digest",[],400,env,fetcher),null);
  assert.deepEqual(sent,[]);
  available=true;
  assert.deepEqual(await rawGenerate(s,"digest",[],400,env,fetcher),{perspective:"ready"});
  assert.deepEqual(sent,[backup.id]);
});


test("editor parses content parts and structured objects but refuses truncated output", () => {
  assert.deepEqual(parseEditorResponse({choices:[{message:{content:[{type:"text",text:JSON.stringify({articles:[]})}]}}]},"articles"), {articles:[]});
  assert.deepEqual(parseEditorResponse({choices:[{message:{parsed:{perspective:"ready"}}}]},"digest"), {perspective:"ready"});
  assert.equal(parseEditorResponse({choices:[{finish_reason:"length",message:{content:"{}"}}]},"digest"),null);
});

import { sourceOnlyEntry } from "../server/telegram/preparation.js";
test("source-only recovery uses complete attributed source sentences and rejects rumors", () => {
 const now=Date.now();
 const article={id:"source",title:"OpenAI launches a new AI model for developers",source:"OpenAI",originalUrl:"https://openai.com/index/new-model/",publishedAt:new Date(now-60000).toISOString(),official:true,language:"en",providerId:"official-rss",tags:[],excerpt:"The company announced a new AI model for developers who need to build applications with text and image input. The model is available through the existing API for developers."};
 const cfg={maxAge:48*3600000,chatId:"example"};
 const entry=sourceOnlyEntry({article},cfg,now);
 assert.equal(entry?.editorMode,"source_only");
 assert.match(entry.edited.text,/Source: OpenAI/);
 assert.equal(sourceOnlyEntry({article:{...article,title:"Rumor: "+article.title}},cfg,now),null);
});
