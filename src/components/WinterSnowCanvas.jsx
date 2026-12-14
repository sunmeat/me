import {useEffect,useRef} from "react";
import {winterWeatherAt,WINTER_CANVAS_DESKTOP,WINTER_CANVAS_MOBILE} from "../seasonal-snow.js";

// Rasterize each optical depth once. No per-frame blur, shadows or gradient creation.
function makeSprite(depth,light) {
    const tile=document.createElement("canvas");tile.width=tile.height=48;
    const ctx=tile.getContext("2d");if(!ctx)return tile;
    const r=depth===2?23:depth===1?20:17;
    const gradient=ctx.createRadialGradient(21,20,1,24,24,r);
    gradient.addColorStop(0,light?"#f9fdff":"#ffffff");
    gradient.addColorStop(.27,light?"#e4f0f7":"#f4fbff");
    gradient.addColorStop(.59,light?"#9cb9d0bd":"#d2e8f7bb");
    gradient.addColorStop(.83,light?"#7195b365":"#bbd9ee35");
    gradient.addColorStop(1,"#a8cbe500");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,48,48);
    return tile;
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export default function WinterSnowCanvas(){
    const ref=useRef(null);
    useEffect(()=>{
        const canvas=ref.current,ctx=canvas?.getContext("2d",{alpha:true});
        if(!ctx)return;
        const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
        const mobile=window.matchMedia("(max-width: 760px)");
        let width=1,height=1,particles=[],sprites=[],frame=0,last=0,elapsed=0,painted=0,light=false,scrollUntil=0;
        const make=(i,initial)=>{
            const depth=i%7===0?2:i%3===0?1:0;
            const edge=Math.random()<.72;
            return {
                x:edge?(Math.random()<.5?Math.random()*.23: .77+Math.random()*.23)*width:Math.random()*width,
                y:initial?Math.random()*height:-24-Math.random()*70,
                depth,edge,rank:i,
                size:[2.8,5.2,9][depth]+Math.random()*[2.3,3.6,6][depth],
                speed:[18,29,42][depth]+Math.random()*19,
                phase:Math.random()*Math.PI*2,sway:7+Math.random()*19,
                alpha:(edge?.44:.23)+Math.random()*.28
            };
        };
        function palette(){
            const root=document.documentElement;
            const isLight=root.matches('[data-theme="light"],.light,.theme-light')||document.body.matches('[data-theme="light"],.light,.theme-light');
            if(!sprites.length||isLight!==light){light=isLight;sprites=[0,1,2].map(d=>makeSprite(d,light));}
        }
        function resize(){
            const oldW=width,oldH=height;
            width=Math.max(1,window.innerWidth);height=Math.max(1,window.innerHeight);
            const dpr=Math.min(window.devicePixelRatio||1,mobile.matches ? .65 : .8,Math.sqrt(650000/(width*height)));
            canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
            ctx.setTransform(dpr,0,0,dpr,0,0);
            const count=mobile.matches?WINTER_CANVAS_MOBILE:WINTER_CANVAS_DESKTOP;
            particles=Array.from({length:count},(_,i)=>{
                const p=particles[i];if(!p)return make(i,true);
                p.x*=width/oldW;p.y*=height/oldH;return p;
            });
            palette();
        }
        function draw(now){
            frame=0;
            if(document.hidden||reduced.matches)return;
            frame=requestAnimationFrame(draw);
            if(!last){last=now;painted=now;return;}
            if(now<scrollUntil){last=now;return;}
            if(now-painted<50)return; // at most 20 painted frames per second
            const dt=Math.min(.12,(now-last)/1000);
            last=now;painted=now;elapsed+=dt;
            const weather=winterWeatherAt(elapsed);
            ctx.clearRect(0,0,width,height);
            for(let i=0;i<particles.length;i++){
                const p=particles[i],depthScale=[.65,1,1.45][p.depth];
                const wind=(weather.wind+Math.sin(elapsed*.65+p.phase)*p.sway)*depthScale;
                p.x+=wind*dt;
                p.y+=p.speed*weather.fall*dt;
                if(p.y>height+24){particles[i]=make(i,false);continue;}
                if(p.x>width+28)p.x=-28;else if(p.x<-28)p.x=width+28;
                const visibility=clamp((weather.density-p.rank/particles.length)*7,0,1);
                if(visibility<.015)continue;
                const edgeFade=clamp(Math.min(p.y+16,height+22-p.y)/28,0,1);
                ctx.globalAlpha=p.alpha*visibility*edgeFade;
                const stretch=1+Math.min(.35,Math.abs(wind)/500);
                ctx.drawImage(sprites[p.depth],p.x-p.size*stretch/2,p.y-p.size/2,p.size*stretch,p.size);
            }
            ctx.globalAlpha=1;
        }
        function sync(){
            if(frame)cancelAnimationFrame(frame);frame=0;last=0;
            if(reduced.matches||document.hidden){ctx.clearRect(0,0,width,height);return;}
            frame=requestAnimationFrame(draw);
        }
        const onScroll=()=>{scrollUntil=performance.now()+140;};
        resize();sync();
        const observer=new MutationObserver(palette);
        observer.observe(document.documentElement,{attributes:true,attributeFilter:["lang","class","data-theme"]});
        observer.observe(document.body,{attributes:true,attributeFilter:["class","data-theme"]});
        window.addEventListener("resize",resize,{passive:true});
        window.addEventListener("scroll",onScroll,{passive:true});
        document.addEventListener("visibilitychange",sync);
        reduced.addEventListener("change",sync);mobile.addEventListener("change",resize);
        return ()=>{
            if(frame)cancelAnimationFrame(frame);observer.disconnect();
            window.removeEventListener("scroll",onScroll);
            window.removeEventListener("resize",resize);document.removeEventListener("visibilitychange",sync);
            reduced.removeEventListener("change",sync);mobile.removeEventListener("change",resize);
        };
    },[]);
    return <canvas ref={ref} className="winter-snow winter-snow-canvas" aria-hidden="true"/>;
}
