/**
 * Cyberpunk theme: local swarm forces between particles.
 *
 * - repulsion below REP_R keeps particles from collapsing into one point;
 * - a weak cohesion hump between REP_R and COH_R pulls neighbours to a preferred spacing,
 *   which is what turns a resting swarm into several small clusters;
 * - limitAccel() caps the velocity change of one frame so no force can produce a spike.
 * Pure functions over typed arrays, no allocation.
 */

export const REP_R = 20;        // px: closer than this particles push each other away
export const COH_R = 54;        // px: farther than this they ignore each other
export const REP_K = 3200;      // px/s^2 at zero distance
export const COH_K = 150;       // px/s^2 at the peak of the cohesion hump
export const MAX_ACCEL = 7000;  // px/s^2: hard cap on the acceleration of one particle
export const MAX_PAIRS = 96;    // the swarm list is truncated here to bound the O(m^2) pass

/** Applies equal and opposite pair forces to the particles listed in idx[0..m). */
export function pairForces(
  px: Float32Array, py: Float32Array, pvx: Float32Array, pvy: Float32Array,
  idx: Int32Array, m: number, dt: number,
): void {
  const n = m < MAX_PAIRS ? m : MAX_PAIRS;
  const coh2 = COH_R * COH_R;
  for (let a = 0; a < n; a++) {
    const i = idx[a];
    for (let b = a + 1; b < n; b++) {
      const j = idx[b];
      let dx = px[j] - px[i], dy = py[j] - py[i];
      let d2 = dx * dx + dy * dy;
      if (d2 >= coh2) continue;
      if (d2 < 1e-4) { dx = ((i + j) & 1) ? 1 : -1; dy = 0.5; d2 = dx * dx + dy * dy; } // coincident: pick a direction
      const d = Math.sqrt(d2);
      // positive = push apart, negative = pull together
      const f = d < REP_R
        ? REP_K * (1 - d / REP_R)
        : -COH_K * Math.sin(Math.PI * (d - REP_R) / (COH_R - REP_R));
      const fx = (dx / d) * f * dt, fy = (dy / d) * f * dt;
      pvx[i] -= fx; pvy[i] -= fy;
      pvx[j] += fx; pvy[j] += fy;
    }
  }
}

/** Keeps |v - v0| within MAX_ACCEL * dt; (ovx, ovy) is the velocity before this frame's forces. */
export function limitAccel(pvx: Float32Array, pvy: Float32Array, i: number, ovx: number, ovy: number, dt: number): void {
  const dvx = pvx[i] - ovx, dvy = pvy[i] - ovy;
  const max = MAX_ACCEL * dt;
  const m2 = dvx * dvx + dvy * dvy;
  if (m2 > max * max) {
    const q = max / Math.sqrt(m2);
    pvx[i] = ovx + dvx * q; pvy[i] = ovy + dvy * q;
  }
}
