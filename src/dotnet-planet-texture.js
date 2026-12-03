import {REGIONS,OCEANS} from "./dotnet-planet-model.js";

function randomGenerator(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
// A fictional equirectangular map, generated locally once. No external
// satellite imagery, network request or runtime image decoding.
export function createPlanetTexture(){
 const canvas=document.createElement("canvas");canvas.width=2048;canvas.height=1024;
 const c=canvas.getContext("2d");if(!c)throw Error("Planet texture canvas unavailable");
 c.scale(canvas.width/1000,canvas.height/500);
 const random=randomGenerator(11015);
 const ocean=c.createLinearGradient(0,0,0,500);
 ocean.addColorStop(0,"#10294a");ocean.addColorStop(.25,"#16577a");
 ocean.addColorStop(.5,"#0a2e59");ocean.addColorStop(.78,"#154c77");ocean.addColorStop(1,"#142c50");
 c.fillStyle=ocean;c.fillRect(0,0,1000,500);
 for(let i=0;i<1900;i++){
  const x=random()*1000,y=random()*500;
  c.strokeStyle=i%3===0?"#6ed6e61b":"#071a3a29";c.lineWidth=.35+random()*.7;
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+8,y-2,x+13,y+3,x+22+random()*22,y+random()*4);c.stroke();
 }
 const pathFor=points=>{
  const path=new Path2D();
  // Organic coast with three irregular intermediate points per edge.
  points.forEach(([x,y],i)=>{
   const [nx,ny]=points[(i+1)%points.length];
   if(i===0)path.moveTo(x,y);
   for(let j=1;j<=3;j++){
    const f=j/4;path.lineTo(x+(nx-x)*f+(random()-.5)*7,y+(ny-y)*f+(random()-.5)*7);
   }
   path.lineTo(nx,ny);
  });path.closePath();return path;
 };
 for(const region of REGIONS){
  const path=pathFor(region.points);
  c.save();c.shadowColor="#53cbdc";c.shadowBlur=10;c.strokeStyle="#60bed3";c.lineWidth=2.2;c.stroke(path);c.restore();
  const land=c.createLinearGradient(region.label[0]-60,region.label[1]-60,region.label[0]+50,region.label[1]+60);
  land.addColorStop(0,"#b8c5a9");land.addColorStop(.23,region.color);land.addColorStop(.7,region.color);land.addColorStop(1,"#193746");
  c.fillStyle=land;c.fill(path);
  c.save();c.clip(path);
  for(let i=0;i<1350;i++){
   const x=region.label[0]-95+random()*190,y=region.label[1]-100+random()*200;
   const light=random()>.5;
   c.fillStyle=light?"#d7e4c325":"#10272938";
   c.beginPath();c.ellipse(x,y,.4+random()*3.2,.35+random()*1.7,random()*Math.PI,0,Math.PI*2);c.fill();
  }
  for(let i=0;i<55;i++){
   const x=region.label[0]+(random()-.5)*140,y=region.label[1]+(random()-.5)*145;
   const h=4+random()*12,w=3+random()*7;
   c.beginPath();c.moveTo(x-w,y+h*.5);c.lineTo(x,y-h);c.lineTo(x+w,y+h*.5);c.closePath();c.fillStyle="#152d4c80";c.fill();
   c.beginPath();c.moveTo(x-3,y-h+5);c.lineTo(x,y-h);c.lineTo(x+3,y-h+5);c.fillStyle="#d9f1efaf";c.fill();
  }
  for(let i=0;i<95;i++){
   const x=region.label[0]+(random()-.5)*160,y=region.label[1]+(random()-.5)*160;
   c.fillStyle=i%4===0?"#fff0b0cc":"#f5c87a77";c.fillRect(x,y,1+random(),1+random());
  }
  c.restore();c.strokeStyle="#a8e3db80";c.lineWidth=.7;c.stroke(path);
 }
 // Small islands, not generic rectangular labels.
 for(let i=0;i<75;i++){
  const x=random()*1000,y=70+random()*360;
  if(REGIONS.some(r=>Math.hypot(x-r.label[0],y-r.label[1])<98))continue;
  c.fillStyle="#5b8a8e";c.beginPath();c.ellipse(x,y,1+random()*4,1+random()*2,random()*Math.PI,0,Math.PI*2);c.fill();
 }
 c.textAlign="center";c.textBaseline="middle";
 for(const ocean of OCEANS){
  c.font="italic 19px Georgia, serif";c.lineWidth=2.5;c.strokeStyle="#0a234f";c.strokeText(ocean.name,ocean.x,ocean.y);c.fillStyle="#b3e8fc";c.fillText(ocean.name,ocean.x,ocean.y);
 }
 for(const region of REGIONS){
  c.font="bold 28px system-ui, sans-serif";c.lineWidth=3;c.strokeStyle="#102742";c.strokeText(region.name,...region.label);c.fillStyle="#f0f9ff";c.fillText(region.name,...region.label);
 }
 return canvas;
}
