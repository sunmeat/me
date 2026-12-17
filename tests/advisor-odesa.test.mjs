import test from "node:test";
import assert from "node:assert/strict";
import { PROMPT, hasRussianReply } from "../api/project-advisor.js";

test("advisor language and Odesa voice are independent of visitor locale", () => {
  assert.match(PROMPT, /Always reply in Russian, regardless of the website locale/);
  assert.match(PROMPT, /ODESA VOICE PROFILE/);
  assert.match(PROMPT, /Never translate the JSON keys/);
  assert.doesNotMatch(PROMPT, /Reply in the user's language/);
});
test("advisor accepts Russian replies with technical terms and rejects clearly foreign replies", () => {
  assert.equal(hasRussianReply("Таки хороший вопрос. Вам нужен React или обычный HTML?"), true);
  assert.equal(hasRussianReply("Сделаем MVP на Next.js с PostgreSQL."), true);
  assert.equal(hasRussianReply("Could you tell me more about your project?"), false);
  assert.equal(hasRussianReply("どのようなサイトが必要ですか？"), false);
  assert.equal(hasRussianReply(""), false);
});
