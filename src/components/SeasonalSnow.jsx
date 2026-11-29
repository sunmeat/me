import {useEffect,useState} from "react";
import {showSeasonalSnow,SNOW_END} from "../seasonal-snow.js";

// Small, deterministic, noninteractive flakes; no canvas or animation JS loop.
const flakes=Array.from({length:18},(_,i)=>({
    x:(i*37+7)%100,
    size: i%4===0?9: i%3===0?6:4,
    duration: 18+(i*7)%16,
    delay: -((i*11)%29),
    drift: (i%2===0?1:-1)*(14+(i*13)%40),
    alpha: .19+(i%5)*.075,
    rotation: (i%2===0?1:-1)*(80+(i*39)%180)
}));
export default function SeasonalSnow(){
    const [enabled,setEnabled]=useState(()=>showSeasonalSnow());
    useEffect(()=>{
        let timer;
        const sync=()=>{
            clearTimeout(timer);
            const now=Date.now(),active=showSeasonalSnow(now);
            setEnabled(active);
            if(active)timer=setTimeout(sync,Math.min(60000,Math.max(1,SNOW_END-now)));
        };
        sync();
        document.addEventListener("visibilitychange",sync);
        window.addEventListener("pageshow",sync);
        return()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",sync);window.removeEventListener("pageshow",sync);};
    },[]);
    if(!enabled)return null;
    return <div className="sup-seasonal-snow" aria-hidden="true">{flakes.map((flake,i)=>
        <span className="sup-seasonal-flake" key={i} style={{"--snow-x":flake.x+"%","--snow-size":flake.size+"px","--snow-duration":flake.duration+"s","--snow-delay":flake.delay+"s","--snow-drift":flake.drift+"px","--snow-alpha":flake.alpha,"--snow-turn":flake.rotation+"deg"}}>
            {i%4===0?<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 5l3 3 3-3M9 19l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4"/></svg>:<i/>}
        </span>
    )}</div>;
}
