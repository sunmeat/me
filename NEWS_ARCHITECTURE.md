# Developer News Feed

The feed starts on OpenAI. Its 64 topics across eight groups share one allowlist with the server. The UI sends one topic and one supported news locale (en-US, fr-FR, or ja-JP). Other site languages retain their interface localization and use the English feed. Foreground topic selection starts immediately and reuses an existing same-topic request. Leaving a topic releases its request subscription. Arrows, index buttons, keyboard navigation, swipe, and viewport changes work on the loaded list of up to 15 desktop and 7 mobile cards.

## Request flow

1. The browser checks its memory and IndexedDB. Previously saved articles can display for up to seven days. The endpoint accepts only known topics, locales, and cached article identifiers.
2. Vercel CDN caches successful public feed responses by URL. The function uses an optional shared Firestore cache and a bounded process-local fallback. The first response can return stale items immediately. The active client then sends one controlled refresh, and a failed refresh retains the previous items. Empty successful results expire after four minutes. Successful lists expire after 45 minutes for OpenAI, Anthropic and Google AI, after 90 minutes for other AI topics, and after four hours for Mobile, Frontend, Backend and Cloud.
3. Process-local singleflight shares a lookup for a topic and locale. With Firestore enabled, a compare-and-set lease shares refresh work across instances. An update-time precondition fences expired lease owners. Each process also limits requests by IP, and refresh admission is capped at 41/minute across workers sharing the same store.
4. Providers run sequentially with topic-specific ordering. Stop at 12 eligible articles, five providers, two metered calls, cancellation or the 8.5-second upstream budget. Per-source timeouts are adjusted by observed response times. Normalization discards invalid and old items. Canonical URLs, title similarity, publication dates and source identity are used for deduplication. Original announcements rank first when available.
5. Cards render with the available publisher announcement or feed excerpt, image and article link. A themed fallback covers missing or broken images. Enrichment is optional for the initial visible card only. It uses an article ID already in the selected cache, after the feed has rendered. Cache entries are addressed by canonical URL and successful metadata is retained for 24 hours. Google RSS uses a direct publisher link when the feed exposes one and otherwise retains the Google link.

## Smart search and idle prefetch

The server has a definition for each of 64 stable topics. Each definition lists primary and alternate titles, abbreviations, recommended official feeds, relevant repositories, negative phrases and contextual terms for ambiguous matches. Google uses a compact OR query and at most one expanded query. APIs with simpler syntax receive a single topical phrase. The freshness buckets cover 24 hours, seven days, 30 days and a final 90-day window. The shared editorial policy discards version-only items, repeated headlines, low-information excerpts and navigation fragments before counting or caching results. The same policy applies when reading older feed entries or reusing an item in Telegram. Existing Firestore storage keys and non-feed records are preserved.

The first page request is OpenAI. Idle and pointer-intent prefetch uses memory and IndexedDB before the server, with one background request at a time and four prefetched topics per page session. It pauses on hidden tabs, slow connections and Data Saver. Foreground selection reuses an in-flight request. The server uses a separate prefetch admission budget within the common refresh limit and omits credited providers for speculative work. Empty prefetch responses leave existing cache untouched. Official RSS bodies are cached by feed URL, allowing Android, Kotlin, Jetpack and other related topics to reuse the same body while applying their own filters.

## Production sources

