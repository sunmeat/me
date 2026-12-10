import {useEffect, useState} from "react";

// Refresh periodically and on return to the page. Never overwrite good counts with a failed response.
export function usePlayDownloads() {
    const [downloads, setDownloads] = useState({});
    useEffect(() => {
        const controller = new AbortController();
        let pending = false;
        const load = async () => {
            if (pending || controller.signal.aborted) return;
            pending = true;
            try {
                const response = await fetch("/api/play-downloads", {signal: controller.signal, cache: "no-cache"});
                if (!response.ok) return;
                const data = await response.json();
                if (data.downloads && !controller.signal.aborted) setDownloads(previous => ({...previous,...data.downloads}));
            } catch { /* Retain the last successful counts. */ }
            finally { pending = false; }
        };
        const onVisible = () => { if (document.visibilityState === "visible") load(); };
        load();
        const timer = setInterval(load, 5 * 60 * 1000);
        document.addEventListener("visibilitychange", onVisible);
        window.addEventListener("online", load);
        return () => {
            controller.abort();
            clearInterval(timer);
            document.removeEventListener("visibilitychange", onVisible);
            window.removeEventListener("online", load);
        };
    }, []);
    return downloads;
}
