import {useEffect, useState} from "react";

// One request per mounted page; the server caches NuGet's published totals.
export function useNugetDownloads() {
    const [downloads, setDownloads] = useState({});
    useEffect(() => {
        const controller = new AbortController();
        const load = async () => {
            try {
                const response = await fetch("/api/nuget-downloads", {signal: controller.signal});
                if (!response.ok) return;
                const data = await response.json();
                if (data.downloads && !controller.signal.aborted) setDownloads(previous => ({...previous, ...data.downloads}));
            } catch { /* Unavailable totals are displayed as a dash, not zero. */ }
        };
        load();
        const timer = setInterval(load, 60 * 1000);
        return () => {controller.abort(); clearInterval(timer);};
    }, []);
    return downloads;
}
