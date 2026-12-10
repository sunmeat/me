import { randomUUID } from "node:crypto";
import { update } from "../news/store.js";

const stateKey = "telegram:v1:queue";
const receiptKey = hash => `telegram:v1:receipt:${hash}`;
const titleKey = hash => `telegram:v1:title:${hash}`;
const week = 7 * 86400000;
const receipt = ({ article: _article, ...fields }) => fields;
const initial = () => ({ cursor: 0, entries: [], dailyCount: 0 });

export function publicationRepository(store) {
    return {
        async state() {
            return (await store.read(stateKey)).value || initial();
        },
        change(owner, now, mutate) {
            return update(store, stateKey, value => value?.owner === owner && value.leaseUntil > now ? mutate(value) : null);
        },
        async acquire(now, day) {
            const owner = randomUUID();
            return update(store, stateKey, current => {
                const value = current || initial();
                if (value.leaseUntil > now || value.lastRunAt + 60000 > now) return null;
                const entries = value.entries.filter(item => item.updatedAt + week > now).map(item => item.status === "reserved"
                    ? { ...item, status: "uncertain", error: "expired_reservation", updatedAt: now } : item);
                return { ...value, entries, owner, leaseUntil: now + 90000, lastRunAt: now, day,
                    dailyCount: day === value.day ? value.dailyCount : 0 };
            });
        },
        release(owner) {
            return update(store, stateKey, value => value?.owner === owner
                ? { ...value, owner: null, leaseUntil: 0 } : null);
        },
        async known(article) {
            return (await store.read(receiptKey(article.hash))).value || (await store.read(titleKey(article.storyHash))).value;
        },
        async protect(record, now) {
            const exact = await update(store, receiptKey(record.hash), old => {
                if (old && (old.status !== "pending" || old.nextAttemptAt > now)) return null;
                return receipt(record);
            });
            if (!exact) return false;
            const headline = await update(store, titleKey(record.storyHash), old => old && old.hash !== record.hash
                ? null : { hash: record.hash, firstReservedAt: old?.firstReservedAt || now });
            return Boolean(headline);
        },
        writeOutcome(record) {
            return update(store, receiptKey(record.hash), old => old?.status === "reserved" && old.attempts === record.attempts
                ? receipt(record) : null);
        },
    };
}
