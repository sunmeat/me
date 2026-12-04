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
                if (!Object.hasOwn(totals, id) || (totals[id] === 0 && count > 0)) totals[id] = count;
            }
            if (Object.keys(totals).length === ids.size && Object.values(totals).every(count => count > 0)) return totals;
        } catch { /* Try NuGet's secondary search endpoint. */ }
    }
    if (Object.keys(totals).length) return totals;
    throw new Error("NuGet download totals unavailable");
}

// The Gallery renders exact integers for small totals and abbreviated counts
// for larger totals. Never turn an abbreviation (e.g. 1.2K) into an exact count.
export function extractGalleryTotal(html) {
    const match = html.match(/<span\s+class="download-info-header"[^>]*>\s*Total\s*<\/span>\s*<span\s+class="download-info-content"[^>]*>\s*([\d,\s]+)\s*<\/span>/i);
    if (!match) return undefined;
    const raw = match[1].trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)) return undefined;
    const count = Number(raw.replaceAll(",", ""));
    return Number.isSafeInteger(count) && count >= 0 ? count : undefined;
}

export async function loadVerifiedDownloads(fetcher = fetch) {
    const searchPromise = loadDownloads(fetcher).catch(() => ({}));
    const galleryPromise = Promise.all([...ids].map(async id => {
        try {
            const response = await fetcher(new URL("https://www.nuget.org/packages/" + id), {
                signal: AbortSignal.timeout(5000),
                headers: {Accept: "text/html", "Cache-Control": "no-cache"}
            });
            if (response.ok) {
                const count = extractGalleryTotal(await response.text());
                if (count !== undefined) return [id, count];
            }
        } catch { /* Retain the official search total if the Gallery is unavailable. */ }
        return null;
    }));
    const [search, galleryResults] = await Promise.all([searchPromise, galleryPromise]);
    const gallery = Object.fromEntries(galleryResults.filter(Boolean));
    const downloads = {...search, ...gallery};
    if (!Object.keys(downloads).length) throw new Error("NuGet download totals unavailable");
    const sources = Object.fromEntries(Object.keys(downloads).map(id => [id, Object.hasOwn(gallery, id) ? "gallery" : "search"]));
    return {downloads, sources, checkedAt: new Date().toISOString()};
}

export default async function handler(req, res) {
    if (req.method !== "GET") {
        res.setHeader("Allow","GET");
        return res.status(405).json({error:"Method not allowed"});
    }
    try {
        const result = await loadVerifiedDownloads();
        // Shared CDN cache is populated on demand, never by a scheduled job.
        res.setHeader("Cache-Control","public, max-age=0, must-revalidate");
        res.setHeader("Vercel-CDN-Cache-Control","public, s-maxage=300");
        return res.status(200).json(result);
    } catch {
        res.setHeader("Cache-Control","no-store");
        return res.status(502).json({error:"NuGet unavailable"});
    }
}
