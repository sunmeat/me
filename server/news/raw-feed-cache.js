import { randomUUID } from "node:crypto";
import { update } from "./store.js";

const ttl = 15 * 60000;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function loadProvider(provider, store, topic, context, now) {
    if (!provider.feedUrl) return provider.load(topic, context);
    const key = `raw-feed:${provider.feedUrl}`;
    const cached = (await store.read(key)).value;
    if (cached?.expiresAt > now()) return cached.items;
    const owner = randomUUID();
    const lease = await update(store, key, value => {
        if (value?.expiresAt > now() || value?.until > now()) return null;
        return { ...value, owner, until: now() + 3500 };
    });
    if (!lease) {
        if (cached?.items?.length) return cached.items;
        for (let i = 0; i < 4 && !context.signal.aborted; i++) {
            await wait(170 + i * 120);
            const { value } = await store.read(key);
            if (value?.items && value.expiresAt > now()) return value.items;
        }
        return [];
    }
    try {
        const items = await provider.load(topic, context);
        if (!items.length && cached?.items?.length) return cached.items;
        await update(store, key, value => value?.owner === owner ? { items,
            expiresAt: now() + (items.length ? ttl : 120000) } : null);
        return items;
    } finally {
        await update(store, key, value => value?.owner === owner
            ? { ...value, owner: null, until: 0 } : null).catch(() => null);
    }
}
