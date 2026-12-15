import { z } from "zod";
import { createHash } from "node:crypto";
import { publicUrl } from "../articles.js";
import { html } from "../../telegram/digest-formatter.js";
export const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const categories = Object.fromEntries(
  "🤖 AI_MODELS|💻 AI_CODING|🚀 PRODUCT_LAUNCH|☁️ AI_INFRASTRUCTURE|🔬 AI_RESEARCH|💰 AI_BUSINESS|🎨 GENERATIVE_AI|🛠 AI_TOOLS|🔓 OPEN_SOURCE|⚖️ AI_POLICY|🛡 AI_SECURITY|🎵 AI_AUDIO|🎬 AI_VIDEO|🖼 AI_IMAGES|🧠 AI_AGENTS|📱 ON_DEVICE_AI|⚙️ DEVELOPER_TOOLS|🤖 ROBOTICS|💾 AI_HARDWARE|🌐 AI_INDUSTRY"
    .split("|")
    .map((s) => [s.split(" ")[1], s.replaceAll("_", " ")]),
);
export const formats = [
  "⭐ Editor's Pick",
  "🛠 Tool of the Day",
  "⚡ AI Comparison",
  "🧠 AI Explained",
  "✍️ Editor's Opinion",
  "🆓 Worth Trying",
];
const score = z.number().int().min(0).max(100);
const line = z.string().trim().min(1).max(230);
const list = z.array(line).max(8);
export const schema = z.strictObject({
  articleId: line,
  headline: line.max(145),
  summary: z.string().trim().min(1).max(520),
  category: z.enum(Object.keys(categories)),
  secondary: z.array(z.enum(Object.keys(categories))).max(3),
  factors: z.array(score).length(7),
  sourceQuality: score,
  evidenceConfidence: score,
  whyItMatters: line,
  developerInsight: line.nullable(),
  editorialTake: line.nullable(),
  keyFacts: list,
  keyNumbers: list,
  keywords: list,
  entities: list,
  evidenceReferences: z.array(z.string().trim().min(1).max(2300)).min(1).max(8),
  eventFingerprint: line,
  duplicateOf: line.nullable(),
  isUnconfirmed: z.boolean(),
  shouldPublish: z.boolean(),
  advertising: z.boolean(),
  rejectionReason: line.nullable(),
  tryItUrl: line.nullable(),
});
export const importance = (f) =>
  Math.round(f.reduce((n, v, i) => n + v * [25, 20, 15, 15, 10, 10, 5][i], 0) / 100);
const suspect = /\b(?:rumou?r(?:ed)?|leak(?:ed|s)?|unconfirmed)\b/i;
export function allowed(a) {
  return Boolean(
    publicUrl(a.originalUrl) &&
    !/(?:github\.com\/[^/]+\/[^/]+\/(?:releases|issues|discussions)|show hn:|ask hn:|sponsored|affiliate links|we.re hiring|promo code)/i.test(
      [a.originalUrl, a.title, a.excerpt].join(" "),
    ),
  );
}
const numbers = (s) => s.match(/[$€£]?\d+(?:[.,]\d+)*%?/g) || [];
export function validate(raw, a, threshold = 55) {
  const parsed = schema.safeParse(raw);
  if (!parsed.success || parsed.data.articleId !== a.id) return null;
  const p = parsed.data,
    source = a.title + " " + a.excerpt;
  const text = [
    p.headline,
    p.summary,
    p.whyItMatters,
    p.developerInsight,
    p.editorialTake,
    ...p.keyFacts,
    ...p.keyNumbers,
  ].join(" ");
  const leaked = p.isUnconfirmed || suspect.test(source + " " + text);
  // Independent origins must be established outside the model.
  const origins = new Set(
    (a.verifiedOrigins || [])
      .filter((o) => p.evidenceReferences.includes(o.url))
      .map((o) => o.origin)
      .filter(Boolean),
  );
  const refs = new Set([a.originalUrl, ...(a.verifiedOrigins || []).map((o) => o.url)]);
  const value = importance(p.factors);
  // Stable codes for production diagnostics. Never log article or model text.
  const reject = !allowed(a) ? "source" :
    !p.shouldPublish || p.rejectionReason ? "model_decision" :
    p.advertising ? "promotion" :
    p.duplicateOf ? "duplicate" :
    p.evidenceConfidence < 70 || p.factors[3] < 60 ? "evidence" :
    value < threshold ? "importance" :
    leaked && (origins.size < 2 || value < 75) ? "uncorroborated" :
    p.evidenceReferences.some((url) => !refs.has(url)) ? "unknown_reference" :
    numbers(text).some((n) => !numbers(source).includes(n)) ? "unsupported_number" :
    /\bAlex\b|#\w|https?:|join discussion|source:|\bI (?:use|recommend|tested)\b/i.test(text) ? "prose" :
    p.headline === p.summary ? "repeated_title" : null;
  return {
    ...p,
    importance: value,
    ...(reject && { rejectionCode: reject }),
    publicationType: reject
      ? "REJECTED"
      : leaked
        ? "UNCONFIRMED REPORT"
        : value >= 90
          ? "BREAKING NEWS"
          : value >= 75
            ? "MAJOR UPDATE"
            : "STANDARD",
    tryItUrl: (a.official && p.tryItUrl === a.officialProductUrl && publicUrl(p.tryItUrl)) || null,
  };
}
export function formatPost(p, url) {
  const label = formats.includes(p.category) ? p.category : categories[p.category];
  const link = publicUrl(url);
  const block =
    p.developerInsight && /CODING|DEVELOPER/.test(p.category)
      ? ["👨‍💻 Developer insight", p.developerInsight]
      : p.editorialTake
        ? ["✍️ Editorial take", p.editorialTake]
        : ["💡 Why it matters", p.whyItMatters];
  const parts = [
    label,
    p.publicationType && p.publicationType !== "STANDARD" ? html(p.publicationType) : "",
    "<b>" + html(p.headline) + "</b>",
    html(p.summary),
  ];
  const key = value => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const seen = new Set([key(p.summary), key(p.headline)]);
  for (const [title, value] of [["💡 Why it matters", p.whyItMatters], block]) {
    if (!value || seen.has(key(value))) continue;
    parts.push("<b>" + title + "</b>", html(value));
    seen.add(key(value));
  }
  const text = parts.filter(Boolean).join("\n\n");
  if (
    !label ||
    text.replace(/<\/?b>/g, "").replace(/&(?:amp|lt|gt|quot|#39);/g, "x").length > 1024 ||
    text.length > 4096
  )
    return null;
  const buttons = link ? [{ text: "📖 Read full article", url: link }] : [];
  if (publicUrl(p.tryItUrl) && p.tryItUrl !== link) buttons.push({ text: "🚀 Try it", url: p.tryItUrl });
  return {
    text,
    parse_mode: "HTML",
    allow_paid_broadcast: false,
    ...(buttons.length && { reply_markup: { inline_keyboard: [buttons] } }),
  };
}
