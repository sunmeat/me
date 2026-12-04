import {packages} from "../src/dotnet-copy.js";

const ids = new Set(packages.map(([name]) => "sunmeat." + name.toLowerCase()));
const endpoints = ["https://azuresearch-usnc.nuget.org/query", "https://azuresearch-ussc.nuget.org/query"];

export function extractDownloads(data) {
    const downloads = {};
    for (const item of Array.isArray(data?.data) ? data.data : []) {
        const id = typeof item?.id === "string" ? item.id.toLowerCase() : "";
        if (!ids.has(id)) continue;
        if (Number.isSafeInteger(item.totalDownloads) && item.totalDownloads >= 0) {
            downloads[id] = item.totalDownloads;
        } else if (Array.isArray(item.versions) && item.versions.length && item.versions.every(v => Number.isSafeInteger(v?.downloads) && v.downloads >= 0)) {
            const total = item.versions.reduce((sum, v) => sum + v.downloads, 0);
            if (Number.isSafeInteger(total)) downloads[id] = total;
        }
    }
    return downloads;
}

export async function loadDownloads(fetcher = fetch) {
    const totals = {};
    for (const endpoint of endpoints) {
        try {
            const url = new URL(endpoint);
            url.search = new URLSearchParams({q:"Sunmeat",take:"100",prerelease:"true",semVerLevel:"2.0.0"}).toString();
            const response = await fetcher(url, {signal:AbortSignal.timeout(3500),headers:{Accept:"application/json"}});
            if (!response.ok) continue;
            const downloads = extractDownloads(await response.json());
            // A healthy search replica can still omit newly indexed packages.
            for (const [id, count] of Object.entries(downloads)) {
                if (!Object.hasOwn(totals, id)) totals[id] = count;
            }
            if (Object.keys(totals).length === ids.size) return totals;
        } catch { /* Try NuGet's secondary search endpoint. */ }
    }
    if (Object.keys(totals).length) return totals;
    throw new Error("NuGet download totals unavailable");
}

export default async function handler(req, res) {
    if (req.method !== "GET") {
        res.setHeader("Allow","GET");
        return res.status(405).json({error:"Method not allowed"});
    }
    try {
        const downloads = await loadDownloads();
        res.setHeader("Cache-Control","public, s-maxage=60, stale-while-revalidate=60");
        return res.status(200).json({downloads});
    } catch {
        res.setHeader("Cache-Control","no-store");
        return res.status(502).json({error:"NuGet unavailable"});
    }
}
