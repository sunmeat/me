// A bounded, independently phased 3D drift field. No shared angular rotor.
// Coordinates are normalized to the width of the square hero.
export const ORBIT_COUNT=14;
export const ORBIT_NODE_WIDTH=.115;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

export function sampleOrbitalField(time,count=ORBIT_COUNT,pointerX=0,pointerY=0){
 const nodes=Array.from({length:count},(_,i)=>{
  const phase=i*2.399963229728653;
  const t=time*(.24+(i%5)*.046);
  const angle=i*2*Math.PI/count-Math.PI/2+
   .035*Math.sin(t+phase)+.018*Math.sin(t*.61-phase*1.7);
  // Independent radial and vertical motion on differently tilted local ellipses.
  const depth=.12*Math.sin(t*.83+phase)+.035*Math.cos(t*1.41+phase*.7);
  const radius=.394+.029*Math.sin(t*1.17+phase*1.3)+.016*Math.cos(t*.67-phase);
  const perspective=1/(1-depth/1.12);
  const projected=.41+.025*Math.tanh((radius*perspective-.41)/.025);
  const x=clamp(.5+Math.cos(angle)*projected+pointerX*(.006+depth*.035),.065,.935);
  const y=clamp(.5+Math.sin(angle)*projected+pointerY*(.006+depth*.035),.065,.935);
  return {x,y,depth,scale:clamp(perspective,.84,1.14),tilt:4*Math.sin(t*.76+phase),opacity:.87+.13*(depth+.155)/.31};
 });
 // Keep moving labels readable: reduce neighboring tiles only when their
 // projected boxes approach. No discontinuous collision impulses.
 for(let i=0;i<nodes.length;i++){
  const a=nodes[i];
  for(let j=i+1;j<nodes.length;j++){
   const b=nodes[j];
   const gap=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
   const needed=(a.scale+b.scale)*ORBIT_NODE_WIDTH*.5*1.06+.004;
   if(gap<needed){
    const ratio=Math.max(.0,(gap-.004)/(needed-.004));
    a.scale*=ratio;b.scale*=ratio;
   }
  }
 }
 return nodes;
}
