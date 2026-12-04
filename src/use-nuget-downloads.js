import {useEffect, useState} from "react";

// Fetch once when the page opens; never poll while it stays open.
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
        return () => controller.abort();
    }, []);
    return downloads;
}
