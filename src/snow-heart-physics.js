// Approximate the actual SVG heart outline using its cubic Bezier segments.
// Each column stores the upper/lower surface; particle collisions are O(1).
export const HEART_CX=220, HEART_CY=177;
const curves=[
    [[220,231],[199,215],[157,184],[158,158]],
    [[158,158],[159,125],[200,116],[220,148]],
    [[220,148],[240,116],[281,125],[282,158]],
    [[282,158],[283,184],[241,215],[220,231]]
];
const LEFT=157,RIGHT=283;
const top=new Float32Array(RIGHT-LEFT+1).fill(Infinity),bottom=new Float32Array(top.length).fill(-Infinity);
for(const [a,b,c,d] of curves){
    for(let i=0;i<=640;i++){
        const t=i/640,u=1-t,x=u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],
              y=u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1];
        const j=Math.round(x)-LEFT;
        if(j>=0&&j<top.length){top[j]=Math.min(top[j],y);bottom[j]=Math.max(bottom[j],y);}
    }
}
export function heartBounds(x,scale=1){
    const j=Math.round(HEART_CX+(x-HEART_CX)/scale)-LEFT;
    if(j<0||j>=top.length||!Number.isFinite(top[j]))return null;
    return [HEART_CY+(top[j]-HEART_CY)*scale,HEART_CY+(bottom[j]-HEART_CY)*scale];
}
export function heartScale(phase,active){
    // Two closely spaced contractions, followed by a rest.
    const p=((phase%1)+1)%1;
    const bump=(a,b)=>{const t=(p-a)/(b-a);return t>0&&t<1?Math.sin(Math.PI*t)**2:0;};
    return 1+(active?.14:.035)*bump(0,.23)+(active?.10:.022)*bump(.27,.48);
}
