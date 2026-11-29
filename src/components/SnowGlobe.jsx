import {useEffect, useRef} from "react";

import {HEART_CX,heartBounds,heartScale} from "../snow-heart-physics.js";

const W=440,H=380,CX=220,CY=164,R=139;
const COUNT=1680,BINS=54,LEFT=104,RIGHT=336,STEP=(RIGHT-LEFT)/BINS;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const floor=x=>Math.min(278,CY+Math.sqrt(Math.max(0,(R-4)**2-(x-CX)**2))-3);
const bin=x=>clamp(Math.floor((x-LEFT)/STEP),0,BINS-1);
const center=i=>LEFT+(i+.5)*STEP;
const floorBins=Array.from({length:BINS},(_,i)=>floor(center(i)));
const colors=["#fffaff","#e1d4ff","#fbcde7"];
export default function SnowGlobe({label}) {
    const canvasRef=useRef(null),heartRef=useRef(null),wakeRef=useRef(null);
    const motion=useRef({x:0,y:0,px:CX,py:CY,energy:0,spin:0,last:null,hover:false,focus:false});
    useEffect(()=>{
        const canvas=canvasRef.current,ctx=canvas?.getContext("2d");
        if(!ctx)return;
        const media=window.matchMedia("(prefers-reduced-motion: reduce)");
        let frame=0,previous=0,visible=true,phase=0,scale=1,idleFrames=0,gradient,waterX=0,waterY=0,waterSpin=0;
        const piles=new Float32Array(BINS),heights=new Float32Array(BINS);
        const particles=Array.from({length:COUNT},(_,i)=>{
            const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*(R-5),settled=i<COUNT*.66;
            const b=bin(CX+(Math.random()-.5)*205);
            if(settled)piles[b]++;
            return {x:settled?center(b):CX+Math.cos(a)*d,y:settled?floorBins[b]:CY+Math.sin(a)*d,
                vx:0,vy:0,state:settled?1:0,b,r:.4+Math.random()**1.7*1.9,depth:Math.random(),grain:Math.random(),
                phase:Math.random()*6.28,color:i%8===0?2:i%4===0?1:0,hold:0,skip:0,hx:0,fall:.72+Math.random()*.62,spin:(Math.random()-.5)*.028};
        });
        function updateHeights(){for(let i=0;i<BINS;i++)heights[i]=Math.min(42,(piles[Math.max(0,i-1)]*.24+piles[i]*.52+piles[Math.min(BINS-1,i+1)]*.24)*1.12);}
        const surface=x=>floor(x)-heights[bin(x)];
        function resize(){
            const dpr=Math.min(window.devicePixelRatio||1,1.5);
            canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
            gradient=ctx.createLinearGradient(0,232,0,290);gradient.addColorStop(0,"#fffaff");gradient.addColorStop(.44,"#e8e1f4");gradient.addColorStop(1,"#ac95cc");
        }
        function drawPile(){
            ctx.globalAlpha=.97;ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(LEFT,floor(LEFT));
            ctx.lineTo(center(0),floorBins[0]-heights[0]);
            for(let i=1;i<BINS-1;i++){const x=center(i),y=floorBins[i]-heights[i];ctx.quadraticCurveTo(x,y,x+STEP/2,(y+floorBins[i+1]-heights[i+1])/2);}
            ctx.lineTo(center(BINS-1),floorBins[BINS-1]-heights[BINS-1]);ctx.lineTo(RIGHT,floor(RIGHT));
            for(let i=BINS-1;i>=0;i--)ctx.lineTo(center(i),floorBins[i]+2);
            ctx.closePath();ctx.fill();
            // A single batched path for stationary snow texture.
            ctx.globalAlpha=.38;ctx.fillStyle="#fff";ctx.beginPath();
            for(let i=0;i<particles.length;i+=3){const p=particles[i];if(p.state!==1)continue;
                const x=center(p.b)+(p.grain-.5)*STEP,y=floorBins[p.b]-heights[p.b]+2+p.grain*Math.max(0,heights[p.b]-3),r=.35+p.r*.38;
                ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);
            }ctx.fill();ctx.globalAlpha=1;
        }
        function draw(now,advance){
            const dt=previous?clamp((now-previous)/16.667,.15,2):1;previous=now;
            const m=motion.current,active=m.hover||m.focus||m.energy>2;
            const oldScale=scale;
            if(advance)phase=(phase+dt*(active?1/63:1/218))%1;
            scale=advance?heartScale(phase,active):1;
            heartRef.current?.setAttribute("transform","translate(220 177) scale("+scale+") translate(-220 -177)");
            const pulse=Math.max(0,scale-oldScale);
            const dragX=Math.pow(.957,dt),dragY=Math.pow(.966,dt);
            // Water follows the shake with a delay and keeps circulating after the pointer stops.
            if(advance){const blend=1-Math.pow(.91,dt);waterX+=(m.x-waterX)*blend;waterY+=(m.y-waterY)*blend;waterSpin+=(m.spin-waterSpin)*blend;}
            const swirl=waterSpin*.092,windTime=now*.0012;
            updateHeights();
            let floating=0;
            for(const p of particles){
                if(!advance){if(p.state!==1)floating++;continue;}
                if(p.state===1){
                    if(m.energy<.35)continue;
                    const local=1/(1+((center(p.b)-m.px)/76)**2);
                    if(Math.random()>Math.min(.42,m.energy*.008*(.45+local)*dt))continue;
                    p.state=0;piles[p.b]=Math.max(0,piles[p.b]-1);
                    p.x=center(p.b)+(Math.random()-.5)*STEP;p.y=surface(p.x)-p.r-1;
                    p.vx=m.x*.34+(Math.random()-.5)*(3+m.energy*.42);
                    p.vy=-1.8-Math.random()*(2+m.energy*.48);
                }
                floating++;
                if(p.state===2){
                    p.hold+=dt;
                    p.x=HEART_CX+(p.hx-HEART_CX)*scale;
                    const bounds=heartBounds(p.x,scale);
                    if(bounds)p.y=bounds[0]-p.r-.3;
                    // Rising beat knocks grains sideways; they subsequently fall under gravity.
                    if(!bounds||(pulse>.004&&p.hold>5&&Math.random()<Math.min(.9,pulse*18))||p.hold>135||m.energy>14){
                        p.state=0;p.skip=40;
                        const side=p.x<HEART_CX?-1:1;
                        const near=heartBounds(p.x-1,scale),far=heartBounds(p.x+1,scale);
                        const slope=near&&far?clamp((far[0]-near[0])*.5,-2,2):side;
                        p.vx=(Math.abs(slope)>.25?Math.sign(slope):side)*(1.1+Math.random()*1.8)+waterX*.08;
                        p.vy=-.35-Math.random()*.85-pulse*42;
                    }else continue;
                }
                p.skip=Math.max(0,p.skip-dt);
                const ox=p.x,oy=p.y,dx=ox-CX,dy=oy-CY;
                const local=1/(1+((ox-m.px)**2+(oy-m.py)**2)/4200);
                const flow=Math.sin(oy*.025+windTime+p.phase*.25)*(.022+m.energy*.03);
                const eddy=Math.cos(ox*.031-windTime*.8)*m.energy*.012;
                const buoyancy=(.033+p.r*.023)*p.fall;
                p.vx=(p.vx+(flow-dy/R*swirl+waterX*(.026+.085*local))*dt)*dragX;
                p.vy=(p.vy+(buoyancy+eddy+dx/R*swirl+waterY*.046*local-m.energy*.017*(.4+local))*dt)*dragY;
                p.x+=p.vx*dt;p.y+=p.vy*dt;
                // Only foreground snow collides with the heart. Far snow passes behind it.
                if(p.depth>.27&&p.x>144&&p.x<296&&p.y>111&&p.y<245){
                    const bounds=heartBounds(p.x,scale);
                    if(bounds){
                        const [upper,lower]=bounds;
                        if(p.skip<=0&&p.vy>=0&&oy<=upper+2&&p.y+p.r>=upper&&p.y<lower){
                            p.state=2;p.hold=0;p.hx=HEART_CX+(p.x-HEART_CX)/scale;p.y=upper-p.r-.3;p.vx=0;p.vy=0;continue;
                        }
                        // A sliding particle cannot travel through the solid heart.
                        if(p.y>upper-p.r&&p.y<lower+p.r){
                            if(oy<upper+3){p.y=upper-p.r-.4;p.vx+=(p.x<HEART_CX?-1:1)*.36;p.vy=Math.min(0,p.vy)*.3;}
                            else if(oy>lower-2){p.y=lower+p.r+.4;p.vy=Math.max(0,p.vy);}
                            else{p.x=ox;p.vx*=-.55;}
                        }
                    }
                }
                const x=p.x-CX,y=p.y-CY,limit=R-3-p.r,d2=x*x+y*y;
                if(d2>limit*limit){const d=Math.sqrt(d2),nx=x/d,ny=y/d,dot=p.vx*nx+p.vy*ny;p.x=CX+nx*limit;p.y=CY+ny*limit;if(dot>0){p.vx-=1.18*dot*nx;p.vy-=1.18*dot*ny;}}
                if(p.y>CY+42&&p.vy>=-.2){
                    // Grains against the curved lower wall slide inward instead of hovering there.
                    if(p.x<LEFT||p.x>RIGHT){const inward=p.x<CX?1:-1;p.vx+=inward*.09*dt;}
                }
                if(p.x>=LEFT&&p.x<=RIGHT&&p.y>=surface(p.x)-p.r&&p.vy>=-.2&&p.y>CY+42){
                    p.b=bin(p.x);p.state=1;piles[p.b]++;p.vx=0;p.vy=0;floating--;
                }
            }
            updateHeights();
            ctx.clearRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.arc(CX,CY,R-1,0,Math.PI*2);ctx.clip();
            drawPile();
            // Six batches instead of one fill operation per flake. Rear flakes are smaller and faint.
            for(let depth=0;depth<2;depth++)for(let color=0;color<3;color++){
                ctx.globalAlpha=depth?.88:.38;ctx.fillStyle=colors[color];ctx.beginPath();
                for(const p of particles){if(p.state===1||p.color!==color||(p.depth>.27?1:0)!==depth)continue;
                    // Behind the ornament, the far flakes are occluded.
                    if(depth===0&&p.x>157&&p.x<283&&p.y>123&&p.y<232){const bounds=heartBounds(p.x,scale);if(bounds&&p.y>bounds[0]&&p.y<bounds[1])continue;}
                    const r=p.r*(depth?.94:.66);
                    if(depth&&p.r>1.75){const angle=p.phase+now*p.spin*.015;ctx.moveTo(p.x+Math.cos(angle)*r,p.y+Math.sin(angle)*r);ctx.ellipse(p.x,p.y,r,r*.58,angle,0,Math.PI*2);}
                    else{ctx.moveTo(p.x+r,p.y);ctx.arc(p.x,p.y,r,0,Math.PI*2);}
                }ctx.fill();
            }
            ctx.restore();
            if(advance){m.energy*=Math.pow(.982,dt);m.spin*=Math.pow(.955,dt);m.x*=Math.pow(.91,dt);m.y*=Math.pow(.91,dt);}
            return floating;
        }
        function tick(now){
            frame=0;const floating=draw(now,true),m=motion.current;
            // Stop the canvas when the scene is calm and no snow is moving.
            idleFrames=floating===0&&!m.hover&&!m.focus&&m.energy<.35?idleFrames+1:0;
            if(idleFrames<50)frame=requestAnimationFrame(tick);else previous=0;
        }
        function wake(){if(!frame&&visible&&!document.hidden&&!media.matches){idleFrames=0;previous=0;frame=requestAnimationFrame(tick);}}
        function sync(){cancelAnimationFrame(frame);frame=0;previous=0;if(visible&&!document.hidden&&!media.matches)wake();else draw(0,false);}
        wakeRef.current=wake;resize();sync();
        const observer=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();}):null;
        observer?.observe(canvas);
        media.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);
        return()=>{wakeRef.current=null;cancelAnimationFrame(frame);observer?.disconnect();media.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);};
    },[]);
    const stir=(x,y,power,spin=0)=>{
        const m=motion.current;m.x=clamp(m.x+x,-22,22);m.y=clamp(m.y+y,-22,22);m.energy=clamp(m.energy+power,0,26);m.spin=clamp(m.spin+spin,-24,24);wakeRef.current?.();
    };
    const move=event=>{
        const rect=canvasRef.current?.getBoundingClientRect();if(!rect||!rect.width)return;
        const m=motion.current,last=m.last;
        const x=(event.clientX-rect.left)*W/rect.width,y=(event.clientY-rect.top)*H/rect.height;
        m.px=x;m.py=y;m.last={x,y,t:event.timeStamp};
        if(last){
            const dt=clamp(event.timeStamp-last.t,8,64)/16.667,dx=(x-last.x)/dt,dy=(y-last.y)/dt,speed=Math.hypot(dx,dy);
            if(speed>.12)stir(dx*.19,dy*.19,Math.min(6.2,speed*.34),((x-CX)*dy-(y-CY)*dx)/R*.16);
        }
    };
    const shake=()=>{motion.current.px=CX;motion.current.py=250;stir((Math.random()-.5)*32,-20,26,14);};
    return <button type="button" className="sup-globe" aria-label={label} onPointerMove={move} onPointerEnter={()=>{motion.current.hover=true;motion.current.last=null;stir(2,-3,4,2);}} onPointerLeave={()=>{motion.current.hover=false;motion.current.last=null;}} onFocus={()=>{motion.current.focus=true;wakeRef.current?.();}} onBlur={()=>{motion.current.focus=false;}} onClick={shake}>
        <svg viewBox="0 0 440 380" className="sup-globe-svg" aria-hidden="true">
            <defs>
                <radialGradient id="sg-glass" cx=".33" cy=".23" r=".8"><stop stopColor="#a89add" stopOpacity=".35"/><stop offset=".45" stopColor="#423155" stopOpacity=".6"/><stop offset="1" stopColor="#24162f" stopOpacity=".95"/></radialGradient>
                <linearGradient id="sg-rim" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff4ff"/><stop offset=".28" stopColor="#d7baff" stopOpacity=".5"/><stop offset=".6" stopColor="#a58ce7" stopOpacity=".3"/><stop offset="1" stopColor="#f5a5d1"/></linearGradient>
                <linearGradient id="sg-base" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#c7a1e8"/><stop offset=".25" stopColor="#654478"/><stop offset=".7" stopColor="#34243e"/><stop offset="1" stopColor="#1e1629"/></linearGradient>
                <radialGradient id="sg-heart" cx=".27" cy=".2" r=".86"><stop stopColor="#fff3f9"/><stop offset=".3" stopColor="#ff9fc9"/><stop offset=".62" stopColor="#e64b92"/><stop offset="1" stopColor="#972c81"/></radialGradient>
                <linearGradient id="sg-heart-edge" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff6fd"/><stop offset=".45" stopColor="#fba7dd"/><stop offset="1" stopColor="#a953bc"/></linearGradient>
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
                <g className="sup-globe-heart" ref={heartRef}>
                    <ellipse className="sup-globe-heart-aura" cx="220" cy="177" rx="80" ry="75" fill="url(#sg-light)" opacity=".75"/>
                    <path d="M220 231C199 215 157 184 158 158C159 125 200 116 220 148C240 116 281 125 282 158C283 184 241 215 220 231Z" fill="url(#sg-heart)" stroke="url(#sg-heart-edge)" strokeWidth="1.8"/>
                    <path d="M170 159C170 141 185 133 197 136" stroke="#fff" strokeWidth="4.3" fill="none" strokeLinecap="round" opacity=".8"/>
                    <path d="M238 211Q267 190 272 170" stroke="#fdb4e4" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".6"/>
                    <ellipse cx="180" cy="146" rx="4" ry="8" transform="rotate(36 180 146)" fill="#fff8fd" opacity=".75"/>
                    <path d="M255 128v12m-6-6h12" stroke="#fff5fe" strokeLinecap="round" strokeWidth="1.4" opacity=".85"/>
                </g>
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
        <svg className="sup-globe-glass" viewBox="0 0 440 380" aria-hidden="true"><defs><radialGradient id="sg-front-rim"><stop offset=".72" stopColor="#e7ceff" stopOpacity="0"/><stop offset=".94" stopColor="#e7ceff" stopOpacity=".08"/><stop offset="1" stopColor="#f6deff" stopOpacity=".36"/></radialGradient></defs><circle cx="220" cy="164" r="141" fill="url(#sg-front-rim)"/><path d="M99 143A123 123 0 0 1 173 49" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".25"/><path d="M330 198A116 116 0 0 1 295 252" stroke="#f9d8ff" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".45"/></svg>
        <span className="sup-globe-hint">{label}</span>
    </button>;
}
