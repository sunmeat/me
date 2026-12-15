import test from "node:test";
import assert from "node:assert/strict";
import { checkTelegramAccess } from "../server/telegram/telegram-client.js";

test("read-only Telegram preflight recovers with exponential backoff", async () => {
    const calls = [], delays = [];
    const result = await checkTelegramAccess({ token: "test", chatId: "@news_test" }, {
        fetcher: async url => {
            const method = url.split("/").at(-1);
            calls.push(method);
            if (calls.length <= 2) throw Error("network");
            return Response.json({ ok: true, result: method === "getMe" ? { id: 123, is_bot: true } : { status: "administrator", can_post_messages: true } });
        },
        sleep: async delay => { delays.push(delay); },
    });
    assert.equal(result.status, "ok");
    assert.deepEqual(calls, ["getMe", "getMe", "getMe", "getChatMember"]);
    assert.deepEqual(delays, [500, 1000]);
});

test("definitive authorization failures are not retried", async () => {
    let calls = 0;
    const result = await checkTelegramAccess({ token: "test", chatId: "@news_test" }, {
        fetcher: async () => { calls++; return Response.json({ ok: false }, { status: 401 }); },
        sleep: async () => assert.fail("unexpected retry"),
    });
    assert.equal(result.blocked, true);
    assert.equal(calls, 1);
});
