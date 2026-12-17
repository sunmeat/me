import { update } from "../store.js";
import { html, captionFits, clip } from "../../telegram/digest-formatter.js";
import { publicUrl } from "../articles.js";
const headings = {
  morning: "Morning Brief",
  afternoon: "Midday Brief",
  evening: "Evening Brief",
  weekly: "Weekly Review",
};
export function brief(prepared, kind, perspective = "", { sourceOnly = false } = {}) {
  const weekly = kind === "weekly";
  const sections = new Map();
  for (const [i, a] of prepared.articles.entries()) {
    const title = a.title,
      url = publicUrl(a.canonicalUrl || a.originalUrl);
    if (!url) continue;
    const section = !i
      ? weekly
        ? "Story of the Week"
        : "Top Story"
      : /code|coding|developer|API|SDK/i.test(title)
        ? "Developer Update"
        : /research|paper|study/i.test(title) && weekly
          ? "Research Highlights"
          : /model|LLM|research/i.test(title)
            ? weekly
              ? "Top Model Releases"
              : "Models & Research"
            : /tools?|app\b/i.test(title)
              ? "Tools Worth Trying"
              : "Industry & Infrastructure";
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section).push('• <a href="' + html(url) + '">' + html(title) + "</a>");
  }
  const lead = [...sections.entries()].slice(1).sort((a, b) => b[1].length - a[1].length)[0]?.[0];
  const take = sourceOnly ? "" : perspective ? html(perspective) : {
    "Developer Update":
      "Check migration costs before switching. A faster demo says little about the work of moving an existing codebase.",
    "Models & Research":
      "Look for tests on your own tasks. An average score can hide the one failure that matters to your workflow.",
    "Industry & Infrastructure":
      "Watch who gets access to capacity and at what price. That determines which products can scale.",
    "Tools Worth Trying":
      "Try a real task twice. Setup time and the cost of fixing mistakes belong in the comparison.",
  }[lead];
  const conclusion = take && "<b>" + (weekly ? "Editorial Perspective" : "The Big Picture") + "</b>\n" + take;
  let text = [
    "<b>" + headings[kind] + "</b>",
    ...[...sections].map(([name, items]) => "<b>" + name + "</b>\n" + items.join("\n")),
    conclusion,
  ]
    .filter(Boolean)
    .join("\n\n");
  if (!captionFits(text) || text.length > 4096) {
    for (const n of [80, 60, 40, 30]) {
      const lines = prepared.articles.map(
        (a) =>
          '• <a href="' + html(publicUrl(a.canonicalUrl || a.originalUrl)) + '">' + html(clip(a.title, n)) + "</a>",
      );
      text = ["<b>" + headings[kind] + "</b>", ...lines, perspective && conclusion].filter(Boolean).join("\n\n");
      if (captionFits(text) && text.length <= 4096) break;
    }
  }
  if ((perspective || sourceOnly) && (!sections.size || !captionFits(text) || text.length > 4096)) return null;
  return {
    ...prepared,
    message: {
      ...prepared.message,
      ...(sections.size && captionFits(text) && text.length <= 4096 ? { text } : {}),
      cover: kind,
    },
  };
}
export async function archive(store, edition, prepared, status, messageId, now) {
  const key = "edition:" + edition.id.slice(0, 7);
  const snapshot = {
    id: edition.id,
    kind: edition.kind,
    at: now,
    status,
    messageId: messageId || null,
    text: prepared.message.text,
    cover: edition.kind,
    stories: prepared.articles.map((a) => ({ title: a.title, url: a.canonicalUrl || a.originalUrl })),
  };
  if (
    !(await update(store, key, (s) =>
      s?.[edition.id]?.status === "published" ? null : { ...s, [edition.id]: snapshot },
    ))
  )
    throw Error("archive");
  return snapshot;
}
