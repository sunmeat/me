import { update } from "./store.js";

const dayMs = 86400000;
const reserve = limit => Math.floor(limit * 0.82);

export function windows(now) {
    const date = new Date(now);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const monthEnd = Date.UTC(year, month + 1, 1);
    return {
        day: date.toISOString().slice(0, 10), month: date.toISOString().slice(0, 7),
        minute: Math.floor(now / 60000), hour: Math.floor(now / 3600000),
        dayEnd: (Math.floor(now / dayMs) + 1) * dayMs,
        monthEnd, daysLeft: Math.ceil((monthEnd - now) / dayMs),
    };
}

export function reserveOperation(previous, provider, now) {
    const period = windows(now);
    const value = previous || {};
    if (value.blocked || (value.retryAt || 0) > now) return null;
    const daily = value.day === period.day ? value.creditsToday : 0;
    const monthly = value.month === period.month ? value.creditsThisMonth : 0;
    const minute = value.minute === period.minute ? value.requestsThisMinute : 0;
    const hour = value.hour === period.hour ? value.requestsThisHour : 0;
    const dailyBaseline = value.day === period.day ? value.monthStartOfDay : monthly;
    const lifetime = value.credits || 0;
    const cost = provider.cost;
    if (provider.rpm && minute >= Math.max(1, reserve(provider.rpm))) return null;
    if (provider.hourly && hour >= reserve(provider.hourly)) return null;
    if (provider.daily && daily + cost > reserve(provider.daily)) return null;
    if (provider.monthly) {
        const headroom = reserve(provider.monthly) - dailyBaseline;
        const paced = Math.min(headroom, Math.max(cost, Math.floor(headroom / period.daysLeft)));
        if (monthly + cost > reserve(provider.monthly) || daily + cost > paced) return null;
    }
    if (provider.lifetime && lifetime + cost > reserve(provider.lifetime)) return null;
    return {
        ...value, day: period.day, month: period.month, minute: period.minute, hour: period.hour,
        creditsToday: daily + cost, creditsThisMonth: monthly + cost, credits: lifetime + cost, monthStartOfDay: dailyBaseline,
        requestsThisMinute: minute + 1, requestsThisHour: hour + 1, requests: (value.requests || 0) + 1,
    };
}

function retryHeader(headers, now) {
    const retry = headers?.get("retry-after");
    const reset = headers?.get("x-ratelimit-reset") || headers?.get("ratelimit-reset");
    const retryAt = retry && (/^\d+$/.test(retry) ? now + Number(retry) * 1000 : Date.parse(retry));
    const raw = Number(reset);
    const resetAt = raw > 1e12 ? raw : raw > 1e9 ? raw * 1000 : reset && raw > 0 ? now + raw * 1000 : 0;
    return Math.max(0, retryAt || 0, resetAt || 0);
}

export function afterRequest(previous, { error, duration=undefined, now, exhausted=undefined }) {
    const value = previous || {};
    if (!error) return {
        ...value, lastSuccess: now, failures: 0,
        averageMs: Math.round(value.averageMs ? value.averageMs * 0.75 + duration * 0.25 : duration),
        retryAt: exhausted ? Math.max(now + 60000, retryHeader(exhausted, now)) : 0,
    };
    const failures = (value.failures || 0) + 1;
    const errors = (value.errors || 0) + 1;
    const { status, reason, headers } = error;
    const period = windows(now);
    if (status === 401 || status === 402 || (status === 403 && !reason && !retryHeader(headers, now)) || reason === "balance") {
        return { ...value, failures, errors, blocked: true, retryAt: 0 };
    }
    let retryAt = now + Math.min(300000, 2000 * 2 ** Math.min(failures, 8));
    if (reason === "day") retryAt = period.dayEnd;
    else if (reason === "month") retryAt = period.monthEnd;
    else if (status === 429 || status === 403) retryAt = now + 60000;
    return { ...value, failures, errors, retryAt: Math.max(retryAt, retryHeader(headers, now)) };
}

export const providerStateKey = provider => `provider:${provider.id}:${provider.scope || "global"}`;

export function reserveProvider(store, provider, now) {
    if (provider.env && (!store.shared || !provider.production || !provider.cost ||
        !provider.confirmedFree || !(provider.daily || provider.monthly || provider.lifetime))) return null;
    return update(store, providerStateKey(provider), state => reserveOperation(state, provider, now));
}
