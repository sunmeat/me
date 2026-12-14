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
        {flakes.map((flake, i) => <span className={"winter-flake winter-flake--depth-"+flake.depth} key={i} style={{
            "--snow-x": flake.x + "%", "--snow-size": flake.size + "px",
            "--snow-duration": flake.duration + "s", "--snow-delay": flake.delay + "s",
            "--snow-drift": flake.drift + "px", "--snow-alpha": flake.alpha
        }}>
            <i/>
        </span>)}
    </div>;
}
