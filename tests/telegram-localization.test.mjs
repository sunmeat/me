import test from "node:test";
import assert from "node:assert/strict";
import { localizeMessages, validLocalized } from "../server/telegram/localization.js";
const message = { text:'<b>OpenAI launches GPT-5</b>\n\nA new model improves coding.', parse_mode:"HTML", reply_markup:{inline_keyboard:[[{text:"📖 Read full article",url:"https://openai.com/news/"}]]} };
test("Russian localization keeps model numbers and removes source footer", async () => {
    const [out] = await localizeMessages({}, [message], {addLinks:true, run:async (_store,_type,req,_max,_env,_fetch,_deadline,accepts) => {
        const fields=JSON.parse(req[1].content);
        const data={translations:fields.map((f,i)=>({id:f.id,text:i?"Новая модель улучшает программирование.":"OpenAI представила GPT-5"}))};
        assert.equal(accepts(data),true);
        return data;
    }});
    assert.ok(validLocalized(out));
    assert.match(out.message.text, /GPT-5/);
    assert.doesNotMatch(out.message.text, /Источник|<a href=/);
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

test("rich articles have selectable rubrics, real source and no mandatory opinion", async()=>{
    const {renderRussianNews,validRussianNews,extraRubrics}=await import("../server/telegram/localization.js");
    assert.equal(Object.keys(extraRubrics).length,50);
    const input={id:"0",title:"OpenAI launches GPT-5",excerpt:"A new model improves coding.",verifiedCopy:"",originalUrl:"https://openai.com/news/",links:[]};
    const row={id:"0",headline:"🤖 OpenAI представила GPT-5",summary:"Компания сообщила о новой модели, которая улучшает работу с программным кодом. По заявлению разработчиков, она предназначена для решения задач программирования.",blocks:[
        {key:"7",text:"Команды разработчиков могут рассмотреть новую модель для автоматизации рутинных операций, сохраняя обязательную проверку полученного программного кода."},
        {key:"15",text:"Заявленные улучшения следует оценивать на собственных проектах: результат на демонстрационных задачах не гарантирует качество в конкретном рабочем процессе."}
    ],links:[{anchor:"новой модели",url:"https://openai.com/news/"}]};
    const out=renderRussianNews(input,row);
    assert.ok(validRussianNews(out));
    assert.equal(out.message.rich_article,true);
    assert.match(out.message.text,/Что это значит для разработчиков/);
    assert.match(out.message.text,/Подводные камни/);
    assert.doesNotMatch(out.message.text,/Что я об этом думаю/);
    assert.match(out.message.text,/<a href="https:\/\/openai.com\/news\/">Источник<\/a>$/);
    assert.equal(renderRussianNews(input,{...row,blocks:[row.blocks[0]]}),null);
    assert.equal(renderRussianNews(input,{...row,blocks:[row.blocks[0],row.blocks[0]]}),null);
    assert.equal(renderRussianNews(input,{...row,summary:row.summary+" #новости"}),null);
    assert.equal(renderRussianNews(input,{...row,summary:row.summary+" Цена 999 долларов."}),null);
    assert.equal(renderRussianNews(input,{...row,blocks:[row.blocks[0],{key:"4",text:"Ну шо, я вас умоляю, давайте обсуждать новую модель и возможности использования в практической работе разработчиков."}]}),null);
    assert.equal(renderRussianNews({...input,opinionHistory:[{text:out.message.text}]},row),null);
    assert.equal(validRussianNews({...out,newsVersion:3}),false);
});
test("native rich HTML has the headline and introduction above the image, blocks below it",async()=>{
    const {richArticleHtml}=await import("../server/telegram/telegram-client.js");
    const text='<b>Заголовок</b>\n\n<a href="https://example.com">Вступление</a>.\n\n<b>Детали</b>\n• Первый пункт\n• Второй пункт\n\n<a href="https://example.com">Источник</a>';
    const rich=richArticleHtml(text,"https://example.com/photo.png");
    assert.match(rich,/<h1>Заголовок<\/h1><p><a href="https:\/\/example.com">Вступление<\/a>\.<\/p><figure><img src="https:\/\/example.com\/photo.png"\/><\/figure><h3>Детали<\/h3><ul><li>Первый пункт<\/li><li>Второй пункт<\/li><\/ul>/);
    assert.match(rich,/<p><a href="https:\/\/example.com">Источник<\/a><\/p>$/);
});
test("rolling history stores complete rich article and keeps fifty unique receipts",async()=>{
    const {opinionHistory,extractOpinion,isRepeatedOpinion}=await import("../server/telegram/editorial-voice.js");
    let history=[];
    for(let n=1;n<=55;n++)history=opinionHistory(history,n,{rich_article:true,text:"<b>Новость</b>\n\nТекст материала "+n});
    assert.equal(history.length,50);assert.equal(history[0].messageId,6);
    const message={rich_article:true,text:"<b>Заголовок</b>\n\nПрактическая польза технологии требует проверки на реальных проектах."};
    history=opinionHistory(history,56,message);
    assert.equal(opinionHistory(history,56,message).length,50);
    assert.equal(extractOpinion(message),message.text);
    assert.ok(isRepeatedOpinion(extractOpinion(message),history));
});
