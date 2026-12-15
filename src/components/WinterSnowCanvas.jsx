import {createWinterFlakes, WINTER_FLAKES_MOBILE} from "../seasonal-snow.js";

// Static particle data: no scroll listeners, canvas paints, layout reads or JS frame loop.
// Transform/opacity-only CSS animations can run on the browser compositor.
const flakes = createWinterFlakes();
const styles = `
.winter-snow-composited {
    --snow-travel: calc(100vh + 40px);
    isolation: isolate;
    direction: ltr;
}
@supports (height: 100lvh) {
    .winter-snow-composited { --snow-travel: calc(100lvh + 40px); }
}
.winter-air-flake {
    position: absolute;
    display: block;
    top: -20px;
    left: var(--flake-x);
    width: var(--flake-size);
    height: var(--flake-size);
    opacity: 0;
    color: inherit;
    pointer-events: none;
    animation: winter-air-fall var(--flake-duration) var(--flake-delay) linear infinite;
}
.winter-air-flake--far {
    border-radius: 46% 54% 58% 42%;
    background: radial-gradient(ellipse at 38% 32%, #fff 5%, currentColor 56%, transparent 80%);
}
.winter-air-flake--middle {
    border-radius: 53% 47% 40% 60%;
    background: radial-gradient(ellipse at 36% 34%, #fff 0%, currentColor 44%, transparent 78%);
}
.winter-air-flake--near {
    background: radial-gradient(ellipse at 50% 50%, #fff5 0%, transparent 70%);
}
.winter-air-flake svg { display:block; width:100%; height:100%; }
.winter-air-flake--soft {
    border-radius: 50%;
    background: radial-gradient(ellipse at 45% 40%, #fff 0%, currentColor 25%, transparent 72%);
}
@keyframes winter-air-fall {
    0% { transform: translate3d(0,0,0) rotate(0deg); opacity: 0; }
    8% { opacity: var(--flake-alpha); }
    24% { transform: translate3d(var(--flake-drift-a),calc(var(--snow-travel) * .24),0) rotate(var(--flake-turn-a)); }
    49% { transform: translate3d(var(--flake-drift-b),calc(var(--snow-travel) * .49),0) rotate(var(--flake-turn-b)); opacity: var(--flake-alpha); }
    74% { transform: translate3d(var(--flake-drift-c),calc(var(--snow-travel) * .74),0) rotate(var(--flake-turn-c)); }
    92% { opacity: var(--flake-alpha); }
    100% { transform: translate3d(var(--flake-drift-end),var(--snow-travel),0) rotate(var(--flake-turn-end)); opacity: 0; }
}
html[data-winter-paused] .winter-air-flake { animation-play-state: paused; }
@media (max-width: 760px) {
    .winter-air-flake:nth-child(n+${WINTER_FLAKES_MOBILE + 1}) { display: none; }
}
@media (prefers-reduced-motion: reduce) {
    .winter-snow-composited { display: none !important; }
    .winter-air-flake { animation: none; }
}
`;

function Crystal() {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M8.8 4.8 12 8l3.2-3.2M8.8 19.2 12 16l3.2 3.2M3.8 11.2l4.35-1.15-.95-4.4M20.2 12.8l-4.35 1.15.95 4.4M7.2 18.35l.95-4.4-4.35-1.15M16.8 5.65l-.95 4.4 4.35 1.15"/>
    </svg>;
}

const particleStyles = flakes.map((f,i) => {
    const side = i % 2 ? 1 : -1;
    const drift = f.drift * 1.55 + side * (f.depth === 2 ? 28 : 12);
    const sway = side * (12 + (i % 7) * 4 + f.depth * 5);
    const turn = side * (65 + (i % 9) * 19);
    const size = f.depth === 0 ? f.size * .8 : f.size * (f.depth === 2 ? 1.12 : .95);
    return {
        "--flake-x": f.x + "%",
        "--flake-size": size.toFixed(2) + "px",
        "--flake-duration": (f.duration * 1.12).toFixed(2) + "s",
        "--flake-delay": (f.delay * 1.12).toFixed(2) + "s",
        "--flake-alpha": Math.min(.78, f.alpha * (f.depth === 2 ? 1.25 : 1.08)),
        "--flake-drift-a": (drift * .24 + sway) + "px",
        "--flake-drift-b": (drift * .49 - sway * .65) + "px",
        "--flake-drift-c": (drift * .74 + sway * .9) + "px",
        "--flake-drift-end": drift + "px",
        "--flake-turn-a": (turn * .24) + "deg",
        "--flake-turn-b": (turn * .49) + "deg",
        "--flake-turn-c": (turn * .74) + "deg",
        "--flake-turn-end": turn + "deg",
    };
});

export default function WinterSnowCanvas() {
    return <>
        <style>{styles}</style>
        <div className="winter-snow winter-snow-composited" aria-hidden="true">
            {flakes.map((f,i) => {
                const crystal = f.depth === 2 && i % 2 === 0 && i % 12 === 0;
                const kind = f.depth === 0 ? "far" : f.depth === 1 ? "middle" : crystal ? "near" : "soft";
                return <span key={i} className={"winter-air-flake winter-air-flake--" + kind} style={particleStyles[i]}>
                    {crystal && <Crystal/>}
                </span>;
            })}
        </div>
    </>;
}
