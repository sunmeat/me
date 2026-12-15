# Classic operation

Open /admin/ai-news, sign in and select classic in Settings. Save. Emergency stop also prevents subsequent paid attempts while retaining the current mode. Pause suspends publication. A request already in flight can still complete. Existing queue leases, immutable receipts and slot counters persist. Approved author work still runs in Classic. No redeploy is needed for authenticated mode changes.

Auto and AI require a verified model, server key, active editor, available budget and working provider. Auto resumes when limits reset or cooldown expires unless stopped manually. Failures default to the local formatter. Manual author editing and the original feed collector remain available. Use AI_NEWS_EDITOR_ENABLED=false for a deployment-wide kill switch. See AI_NEWS_OPERATIONS.md for full rollback.
