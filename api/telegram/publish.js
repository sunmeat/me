import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { firestoreStore } from "../../server/news/store.js";
import { collectNews } from "../../server/news/collection.js";
import { telegramConfig } from "../../server/telegram/config.js";
import { createPublisher } from "../../server/telegram/publisher.js";

import { logCycle } from "../../server/news/editor/history.js";
import { sweep } from "../../server/news/editor/retention.js";
import { verifySchedulerToken } from "../../server/telegram/scheduler-auth.js";
import { economyPublicationTime } from "../../server/telegram/publication-scheduler.js";
const digest = (value) => createHash("sha256").update(value).digest();
const config = { ...telegramConfig(), newsEditor: true, editorialFallback: true, reserveTarget: 4, preparationBatchLimit: 2, economySchedule: true, strictBatchInterval: true, publicationLanguage: "ru" };
config.postsPerSlot = Math.min(2, config.postsPerSlot);
config.limitPerDay = Math.min(
  8, config.limitPerDay,
  Math.max(1, Number.parseInt(process.env.AI_NEWS_MAX_DAILY_ARTICLES, 10) || 240),
);
const storage = firestoreStore(process.env, fetch, { resilient: true });
const cycle = createPublisher({ config, store: storage, collect: collectNews });
async function publish(id, options = {}) {
  const start = Date.now();
  if (options.prepareOnly || !economyPublicationTime(start)) return { status: "queued", posts: 0, reason: options.prepareOnly ? "economy_prepare_disabled" : "outside_economy_schedule" };
  const result = await cycle(id, { ...options, publishOnly: false });
  if (!options.prepareOnly && storage && !config.dryRun && config.enabled && Date.now() - start < 270000 && result.status !== "busy") {
    await logCycle(storage, result, Date.now()).catch(() => {});
    await sweep(storage, Date.now()).catch(() => console.warn("News cleanup incomplete"));
  }
  return result;
}

const errors = {
  unconfigured: 503,
  storage_unavailable: 503,
  news_unavailable: 502,
  failed: 502,
  uncertain: 502,
  paused: 503,
  pending: 429,
  telegram_unavailable: 502,
};

const noErrors = new Set(["published", "dry_run", "disabled", "busy", "limited", "queued", "filtered", "no_news"]);

export function createTelegramHandler({ secret = config.secret, run = publish, now = Date.now, schedulerAuth = async () => false } = {}) {
  let limitUntil = 0;
  let calls = 0;
  return async function handler(req, res, defer) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ status: "method_not_allowed" });
    }
    const header = req.headers?.authorization;
    if (typeof header !== "string" || header.length > 8192 || !header.startsWith("Bearer ")) return res.status(401).json({ status: "unauthorized" });
    const credential = header.slice(7);
    const secretAccepted = secret.length >= 32 && header.length <= 1024 && timingSafeEqual(digest(credential), digest(secret));
    const scheduler = !secretAccepted && await schedulerAuth(credential).catch(() => false);
    if (!secretAccepted && !scheduler) return res.status(401).json({ status: "unauthorized" });
    if (
      (req.body && (typeof req.body !== "object" || Object.keys(req.body).length)) ||
      Object.keys(req.query || {}).length
    ) {
      return res.status(400).json({ status: "invalid_request" });
    }
    if (now() >= limitUntil) {
      calls = 0;
      limitUntil = now() + 60000;
    }
    if (++calls > 4) {
      res.setHeader("Retry-After", "60");
      return res.status(429).json({ status: "limited" });
    }
    const runId = randomUUID();
    const invoke = () => scheduler ? run(runId, { scheduler: true }) : run(runId);
    try {
      if (typeof defer === "function") {
        const task = Promise.resolve().then(invoke).then(result => {
          console.info(JSON.stringify({ service: "telegram_publish", runId, stage: "async_result", status: result.status, posts: result.posts ?? 0, reason: result.reason ?? null }));
        }).catch(() => console.error(JSON.stringify({ service: "telegram_publish", runId, stage: "handler_error" })));
        defer(task);
        return res.status(202).json({ status: "accepted", runId });
      }
      const result = await invoke();
      if (result.retryMs > 0) res.setHeader("Retry-After", String(Math.ceil(result.retryMs / 1000)));
      return res.status(noErrors.has(result.status) ? 200 : (errors[result.status] ?? 500)).json(result);
    } catch {
      console.error(JSON.stringify({ service: "telegram_publish", runId, stage: "handler_error" }));
      return res.status(500).json({ status: "internal_error", runId });
    }
  };
}

const schedulerAuth = route => token => process.env.VERCEL_ENV === "production" ? verifySchedulerToken(token, route) : Promise.resolve(false);
export const handler = createTelegramHandler({ schedulerAuth: schedulerAuth("publish"), run: (id, ctx = {}) => publish(id, { publishOnly: ctx.scheduler || process.env.TELEGRAM_INDEPENDENT_WORKERS === "true" }) });
export const prepareHandler = createTelegramHandler({ schedulerAuth: schedulerAuth("prepare"), run: id => publish(id, { prepareOnly: true }) });
// Vercel Web Handler context registers the promise with the invocation lifecycle.
// Without a supported context, await completion rather than detach an unsafe task.
export async function handleWebRequest(request, context, selectedHandler = handler) {
  let body;
  try {
    const raw = await request.text();
    body = raw.trim() ? JSON.parse(raw) : undefined;
  } catch {
    return Response.json({ status: "invalid_request" }, { status: 400 });
  }
  const headers = new Headers();
  let status = 200;
  const response = {
    setHeader(name, value) { headers.set(name, value); },
    status(code) { status = code; return this; },
    json(data) { return Response.json(data, { status, headers }); },
  };
  const defer = typeof context?.waitUntil === "function" ? context.waitUntil.bind(context) : undefined;
  return selectedHandler({
    method: "POST", headers: { authorization: request.headers.get("authorization") },
    query: Object.fromEntries(new URL(request.url).searchParams), body,
  }, response, defer);
}

export async function POST(request, context) { return handleWebRequest(request, context); }
