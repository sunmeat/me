# Production baseline and recovery

Before v2, sunmeat.dev ran Vite on Vercel Node 24.x, production dpl_FiBfctXHQhnmh8Nz8wYaFaQm8B9C, master c74fd7f8c49dcc5147dc88bba3eea3a2f4576660. GitHub backup/ai-news-v1 and ai-news-v1.0 both resolve to this commit. The original vercel.json sets a 60 second publisher timeout. An external bearer-authenticated POST drives /api/telegram/publish. GitHub Actions is manual only.

Production variable names confirmed include DEPLOY_API_KEY, NEWS_FIRESTORE_SERVICE_ACCOUNT, NEWS_FIRESTORE_SPARK, NEWS_ZERO_COST_MODE, TELEGRAM_ENABLED, TELEGRAM_DRY_RUN, TELEGRAM_LIVE_APPROVED, TELEGRAM_PUBLISH_SECRET, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_ALLOW_CREDIT_APIS, TELEGRAM_LANGUAGE, TELEGRAM_MAX_POSTS_PER_DAY, TELEGRAM_MAX_POSTS_PER_RUN, TELEGRAM_MIN_POST_INTERVAL_MINUTES and TELEGRAM_MAX_NEWS_AGE_HOURS. Preserve original values in Vercel.

For code recovery pause the external caller, wait 90 seconds, reconcile uncertain sends against channel IDs, then restore the baseline deployment in Vercel or deploy the tag with its production settings. Check the public news endpoint, queue and last slot before resuming the single caller. Never overwrite current Telegram receipts with stale backups. Git cannot restore deleted Firestore data. Recover a provider snapshot to an isolated database and reconcile by hash and message ID first.
