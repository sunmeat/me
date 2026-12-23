import assert from "node:assert/strict";
import test from "node:test";
import { HALF_HOUR, publicationSchedule, publicationGate, kyivClock } from "../server/telegram/publication-scheduler.js";
import { telegramConfig, publicationDay } from "../server/telegram/config.js";
import { publicationRepository } from "../server/telegram/publication-repository.js";
import { memoryStore, update } from "../server/news/store.js";
import { newsCacheKey } from "../server/news/aggregate.js";
import { getTopic } from "../server/news/topics.js";
import { createPublisher } from "../server/telegram/publisher.js";
import { sendEdition } from "../server/telegram/telegram-client.js";
import { formatDigest } from "../server/telegram/digest-formatter.js";
import { formatWeekly } from "../server/telegram/weekly-formatter.js";

const ms = Date.parse;
const config = overrides => ({ ...telegramConfig({ TELEGRAM_ENABLED:"true", TELEGRAM_DRY_RUN:"false", TELEGRAM_LIVE_APPROVED:"true" }),
    configured:true, token:"fake", chatId:"@fake", ...overrides });
const storeOf = () => ({ ...memoryStore(), shared:true });
const article = (n, at) => ({ id:String(n), title:"OpenAI announces a new " + ["robotics", "speech", "vision", "developer", "reasoning", "science", "music", "video", "image", "hardware", "safety", "inference", "training", "search", "agent", "audio", "voice", "weather", "writing"][n] + " system",
    originalUrl:"https://openai.com/news/test-" + n, source:"OpenAI", official:true, providerId:"official-rss",
    excerpt:"The research team has published a new system for developers. The announcement includes new tools and details for teams.",
    language:"en", tags:["OpenAI"], category:"Companies", publishedAt:new Date(at - 60000).toISOString(), relevanceScore:90 });
const seed = (store, at, count=15) => update(store, newsCacheKey(getTopic("OpenAI","en-US")), () =>
    ({ items:Array.from({ length:count }, (_,i) => article(i,at)) }));
const fixture = (store, now, options={}) => createPublisher({ store, now, config:config(), logger(){},
    aggregator:async()=>({items:[]}), checkAccess:async()=>({status:"ok"}),
    send:async()=>({status:"published",messageId:41}), sendText:async()=>({status:"published",messageId:42}), ...options });

