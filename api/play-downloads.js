import {APPS} from "../src/data.js";

// Google Play's undocumented ds:5 install tuple: display band, minimum, total.
// Layout reference: JoMingyu/google-play-scraper, ElementSpecs.Detail.realInstalls.
export function extractPlayDownloads(html) {
    for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
        const script = match[1];
        if (!/AF_initDataCallback\s*\(\s*\{\s*key\s*:\s*['"]ds:5['"]/.test(script)) continue;
        const payload = script.match(/,\s*data\s*:\s*([\s\S]*),\s*sideChannel\s*:\s*\{[\s\S]*\}\s*\}\s*\)\s*;?\s*$/);
        if (!payload) continue;
        try {
            const detail = JSON.parse(payload[1])?.[1]?.[2];
            const [band, min, count] = detail?.[13] ?? [];
            if (typeof detail?.[0]?.[0] === "string" && typeof band === "string" &&
                Number.isSafeInteger(min) && min >= 0 &&
                Number.isSafeInteger(count) && count >= min) return count;
        } catch { /* Unknown store layout; never guess. */ }
    }
    return null;
}

export async function loadPlayDownloads(fetcher = fetch) {
    const entries = await Promise.all(APPS.map(async ({id}) => {
        try {
            const url = new URL("https://play.google.com/store/apps/details");
            url.search = new URLSearchParams({id,hl:"en",gl:"us"}).toString();
            const response = await fetcher(url,{signal:AbortSignal.timeout(6000),headers:{
                Accept:"text/html", "Accept-Language":"en-US,en;q=0.9"
            }});
            if (!response.ok) return [id,null];
            return [id,extractPlayDownloads(await response.text())];
        } catch { return [id,null]; }
    }));
    return Object.fromEntries(entries.filter(([,count])=>count!==null));
}

export default async function handler(req,res) {
    if (req.method !== "GET") {
        res.setHeader("Allow","GET");
        return res.status(405).json({error:"Method not allowed"});
    }
    const downloads = await loadPlayDownloads();
    const complete = Object.keys(downloads).length === APPS.length;
    // Browser must revalidate; Vercel may share a fresh response for five minutes.
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Vercel-CDN-Cache-Control", complete
        ? "public, s-maxage=300, stale-while-revalidate=60"
        : "public, s-maxage=60");
    if (!Object.keys(downloads).length) {
        res.setHeader("Vercel-CDN-Cache-Control","no-store");
        return res.status(502).json({error:"Google Play totals unavailable"});
    }
    return res.status(200).json({downloads});
}
