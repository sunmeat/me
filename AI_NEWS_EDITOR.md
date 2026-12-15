# AI News 2.0

The site reads cached topic feeds. Only the existing Telegram job collects feeds. It uses the v1 queue, receipt and slot protocol, with editorial decisions between selection and reservation. Public English cards can read the short-lived published copy after a successful send. Browsing never starts inference.

- server/news/editor/engine.js prepares up to five eligible previews, leases hash-keyed cache entries, validates each output individually and ranks the survivors. Server-side prompt, schema, model, full profile, URL and content determine reuse.
- policy.js enforces categories, evidence checks, immutable source attribution and Telegram HTML limits.
- budget.js uses Firestore update-time preconditions for limits and usage. The advisor and news share server/deploy.js. The advisor is separately metered.
- desk.js stores author revisions outside automatic feeds. archive.js and synthesis.js keep permanent digest snapshots. retention.js operates on an explicit list of temporary records.
- api/ai-news.js is a private POST API. The static shell at /admin/ai-news serves no private information before authentication. The browser keeps the key in memory. Use a unique random token of at least 32 bytes. Store only its SHA-256 hex digest as AI_NEWS_ADMIN_SHA256 in production, or provide a server-only AI_NEWS_ADMIN_TOKEN. Rotate by replacing the environment setting and redeploying. Deny direct client reads and writes to newsCacheV2 in Firestore rules. Verify that policy before enabling private drafts.

Run npm ci, npm test, npm run lint, npm run typecheck and npm run build with Node 24. The typecheck targets news modules and the dashboard. Run node scripts/news-covers.mjs with Inkscape installed to regenerate artwork. Repository docs include AI_NEWS_OPERATIONS, AI_NEWS_RETENTION, AI_NEWS_BUDGET and AI_NEWS_AUTHOR_GUIDE.
