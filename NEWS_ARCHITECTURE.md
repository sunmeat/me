# Developer News Feed

See [AI News](AI_NEWS_EDITOR.md) for editorial processing and [retention](AI_NEWS_RETENTION.md) for the 14-day limit.

The feed starts on OpenAI. Its 64 topics across eight groups share one allowlist with the server. The UI sends one topic and one supported news locale (en-US, fr-FR, or ja-JP). Other site languages retain their interface localization and use the English feed. Foreground topic selection starts immediately and reuses an existing same-topic request. Leaving a topic releases its request subscription. Arrows, index buttons, keyboard navigation, swipe, and viewport changes work on the loaded list of up to 15 desktop and 7 mobile cards.

## Request flow

The site and SanyaGPT share Firestore topic records. The browser reads the cached feed through api/news.js. A locale without material falls back to English. The server coalesces concurrent reads for 30 seconds. Refreshing a page spends no news API credits. Metadata requests accept a cached article identifier and enforce host restrictions.

The only scheduled producer is described in [the publication cycle](TELEGRAM_ARCHITECTURE.md). The original per-topic aggregator remains available for standalone callers and tests.

## Production sources

The [base catalog](server/news/feed-catalog.js) includes [130 additional feeds](server/news/reviewed-feeds.js) discovered through publisher RSS and Atom links. On 2026-12-12 the combined 188 URLs on 178 hosts produced at least one dated, linked entry each. Chrome Developers, React, Vue and VentureBeat had no entry within 30 days in that sample. Counts describe feeds, and several feeds can belong to the same publisher. Technical checks and sample reviews do not establish republication rights. Only approved hosts are eligible for page enrichment.

Each cycle selects 32, 48, 64 or 80 feeds according to available reserve and idle time. A quarter of the budget goes to the oldest checks. The remainder favors core feeds and recent yield. The collector uses 12 RSS workers and three Google News workers. A rate-limited Google endpoint backs off while up to eight more publisher feeds enter the rotation. Source failures receive bounded exponential cooldowns. Conditional requests reuse ETag and Last-Modified after topic persistence. Partial sweeps retain completed items. A cache holds up to 24 items per topic.

The article parser prefers original publication dates and rejects missing dates. A short description can use publisher-supplied encoded text or approved page metadata. GitHub repositories, releases, changelogs, community submissions, promotional content and mechanical updates are excluded. The GitHub Blog remains eligible for editorial articles. Site topics still include ordinary developer coverage. Telegram requires an AI connection.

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
