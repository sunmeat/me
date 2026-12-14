const bulbs=Array.from({length:48},(_,i)=>i);
export default function WinterGarland({bottom=false}){
    return <div className={"winter-garland"+(bottom?" winter-garland--bottom":"")} aria-hidden="true">
        {bulbs.map(i=><span key={i} className="winter-garland-bulb" style={{"--bulb-phase":i%4,"--bulb-delay":(-i*.31-(bottom?1.5:0))+"s","--bulb-color":`var(--winter-light-${["a","b","c","d"][i%4]})`}}><i/></span>)}
    </div>;
}
