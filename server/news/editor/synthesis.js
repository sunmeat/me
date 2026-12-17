import { z } from "zod";
import { settings, generate, control } from "./budget.js";
import { messages } from "./engine.js";
import { looksEnglish } from "../../telegram/ranking.js";
import { brief } from "./archive.js";
export async function synthesis(store, edition, source, now, { required = false, allowSourceFallback = false, deadline = Date.now() + 42000 } = {}) {
  const free = brief(source, edition.kind);
  const state = (await store.read(control)).value || {};
  const sourceOnly = allowSourceFallback && source.articles.length && !state.stop && !state.paused && settings(process.env, state).reason !== "disabled" ? brief(source, edition.kind, "", { sourceOnly: true }) : null;
  const fallback = sourceOnly ? { ...sourceOnly, editorReady: true, editorMode: "source_only" } : required ? null : free;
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
  const validPerspective = value => typeof value?.perspective === "string" && value.perspective.trim().length >= 20 && value.perspective.length <= 235 && !/[#\d<>]/.test(value.perspective) && !/Alex|https?:|join discussion|source:/i.test(value.perspective) && looksEnglish(value.perspective, 1);
  const data = await generate(
    store,
    "digest",
    messages(
      "Write one grounded English editorial conclusion of 20–28 words (maximum 210 characters) linking developments in these headlines. No numbers, links, claims of testing, names of people or predictions. JSON with one string field perspective.",
      context,
      state.profile,
    ),
    300,
    process.env,
    fetch,
    deadline,
    validPerspective,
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
  if (!looksEnglish(parsed.data.perspective, 1)) return fallback;
  // Reserve space for the actual conclusion before choosing headline lengths.
  const result = brief(source, edition.kind, parsed.data.perspective);
  return result ? { ...result, editorReady: true } : fallback;
}
