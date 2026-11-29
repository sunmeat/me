import {useEffect, useRef} from "react";

const W=440,H=380,CX=220,CY=164,R=139;
const COUNT=1500,BINS=46,LEFT=112,RIGHT=328,STEP=(RIGHT-LEFT)/BINS;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const floor=x=>Math.min(278,CY+Math.sqrt(Math.max(0,(R-4)**2-(x-CX)**2))-3);
const bin=x=>clamp(Math.floor((x-LEFT)/STEP),0,BINS-1);
const center=i=>LEFT+(i+.5)*STEP;
export default function SnowGlobe({label}) {
    const canvasRef=useRef(null), motion=useRef({x:0,y:0,px:CX,py:CY,energy:0,spin:0,last:null});
    useEffect(()=>{
        const canvas=canvasRef.current,ctx=canvas?.getContext("2d");
        if(!ctx)return;
        const media=window.matchMedia("(prefers-reduced-motion: reduce)");
        let frame=0,previous=0,visible=true;
        const piles=new Float32Array(BINS);
        const particles=Array.from({length:COUNT},(_,i)=>{
            const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*(R-5);
            const settled=i<COUNT*.79;
            const b=bin(CX+(Math.random()-.5)*195);
            if(settled)piles[b]++;
            return {x:settled?center(b):CX+Math.cos(a)*d,y:settled?floor(center(b)):CY+Math.sin(a)*d,vx:0,vy:0,settled,b,r:.45+Math.random()**1.5*1.65,phase:Math.random()*6.28,alpha:.48+Math.random()*.52,tint:i%6===0?"#f7c5e9":i%5===0?"#d7cbff":"#fff9ff"};
        });
        const height=i=>Math.min(39,(piles[Math.max(0,i-1)]*.24+piles[i]*.52+piles[Math.min(BINS-1,i+1)]*.24)*.78);
        const surface=x=>floor(x)-height(bin(x));
        function resize(){
            const dpr=Math.min(window.devicePixelRatio||1,2);
            canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
        }
        function drawPile(){
            const points=Array.from({length:BINS},(_,i)=>[center(i),floor(center(i))-height(i)]);
            const gradient=ctx.createLinearGradient(0,233,0,290);
            gradient.addColorStop(0,"#fff6ff");gradient.addColorStop(.55,"#ded0f1");gradient.addColorStop(1,"#9e80c3");
            ctx.globalAlpha=.97;ctx.fillStyle=gradient;ctx.beginPath();
            ctx.moveTo(LEFT,floor(LEFT));ctx.lineTo(...points[0]);
            for(let i=1;i<points.length-1;i++){const [x,y]=points[i],next=points[i+1];ctx.quadraticCurveTo(x,y,(x+next[0])/2,(y+next[1])/2);}
            ctx.lineTo(...points[points.length-1]);ctx.lineTo(RIGHT,floor(RIGHT));
            for(let i=BINS-1;i>=0;i--)ctx.lineTo(center(i),floor(center(i))+2);
            ctx.closePath();ctx.fill();
            ctx.globalAlpha=.65;ctx.strokeStyle="#fff";ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(...points[0]);
            for(let i=1;i<points.length-1;i++){const [x,y]=points[i],next=points[i+1];ctx.quadraticCurveTo(x,y,(x+next[0])/2,(y+next[1])/2);}
            ctx.lineTo(...points[points.length-1]);ctx.stroke();
            ctx.globalAlpha=1;
        }
        function draw(now,advance){
            const dt=previous?clamp((now-previous)/16.667,.25,2):1;previous=now;
            const m=motion.current;
            ctx.clearRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.arc(CX,CY,R-1,0,Math.PI*2);ctx.clip();
            for(const p of particles){
                if(!advance)continue;
                if(p.settled){
                    const local=Math.exp(-(((center(p.b)-m.px)/82)**2));
                    if(m.energy<.3||Math.random()>Math.min(.46,m.energy*.009*(.45+local)*dt))continue;
                    p.settled=false;piles[p.b]=Math.max(0,piles[p.b]-1);
                    p.x=center(p.b)+(Math.random()-.5)*STEP;p.y=surface(p.x)-p.r-1;
                    p.vx=m.x*.36+(Math.random()-.5)*(3+m.energy*.4);
                    p.vy=-2.2-Math.random()*(2+m.energy*.48);
                }
                const dx=p.x-CX,dy=p.y-CY;
                const local=Math.exp(-((p.x-m.px)**2+(p.y-m.py)**2)/12500);
                const turbulence=Math.sin(p.phase+now*.0022)*(.018+m.energy*.022);
                const swirl=m.spin*.085;
                p.vx=(p.vx+(turbulence-dy/R*swirl+m.x*(.025+.095*local))*dt)*Math.pow(.947,dt);
                p.vy=(p.vy+(.065+p.r*.016+dx/R*swirl+m.y*.055*local-m.energy*.019*(.4+local)+Math.cos(p.phase+now*.002)*m.energy*.016)*dt)*Math.pow(.955,dt);
                p.x+=p.vx*dt;p.y+=p.vy*dt;
                const x=p.x-CX,y=p.y-CY,d=Math.hypot(x,y),limit=R-3-p.r;
                if(d>limit){const nx=x/d,ny=y/d,dot=p.vx*nx+p.vy*ny;p.x=CX+nx*limit;p.y=CY+ny*limit;if(dot>0){p.vx-=1.22*dot*nx;p.vy-=1.22*dot*ny;}}
                if(p.y>=surface(clamp(p.x,LEFT,RIGHT))-p.r&&p.vy>=-.2&&p.y>CY+42){
                    p.b=bin(p.x);p.settled=true;piles[p.b]++;p.vx=0;p.vy=0;
                }
            }
            drawPile();
            for(const p of particles){
                if(p.settled)continue;
                ctx.globalAlpha=p.alpha*(.84+.16*Math.sin(p.phase+now*.0014));ctx.fillStyle=p.tint;
                ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
                if(p.r>1.9){ctx.globalAlpha*=.5;ctx.fillRect(p.x-3,p.y-.35,6,.7);ctx.fillRect(p.x-.35,p.y-3,.7,6);}
            }
            ctx.restore();
            if(advance){m.energy*=Math.pow(.982,dt);m.spin*=Math.pow(.955,dt);m.x*=Math.pow(.91,dt);m.y*=Math.pow(.91,dt);}
        }
        function tick(now){draw(now,true);frame=requestAnimationFrame(tick);}
        function sync(){cancelAnimationFrame(frame);previous=0;if(visible&&!document.hidden&&!media.matches)frame=requestAnimationFrame(tick);else draw(0,false);}
        resize();sync();
        const observer=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();}):null;
        observer?.observe(canvas);
        media.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);
        return()=>{cancelAnimationFrame(frame);observer?.disconnect();media.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);};
    },[]);
    const stir=(x,y,power,spin=0)=>{
        const m=motion.current;m.x=clamp(m.x+x,-22,22);m.y=clamp(m.y+y,-22,22);m.energy=clamp(m.energy+power,0,26);m.spin=clamp(m.spin+spin,-24,24);
    };
    const move=event=>{
        const rect=canvasRef.current?.getBoundingClientRect();if(!rect||!rect.width)return;
        const m=motion.current,last=m.last;
        const x=(event.clientX-rect.left)*W/rect.width,y=(event.clientY-rect.top)*H/rect.height;
        m.px=x;m.py=y;m.last={x,y,t:event.timeStamp};
        if(last){
            const dt=clamp(event.timeStamp-last.t,8,64)/16.667,dx=(x-last.x)/dt,dy=(y-last.y)/dt,speed=Math.hypot(dx,dy);
            if(speed>.15)stir(dx*.24,dy*.24,Math.min(5,speed*.26),((x-CX)*dy-(y-CY)*dx)/R*.13);
        }
    };
    const shake=()=>{motion.current.px=CX;motion.current.py=250;stir((Math.random()-.5)*32,-20,26,14);};
    return <button type="button" className="sup-globe" aria-label={label} onPointerMove={move} onPointerEnter={()=>{motion.current.last=null;stir(2,-3,4,2);}} onPointerLeave={()=>{motion.current.last=null;}} onClick={shake}>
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