test("Kyiv weekday/weekend schedule and DST", () => {
    for (const [time,kind] of [
        ["2026-12-07T07:00Z","morning"], ["2026-12-09T13:00Z","afternoon"], ["2026-12-11T19:00Z","evening"],
        ["2026-12-12T07:00Z","breaking"], ["2026-12-13T10:00Z","weekly"], ["2026-12-13T10:30Z","breaking"],
        ["2026-03-29T09:00Z","weekly"], ["2026-10-25T10:00Z","weekly"], ["2026-07-06T06:00Z","morning"],
    ]) assert.equal(publicationSchedule(ms(time)).kind,kind,time);
    assert.equal(kyivClock(ms("2026-03-29T01:00Z")).hour,4);
    assert.equal(kyivClock(ms("2026-10-25T01:00Z")).hour,3);
    assert.equal(publicationSchedule(ms("2026-12-07T07:07Z")).windowHours,60);
    assert.equal(config({}).minInterval,1800000);
    assert.equal(telegramConfig({TELEGRAM_MIN_POST_INTERVAL_MINUTES:"1"}).minInterval,1800000);
});
test("a digest stays in its scheduled slot", () => {
    const at=ms("2026-12-07T07:00Z");
    const first=publicationSchedule(at+7*60000);
    const delayed=publicationSchedule(at+37*60000,{pendingEdition:first,lastRunAt:at+7*60000});
    assert.equal(delayed.kind,"breaking");
    assert.equal(publicationGate({lastSuccessAt:at+10*60000},at+37*60000,config()).reason,"minimum_interval");
    assert.equal(publicationGate({lastSuccessAt:at+10*60000},at+40*60000,config()),null);
    assert.equal(publicationSchedule(at+37*60000,{pendingEdition:first,editionHistory:[{id:first.id}]}).kind,"breaking");
    assert.equal(publicationGate({day:publicationDay(at),dailyCount:48},at,config()).reason,"daily_limit");
});
test("three read-only dry runs with no Telegram or provider calls", async () => {
    for (const [time,format] of [["2026-12-12T07:30Z","breaking"],["2026-12-09T13:00Z","digest"],["2026-12-13T10:00Z","weekly"]]) {
        const at=ms(time), store=storeOf();
        // Distinct events avoid lexical similarity between synthetic fixtures.
        const titles=["OpenAI publishes robotics navigation research","Anthropic launches Claude developer platform","Google introduces Gemini video generation",
            "NVIDIA announces Blackwell infrastructure upgrades","Microsoft releases Copilot security features","Meta unveils Llama reasoning capabilities",
            "DeepSeek introduces sparse inference architecture","Mistral launches multilingual speech recognition","Qwen publishes mathematical benchmark results",
            "Hugging Face announces model hosting improvements","Apple releases on-device assistant framework","Amazon announces machine learning investment",
            "OpenAI introduces a new medical transcription system","Google announces music synthesis tools","Anthropic publishes interpretability research"];
        const items=titles.map((title,i)=>({...article(i,at),title}));
        await update(store,newsCacheKey(getTopic("OpenAI","en-US")),()=>({items}));
        const forbidden=async()=>assert.fail("unexpected side effect");
        const result=await fixture({...store,write:forbidden},()=>at,{config:config({dryRun:true}),send:forbidden,sendText:forbidden,aggregator:forbidden,checkAccess:forbidden})();
        assert.equal(result.status,"dry_run");
        if(format==="breaking") assert.ok(result.candidates.length);
        else { assert.equal(result.format,format); assert.ok(result.text); assert.ok(result.candidates.length >= (format==="weekly"?10:3)); }
    }
});
test("digest formatting links, escaping, no buttons, bounded text, insufficient articles", () => {
    const at=ms("2026-12-09T13:00Z"), edition=publicationSchedule(at);
    const items=Array.from({length:15},(_,i)=>({...article(i,at),title:"OpenAI & <AI> event "+i}));
    const digest=formatDigest(items,edition);
    assert.match(digest.message.text,/&amp; &lt;AI&gt;/);
    assert.match(digest.message.text,/<a href="https:\/\/openai\.com/);
    assert.equal(digest.articles.length,10);
    assert.equal(digest.message.reply_markup,undefined);
    assert.ok(digest.message.text.length<=4096);
    assert.equal(formatDigest(items.slice(0,2),edition),null);
    const weekly=formatWeekly(items,{...edition,kind:"weekly"});
    assert.ok(weekly.articles.length>=10);
    assert.match(weekly.message.text,/AI WEEKLY REVIEW/);
    assert.equal(formatWeekly(items.slice(0,9),edition),null);
});
test("concurrent digest requests share the same lease and interval with breaking news", async () => {
    let at=ms("2026-12-09T13:00Z"), sends=0;
    const store=storeOf();
    const titles=["OpenAI publishes robotics navigation research","Anthropic launches Claude developer platform","Google introduces Gemini video generation","NVIDIA announces Blackwell infrastructure upgrades","Microsoft releases Copilot security features"];
    await update(store,newsCacheKey(getTopic("OpenAI","en-US")),()=>({items:titles.map((title,i)=>({...article(i,at),title}))}));
    const sendText=async()=>({status:"published",messageId:++sends});
    const worker=()=>fixture(store,()=>at,{sendText,send:async()=>({status:"published",messageId:++sends})})();
    const results=await Promise.all([worker(),worker()]);
    assert.equal(results.filter(r=>r.status==="published").length,1);
    assert.equal(results.filter(r=>r.status==="busy").length,1);
    assert.equal(sends,1);
    at+=29*60000;
    assert.equal((await worker()).status,"queued");
    at+=60000;
    assert.equal((await worker()).status,"published");
    assert.equal(sends,2);
    assert.equal((await publicationRepository(store).state()).editionHistory.length,1);
});
test("edition delivery sends a PNG cover and caption, no link previews or paid broadcasts; errors stay errors", async () => {
    const message={text:"<b>Test</b>",parse_mode:"HTML"};
    const result=await sendEdition(message,config(),{fetcher:async(url,{body})=>{
        assert.ok(url.endsWith("/sendPhoto"));
        assert.equal(body.get("caption"),message.text);
        assert.equal(body.get("photo").type,"image/png");
        assert.equal(body.get("allow_paid_broadcast"),"false");
        assert.equal(body.get("link_preview_options"),null);
        assert.equal(body.get("reply_markup"),null);
        return Response.json({ok:true,result:{message_id:123}});
    }});
    assert.equal(result.messageId,123);
    const failed=await sendEdition(message,config(),{fetcher:async()=>new Response("error",{status:500})});
    assert.equal(failed.status,"uncertain");
});
test("archive preserves earlier days independently of current news cache", async()=>{
    const at=ms("2026-12-13T10:00Z"), store=storeOf(), repository=publicationRepository(store);
    const old=at-5*86400000;
    await repository.saveArchive([article(0,old)],old,config());
    const archived=await repository.archive(at);
    assert.equal(archived.length,1);
    assert.equal(archived[0].originalUrl,article(0,old).originalUrl);
});

test("a digest waits for the interval to expire within the scheduled slot", async()=>{
    let at=ms("2026-12-07T07:00Z"), sends=0;
    const store=storeOf();
    const titles=["OpenAI publishes robotics navigation research","Anthropic launches Claude developer platform","Google introduces Gemini video generation","NVIDIA announces Blackwell infrastructure upgrades","Microsoft releases Copilot security features"];
    await update(store,newsCacheKey(getTopic("OpenAI","en-US")),()=>({items:titles.map((title,i)=>({...article(i,at),title}))}));
    await update(store,"telegram:v1:queue",()=>({cursor:0,entries:[],dailyCount:1,day:publicationDay(at),
        lastSuccessAt:at-20*60000,lastAttemptAt:at-20*60000,lastRunAt:at-30*60000}));
    const worker=()=>fixture(store,()=>at,{sendText:async()=>({status:"published",messageId:++sends}),send:async()=>assert.fail("breaking displaced digest")})();
    assert.equal((await worker()).reason,"minimum_interval");
    at+=10*60000;
    const result=await worker();
    assert.equal(result.format,"digest");
    assert.equal(result.kind,"morning");
    assert.equal(result.message_id,1);
    assert.equal(sends,1);
    assert.equal((await publicationRepository(store).state()).pendingEdition,null);
});
test("too few source articles falls back to ordinary news in the same slot", async()=>{
    let at=ms("2026-12-13T10:00Z");
    const store=storeOf();
    await seed(store,at,1);
    const worker=()=>fixture(store,()=>at,{sendText:async()=>assert.fail("undersized weekly review")})();
    const result=await worker();
    assert.equal(result.status,"published");
    assert.equal(result.format,"breaking");
    assert.equal((await publicationRepository(store).state()).editionHistory[0].status,"skipped");
    at+=30*60000;
    assert.equal((await worker()).status,"no_news");
});
test("digest history is separate from ordinary and weekly history", async()=>{
    let at=ms("2026-12-09T13:00Z");
    const store=storeOf();
    const titles=["OpenAI publishes robotics navigation research","Anthropic launches Claude developer platform","Google introduces Gemini video generation","NVIDIA announces Blackwell infrastructure upgrades","Microsoft releases Copilot security features"];
    const items=titles.map((title,i)=>({...article(i,at),title}));
    await update(store,newsCacheKey(getTopic("OpenAI","en-US")),()=>({items}));
    const worker=()=>fixture(store,()=>at)();
    assert.equal((await worker()).format,"digest");
    const state=await publicationRepository(store).state();
    assert.equal(state.editionHistory[0].events.length,5);
    at+=6*3600000;
    // Republishing the same URLs/headlines with new timestamps is still a duplicate.
    await update(store,newsCacheKey(getTopic("OpenAI","en-US")),()=>({items:items.map(a=>({...a,publishedAt:new Date(at-60000).toISOString()}))}));
    assert.equal((await worker()).format,"breaking");
    assert.equal((await publicationRepository(store).state()).editionHistory.at(-1).status,"skipped");
});

test("evening digest extends its window to 24 hours and accepts trusted media", async()=>{
    const at=ms("2026-12-10T19:00Z"),store=storeOf();
    const titles=["OpenAI publishes robotics navigation research","Anthropic launches Claude developer platform","Google introduces Gemini video generation"];
    const items=titles.map((title,i)=>({...article(i,at),title,publishedAt:new Date(at-10*3600000).toISOString()}));
    items[2]={...items[2],official:false,providerId:"rss",source:"TechCrunch",originalUrl:"https://techcrunch.com/ai/test"};
    await update(store,newsCacheKey(getTopic("OpenAI","en-US")),()=>({items}));
    const result=await fixture(store,()=>at,{send:async()=>assert.fail("digest should be viable")})();
    assert.equal(result.status,"published");
    assert.equal(result.format,"digest");
    assert.equal(result.articles,3);
});
test("failed refreshes cannot block ordinary slots or cause duplicate sends",async()=>{
    let at=ms("2026-12-10T19:00Z"),sends=0;
    const store=storeOf();
    await seed(store,at,1);
    const worker=()=>fixture(store,()=>at,{aggregator:async()=>{throw Error("source timeout")},sendText:async()=>assert.fail("undersized digest"),send:async()=>({status:"published",messageId:++sends})})();
    const first=await worker();
    assert.equal(first.status,"published");
    assert.equal(first.format,"breaking");
    assert.equal((await publicationRepository(store).state()).pendingEdition,null);
    assert.equal((await publicationRepository(store).state()).editionHistory[0].status,"skipped");
    at+=30*60000;
    await update(store,newsCacheKey(getTopic("OpenAI","en-US")),()=>({items:[{...article(1,at),title:"Anthropic launches Claude developer platform"}]}));
    assert.equal((await worker()).format,"breaking");
    assert.equal(sends,2);
});

test("the next slot waits until 30 full minutes have elapsed since delivery", () => {
    const last = ms("2026-12-10T20:01:21Z");
    const now = ms("2026-12-10T20:30:59Z");
    const state = { lastAttemptAt:last, lastSuccessAt:last, lastSlot:ms("2026-12-10T20:00:00Z") };
    assert.equal(publicationGate(state,now,config()).retryMs,22000);
    assert.equal(publicationGate(state,last+30*60000,config()),null);
    assert.equal(publicationGate(state,last+22*60000,config()).reason,"slot_already_published");
    assert.equal(publicationGate({lastAttemptAt:ms("2026-12-10T20:03:00Z")},now,config()).reason,"minimum_interval");
    assert.equal(publicationGate({lastAttemptAt:ms("2026-12-10T20:02:00Z")},ms("2026-12-10T20:30:00Z"),config()).retryMs,120000);
    assert.equal(publicationGate(state,now,config({minInterval:60*60000})).reason,"minimum_interval");
    assert.equal(publicationGate({...state,recoveryHoldAt:last+60000},now,config()).reason,"minimum_interval");
    assert.equal(publicationGate({lastSlot:ms("2026-12-10T20:30:00Z")},now,config()).reason,"slot_already_published");
});
test("live adjacent slots keep the full 30 minute interval and publish once per slot", async()=>{
    let at=ms("2026-12-10T20:01:21Z"), sends=0;
    const store=storeOf();
    const titles=["OpenAI publishes robotics navigation research","Anthropic launches Claude developer platform","Google introduces Gemini video generation"];
    await update(store,newsCacheKey(getTopic("OpenAI","en-US")),()=>({items:titles.map((title,i)=>({...article(i,at),title}))}));
    const worker=()=>fixture(store,()=>at,{send:async()=>({status:"published",messageId:++sends})})();
    assert.equal((await worker()).status,"published");
    at=ms("2026-12-10T20:31:21Z");
    assert.equal((await worker()).status,"published");
    at+=120000;
    const retry=await worker();
    assert.equal(retry.status,"queued");
    assert.equal(retry.reason,"slot_already_published");
    assert.equal(sends,2);
});

test("ordinary slots send five stories and scheduled slots send the edition fifth", async () => {
    for (const [time, kind] of [
        ["2026-12-11T06:01Z", null],
        ["2026-12-11T07:01Z", "digest"],
        ["2026-12-11T13:01Z", "digest"],
        ["2026-12-11T19:01Z", "digest"],
        ["2026-12-13T10:01Z", "weekly"],
    ]) {
        let at = ms(time);
        const store = storeOf();
        const items = Array.from({ length: kind === "weekly" ? 19 : 15 }, (_, i) => article(i, at));
        const sent = [];
        const worker = fixture(store, () => at, {
            collect: async () => items,
            send: async a => ({ status: "published", messageId: sent.push(a.id) }),
            sendText: async message => {
                assert.match(message.text, kind === "weekly" ? /WEEKLY REVIEW/ : /AI DIGEST/);
                return { status: "published", messageId: sent.push("edition") };
            },
        });
        const results = await Promise.all([worker(), worker()]);
        const success = results.find(result => result.status === "published");
        assert.equal(success?.posts, 5, time);
        assert.deepEqual(success.message_ids, [1, 2, 3, 4, 5]);
        assert.equal(new Set(sent).size, 5);
        assert.equal(sent[4] === "edition", Boolean(kind));
        assert.equal((await publicationRepository(store).state()).dailyCount, 5);
        at += 120000;
        assert.equal((await worker()).reason, "slot_already_published");
        assert.equal(sent.length, 5);
    }
});

test("a failed third send records two successful messages and does not retry the slot", async () => {
    let at = ms("2026-12-11T06:01Z");
    const store = storeOf();
    const items = Array.from({ length: 8 }, (_, i) => article(i, at));
    let attempts = 0;
    const worker = fixture(store, () => at, {
        collect: async () => items,
        send: async () => ++attempts === 3 ? { status: "pending", retryMs: 110000 } :
            { status: "published", messageId: attempts },
    });
    const partial = await worker();
    assert.equal(partial.status, "pending");
    assert.deepEqual(partial.message_ids, [1, 2]);
    assert.equal(partial.posts, 2);
    assert.equal((await publicationRepository(store).state()).dailyCount, 2);
    at += 120000;
    assert.equal((await worker()).reason, "slot_already_published");
    assert.equal(attempts, 3);
});

test("AI/Auto never delivers a Classic draft when editor is stopped; explicit Classic can", async()=>{
    let at=ms("2026-12-12T07:30Z"), sends=0;
    const store=storeOf();
    await update(store,"editor:control",()=>({mode:"ai",stop:true}));
    const worker=()=>fixture(store,()=>at,{
        config:config({newsEditor:true}),
        collect:async()=>[article(0,at)],
        send:async()=>({status:"published",messageId:++sends}),
    })();
    const first=await worker();
    assert.equal(first.status,"queued",JSON.stringify(first));
    assert.equal(first.reason,"editor_disabled");
    assert.equal(sends,0);
    assert.ok((await publicationRepository(store).state()).entries.some(e=>e.status==="pending"));
    await update(store,"editor:control",s=>({...s,mode:"classic"}));
    at+=30*60000;
    assert.equal((await worker()).status,"published");
    assert.equal(sends,1);
});
test("editor-pending editions survive a slot without bypassing history",()=>{
    const at=ms("2026-12-07T07:00Z"), edition=publicationSchedule(at);
    const state={editorPendingEdition:{edition,prepared:{editorReady:true}}};
    assert.equal(publicationSchedule(at+30*60000,state).id,edition.id);
    assert.equal(publicationSchedule(at+30*60000,{...state,editionHistory:[{id:edition.id}]}).kind,"breaking");
});

import { prepareReserve } from "../server/telegram/preparation.js";
import { editorModel } from "../server/deploy.js";
import { sendPublication } from "../server/telegram/telegram-client.js";

test("AI publishes only previous drafts then restores ten, even after cold start", async t => {
    t.mock.method(globalThis, "fetch", async () => { throw Error("unexpected network"); });
    const previous = process.env;
    process.env = { ...previous, AI_NEWS_VERIFIED_MODEL:editorModel, DEPLOY_API_KEY:"fake" };
    t.after(() => { process.env = previous; });
    const store = storeOf(), events = [];
    let at = ms("2026-12-12T07:00Z");
    const items = Array.from({length:19}, (_,i) => article(i,at));
    const worker = fixture(store, () => at, {
        config:config({newsEditor:true,limitPerDay:240}),
        collect:async () => { events.push("collect"); return items; },
        prepareBatch:ctx => prepareReserve({...ctx,
            photo:async a => ({...a,imageUrl:"https://example.org/photo.jpg"}),
            edit:async (_,batch) => {
                const state = await ctx.repository.state();
                assert.ok(batch.every(a => state.entries.some(e => e.id === a.id && e.status === "processing")));
                events.push("edit");
                return batch.map(e => ({...e, editorReady:true, edited:{text:"edited " + e.id}, eventKey:e.id}));
            },
        }),
        send:async (a,m,c) => {
            assert.equal(m.text,"edited " + a.id);
            assert.equal(c.requireOriginal,true);
            events.push("send");
            return {status:"published",messageId:events.length};
        },
    });
    const ready = async () => (await publicationRepository(store).state()).entries.filter(e => e.status === "ready");
    const first = await worker();
    assert.equal(first.posts,0,JSON.stringify(first));
    assert.equal((await ready()).length,10);
    events.length = 0;
    at += HALF_HOUR;
    const second = await worker();
    assert.equal(second.posts,5,JSON.stringify(second));
    assert.deepEqual(events, ["send","send","send","send","send","collect","edit"]);
    assert.equal((await ready()).length,10);
    at += 120000;
    await worker();
    assert.equal(events.length,7);
});

test("AI delivery scales to the prepared reserve independently of the refill target", async t => {
    t.mock.method(globalThis, "fetch", async () => { throw Error("unexpected network"); });
    const previous = process.env;
    process.env = { ...previous, DEPLOY_API_KEY:"fake" };
    t.after(() => { process.env = previous; });
    for (const [stock, expected] of [[0,0],[1,1],[2,2],[3,3],[4,4],[5,5],[11,5],[12,5]]) {
        const store = storeOf();
        let at = ms("2026-12-12T07:00Z"), sends = 0;
        const items = Array.from({length:19}, (_,i) => article(i,at));
        const worker = fixture(store, () => at, {
            config:config({newsEditor:true,limitPerDay:240,reserveTarget:25}),
            collect:async () => items,
            prepareBatch:ctx => stock ? prepareReserve({...ctx,
                config:{...ctx.config,reserveTarget:stock},
                photo:async a => ({...a,imageUrl:"https://example.org/photo.jpg"}),
                edit:async (_,batch) => batch.map(e => ({...e,editorReady:true,edited:{text:"edited " + e.id},eventKey:e.id})),
            }) : ctx.state,
            send:async (a,m) => {
                assert.equal(m.text,"edited " + a.id);
                return {status:"published",messageId:++sends};
            },
        });
        const first = await worker();
        assert.equal(first.posts,0,JSON.stringify(first));
        assert.equal(first.readyReserve,stock,JSON.stringify(first));
        at += HALF_HOUR;
        const next = await worker(undefined,{publishOnly:true});
        assert.equal(next.posts,expected,JSON.stringify(next));
        assert.equal(sends,expected);
        assert.equal(next.readyReserve,stock-expected,JSON.stringify(next));
        assert.equal(next.reserveTarget,25);
    }
});

test("daily and weekly synthesis runs in the preceding slot", async t => {
    const previous = process.env;
    process.env = { ...previous, AI_NEWS_VERIFIED_MODEL:editorModel, DEPLOY_API_KEY:"fake" };
    t.after(() => { process.env = previous; });
    for (const time of ["2026-12-11T06:30Z","2026-12-13T09:30Z"]) {
        let at = ms(time);
        const events = [], store = storeOf();
        const worker = fixture(store, () => at, {
            config:config({newsEditor:true,limitPerDay:240}),
            collect:async () => Array.from({length:19},(_,i) => article(i,at)),
            prepareBatch:async ctx => ctx.state,
            prepareDigestCopy:async (_,edition,source) => {
                events.push("prepare");
                return {...source,editorReady:true,message:{text:"edited digest"}};
            },
            sendText:async message => {
                events.push(message.text);
                return {status:"published",messageId:42};
            },
        });
        await worker();
        assert.deepEqual(events,["prepare"],time);
        at += HALF_HOUR;
        await worker();
        assert.deepEqual(events,["prepare","edited digest"]);
    }
});

test("strict original photo policy never falls back to branding or text",async () => {
    let calls = 0;
    const r = await sendPublication(article(0, Date.now()), {text:"caption"},config({requireOriginal:true}),
        {fetcher:async () => { calls++; }});
    assert.equal(r.status,"failed");
    assert.equal(calls,0);
});

test("photo failures in a full queue do not starve eligible overflow or trigger a second collection",async t => {
    const previous = process.env;
    process.env = { ...previous, AI_NEWS_VERIFIED_MODEL:editorModel, DEPLOY_API_KEY:"fake" };
    t.after(() => { process.env = previous; });
    const at = ms("2026-12-12T07:00Z"), store = storeOf();
    let reads = 0, checks = 0, edited = 0;
    const worker = fixture(store, () => at, {
        config:config({newsEditor:true,limitPerDay:240}),
        collect:async () => {
            reads++;
            return Array.from({length:36}, (_,i) => ({
                ...article(i,at), title:"OpenAI announces a new " + ["robotics","vision","speech","developer","inference","reasoning"][i%6] + " system for " + ["education","medicine","manufacturing","research","design","business"][Math.floor(i/6)] + " Project" + i,
                imageUrl:"https://example.org/photo" + i + ".jpg",
            }));
        },
        prepareBatch:ctx => prepareReserve({...ctx,
            photo:async a => ++checks <= 20 ? null : a,
            edit:async (_,batch) => {
                edited += batch.length;
                return batch.map(e => ({...e, editorReady:true, edited:{text:"checked"}, eventKey:e.id}));
            },
        }),
    });
    const result = await worker();
    assert.equal(reads,1);
    assert.equal(edited,10,JSON.stringify(result));
    const state = await publicationRepository(store).state();
    assert.equal(state.entries.filter(e => e.status === "ready").length,10);
    assert.equal(state.entries.filter(e => e.status === "processing").length,0);
});

test("independent preparation admits a trusted story with a thematic photo, and recovers a missed slot", async t => {
    const previous = process.env;
    process.env = { ...previous, AI_NEWS_VERIFIED_MODEL:editorModel, DEPLOY_API_KEY:"fake" };
    t.after(() => { process.env = previous; });
    let at = ms("2026-12-12T07:01Z"), collected = 0, access = 0, sends = 0;
    const store = storeOf();
    const worker = fixture(store, () => at, {
        config:config({newsEditor:true, editorialFallback:true, reserveTarget:12, strictBatchInterval:true, limitPerDay:240}),
        collect:async () => { collected++; return Array.from({length:19},(_,i) => article(i,at)); },
        prepareBatch:ctx => prepareReserve({...ctx, photo:async () => null,
            edit:async (_,batch) => batch.map(e => ({...e,editorReady:true,edited:{text:"edited " + e.id},eventKey:e.id})),
        }),
        checkAccess:async () => ++access === 1 ? {status:"uncertain",error:"telegram_transport"} : {status:"ok"},
        send:async (a,m,c) => { assert.equal(a.imageKind,"editorial-fallback"); assert.equal(c.requireOriginal,false); assert.equal(c.preparedPhoto,true); return {status:"published",messageId:++sends}; },
    });
    const prepared = await worker("prepare", {prepareOnly:true});
    assert.equal(prepared.posts,0);
    assert.equal(access,0);
    assert.equal((await publicationRepository(store).state()).entries.filter(e => e.status==="ready").length,12);
    at += 5*60000;
    assert.equal((await worker("first", {publishOnly:true})).status,"telegram_unavailable");
    assert.equal(sends,0);
    // Simulate the old production bug: a completed marker with no receipt must not suppress recovery.
    await update(store,"telegram:v1:queue",s=>({...s,completedSlot:publicationSchedule(at).slot,collectedSlot:publicationSchedule(at).slot}));
    at += 5*60000;
    const retry = await worker("retry", {publishOnly:true});
    assert.equal(retry.status,"published",JSON.stringify(retry));
    assert.equal(retry.posts,5);
    assert.equal(collected,1);
    at += 5*60000;
    assert.equal((await worker("duplicate", {publishOnly:true})).reason,"slot_already_published");
    assert.equal(sends,5);
});
test("live fixed half-hour scheduler allows the next slot after late recovery, never the same slot twice", () => {
    const at=ms("2026-12-17T12:00Z");
    const cfg=config({slotBased:true,postsPerSlot:5,strictBatchInterval:true});
    const previous=ms("2026-12-17T11:43Z");
    const state={lastBatchAt:previous,lastAttemptAt:previous,lastSuccessAt:previous,lastSlot:at-HALF_HOUR};
    assert.equal(publicationSchedule(at-60000, {}, true).slot,at-HALF_HOUR);
    assert.equal(publicationGate(state,at-60000,cfg).reason,"slot_already_published");
    assert.equal(publicationGate(state,at,cfg),null);
    assert.equal(publicationGate(state,at+60000,cfg),null);
    assert.equal(publicationGate({...state,lastAttemptAt:at+60000},at+5*60000,cfg).reason,"slot_already_published");
    assert.equal(publicationGate({...state,lastSlot:at},at+5*60000,cfg).reason,"slot_already_published");
    assert.equal(publicationGate(state,at, {...cfg,minInterval:60*60000}).reason,"minimum_interval");
    assert.equal(publicationGate({...state,day:publicationDay(at),dailyCount:cfg.limitPerDay},at,cfg).reason,"daily_limit");
    assert.equal(publicationSchedule(ms("2026-12-17T13:00Z"),{},true).kind,"afternoon");
});
