import {useEffect, useRef} from "react";

const W=440,H=380,CX=220,CY=164,R=139;
const COUNT=360;
export default function SnowGlobe({label}) {
    const canvasRef=useRef(null), motion=useRef({x:0,y:0,power:0,last:null});
    useEffect(()=>{
        const canvas=canvasRef.current,ctx=canvas?.getContext("2d");
        if(!ctx)return;
        const media=window.matchMedia("(prefers-reduced-motion: reduce)");
        let frame=0,previous=0,visible=true;
        const particles=Array.from({length:COUNT},(_,i)=>{
            const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*(R-4);
            return {x:CX+Math.cos(a)*d,y:CY+Math.sin(a)*d,vx:0,vy:0,r:i%13===0?1.65:.3+Math.random()*.85,phase:Math.random()*6.28,alpha:.25+Math.random()*.7,tint:i%3===0?"#f6b8e3":i%3===1?"#d5c8ff":"#ffffff"};
        });
        function resize(){
            const dpr=Math.min(window.devicePixelRatio||1,2);
            canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
        }
        function draw(now,advance){
            const dt=previous?Math.min((now-previous)/16.667,2):1;previous=now;
            const m=motion.current;
            ctx.clearRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.arc(CX,CY,R-1,0,Math.PI*2);ctx.clip();
            for(const p of particles){
                if(advance){
                    const dx=p.x-CX,dy=p.y-CY;
                    p.vx=(p.vx+Math.sin(p.phase+now*.001)*.022*dt+(-dy/R*m.power*.12+m.x*.09)*dt)*Math.pow(.965,dt);
                    p.vy=(p.vy+(.045+dx/R*m.power*.12+m.y*.09)*dt)*Math.pow(.97,dt);
                    p.x+=p.vx*dt;p.y+=p.vy*dt;
                    const x=p.x-CX,y=p.y-CY,d=Math.hypot(x,y),limit=R-3;
                    if(d>limit){const nx=x/d,ny=y/d,dot=p.vx*nx+p.vy*ny;p.x=CX+nx*limit;p.y=CY+ny*limit;if(dot>0){p.vx-=1.45*dot*nx;p.vy-=1.45*dot*ny;}p.vx*=.8;p.vy*=.8;}
                }
                ctx.globalAlpha=p.alpha*(.8+.2*Math.sin(p.phase+now*.0014));ctx.fillStyle=p.tint;
                ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
                if(p.r>1.4){ctx.globalAlpha*=.45;ctx.fillRect(p.x-3,p.y-.35,6,.7);ctx.fillRect(p.x-.35,p.y-3,.7,6);}
            }
            ctx.restore();
            if(advance){m.power*=Math.pow(.985,dt);m.x*=Math.pow(.9,dt);m.y*=Math.pow(.9,dt);}
        }
        function tick(now){draw(now,true);frame=requestAnimationFrame(tick);}
        function sync(){cancelAnimationFrame(frame);previous=0;if(visible&&!document.hidden&&!media.matches)frame=requestAnimationFrame(tick);else draw(0,false);}
        resize();sync();
        const observer=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();}):null;
        observer?.observe(canvas);
        media.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);
        return()=>{cancelAnimationFrame(frame);observer?.disconnect();media.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);};
    },[]);
    const stir=(x,y,power)=>{
        const m=motion.current;m.x=Math.max(-13,Math.min(13,m.x+x));m.y=Math.max(-13,Math.min(13,m.y+y));m.power=Math.min(15,m.power+power);
    };
    const move=event=>{
        const m=motion.current,last=m.last;m.last={x:event.clientX,y:event.clientY};
        if(last){const dx=event.clientX-last.x,dy=event.clientY-last.y;stir(dx*.17,dy*.17,Math.min(3,Math.hypot(dx,dy)*.12));}
    };
    const shake=()=>stir((Math.random()-.5)*22,-12,13);
    return <button type="button" className="sup-globe" aria-label={label} onPointerMove={move} onPointerEnter={()=>{motion.current.last=null;stir(3,-4,5);}} onPointerLeave={()=>{motion.current.last=null;}} onClick={shake}>
        <svg viewBox="0 0 440 380" className="sup-globe-svg" aria-hidden="true">
            <defs>
                <radialGradient id="sg-glass" cx=".33" cy=".23" r=".8"><stop stopColor="#a89add" stopOpacity=".35"/><stop offset=".45" stopColor="#423155" stopOpacity=".6"/><stop offset="1" stopColor="#24162f" stopOpacity=".95"/></radialGradient>
                <linearGradient id="sg-rim" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff4ff"/><stop offset=".28" stopColor="#d7baff" stopOpacity=".5"/><stop offset=".6" stopColor="#a58ce7" stopOpacity=".3"/><stop offset="1" stopColor="#f5a5d1"/></linearGradient>
                <linearGradient id="sg-base" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#c7a1e8"/><stop offset=".25" stopColor="#654478"/><stop offset=".7" stopColor="#34243e"/><stop offset="1" stopColor="#1e1629"/></linearGradient>
                <linearGradient id="sg-heart" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff1fa"/><stop offset=".45" stopColor="#f5a5d1"/><stop offset="1" stopColor="#b44dd3"/></linearGradient>
                <radialGradient id="sg-light"><stop stopColor="#f8a6e3" stopOpacity=".6"/><stop offset="1" stopColor="#c084fc" stopOpacity="0"/></radialGradient>
                <linearGradient id="sg-snow"><stop stopColor="#a59acb"/><stop offset=".5" stopColor="#f7e9ff"/><stop offset="1" stopColor="#bc9bda"/></linearGradient>
                <clipPath id="sg-clip"><circle cx="220" cy="164" r="139"/></clipPath>
            </defs>
            <ellipse cx="220" cy="335" rx="144" ry="24" fill="#07040e" opacity=".5"/>
            <circle cx="220" cy="164" r="142" fill="url(#sg-glass)" stroke="url(#sg-rim)" strokeWidth="2.3"/>
            <g clipPath="url(#sg-clip)">
                <circle cx="220" cy="185" r="108" fill="url(#sg-light)"/>
                <path d="M69 265Q124 229 175 248T263 251T371 247V316H69Z" fill="#a99ed0" opacity=".65"/>
                <path d="M69 282Q125 253 186 269T280 269T371 262V320H69Z" fill="url(#sg-snow)"/>
                <g fill="#76628f" opacity=".85"><path d="M119 254l18-40 18 40h-12v10h-12v-10z"/><path d="M282 253l20-48 20 48h-14v14h-12v-14z"/><path d="M306 258l14-34 14 34z"/></g>
                <g className="sup-globe-heart"><path d="M220 230c-12-8-57-36-57-69 0-36 39-44 57-14 18-30 57-22 57 14 0 33-45 61-57 69Z" fill="url(#sg-heart)" stroke="#ffddf4" strokeWidth="1.7"/><path d="M174 159q2-19 19-22" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".75"/></g>
            </g>
            <path d="M107 140A117 117 0 0 1 175 54" fill="none" stroke="#fff6ff" strokeWidth="7" opacity=".48" strokeLinecap="round"/>
            <path d="M119 114A105 105 0 0 1 147 79M323 105A122 122 0 0 1 341 171" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".4" strokeLinecap="round"/>
            <path d="M117 279Q220 302 323 279L340 315Q344 326 330 332Q220 353 110 332Q96 326 100 315Z" fill="url(#sg-base)" stroke="#b89ad7" strokeWidth="1.5"/>
            <ellipse cx="220" cy="286" rx="104" ry="11" fill="#d6b9ed" opacity=".52"/>
            <path d="M106 321Q220 341 334 321" fill="none" stroke="#efb9e5" opacity=".45" strokeWidth="1.6"/>
            <rect x="186" y="305" width="68" height="20" rx="10" fill="#231b31" stroke="#d3b4e5" opacity=".9"/>
            <text x="220" y="319" textAnchor="middle" fontSize="8" letterSpacing="1.2" fill="#fce7f3">SUNMEAT</text>
        </svg>
        <canvas ref={canvasRef} className="sup-globe-snow" aria-hidden="true"/>
        <span className="sup-globe-hint">{label}</span>
    </button>;
}
