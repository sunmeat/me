# SanyaGPT publication cycle

V2 production changes are documented in [AI News](AI_NEWS_EDITOR.md). The production desk gives a ready edition exclusive priority, archives snapshots separately and shares the original queue across all modes.

The existing external job calls `POST /api/telegram/publish` every 30 minutes using its existing bearer secret. GitHub Actions supports manual dispatch only. Production rejects a nonempty request body, query parameters and caller-supplied messages. No web page or other timer starts a collection.

## Ordering and persistence

1. The handler checks authorization and the live switches. A publisher needs shared Firestore storage. It acquires the existing 90-second lease through an update-time precondition. The 60-second acquisition cooldown also rejects rapid retries.
2. The slot is the UTC half-hour containing the start time plus five minutes. For example, 06:55 and 07:05 Kyiv time both select 07:00. UTC keys distinguish the two repeated wall-clock hours in autumn. The Kyiv date of the slot determines the daily counter, including early midnight runs. The default live gate compares slots. A configured interval longer than 30 minutes adds an elapsed-time constraint.
3. The publisher checks prepared messages for expiry and conflicts with recent ordinary and digest history, checks permanent URL and title markers, reserves capacity, verifies its lease and sends. A successful Telegram response must supply a positive message ID. Captions use the channel username resolved by Telegram when needed. Approved originals have priority over branded fallback images. A definitive photo rejection permits text fallback.
4. The same request awaits the collector and processor after delivery, a delivery failure or a capacity skip. An empty queue allows collection first and delivery in the same slot if time remains. A cold digest first tries the archive. If it needs a bootstrap collection, a further slice of up to ten different RSS feeds finishes the sweep after the digest without additional searches or credits.
5. The processor ranks English AI news by source, recency, editorial impact, topical relevance and detail. Freshness groups end at 3, 6, 12, 24 and 48 hours. A known earlier event date reduces eligibility. Similarity uses URLs, normalized headlines, product versions, changes and token overlap. Text and event detection are heuristic. The processor does not translate, infer missing facts or independently confirm every claim.
6. Existing ready items survive selection. The normal target is 20. Up to three extra fresh high-priority items can enter a full queue. Other candidates remain subject to topic cache retention. Successful collection and slot completion are recorded separately, allowing a retry after a partial run. Lease release is awaited before returning.

## Limits and editions

The slot maximum is TELEGRAM_MAX_POSTS_PER_RUN clamped to 1–5, default 5. TELEGRAM_MAX_POSTS_PER_DAY is a message count clamped to 1–240, default 48. It includes each edition once. Ordinary batches leave capacity for later slots when possible. There is no minimum volume. A default day has 48 nominal slots and clock changes can alter the number of actual calls.

The previous cycle saves the formatted edition and article identities for these Europe/Kyiv slots.

| Time | Edition | Minimum | Maximum |
| --- | --- | ---: | ---: |
| Monday–Friday 09:00 | Morning | 3 | 10 |
| Monday–Friday 15:00 | Midday | 3 | 10 |
| Monday–Friday 21:00 | Evening | 3 | 10 |
| Sunday 12:00 | Weekly | 10 | 15 |

The morning window is 12 hours, or 60 on Monday. The other daily windows are six hours. Daily editions prefer primary sources, then trusted media, widening to at least 24 hours if needed. The weekly window is 168 hours. Editions have separate history by format. A prepared edition takes priority. A slot without a prepared edition can combine ordinary news and an edition built on demand within the shared limit. A missing edition allows ordinary delivery. An edition reservation guards its Kyiv date and kind.

## Recovery and compatibility

Firestore collection `newsCacheV2` keeps the SHA-256 document IDs, JSON string payload and update-time compare-and-set protocol. No migration is required.

- `telegram:v1:queue` holds the lease, counts, prepared edition, recent history, delivery and collection checkpoints. Existing `pending` represents ready or retry-pending work. Ready entries include the article, score, original dates, preparation time, illustration and Telegram payload. Older pending entries are upgraded on read. `reserved` includes in-flight sends. Terminal states include `published`, `failed` and `uncertain`.
- Discovery uses topic caches. Processing is synchronous. Rejection and expiry are recorded as counts by reason. There is no permanent per-rejection document. The archive uses the existing nine rotating day buckets.
- URL receipts and normalized title markers survive queue expiry. An abandoned reservation or ambiguous Telegram result is uncertain. Never automatically replay it. Reconcile against the channel before any manual recovery. Explicit 429 responses respect retry_after. Permission failures trigger a later access check. The retry limit is three attempts.
- `news:v3:source-health` stores conditional request validators, yield, errors and backoff. A previous deployment can ignore these new fields. Preserve the queue and receipts on rollback. Avoid running two revisions concurrently.

Vercel maxDuration is configured at 60 seconds. The repository's manual curl timeout is 40 seconds. The external job's timeout is independent. The publisher stops starting ordinary sends after 20 seconds, targets a collection cutoff at 28 seconds, limits Telegram requests individually and leaves time for persistence. These are soft budgets. Slow storage and network requests can still delay completion.

## Verification

Run `npm run build` and `node scripts/news-prefetch-dry-run.mjs`. The latter makes public feed requests, serializes a local store and simulates three invocations with replacement transports. A directory argument replays XML files named by encodeURIComponent(feed URL) and simulates Google News 429. Simulated IDs do not confirm production delivery. The production TELEGRAM_DRY_RUN switch remains a read-only cache preview, with live sending requiring TELEGRAM_ENABLED and TELEGRAM_LIVE_APPROVED as well as TELEGRAM_DRY_RUN=false.

Inspect Vercel logs for service telegram_publish and correlate runId and slot. Compare queueBefore, remaining, prepared, queueAfter, publicationMs, collectionMs, rejected, duplicates and collectionReason. A published response can carry an independent collection warning. A filtered result distinguishes all_duplicates and editorial_rejection. Storage failures return 503. Upstream failures and uncertain deliveries return 502. Telegram cooldown returns 429. A completed slot skips collection on repeated invocation.
