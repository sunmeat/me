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

test("new Russian editorial copy has three distinct sections, no source footer, and only contextual verified links", async () => {
    const {composeRussianNews,validRussianNews}=await import("../server/telegram/localization.js");
    const entry={article:{title:"OpenAI launches GPT-5",excerpt:"A new model improves coding.",originalUrl:"https://openai.com/news/"},edited:message};
    const [out]=await composeRussianNews({},[entry],{run:async (_s,_t,_req,_max,_env,_fetch,_deadline,accepts)=>{
        const data={articles:[{id:"0",headline:"OpenAI представила GPT-5",summary:"Новая модель помогает разработчикам работать с программным кодом. Компания сообщает об улучшениях в задачах программирования.",importance:"Это может упростить работу над сложными программными проектами.",beneficiaries:"Разработчикам и небольшим командам, которым важна экономия времени.",opinion:"Ой, если она таки помогает с кодом, я уже хочу проверить её на своих задачах. Лишь бы не обещала золотые горы.",links:[{anchor:"Новая модель",url:"https://openai.com/news/"},{anchor:"Компания сообщает",url:"https://fake.example/"}]}]};
        assert.equal(accepts(data),true);return data;
    }});
    assert.ok(validRussianNews(out));
    assert.match(out.message.text, /Почему это важно/);
    assert.match(out.message.text, /Кому это выгодно/);
    assert.match(out.message.text, /Что я об этом думаю/);
    assert.match(out.message.text, /<a href="https:\/\/openai.com\/news\/">Новая модель<\/a>/);
    assert.doesNotMatch(out.message.text,/Источник|fake\.example/);
    assert.equal(out.message.reply_markup,undefined);
});
test("old Russian cache is not new editorial copy",async()=>{
    const {validRussianNews}=await import("../server/telegram/localization.js");
    assert.equal(validRussianNews({language:"ru",version:1,message:{text:"Старая новость"}}),false);
});

test("single story accepts flat JSON and common aliases", async()=>{
    const {composeRussianNews,validRussianNews}=await import("../server/telegram/localization.js");
    const [out]=await composeRussianNews({},[{article:{title:"OpenAI launches GPT-5",excerpt:"A new model improves coding.",originalUrl:"https://openai.com/news/"},edited:message}],{run:async()=>({title:"OpenAI представила GPT-5",description:"Компания сообщила об улучшении возможностей модели в задачах программирования.",why:"Это может помочь автоматизировать часть работы с кодом.",who:"Программистам и небольшим командам разработчиков.",take:"Ой, я бы таки посмотрел, как она работает на живом проекте."})});
    assert.ok(validRussianNews(out));
});
test("facts-only recovery preserves format without invented facts",async()=>{
    const {composeRussianNews,validRussianNews}=await import("../server/telegram/localization.js");
    let calls=0;
    const [out]=await composeRussianNews({},[{article:{title:"OpenAI launches GPT-5",excerpt:"A new model improves coding.",originalUrl:"https://openai.com/news/"},edited:message}],{run:async()=>++calls===1?null:{headline:"OpenAI представила GPT-5",summary:"Компания сообщила об улучшении возможностей модели в задачах программирования."}});
    assert.ok(validRussianNews(out));assert.equal(out.editorMode,"translated_facts");
});

test("optional rubrics are bounded, unsupported facts discarded, existing required sections retained", async()=>{
    const {renderRussianNews,validRussianNews}=await import("../server/telegram/localization.js");
    const input={id:"0",title:"OpenAI launches GPT-5",excerpt:"A new model improves coding.",verifiedCopy:"",links:[]};
    const row={id:"0",headline:"OpenAI представила GPT-5",summary:"Компания сообщила об улучшении возможностей модели в задачах программирования.",importance:"Это может помочь автоматизировать часть работы с кодом.",beneficiaries:"Программистам и небольшим командам разработчиков.",opinion:"Ой, я бы таки посмотрел, как она работает на живом проекте.",extras:[{key:"price",text:"Стоит 999 долларов."},{key:"test",text:"Стоит проверить исправление ошибок на знакомом репозитории."},{key:"caveat",text:"Результаты нужно оценивать на собственных задачах."},{key:"use",text:"Можно попробовать для рутинного программирования."}]};
    const out=renderRussianNews(input,row);
    assert.ok(validRussianNews(out));
    assert.match(out.message.text,/Что стоит протестировать/);
    assert.match(out.message.text,/Где подвох/);
    assert.match(out.message.text,/<b>✍️ Что я об этом думаю<\/b>\n[^<]+$/);
    assert.doesNotMatch(out.message.text,/999|Как это использовать/);
});


