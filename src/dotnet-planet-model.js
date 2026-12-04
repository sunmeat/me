// Distances are in scene units. Time is in seconds of visible simulation.
export const PLANET_RADIUS = 2.24;
export const CAMERA_Z = 10.6;
export const CAMERA_NEAR_Z = 2.64;
export const CAMERA_FAR_Z = 12.8;

export function zoomDistance(distance, logScale) {
 return Math.max(CAMERA_NEAR_Z, Math.min(CAMERA_FAR_Z, distance*Math.exp(logScale)));
}

export function wheelZoomAmount(delta, mode, viewport) {
 const units = mode === 1 ? 16 : mode === 2 ? viewport : 1;
 return Math.max(-.32, Math.min(.32, delta*units*.00135));
}
export const IMPACT_END = 0.14;
export const REASSEMBLY_START = 11;
export const RECOVERY_TIME = 15;
export const CONTACT_CHAIN_WINDOW = .32;

export const MoonState = Object.freeze({
 ORBITING: "ORBITING", IMPACT: "IMPACT", FRAGMENTED: "FRAGMENTED", REASSEMBLING: "REASSEMBLING",
});

export const ORBITS = [
 [3.14,.08,.52,-.55,42,.08,1], [3.51,.14,1.04,.48,48,.69,-1],
 [3.78,.07,1.29,-.20,58,.365,1], [3.35,.13,1.11,-1.44,52,.267,-1],
 [3.72,.17,.64,.79,67,.54,1], [3.12,.07,1.32,.98,51,.85,1],
 [3.61,.13,.84,2.64,69,.342,-1], [3.55,.19,1.18,1.81,55,.56,1],
 [3.85,.09,1.26,2.66,75,.925,1], [3.55,.1,.69,-2.58,64,.58,-1],
 [3.85,.14,1.03,-.97,73,.71,1], [3.16,.08,.99,-.89,61,.49,1],
 [3.54,.14,.88,.79,57,.04,-1], [3.89,.1,1.2,1.7,78,.36,-1],
].map(([axis, eccentricity, tilt, node, period, phase, direction], i) => {
 const radius=.73*[.32,.27,.33,.29,.31,.26,.28,.33,.28,.29,.31,.27,.26,.29][i];
 const apoapsis=axis*(1+eccentricity);
 // Low passes clear the outer aurora, including the moon's own radius.
 const periapsis=PLANET_RADIUS*1.113+radius+.055+(i%4)*.045;
 return {axis:(apoapsis+periapsis)/2,eccentricity:(apoapsis-periapsis)/(apoapsis+periapsis),
  tilt,node,period,phase,direction,radius};
});

// Solve Kepler's equation so close passes are faster than distant ones.
export function orbitPosition(orbit, time, out) {
 const mean = ((orbit.phase + time / orbit.period * orbit.direction) % 1) * Math.PI * 2;
 let anomaly = mean;
 for (let i = 0; i < 4; i++) {
  anomaly -= (anomaly - orbit.eccentricity * Math.sin(anomaly) - mean) / (1 - orbit.eccentricity * Math.cos(anomaly));
 }
 const x = orbit.axis * (Math.cos(anomaly) - orbit.eccentricity);
 const minor = orbit.axis * Math.sqrt(1 - orbit.eccentricity ** 2) * Math.sin(anomaly);
 const y = minor * Math.cos(orbit.tilt);
 const c = Math.cos(orbit.node), s = Math.sin(orbit.node);
 out.x = c*x - s*y;
 out.y = s*x + c*y;
 out.z = minor * Math.sin(orbit.tilt);
 return out;
}

export function collisionEligible(moon, time, manipulated) {
 return moon.state === MoonState.ORBITING && time >= moon.cooldown && moon !== manipulated;
}

