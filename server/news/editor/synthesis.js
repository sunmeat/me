import { z } from "zod";
import { settings, generate, control } from "./budget.js";
import { messages } from "./engine.js";
import { captionFits, html } from "../../telegram/digest-formatter.js";
import { brief } from "./archive.js";
export async function synthesis(store, edition, source, now, { required = false, deadline = Date.now() + 42000 } = {}) {
  const free = brief(source, edition.kind);
  const state = (await store.read(control)).value || {};
  const fallback = required ? null : free;
  if (settings(process.env, state).reason) return fallback;
  const weekly = edition.kind === "weekly";
  const context = { stories: source.articles.map((a) => a.title) };
  if (weekly) {
    const from = now - 7 * 86400000;
    const months = new Set([from, now].map((n) => new Date(n).toISOString().slice(0, 7)));
    context.daily = [];
    for (const month of months) {
      const snapshots = (await store.read("edition:" + month)).value || {};
      context.daily.push(
        ...Object.values(snapshots)
          .filter((e) => e.status === "published" && e.kind !== "weekly" && e.at >= from)
          .map((e) => e.stories[0]?.title),
      );
    }
  }
  const data = await generate(
    store,
    "digest",
    messages(
      "Write one grounded 20–35 word editorial conclusion linking developments in these headlines. No numbers, links, claims of testing, names of people or predictions. JSON with one string field perspective.",
      context,
      state.profile,
    ),
    300,
    process.env,
    fetch,
    deadline,
  );
  const parsed = z
    .strictObject({
      perspective: z
        .string()
        .min(20)
        .max(235)
        .regex(/^[^#\d<>]*$/),
    })
    .safeParse(data);
  if (!parsed.success || /Alex|https?:|join discussion|source:/i.test(parsed.data.perspective)) return fallback;
  const text =
    free.message.text.split(/\n\n<b>(?:The Big Picture|Editorial Perspective)<\/b>/)[0] +
    "\n\n<b>" +
    (weekly ? "Editorial Perspective" : "The Big Picture") +
    "</b>\n" +
    html(parsed.data.perspective);
  return captionFits(text) && text.length <= 4096 ? { ...free, message: { ...free.message, text }, editorReady: true } : fallback;
}
