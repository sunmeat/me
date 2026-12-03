// Distances are in scene units. Time is in seconds of visible simulation.
export const PLANET_RADIUS = 1.78;
export const CAMERA_Z = 10.6;
export const IMPACT_END = 0.5;
export const REASSEMBLY_START = 11;
export const RECOVERY_TIME = 15;
export const COLLISION_COOLDOWN = 22;
export const SYSTEM_COLLISION_INTERVAL = 22;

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
].map(([axis, eccentricity, tilt, node, period, phase, direction], i) => ({
 axis, eccentricity, tilt, node, period, phase, direction, radius: [.32,.27,.33,.29,.31,.26,.28,.33,.28,.29,.31,.27,.26,.29][i],
}));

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

export function spheresIntersect(a, b, radius) {
 return (a.x-b.x)**2 + (a.y-b.y)**2 + (a.z-b.z)**2 < radius**2;
}

export function collisionEligible(moon, time, manipulated) {
 return moon.state === MoonState.ORBITING && time >= moon.cooldown && moon !== manipulated;
}

export function findCollision(moons, time, manipulated) {
 for (let i = 0; i < moons.length; i++) {
  const a = moons[i];
  if (!collisionEligible(a,time,manipulated)) continue;
  for (let j = i+1; j < moons.length; j++) {
   const b = moons[j];
   if (collisionEligible(b,time,manipulated) &&
       spheresIntersect(a.mesh.position,b.mesh.position,a.radius+b.radius)) return [a,b];
  }
 }
 return null;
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