| Source | Behavior |
| --- | --- |
| Official feeds | The verified catalog in server/news/feed-catalog.js covers 33 feeds. New sources include Google DeepMind, Meta Engineering, Kotlin, Apple Developer, React Native, Chrome Developers, TypeScript, Vue, Python Insider, Django, Node.js, Spring, PostgreSQL, Supabase, Vercel, Cloudflare, Kubernetes, GitHub Changelog, NASA and official project release feeds. English official articles serve as a fallback when the selected locale has too few eligible articles. |
| Google News RSS | Keyless search for all three news locales and all supported topics. Its HTML link lists are excluded as excerpts. A result still needs substantive approved metadata before publication. A public request ceiling is undocumented. |
| DEV Community | [Forem API v1](https://developers.forem.com/api/v1) tagged engineering article lists, English topics only. This integration reads the public summary. |
| Hacker News | [Hacker News Search API](https://hn.algolia.com/api) for English topic search. The [official item API](https://github.com/HackerNews/API) exposes stories by ID and contains no topic-search endpoint. |
| GitHub Releases | [Public release lists](https://docs.github.com/en/rest/releases/releases#list-releases) from a topic-specific repository. GitHub publishes an [unauthenticated hourly cap of 60](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api). The aggregator also caps releases to one list call per minute in its quota store and uses 49 of the published 60 calls per hour. |

The first request is sufficient when it yields enough usable articles. Keyless traffic receives timeouts, bounded responses, cooldowns and shared admission when configured.

## Zero-cost policy and keyed adapters

All eleven keyed adapters are implemented and disabled in the production registry. A key's presence doesn't enable a provider. NEWS_ZERO_COST_MODE defaults to true. Setting it to false does not authorize unconfirmed or billable operations. This deployment cannot independently verify each project's provider plan, production rights, overage controls, existing credits or reset dates. Numbers below are published plan figures. They do not establish the terms or balance of the existing account.

| Provider | Published free allowance, operation and rate | Reason to leave disabled |
| --- | --- | --- |
| [GNews](https://gnews.io/pricing) | 100 searches/day, 1 call/search, RPM unconfirmed. [Search](https://docs.gnews.io/endpoints/search-endpoint) | Free terms are non-commercial and this is a public portfolio. |
| [NewsData.io](https://newsdata.io/pricing) | 200 credits/day, latest search 1 credit, RPM unconfirmed. [API](https://newsdata.io/documentation) | Free tier is described as testing and personal projects. Public redistribution rights are unconfirmed. |
| [Currents](https://currentsapi.services/en/pricing) | 250 calls/day, 1 call/search, daily reset at 00:00 UTC, RPM unconfirmed. [API](https://currentsapi.services/en/docs/search) | Public redistribution rights and plan for the existing production key are unconfirmed. |
| [World News API](https://worldnewsapi.com/pricing) | 50 points/day at 00:00 UTC, up to 1.15 points for 15 results, 1 request/sec. [Search](https://worldnewsapi.com/docs/search-news/) | Free is positioned for testing and evaluation. Production plans can charge overages. |
| [The News API](https://www.thenewsapi.com/pricing) | 25 requests/day, 1 call/search, up to 3 articles per request, RPM unconfirmed. [API](https://www.thenewsapi.com/documentation) | Public reuse rights and account-level billing safeguards are unconfirmed. |
| [mediastack](https://mediastack.com/product) | 100 calls/month, 1 call/search, RPM unconfirmed. [API](https://mediastack.com/documentation) | Free terms are non-commercial. |
| [Tavily](https://docs.tavily.com/documentation/api-credits) | 1,000 credits/month, basic search 1 credit, 100 RPM on Researcher. [Rates](https://docs.tavily.com/documentation/rate-limits) | PAYGO exists. Existing account, reset and public-display rights were not verified. |
| [Exa](https://exa.ai/pricing) | Starter advertises $10/month in credit plus a separate introductory bonus, 10 search QPS. [API](https://docs.exa.ai/reference/search) | Effective price of the configured search, billable add-ons and production rights were not verified. |
| [Serper](https://serper.dev/) | 2,500 introductory queries, 1 query per news request, no confirmed recurring renewal or starter RPM. | Existing introductory balance and redistribution rights are not confirmed. |
| [Jina Reader](https://jina.ai/reader/) | Keyed free rate 500 RPM. Output-token metering varies with the page. | Initial token balance and a hard upper bound on the cost of a request are unconfirmed. |
| [Firecrawl](https://www.firecrawl.dev/pricing) | Pricing advertises 1,000 credits/month, basic scrape 1 credit, published free scrape limit 10 RPM. [Rates](https://docs.firecrawl.dev/rate-limits) | Account plan, renewal terms, overage controls and publisher permissions are unconfirmed. |

The quota manager reserves the worst-case operation cost before calling a provider. Atomic compare-and-set updates persist quota use and count attempts even after timeouts. The manager reserves 18% headroom, paces monthly credits across the remaining days and keeps lifetime usage separate. A future reviewed provider must have a confirmed free cap, operation cost, supported UTC reset boundaries, production rights, hard overage protection and a dedicated key with a known starting balance. Review these conditions and verify shared storage before enabling a provider in the registry. Automated tests use mock responses and no real keys.

HTTP 429 honors Retry-After or supported reset headers and enters cooldown. Known daily/monthly quota errors use the applicable window. HTTP 401, 402, unexplained 403 and exhausted nonrenewing balances stop calls until an operator checks the account and resets its circuit state. Timeouts, transport and malformed responses use bounded backoff. Runtime logs record aggregate provider counts, reserved credits, latency, errors, last success, breaker state, found items, duplicates, fallbacks and cache hits. Logs omit request URLs, keys, authorization headers and raw upstream errors. No public monitoring endpoint exists.

## Shared storage and content reuse

The existing Firebase frontend config is public client configuration. To use its Firestore project, confirm Spark billing and available daily Firestore limits first. Set NEWS_FIRESTORE_SPARK=true and provide a server-only NEWS_FIRESTORE_SERVICE_ACCOUNT JSON for an identity with the minimum Firestore permissions required for the newsCacheV2 documents. Client rules should deny browser access to that collection. Spark has a hard free tier and can refuse operations after quota exhaustion. The app recovers with CDN and local caches and keeps metered calls closed when shared accounting cannot be confirmed. Keep the collection across Vercel deployments to retain state. [Firestore quotas](https://firebase.google.com/docs/firestore/quotas)

Set NEWS_REUSE_APPROVED_HOSTS only for publisher hostnames whose terms permit displaying fetched text and images. It is empty by default. Enrichment limits size, time and redirects, uses HTTPS, revalidates the exact host at every hop and pins a public IPv4 address before opening the connection. The default content is limited to publisher-provided preview metadata. Paywalled or no-snippet pages never produce enrichment. Jina and Firecrawl are outside the feed chain and disabled in production. Cards link to complete articles at the publisher.

## Verification

Run npm run test, npm run lint, and npm run build. For mock browser verification after the build, run node tests/news-browser.mjs with Chromium installed or set CHROMIUM_BIN. Use a single topic for live checks and confirm the Vercel deployment commit before interpreting results.
