import test from "node:test";
import assert from "node:assert/strict";
import { localizeMessages, validLocalized } from "../server/telegram/localization.js";
const message = { text:'<b>OpenAI launches GPT-5</b>\n\nA new model improves coding.', parse_mode:"HTML", reply_markup:{inline_keyboard:[[{text:"📖 Read full article",url:"https://openai.com/news/"}]]} };
test("Russian localization keeps model numbers, escapes text and inserts only verified source links", async () => {
    const [out] = await localizeMessages({}, [message], {addLinks:true, run:async (_store,_type,req,_max,_env,_fetch,_deadline,accepts) => {
        const fields=JSON.parse(req[1].content);
        const data={translations:fields.map((f,i)=>({id:f.id,text:i?"Новая модель улучшает программирование.":"OpenAI представила GPT-5"}))};
        assert.equal(accepts(data),true);
        return data;
    }});
    assert.ok(validLocalized(out));
    assert.match(out.message.text, /GPT-5/);
    assert.match(out.message.text, /<a href="https:\/\/openai.com\/news\/">Источник<\/a>/);
    assert.equal(out.message.reply_markup,undefined);
});
test("untranslated or changed numeric facts cannot be sent as Russian", async () => {
    const [out] = await localizeMessages({}, [message], {run:async (_s,_t,req)=>({translations:JSON.parse(req[1].content).map(f=>({id:f.id,text:"OpenAI представила GPT-6"}))})});
    assert.equal(out,null);
});
test("digest translation preserves existing link URLs and markup", async () => {
    const msg={text:'<b>Morning Brief</b>\n\n• <a href="https://example.com/ai">New AI model</a>',parse_mode:"HTML",cover:"morning"};
    const [out]=await localizeMessages({},[msg],{run:async (_s,_t,req)=>({translations:JSON.parse(req[1].content).map(f=>({id:f.id,text:"Новая модель ИИ"}))})});
    assert.equal(out.message.text,'<b>Утренний дайджест</b>\n\n• <a href="https://example.com/ai">Новая модель ИИ</a>');
});

test("cached digest localization uses only exact source matches and never drops an edition event", async () => {
    const {digestFromLocalized}=await import("../server/telegram/localization.js");
    const urls=["https://example.com/a","https://example.com/b","https://example.com/c"];
    const prepared={message:{text:"<b>Morning Brief</b>\n\n"+urls.map(u=>'<a href="'+u+'">English title</a>').join("\n"),parse_mode:"HTML",cover:"morning"}};
    const entries=urls.map(u=>({article:{originalUrl:u},localized:{language:"ru",version:1,message:{text:"<b>Проверенная новость</b>"}}}));
    assert.equal(digestFromLocalized(prepared,entries.slice(0,2)),null);
    assert.ok(validLocalized(digestFromLocalized(prepared,entries)));
});
