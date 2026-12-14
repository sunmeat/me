import {useEffect, useState} from "react";
import {showSeasonalSnow, SNOW_END, createWinterFlakes} from "../seasonal-snow.js";

const flakes = createWinterFlakes();
const allowed = import.meta.env.VITE_WINTER_DECOR !== "off";

// A single application-wide effect; no canvas, frame callbacks or scroll listeners.
export default function SeasonalSnow() {
    const [enabled, setEnabled] = useState(() => allowed && showSeasonalSnow());
    useEffect(() => {
        if (!allowed) return;
        const root = document.documentElement;
        let timer;
        const sync = () => {
            clearTimeout(timer);
            const now = Date.now();
            const active = showSeasonalSnow(now);
            setEnabled(active);
            root.toggleAttribute("data-winter", active);
            root.toggleAttribute("data-winter-paused", active && document.hidden);
            if (active && !document.hidden) {
                timer = setTimeout(sync, Math.min(60000, Math.max(1, SNOW_END - now)));
            }
        };
        sync();
        document.addEventListener("visibilitychange", sync);
        window.addEventListener("pageshow", sync);
        return () => {
            clearTimeout(timer);
            document.removeEventListener("visibilitychange", sync);
            window.removeEventListener("pageshow", sync);
            root.removeAttribute("data-winter");
            root.removeAttribute("data-winter-paused");
        };
    }, []);
    if (!enabled) return null;
    return <div className="winter-snow" aria-hidden="true">
        {flakes.map((flake, i) => <span className="winter-flake" key={i} style={{
            "--snow-x": flake.x + "%", "--snow-size": flake.size + "px",
            "--snow-duration": flake.duration + "s", "--snow-delay": flake.delay + "s",
            "--snow-drift": flake.drift + "px", "--snow-alpha": flake.alpha
        }}>
            {flake.crystal ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" focusable="false"><path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 5l3 3 3-3M9 19l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4"/></svg> : <i/>}
        </span>)}
    </div>;
}
