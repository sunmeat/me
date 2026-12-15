# Alex News 2.0

The site reads cached topic feeds and uses the free aggregator independently on misses, stale data or refresh. Only the Telegram job fills the publication queue. It uses the v1 queue, receipt and slot protocol, with editorial decisions between selection and reservation. Public English cards can read the short-lived published copy after a successful send. Browsing never starts inference.

- server/news/editor/engine.js prepares up to five eligible previews, leases hash-keyed cache entries, validates each output individually and ranks the survivors. Server-side prompt, schema, model, full profile, URL and content determine reuse.
- policy.js enforces categories, evidence checks, immutable source attribution and Telegram HTML limits.
- budget.js uses Firestore update-time preconditions for limits and usage. The advisor and news share server/deploy.js. The advisor is separately metered.
- desk.js stores author revisions outside automatic feeds. archive.js and synthesis.js keep permanent digest snapshots. retention.js operates on an explicit list of temporary records.
- /admin/ai-news uses Firebase Google Sign-In. POST /api/ai-news requires a signed Firebase ID token from the configured project and the verified Google email ALEX_NEWS_ADMIN_EMAIL. GET returns only public Firebase web configuration. Enable Google and authorize sunmeat.dev in Firebase Authentication. Deny direct client reads and writes to newsCacheV2 in Firestore rules. Telegram publication secrets remain independent.

Run npm ci, npm test, npm run lint, npm run typecheck and npm run build with Node 24. The typecheck targets news modules and the dashboard. Run node scripts/news-covers.mjs with Inkscape installed to regenerate artwork. Repository docs include AI_NEWS_OPERATIONS, AI_NEWS_RETENTION, AI_NEWS_BUDGET and AI_NEWS_AUTHOR_GUIDE.

The editor is pinned to the separate sunmeat-news Firebase project. Its public SDK configuration is resolved from that project's Hosting endpoint or via a read-only Management API request using the existing news service identity. If neither is available, set ALEX_NEWS_FIREBASE_CONFIG to the web SDK config JSON from Project settings → Your apps. Never set this to cppserver-8ce2e or change the portfolio VITE_FIREBASE_* variables. The login project, authDomain, and verified token issuer/audience must match.