const difference = (a,b) => ({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const dot = (a,b) => a.x*b.x+a.y*b.y+a.z*b.z;
const scaled = (v,k) => ({x:v.x*k,y:v.y*k,z:v.z*k});
const velocityAt = (orbit,time) =>
 scaled(difference(orbitPosition(orbit,time+.01,{}),orbitPosition(orbit,time-.01,{})),50);

// Earliest inward crossing over this time step, including a pass between rendered frames.
export function firstContact(startA,endA,startB,endB,radius) {
 const d=difference(startB,startA);
 const v=difference(difference(endB,endA),d);
 const approach=dot(d,v), c=dot(d,d)-radius**2;
 if(approach>0)return null;
 if(c<0||c===0&&approach<0)return 0;
 if(approach===0)return null;
 const speedSquared=dot(v,v), discriminant=approach**2-speedSquared*c;
 if(discriminant<=0)return null;
 const hit=c/(-approach+Math.sqrt(discriminant));
 return hit<=1?hit:null;
}

export function impactResponse(a,b,radiusA,radiusB,velocityA,velocityB) {
 const separation=difference(b,a);
 const distance=Math.hypot(separation.x,separation.y,separation.z);
 const normal=distance>0?scaled(separation,1/distance):{x:1,y:0,z:0};
 const relative=difference(velocityA,velocityB), speed=Math.hypot(relative.x,relative.y,relative.z);
 const normalSpeed=Math.max(0,dot(relative,normal));
 const alignment=speed>0?normalSpeed/speed:0;
 // Equal density is a scene approximation. Resolve the normal impulse by inverse mass.
 const massA=radiusA**3, massB=radiusB**3, combined=massA+massB;
 const weightA=massA/combined, weightB=massB/combined;
 const energy=.5*weightA*weightB*normalSpeed**2;
 const kind=alignment<.48?"graze":energy<.016?"merge":energy<.026?"bounce":"fragment";
 const restitution=kind==="graze"?.62:kind==="bounce"?.38:.14;
 const impulse=(1+restitution)*normalSpeed;
 return {
  kind, normal, severity:Math.min(1,energy/.068),
  contact:{x:a.x+normal.x*radiusA,y:a.y+normal.y*radiusA,z:a.z+normal.z*radiusA},
  center:{x:a.x*weightA+b.x*weightB,y:a.y*weightA+b.y*weightB,z:a.z*weightA+b.z*weightB},
  drift:{x:velocityA.x*weightA+velocityB.x*weightB,
         y:velocityA.y*weightA+velocityB.y*weightB,z:velocityA.z*weightA+velocityB.z*weightB},
  outgoingA:difference(velocityA,scaled(normal,weightB*impulse)),
  outgoingB:difference(velocityB,scaled(normal,-weightA*impulse)),
 };
}

export function findOrbitalImpact(moons,from,to,manipulated) {
 if(to<=from)return null;
 const samples=moons.filter(moon=>collisionEligible(moon,from,manipulated))
  .map(moon=>({moon,orbit:ORBITS[moon.id],a:{},b:{}}));
 const contacts=[];
 // Look ahead only to assemble a near-simultaneous chain sharing an impacted body.
 // The first contact itself must occur inside the elapsed simulation step.
 for(const sample of samples)orbitPosition(sample.orbit,from,sample.a);
 for(let t=from;t<to+CONTACT_CHAIN_WINDOW;){
  const end=Math.min(t+.085,to+CONTACT_CHAIN_WINDOW);
  for(const sample of samples)orbitPosition(sample.orbit,end,sample.b);
  for(let i=0;i<samples.length;i++){
   const a=samples[i];
   for(let j=i+1;j<samples.length;j++){
    const b=samples[j];
    const fraction=firstContact(a.a,a.b,b.a,b.b,a.moon.radius+b.moon.radius);
    if(fraction===null)continue;
    const at=t+(end-t)*fraction;
    const positionA=orbitPosition(a.orbit,at,{}), positionB=orbitPosition(b.orbit,at,{});
    contacts.push({a:a.moon,b:b.moon,at,positionA,positionB,
     ...impactResponse(positionA,positionB,a.moon.radius,b.moon.radius,velocityAt(a.orbit,at),velocityAt(b.orbit,at))});
   }
  }
  for(const sample of samples)[sample.a,sample.b]=[sample.b,sample.a];
  if(end>=to&&!contacts.some(contact=>contact.at<=to))return null;
  t=end;
 }
 contacts.sort((a,b)=>a.at-b.at);
 const first=contacts[0];
 if(!first||first.at>to)return null;
 const chain=[first], bodies=new Map([[first.a,first],[first.b,first]]);
 for(const contact of contacts.slice(1)){
  if(contact.at-first.at>CONTACT_CHAIN_WINDOW)break;
  if(bodies.has(contact.a)===bodies.has(contact.b))continue;
  if(!bodies.has(contact.a))bodies.set(contact.a,contact);
  if(!bodies.has(contact.b))bodies.set(contact.b,contact);
  chain.push(contact);
 }
 return {...first,chain,bodies,
  kind:chain.length>1?"fragment":first.kind,
  severity:Math.min(1,Math.hypot(...chain.map(contact=>contact.severity)))};
}

export function moonStateAt(age) {
 if (age < IMPACT_END) return MoonState.IMPACT;
 if (age < REASSEMBLY_START) return MoonState.FRAGMENTED;
 if (age < RECOVERY_TIME) return MoonState.REASSEMBLING;
 return MoonState.ORBITING;
}

export function reconstructionWeight(age) {
 const t = Math.max(0, Math.min(1, (age - REASSEMBLY_START) / (RECOVERY_TIME - REASSEMBLY_START)));
 return t*t*(3-2*t);
}

// Project pointer coordinates onto an arcball, with a smooth extension outside its rim.
export function trackballPoint(x,y,out) {
 const squared=x*x+y*y;
 const z=squared<=.5?Math.sqrt(1-squared):.5/Math.sqrt(squared);
 const length=Math.hypot(x,y,z);
 out.x=x/length;
 out.y=y/length;
 out.z=z/length;
 return out;
}

export function movedPastThreshold(startX, startY, x, y, pointerType) {
 const threshold = pointerType === "touch" ? 9 : 5;
 return (x-startX)**2 + (y-startY)**2 >= threshold**2;
}

export function createPointerGesture(id, x, y, pointerType, target) {
 return {id, x, y, startX:x, startY:y, pointerType, target, moved:false};
}

export function advancePointerGesture(gesture, x, y) {
 if (!gesture.moved && !movedPastThreshold(gesture.startX, gesture.startY, x, y, gesture.pointerType)) return null;
 const delta = [x-gesture.x, y-gesture.y];
 Object.assign(gesture, {x, y, moved:true});
 return delta;
}

export function isPointerActivation(gesture, cancelled, target) {
 return !cancelled && !gesture.moved && gesture.target === target;
}

export function randomGenerator(seed) {
 return () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
 };
}