test("editorial profile is topical, final author block preserves reserve compatibility and excludes personal claims", async()=>{
    const {composeRussianNews,validRussianNews}=await import("../server/telegram/localization.js");
    const entry={article:{title:"Subscription pricing changes",excerpt:"New subscription pricing for the tool."}};
    const [out]=await composeRussianNews({},[entry],{run:async (_s,_t,req)=>{
        assert.match(req[0].content,/Только opinion/);
        assert.match(req[0].content,/нейтральны, без одесского говора/);
        assert.match(JSON.parse(req[1].content).editorialLens,/Честная цена/);
        return {headline:"Изменение стоимости подписки",summary:"Компания сообщила об изменении стоимости подписки на инструмент.",importance:"Условия тарифа влияют на бюджет пользователей.",beneficiaries:"Пользователям, которые сравнивают стоимость инструментов.",opinion:"Мой кот тоже считает, что это хорошая идея.",extras:[{key:"price",text:"Пользователям стоит проверить новые условия подписки."}]};
    }});
    assert.ok(validRussianNews(out));
    assert.doesNotMatch(out.message.text,/Мой кот/);
    assert.match(out.message.text,/<b>✍️ Что я об этом думаю<\/b>\nЯ вас умоляю/);
});

test("editorial style library has forty examples, fifty turns and twenty techniques",async()=>{
    const {examplesByTheme,odessaPhrases,ironyTechniques,voiceHints}=await import("../server/telegram/editorial-voice.js");
    assert.equal(examplesByTheme.flat().length,40);
    assert.equal(new Set(odessaPhrases).size,50);
    assert.equal(ironyTechniques.length,20);
    const hint=voiceHints("medicine",6,[]);
    assert.equal(hint.phrases.length,0);assert.equal(hint.examples.length,2);
});
test("rolling opinion history deduplicates receipts and retains exactly fifty",async()=>{
    const {opinionHistory,extractOpinion,opinionHeading,isRepeatedOpinion,refreshRepeatedOpinion}=await import("../server/telegram/editorial-voice.js");
    let history=[];
    for(let n=1;n<=55;n++)history=opinionHistory(history,n,{text:"<b>Новость</b>\n\n"+opinionHeading+"Начало комментария номер "+n+" с полезным смыслом."});
    assert.equal(history.length,50);assert.equal(history[0].messageId,6);
    const message={text:"<b>Новость</b>\n\n"+opinionHeading+"Я вас умоляю, новый инструмент надо проверять на реальной задаче."};
    history=opinionHistory(history,56,message);
    assert.equal(opinionHistory(history,56,message).length,50);
    assert.ok(isRepeatedOpinion(extractOpinion(message),history));
    const changed=refreshRepeatedOpinion(message,"coding",2,history);
    assert.notEqual(changed.text,message.text);
    assert.ok(changed.text.startsWith("<b>Новость</b>\n\n"+opinionHeading));
    assert.ok(!isRepeatedOpinion(extractOpinion(changed),history));
});
test("long author commentary fits Telegram without truncating facts",async()=>{
    const {renderRussianNews}=await import("../server/telegram/localization.js");
    const {captionFits}=await import("../server/telegram/digest-formatter.js");
    const input={id:"0",title:"New coding tool",excerpt:"A tool for coding",verifiedCopy:"",links:[]};
    const summary="Компания сообщает о новом инструменте для разработчиков. "+"Пользователям предстоит оценить его возможности. ".repeat(8);
    const opinion="Ну шо, разработчикам стоит оценить работу инструмента на реальной задаче. "+"Важен результат работы, а не число обещаний. ".repeat(5);
    const row={id:"0",headline:"Новый инструмент для разработки",summary:summary.trim(),importance:"Разработчикам важно проверить применимость инструмента к существующему процессу.",beneficiaries:"Командам, которые оценивают инструменты программирования.",opinion:opinion.trim()};
    const out=renderRussianNews(input,row);
    assert.ok(out);assert.ok(captionFits(out.message.text));assert.ok(out.message.text.includes(row.summary));assert.match(out.message.text,/Что я об этом думаю/);
});
