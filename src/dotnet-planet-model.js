// Shared physical scene coordinates (camera at z=10).
export const CAMERA_Z=10;
export const FOCAL=2.52;
export const PLANET_RADIUS=1.88;
export const ORBIT_PLANES=[
 {radius:2.68,inclination:.48,angle:-.40,period:71,count:5,phase:.1,direction:1},
 {radius:3.01,inclination:.68,angle:1.03,period:91,count:5,phase:.2,direction:-1},
 {radius:3.18,inclination:.88,angle:2.14,period:107,count:4,phase:.1,direction:1}
];
export const REGIONS=[
 {name:"ASP.NET",color:"#3b8b70",label:[417,153],points:[[358,112],[390,94],[431,104],[460,132],[465,162],[446,185],[432,216],[400,205],[385,181],[350,166],[344,140]]},
 {name:"Sunmeatia",color:"#7553ac",label:[590,151],points:[[545,101],[578,87],[619,105],[655,119],[663,151],[638,174],[649,199],[610,211],[582,188],[548,192],[521,158],[529,128]]},
 {name:"WinForms",color:"#9c8050",label:[406,337],points:[[350,295],[379,267],[420,276],[442,304],[458,323],[435,357],[420,398],[389,409],[373,373],[339,348],[331,321]]},
 {name:"WPF",color:"#4e9cae",label:[601,337],points:[[564,281],[599,270],[635,286],[655,313],[637,344],[655,367],[622,390],[594,405],[569,373],[547,350],[539,317]]},
 {name:"Blazor",color:"#8263ae",label:[142,175],points:[[81,125],[116,98],[156,107],[185,137],[201,169],[180,194],[190,222],[145,241],[113,216],[90,192],[70,161]]},
 {name:".NET MAUI",color:"#538e72",label:[832,270],points:[[779,213],[821,186],[858,198],[896,232],[905,265],[881,287],[872,327],[844,349],[811,330],[803,299],[770,270],[758,240]]},
 {name:"F#",color:"#8e7759",label:[122,364],points:[[71,322],[116,291],[153,303],[185,338],[167,371],[134,405],[97,393],[68,367]]},
 {name:"ML.NET",color:"#4d8b90",label:[850,107],points:[[808,79],[849,58],[889,83],[912,109],[878,145],[832,148],[800,117]]}
];
export const OCEANS=[
 {name:"CLR Ocean",x:500,y:71},{name:"NuGet Sea",x:282,y:241},
 {name:"Roslyn Ocean",x:510,y:424},{name:"Kestrel Gulf",x:715,y:238},
 {name:"Core Ocean",x:35,y:270},{name:"BCL Sea",x:948,y:355}
];
export function orbitPoint(plane,angle){
 const x=plane.radius*Math.cos(angle);
 const y=plane.radius*Math.sin(angle)*Math.cos(plane.inclination);
 const z=plane.radius*Math.sin(angle)*Math.sin(plane.inclination);
 const c=Math.cos(plane.angle),s=Math.sin(plane.angle);
 return [x*c-y*s,x*s+y*c,z];
}
export function sampleMoons(seconds){
 return ORBIT_PLANES.flatMap((plane,ring)=>Array.from({length:plane.count},(_,i)=>{
  const angle=(i/plane.count+plane.phase+seconds/plane.period*plane.direction)*2*Math.PI;
  return {position:orbitPoint(plane,angle),radius:.285+((ring*5+i)%4)*.023,ring};
 }));
}
export function rotateView(p,yaw,pitch){
 const c=Math.cos(yaw),s=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
 const x=p[0]*c+p[2]*s,z=p[2]*c-p[0]*s;
 return [x,p[1]*cx-z*sx,p[1]*sx+z*cx];
}
export function projectPoint(position,yaw=0,pitch=0){
 const [x,y,z]=rotateView(position,yaw,pitch);
 const k=FOCAL/(CAMERA_Z-z);
 return {x:.5+x*k*.5,y:.5-y*k*.5,z,k};
}
// Camera-to-moon ray, tested against the solid planet. The renderer's
// depth buffer handles partial occultations; this suppresses hidden labels.
export function isOcculted(position,yaw=0,pitch=0){
 const p=rotateView(position,yaw,pitch),d=[p[0],p[1],p[2]-CAMERA_Z];
 const a=d[0]**2+d[1]**2+d[2]**2;
 const t=-CAMERA_Z*d[2]/a;
 if(t<=0||t>=1)return false;
 return Math.hypot(d[0]*t,d[1]*t,CAMERA_Z+d[2]*t)<PLANET_RADIUS;
}
export function sphereMesh(longitudes=48,latitudes=32){
 const vertices=[],indices=[];
 for(let j=0;j<=latitudes;j++){
  const v=j/latitudes,lat=(.5-v)*Math.PI;
  for(let i=0;i<=longitudes;i++){
   const u=i/longitudes,theta=(u-.5)*2*Math.PI;
   vertices.push(Math.sin(theta)*Math.cos(lat),Math.sin(lat),Math.cos(theta)*Math.cos(lat),u,v);
  }
 }
 for(let j=0;j<latitudes;j++)for(let i=0;i<longitudes;i++){
  const a=j*(longitudes+1)+i,b=a+longitudes+1;
  indices.push(a,b,a+1,a+1,b,b+1);
 }
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
