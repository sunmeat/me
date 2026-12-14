import {useEffect,useId,useRef} from "react";
import {useLanguage} from "../i18n.jsx";
import {SnowmanCostume,MaidenCostume,DeerCostume,SantaCostume,BanderaPortrait} from "./WinterCostumes.jsx";

const bulbs = [[0,31],[12,47],[-16,62],[24,76],[-31,92],[3,96],[35,112],[-43,132],[8,139],[-23,119],[16,118]];
const palette = ["#ffdb92","#ff777d","#86efc1","#8dcfff"];
function Tree({x,y,scale=1,decorated=false,muted=false}) {
    return <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={muted?.56:1}>
        <ellipse cx="0" cy="155" rx="54" ry="8" fill="#53758a" opacity=".23"/>
        <path d="M-6 115H6L9 155H-9Z" fill="#77513e"/>
        {[0,1,2,3,4].map(i=>{
            const w=18+i*10, top=i*24;
            return <g key={i}>
                <path d={`M0 ${top} Q${w*.48} ${top+27} ${w} ${top+53} Q${w*.45} ${top+50} ${w*.2} ${top+58} Q0 ${top+51} ${-w*.25} ${top+58} Q${-w*.65} ${top+48} ${-w} ${top+53} Q${-w*.44} ${top+25} 0 ${top}Z`} fill={["#416e67","#2c655a","#225548","#1e4b43","#183e39"][i]} stroke="#163e36" strokeWidth=".6"/>
                <path d={`M0 ${top+1} Q${w*.45} ${top+24} ${w*.78} ${top+43} Q${w*.36} ${top+45} 0 ${top+33} Q${-w*.35} ${top+46} ${-w*.8} ${top+43} Q${-w*.42} ${top+22} 0 ${top+1}Z`} fill="#eaf7fc" opacity={i===0?.94:.83}/>
                <path d={`M${-w*.64} ${top+46} Q0 ${top+60} ${w*.65} ${top+46}`} fill="none" stroke="#95b7bc" strokeOpacity=".46" strokeWidth="1"/>
            </g>;
        })}
        {decorated && <>
            <path d="M-10 34Q12 45 21 50M-24 65Q0 83 30 75M-36 97Q0 116 43 108M-48 128Q0 151 49 136" fill="none" stroke="#e8bd73" strokeWidth="1.9"/>
            {bulbs.map(([bx,by],i)=><g key={i} className="winter-tree-bulb" style={{"--twinkle":`${-i*.63}s`}}>
                <circle cx={bx} cy={by} r="7" fill={palette[i%4]} opacity=".22"/>
                <circle cx={bx} cy={by} r="3.4" fill={palette[i%4]} stroke="#fff5d9" strokeWidth=".65"/>
                <circle cx={bx-1} cy={by-1} r="1" fill="white"/>
            </g>)}
            <path d="m0 -17 4 10 11 1-8 7 3 11L0 6l-10 6 3-11-8-7 11-1Z" fill="#ffdfa0" stroke="#fffae5" strokeWidth="1.4" className="winter-tree-star"/>
            <g transform="translate(-34 140)"><rect width="25" height="18" rx="2" fill="#9e414b"/><path d="M12 0v18M0 6h25" stroke="#f3cb83" strokeWidth="4"/></g>
            <g transform="translate(14 132)"><rect width="24" height="24" rx="2" fill="#be9356"/><path d="M12 0v24M0 8h24" stroke="#a0374a" strokeWidth="4"/></g>
        </>}
    </g>;
}
function Snowman({x,y,edition}) {
    return <g transform={`translate(${x} ${y})`}>
        <ellipse cy="105" rx="40" ry="7" fill="#53758a" opacity=".25"/>
        <ellipse cy="77" rx="32" ry="31" fill="#dcecf5" stroke="#b0cbdc"/>
        <ellipse cx="-7" cy="68" rx="21" ry="19" fill="#f8fdff" opacity=".9"/>
        <ellipse cy="42" rx="26" ry="25" fill="#eaf6fc" stroke="#b0cbdc"/>
        <ellipse cy="7" rx="22" ry="21" fill="#f6fcff" stroke="#bed8e6"/>
        <path d="M-22 25Q0 36 23 24L24 34Q4 41-23 34Z" fill="#ba454c"/>
        <g className="winter-scarf"><path d="M15 29 25 32 33 56 19 58Z" fill="#9f3945"/><path d="m21 48 10-3" stroke="#f1b4a2" strokeWidth="3"/></g>
        <path d="m-24 47-27-17m8 5-3-11m0 12-10 2" fill="none" stroke="#7b5140" strokeWidth="3" strokeLinecap="round"/><g className="winter-snowman-wave"><path d="M25 47l26-17m-8 5 3-11" fill="none" stroke="#7b5140" strokeWidth="3" strokeLinecap="round"/></g>
        <g className="winter-original-hat"><path d="M-22-9H22V-3H-22Z" fill="#25364c"/><rect x="-16" y="-32" width="32" height="24" rx="3" fill="#283a51"/><path d="M-16-14H16v5h-32" fill="#b84d57"/></g>
        <g className="winter-eyes"><circle cx="-7" cy="4" r="2.5" fill="#293e50"/><circle cx="8" cy="4" r="2.5" fill="#293e50"/></g>
        <path d="m1 8 19 4L1 15Z" fill="#e9944d"/><path d="M-8 16Q0 21 8 16" stroke="#3e5263" fill="none" strokeWidth="1.8"/>
        {[43,57,74].map(c=><circle key={c} cy={c} r="2.9" fill="#43586a"/>)}
        <SnowmanCostume edition={edition}/>
    </g>;
}
function Maiden({x,y,edition}) {
    return <g transform={`translate(${x} ${y})`}>
        <ellipse cy="108" rx="30" ry="6" fill="#58738a" opacity=".23"/>
        <path d="M-14 27Q-28 62-31 101Q0 116 31 101L13 27Z" fill="#4785aa" stroke="#d7efff" strokeWidth="2"/>
        <path d="M0 29V106M-29 99Q0 112 29 99" stroke="#f4fbff" fill="none" strokeWidth="5"/>
        <path d="M-13 35Q-28 42-37 61" fill="none" stroke="#4785aa" strokeWidth="12" strokeLinecap="round"/><path d="M-37 60l-3 4" stroke="#f4fbff" strokeWidth="8" strokeLinecap="round"/><g className="winter-maiden-wave"><path d="M13 35Q29 42 37 61" fill="none" stroke="#4785aa" strokeWidth="12" strokeLinecap="round"/><path d="M37 60l3 4" stroke="#f4fbff" strokeWidth="8" strokeLinecap="round"/></g>
        <g className="winter-braids"><path d="M-15 13Q-22 28-17 43Q-8 50-5 31M15 13Q22 28 17 43Q8 50 5 31" fill="#e0bd83" stroke="#c69d65" strokeWidth="1.4"/></g>
        <ellipse cy="12" rx="15" ry="18" fill="#f2cfb4"/>
        <g className="winter-original-hat"><path d="M-19 4Q-17-18 0-25Q17-18 19 4Q0-1-19 4Z" fill="#75b3d6" stroke="#e9f8ff" strokeWidth="2"/>
        <path d="M-17 2Q0-5 17 2" stroke="#f8fdff" strokeWidth="5" strokeLinecap="round"/></g>
        <g className="winter-eyes winter-eyes--late"><circle cx="-5" cy="12" r="1.5" fill="#385169"/><circle cx="5" cy="12" r="1.5" fill="#385169"/></g>
        <path d="M-4 19Q0 22 4 19" stroke="#bd7778" fill="none" strokeWidth="1.4"/>
        <path d="M-14 29Q0 38 14 29" stroke="#fff" fill="none" strokeWidth="5"/>
        {[51,73,91].map(c=><g key={c} fill="none" stroke="#d1edff" strokeWidth="1.4"><path d={`M-12 ${c-4}l4 4-4 4-4-4Z M12 ${c-4}l4 4-4 4-4-4Z`}/></g>)}
        <MaidenCostume edition={edition}/>
    </g>;
}
function Reindeer({x,y,scale=1,edition}) {
    return <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <g className="winter-deer-leg winter-deer-leg--a"><path d="M-25 13-38 46l5 3 22-30M12 15 23 45h6L24 9" fill="none" stroke="#8e624b" strokeWidth="6" strokeLinecap="round"/></g><g className="winter-deer-leg winter-deer-leg--b"><path d="M-12 18-6 45H0L0 18M20 14l18 25 5-2-14-29" fill="none" stroke="#8e624b" strokeWidth="6" strokeLinecap="round"/></g>
        <g className="winter-deer-tail"><path d="M-31-7q-13-9-17-3l13 12" fill="#b58b6b"/></g>
        <ellipse rx="37" ry="19" fill="#a77555" stroke="#6d4d3c" strokeWidth="1.4"/>
        <ellipse cx="-5" cy="5" rx="24" ry="11" fill="#c28e68"/>
        <DeerCostume edition={edition}/><g className="winter-deer-head"><path d="M15-12Q23-23 26-39L42-35 41-7 26 6Z" fill="#af7f5e"/>
        <ellipse cx="40" cy="-37" rx="18" ry="12" fill="#b88a67"/>
        <ellipse cx="53" cy="-34" rx="8" ry="6" fill="#d8b795"/>
        <path d="m29-45-13-13 16 3 6 9" fill="#a77555" stroke="#795740"/>
        <path d="M35-45 29-63 18-70M29-63 35-76M29-63 18-61M44-46 48-65 60-75M48-65 43-76M48-65 60-62" fill="none" stroke="#725744" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="44" cy="-40" r="2" fill="#243041"/><circle cx="58" cy="-35" r="4" fill="#c95059"/>
        <path d="m24-21 20 7" stroke="#9c3444" strokeWidth="5"/><circle cx="39" cy="-12" r="4" fill="#f4cc80"/><DeerCostume edition={edition} head/></g>
        <path d="M-26-12Q-6 5 17-5" fill="none" stroke="#e1b35e" strokeWidth="2"/>
    </g>;
}
function Santa({x,y,edition}) {
    return <g transform={`translate(${x} ${y})`}>
        <path d="M-49 34Q-15 28 49 35L64 11Q78 6 80 20L68 58Q61 69-50 67Z" fill="#9e3043" stroke="#efc984" strokeWidth="2.5"/>
        <path d="M-55 67H58Q84 68 88 49M-44 61-40 73M51 61l4 12M-62 74H65Q92 73 97 56" fill="none" stroke="#e6c27f" strokeWidth="4" strokeLinecap="round"/>
        <path d="M-31 36Q-44 12-30-14Q-3-27 13 1L22 41Z" fill="#b63f50" stroke="#ed8383" strokeWidth="1.5"/>
        <path d="M-31 21Q-3 32 22 20" stroke="#3a3940" strokeWidth="8"/>
        <rect x="-10" y="22" width="12" height="8" rx="1" fill="#e7c276"/>
        <g className="winter-santa-wave"><path d="M-3-2Q18-5 37 18" fill="none" stroke="#ba4051" strokeWidth="13" strokeLinecap="round"/>
        <path d="m31 14 7 6" stroke="#f1f7fb" strokeWidth="7" strokeLinecap="round"/></g>
        <ellipse cx="-7" cy="-22" rx="18" ry="19" fill="#edc4ab"/>
        <path d="M-24-23Q-30-6-17 8Q-4 17 10 5L15-18Q2-8-7-15Q-16-11-24-23Z" fill="#f4f8fa" stroke="#cbdce7"/>
        <g className="winter-original-hat"><path d="M-27-29Q-30-48-13-51Q2-53 16-33L-27-29Z" fill="#c84651"/>
        <path d="M-27-30Q-5-37 16-30" stroke="#f8fcff" strokeWidth="8" strokeLinecap="round"/>
        <circle cx="-28" cy="-47" r="7" fill="#f9fcff"/></g><circle cx="0" cy="-24" r="2" fill="#34485a"/>
        <path d="M-56 41Q-74 2-54-5Q-33-13-20 40" fill="#a28161" stroke="#715744" strokeWidth="1.5"/>
        <path d="M-61 6q13 6 28-1" fill="none" stroke="#d8b174" strokeWidth="3"/>
        <SantaCostume edition={edition}/>
    </g>;
}
const cardSnow=Array.from({length:18},(_,i)=>({x:(i*103+23)%560,y:(i*47+9)%220,r:i%5===0?2.1:1+(i%3)*.35,duration:5+(i%7),delay:-(i*.73)}));
function CardSnow(){return <g fill="#f4fbff" className="winter-card-snow">{cardSnow.map((p,i)=><g key={i} transform={`translate(${p.x} ${p.y})`}><circle className="winter-card-flake" r={p.r} style={{"--card-fall":p.duration+"s","--card-delay":p.delay+"s"}}/></g>)}</g>}
export default function WinterVillage({language:explicitLanguage}={}){
    const {language}=useLanguage();
    const edition=explicitLanguage||language;
    const villageRef=useRef(null);
    useEffect(()=>{
        const node=villageRef.current;
        if(!node||!window.IntersectionObserver)return;
        const observer=new IntersectionObserver(([entry])=>node.toggleAttribute("data-winter-visible",entry.isIntersecting),{rootMargin:"80px"});
        observer.observe(node);
        return ()=>observer.disconnect();
    },[]);
    const id=useId();
    const sky=id+"sky",snow=id+"snow",halo=id+"halo";
    return <div className="winter-village" data-edition={edition} ref={villageRef} data-winter-visible="" aria-hidden="true">
        <svg viewBox="0 0 560 220" focusable="false" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id={sky} x2="0" y2="1"><stop stopColor="#203e5e" stopOpacity=".08"/><stop offset="1" stopColor="#668da9" stopOpacity=".55"/></linearGradient>
                <linearGradient id={snow} x2="0" y2="1"><stop stopColor="#f6fcff"/><stop offset=".48" stopColor="#dcebf5"/><stop offset="1" stopColor="#97b8d0"/></linearGradient>
                <radialGradient id={halo}><stop stopColor="#f8d69a" stopOpacity=".32"/><stop offset="1" stopColor="#e9bd78" stopOpacity="0"/></radialGradient>
            </defs>
            <rect width="560" height="220" rx="18" fill={`url(#${sky})`}/>
            <circle className="winter-card-halo" cx="288" cy="95" r="108" fill={`url(#${halo})`}/>
            <path d="M0 145Q72 97 150 140T310 123Q420 103 560 143V220H0Z" fill="#bed5e5" opacity=".63"/>
            <Tree x={35} y={48} scale={.69} muted/><Tree x={112} y={62} scale={.58} muted/><Tree x={475} y={51} scale={.7} muted/><Tree x={535} y={67} scale={.58} muted/>
            <path d="M0 167Q85 147 155 173T320 165Q440 140 560 172V220H0Z" fill={`url(#${snow})`}/>
            <path d="M0 203Q90 180 170 198T340 194Q460 172 560 199V220H0Z" fill="#f0f8fc" opacity=".7"/>
            <Tree x={280} y={29} scale={1.13} decorated/>
            <Snowman x={134} y={91} edition={edition}/>{edition==="uk"?<BanderaPortrait x={428} y={88}/>:<Maiden x={428} y={88} edition={edition}/>}
            <path d="M8 212Q90 199 177 211M380 213Q450 195 550 209" stroke="#a7c6db" strokeWidth="2" fill="none" opacity=".6"/>
            <CardSnow/>
        </svg>
        <svg viewBox="0 0 560 220" focusable="false" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id={sky+"2"} x2="0" y2="1"><stop stopColor="#203e5e" stopOpacity=".08"/><stop offset="1" stopColor="#668da9" stopOpacity=".55"/></linearGradient>
                <linearGradient id={snow+"2"} x2="0" y2="1"><stop stopColor="#f6fcff"/><stop offset=".5" stopColor="#dcebf5"/><stop offset="1" stopColor="#97b8d0"/></linearGradient>
            </defs>
            <rect width="560" height="220" rx="18" fill={`url(#${sky}2)`}/>
            <circle cx="455" cy="35" r="21" fill="#f7e7bd" opacity=".82"/><circle cx="455" cy="35" r="31" fill="none" stroke="#f7e7bd" opacity=".12" strokeWidth="8"/>
            <g className="winter-travel-bg">{[0,560].map(offset=><g key={offset} transform={`translate(${offset} 0)`}><path d="M0 141Q100 89 203 141T400 126Q488 118 560 141V220H0Z" fill="#b5cedf" opacity=".6"/><Tree x={35} y={64} scale={.62} muted/><Tree x={210} y={54} scale={.63} muted/><Tree x={525} y={46} scale={.78} muted/></g>)}</g>
            <g className="winter-travel-ground">{[0,560].map(offset=><g key={offset} transform={`translate(${offset} 0)`}><path d="M0 171Q102 149 183 166T367 160Q467 144 560 171V220H0Z" fill={`url(#${snow}2)`}/><path d="M0 200Q115 176 220 199T440 195Q501 185 560 200V220H0Z" fill="#f5fbff" opacity=".75"/><path d="M18 211q55-9 105 0m175-2q85-12 180 0" stroke="#afcadb" strokeWidth="1.4" fill="none"/></g>)}</g>
            <ellipse cx="115" cy="196" rx="85" ry="7" fill="#5d829d" opacity=".23"/>
            <ellipse cx="366" cy="193" rx="110" ry="6" fill="#5d829d" opacity=".21"/>
            <g className="winter-sleigh-team"><path d="M151 137Q215 142 260 130T405 117M151 145Q219 151 278 138T411 124" fill="none" stroke="#9e754c" strokeWidth="1.8"/><Santa x={95} y={119} edition={edition}/>
            <Reindeer x={282} y={145} scale={1.04} edition={edition}/><Reindeer x={423} y={142} scale={1.02} edition={edition}/></g>
            <path d="M9 215Q110 203 180 211M344 213Q466 204 555 214" stroke="#abc9dd" fill="none" strokeWidth="2"/>
            <CardSnow/>
        </svg>
    </div>;
}
