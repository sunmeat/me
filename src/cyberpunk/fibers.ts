/**
 * Cyberpunk theme: neural fibre network.
 *
 * Links between nearby particles are persistent objects, not a per-frame guess:
 *  - a link fades in quickly and fades out smoothly when it is no longer valid;
 *  - links are dense and long near the cursor, sparse and short elsewhere (distance,
 *    thinning hash and a per-particle degree cap all depend on the "heat" around the cursor);
 *  - a new link needs d < 0.9 * range, an existing one lives until d < range (hysteresis, no flicker);
 *  - light pulses run along links, hop to a neighbour link and sometimes branch in two;
 *  - every link has a stable colour channel (cyan / magenta / violet) and width class;
 *  - a click flashes the whole network and sends a few pulses out of the click point.
 *
 * Everything lives in typed arrays allocated in resize(); update() and draw() allocate nothing.
 * Lines are drawn in at most CH * LEVELS * 2 batched strokes, no DOM elements are involved.
 */

export interface FiberStyle {
  /** rgb triplets "r,g,b" for the cyan, magenta and violet channels */
  channels: readonly [string, string, string];
  /** rgb triplet of the travelling pulses (key colour) */
  pulse: string;
  /** alpha of the brightest line */
  peak: number;
}

const NEAR_D = 110;          // link range right next to the cursor (px)
const FAR_D = 84;            // link range on the rest of the screen
const NEAR2 = NEAR_D * NEAR_D;
const HEAT_R = 230;          // distance from the cursor where the heat is gone
const HEAT2 = HEAT_R * HEAT_R;
const KEEP_FAR = 58;         // % of candidate pairs allowed to link far from the cursor
const DEG_FAR = 3;           // links per particle far from the cursor
const DEG_NEAR = 6;          // links per particle at the cursor
const APPEAR = 16;           // 1/s: a new link is fully visible in about 60 ms
const DECAY = 5.5;           // 1/s: an obsolete link fades in about 180 ms
const BASE = 0.42;           // brightness of a far link relative to a hot one
const LEVELS = 4;            // alpha buckets
const CH = 3;
const BATCHES = CH * LEVELS * 2;
const WIDTHS = [0.6, 1.05] as const;
const MAX_HOPS = 4;
const BRANCH_P = 0.32;
const TAIL = 0.24;           // comet tail length as a fraction of a link
const SPRITE = 36;

// Forward neighbour cells (own cell, E, SW, S, SE): every particle pair is visited once.
const OFF_X = new Int8Array([0, 1, -1, 0, 1]);
const OFF_Y = new Int8Array([0, 0, 1, 1, 1]);

export class FiberNetwork {
  private cap = 0;
  private cols = 0;
  private rows = 0;
  private head = new Int32Array(0);
  private next = new Int32Array(0);
  private slot = new Int16Array(0);     // pair (a < b) -> link index, -1 when absent
  private deg = new Uint8Array(0);      // active links per particle
  private maxLinks = 0;
  private active = 0;
  private la = new Uint16Array(0);
  private lb = new Uint16Array(0);
  private lint = new Float32Array(0);   // eased visibility 0..1
  private lseen = new Uint32Array(0);   // frame stamp of the last frame the pair was a valid candidate
  private lheat = new Float32Array(0);
  private lfall = new Float32Array(0);  // 1 - d / range
  private lhash = new Uint32Array(0);
  private lbatch = new Uint8Array(0);
  private counts = new Int32Array(BATCHES);
  private starts = new Int32Array(BATCHES);
  private fillAt = new Int32Array(BATCHES);
  private seg = new Float32Array(0);
  private stamp = 0;

  private maxPulses = 0;
  private ua = new Uint16Array(0);
  private ub = new Uint16Array(0);
  private ut = new Float32Array(0);
  private us = new Float32Array(0);
  private uhops = new Uint8Array(0);
  private ulive = new Uint8Array(0);
  private hx = new Float32Array(0);
  private hy = new Float32Array(0);
  private spawnAcc = 0;
  private rateScale = 1;
  private cand = new Int32Array(4);
  private flashV = 0;

  private px: Float32Array = new Float32Array(0);
  private py: Float32Array = new Float32Array(0);
  private alive: Float32Array = new Float32Array(0);

  private styles: string[] = [];
  private pulseStroke = "";
  private pulseSprite: HTMLCanvasElement | null = null;

  /** Allocates every buffer. Call whenever the particle capacity, the screen size or the tier changes. */
  resize(particleCap: number, width: number, height: number, pulses: number): void {
    this.cap = particleCap;
    this.cols = Math.ceil(width / NEAR_D) + 1;
    this.rows = Math.ceil(height / NEAR_D) + 1;
    this.head = new Int32Array(this.cols * this.rows);
    this.next = new Int32Array(particleCap);
    this.slot = new Int16Array(particleCap * particleCap).fill(-1);
    this.deg = new Uint8Array(particleCap);
    this.maxLinks = particleCap * 3;
    const m = this.maxLinks;
    this.la = new Uint16Array(m); this.lb = new Uint16Array(m);
    this.lint = new Float32Array(m); this.lseen = new Uint32Array(m);
    this.lheat = new Float32Array(m); this.lfall = new Float32Array(m);
    this.lhash = new Uint32Array(m); this.lbatch = new Uint8Array(m);
    this.seg = new Float32Array(m * 4);
    this.active = 0;
    this.maxPulses = pulses;
    this.rateScale = pulses / 16;
    this.ua = new Uint16Array(pulses); this.ub = new Uint16Array(pulses);
    this.ut = new Float32Array(pulses); this.us = new Float32Array(pulses);
    this.uhops = new Uint8Array(pulses); this.ulive = new Uint8Array(pulses);
    this.hx = new Float32Array(pulses); this.hy = new Float32Array(pulses);
    this.spawnAcc = 0;
    this.flashV = 0;
  }

  /** Builds the cached stroke styles and the pulse sprite for a palette. Not part of the frame path. */
  setStyle(style: FiberStyle): void {
    this.styles = [];
    for (let c = 0; c < CH; c++) {
      for (let b = 0; b < LEVELS; b++) {
        this.styles.push(`rgba(${style.channels[c]},${(style.peak * ((b + 0.55) / LEVELS)).toFixed(3)})`);
      }
    }
    this.pulseStroke = `rgba(${style.pulse},0.85)`;
    const s = document.createElement("canvas");
    s.width = s.height = SPRITE;
    const c = s.getContext("2d");
    if (c) {
      const g = c.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2);
      g.addColorStop(0, "rgba(255,255,255,0.95)");
      g.addColorStop(0.22, `rgba(${style.pulse},1)`);
      g.addColorStop(0.55, `rgba(${style.pulse},0.3)`);
      g.addColorStop(1, `rgba(${style.pulse},0)`);
      c.fillStyle = g;
      c.fillRect(0, 0, SPRITE, SPRITE);
    }
    this.pulseSprite = s;
  }

  /** A particle was respawned somewhere else: its links and pulses no longer exist. */
  drop(i: number): void {
    if (this.deg.length > 0 && this.deg[i] > 0) {
      let k = 0;
      while (k < this.active) {
        if (this.la[k] === i || this.lb[k] === i) this.removeAt(k); else k++;
      }
    }
    this.killPulsesAt(i);
  }

  /** Click: the network flashes and a few pulses burst out of the click point. */
  flash(x: number, y: number): void {
    this.flashV = 1;
    let sent = 0;
    for (let k = 0; k < this.active && sent < 6; k++) {
      if (this.lint[k] < 0.5) continue;
      const a = this.la[k], b = this.lb[k];
      const dx = (this.px[a] + this.px[b]) * 0.5 - x, dy = (this.py[a] + this.py[b]) * 0.5 - y;
      if (dx * dx + dy * dy > 170 * 170) continue;
      const u = this.freePulse();
      if (u < 0) break;
      this.startPulse(u, a, b, 3.4 + Math.random() * 1.6, 0);
      sent++;
    }
  }

  /**
   * One simulation step: rebuilds the grid, finds links, eases their visibility and moves the pulses.
   * dt = 0 renders a static frame (links appear instantly, nothing moves).
   * `alive` is the per-particle opacity (0..1); heat is measured around (mx, my) when mouseOn is set.
   */
  update(dt: number, count: number, px: Float32Array, py: Float32Array, alive: Float32Array,
         mouseOn: boolean, mx: number, my: number, activity: number): void {
    this.px = px; this.py = py; this.alive = alive;
    const { head, next, lint, lseen, cols, rows } = this;
    const stamp = ++this.stamp;
    this.flashV = dt > 0 ? Math.max(0, this.flashV - dt / 0.35) : 0;

    head.fill(-1);
    for (let i = 0; i < count; i++) {
      const cx = Math.min(cols - 1, Math.max(0, (px[i] / NEAR_D) | 0));
      const cy = Math.min(rows - 1, Math.max(0, (py[i] / NEAR_D) | 0));
      const k = cy * cols + cx;
      next[i] = head[k];
      head[k] = i;
    }

    for (let i = 0; i < count; i++) {
      const cx = Math.min(cols - 1, Math.max(0, (px[i] / NEAR_D) | 0));
      const cy = Math.min(rows - 1, Math.max(0, (py[i] / NEAR_D) | 0));
      for (let o = 0; o < 5; o++) {
        const nx = cx + OFF_X[o], ny = cy + OFF_Y[o];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const same = o === 0;
        let j = head[ny * cols + nx];
        while (j !== -1) {
          if (!same || j > i) this.consider(i, j, mouseOn, mx, my, stamp, dt);
          j = next[j];
        }
      }
    }

    // ease visibility: seen links appear fast, unseen links fade and are removed
    let k = 0;
    while (k < this.active) {
      if (lseen[k] === stamp) {
        lint[k] = dt > 0 ? Math.min(1, lint[k] + dt * APPEAR) : 1;
        k++;
      } else {
        const v = lint[k] - dt * DECAY;
        if (v <= 0.02) this.removeAt(k);
        else { lint[k] = v; k++; }
      }
    }

    if (dt > 0 && this.maxPulses > 0) this.stepPulses(dt, mouseOn, activity);
  }

  /** Draws links in a few batched strokes, then the pulses. */
  draw(ctx: CanvasRenderingContext2D): void {
    if (this.active === 0 || this.styles.length === 0) return;
    const { la, lb, lint, lheat, lfall, lhash, lbatch, counts, starts, fillAt, seg, px, py, alive } = this;
    const boost = 1 + 0.9 * this.flashV;
    counts.fill(0);
    for (let k = 0; k < this.active; k++) {
      const v = lint[k];
      const a = la[k], b = lb[k];
      const heat = lheat[k];
      const life = alive[a] < alive[b] ? alive[a] : alive[b];
      const s = v * life * (lfall[k] > 0.05 ? lfall[k] : 0.05) * (BASE + (1 - BASE) * heat) * boost;
      if (s < 0.035) { lbatch[k] = 255; continue; }
      const bk = Math.min(LEVELS - 1, (s * LEVELS) | 0);
      const h = lhash[k];
      const r = (h >>> 8) % 100;
      const ch = r < 62 - 24 * heat ? 0 : r < 86 ? 1 : 2;     // more magenta (active energy) near the cursor
      const w = ((h >>> 16) & 1) | (heat > 0.55 ? 1 : 0);
      const id = (ch * LEVELS + bk) * 2 + w;
      lbatch[k] = id;
      counts[id]++;
    }
    let acc = 0;
    for (let id = 0; id < BATCHES; id++) { starts[id] = acc; fillAt[id] = acc; acc += counts[id]; }
    for (let k = 0; k < this.active; k++) {
      const id = lbatch[k];
      if (id === 255) continue;
      const a = la[k], b = lb[k];
      const at = fillAt[id]++ * 4;
      seg[at] = px[a]; seg[at + 1] = py[a]; seg[at + 2] = px[b]; seg[at + 3] = py[b];
    }
    for (let id = 0; id < BATCHES; id++) {
      const n = counts[id];
      if (n === 0) continue;
      ctx.lineWidth = WIDTHS[id & 1];
      ctx.strokeStyle = this.styles[id >> 1];
      ctx.beginPath();
      const end = (starts[id] + n) * 4;
      for (let p = starts[id] * 4; p < end; p += 4) { ctx.moveTo(seg[p], seg[p + 1]); ctx.lineTo(seg[p + 2], seg[p + 3]); }
      ctx.stroke();
    }
    this.drawPulses(ctx);
  }

  // ---------------------------------------------------------------- internals

  private consider(i: number, j: number, mouseOn: boolean, mx: number, my: number, stamp: number, dt: number): void {
    const { px, py, slot, deg, la, lb, lint, lseen, lheat, lfall, lhash, cap } = this;
    const dx = px[i] - px[j], dy = py[i] - py[j];
    const d2 = dx * dx + dy * dy;
    if (d2 >= NEAR2) return;
    let heat = 0;
    if (mouseOn) {
      const cx = (px[i] + px[j]) * 0.5 - mx, cy = (py[i] + py[j]) * 0.5 - my;
      const h2 = cx * cx + cy * cy;
      if (h2 < HEAT2) { const h = 1 - Math.sqrt(h2) / HEAT_R; heat = h * h * (3 - 2 * h); }
    }
    const range = FAR_D + (NEAR_D - FAR_D) * heat;
    const a = i < j ? i : j, b = i < j ? j : i;
    const key = a * cap + b;
    let s = slot[key];
    const lim = s >= 0 ? range : range * 0.9;
    if (d2 >= lim * lim) return;
    if (s < 0) {
      if (this.active >= this.maxLinks) return;
      const degCap = DEG_FAR + Math.round((DEG_NEAR - DEG_FAR) * heat);
      if (deg[a] >= degCap || deg[b] >= degCap) return;
      const h = (Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663)) >>> 0;
      if (h % 100 >= KEEP_FAR + (100 - KEEP_FAR) * heat) return;
      s = this.active++;
      la[s] = a; lb[s] = b; lhash[s] = h;
      lint[s] = dt > 0 ? 0 : 1;
      slot[key] = s;
      deg[a]++; deg[b]++;
    }
    lseen[s] = stamp;
    lheat[s] = heat;
    lfall[s] = 1 - Math.sqrt(d2) / range;
  }

  /** Swap-removes link k and keeps the pair table and degrees consistent. */
  private removeAt(k: number): void {
    const { la, lb, lint, lseen, lheat, lfall, lhash, slot, deg, cap } = this;
    deg[la[k]]--; deg[lb[k]]--;
    slot[la[k] * cap + lb[k]] = -1;
    const last = --this.active;
    if (k !== last) {
      la[k] = la[last]; lb[k] = lb[last]; lint[k] = lint[last]; lseen[k] = lseen[last];
      lheat[k] = lheat[last]; lfall[k] = lfall[last]; lhash[k] = lhash[last];
      slot[la[k] * cap + lb[k]] = k;
    }
  }

  private linkOf(a: number, b: number): number {
    return this.slot[a < b ? a * this.cap + b : b * this.cap + a];
  }

  private freePulse(): number {
    for (let u = 0; u < this.maxPulses; u++) if (!this.ulive[u]) return u;
    return -1;
  }

  private startPulse(u: number, a: number, b: number, speed: number, hops: number): void {
    this.ua[u] = a; this.ub[u] = b; this.ut[u] = 0; this.us[u] = speed; this.uhops[u] = hops; this.ulive[u] = 1;
  }

  private killPulsesAt(i: number): void {
    for (let u = 0; u < this.maxPulses; u++) if (this.ulive[u] && (this.ua[u] === i || this.ub[u] === i)) this.ulive[u] = 0;
  }

  private spawnPulse(): void {
    if (this.active < 8) return;
    const u = this.freePulse();
    if (u < 0) return;
    let best = -1, bestScore = -1;
    for (let n = 0; n < 4; n++) {
      const k = (Math.random() * this.active) | 0;
      if (this.lint[k] < 0.6) continue;
      const score = this.lheat[k] + Math.random() * 0.25;
      if (score > bestScore) { bestScore = score; best = k; }
    }
    if (best < 0) return;
    const flip = Math.random() < 0.5;
    this.startPulse(u, flip ? this.lb[best] : this.la[best], flip ? this.la[best] : this.lb[best], 1.7 + Math.random() * 1.9, 0);
  }

  private stepPulses(dt: number, mouseOn: boolean, activity: number): void {
    // ambient pulses, more of them while the cursor is moving
    this.spawnAcc = Math.min(3, this.spawnAcc + dt * (1.6 + 6 * activity + (mouseOn ? 1.4 : 0)) * this.rateScale);
    while (this.spawnAcc >= 1) { this.spawnAcc -= 1; this.spawnPulse(); }

    for (let u = 0; u < this.maxPulses; u++) {
      if (!this.ulive[u]) continue;
      const a = this.ua[u], b = this.ub[u];
      const k = this.linkOf(a, b);
      if (k < 0 || this.lint[k] < 0.2) { this.ulive[u] = 0; continue; }
      this.ut[u] += this.us[u] * dt;
      if (this.ut[u] >= 1) this.arrive(u);
    }
  }

  /** A pulse reached the end of its link: continue along a neighbour link, maybe branch, or die. */
  private arrive(u: number): void {
    const node = this.ub[u], prev = this.ua[u];
    const { la, lb, lint, cand } = this;
    let n = 0;
    for (let k = 0; k < this.active && n < 4; k++) {
      if (lint[k] < 0.5) continue;
      const other = la[k] === node ? lb[k] : lb[k] === node ? la[k] : -1;
      if (other < 0 || other === prev) continue;
      cand[n++] = other;
    }
    if (n === 0 || this.uhops[u] >= MAX_HOPS) { this.ulive[u] = 0; return; }
    const first = (Math.random() * n) | 0;
    const hops = this.uhops[u] + 1;
    const speed = this.us[u];
    this.startPulse(u, node, cand[first], speed, hops);
    if (n >= 2 && Math.random() < BRANCH_P) {
      const v = this.freePulse();
      if (v >= 0) {
        const second = (first + 1 + ((Math.random() * (n - 1)) | 0)) % n;
        this.startPulse(v, node, cand[second], speed * (0.9 + Math.random() * 0.4), hops);
      }
    }
  }

  private drawPulses(ctx: CanvasRenderingContext2D): void {
    const { ua, ub, ut, ulive, hx, hy, px, py, alive } = this;
    let any = false;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = this.pulseStroke;
    ctx.beginPath();
    for (let u = 0; u < this.maxPulses; u++) {
      if (!ulive[u]) continue;
      const a = ua[u], b = ub[u], t = ut[u] < 1 ? ut[u] : 1;
      const t0 = t > TAIL ? t - TAIL : 0;
      const dx = px[b] - px[a], dy = py[b] - py[a];
      hx[u] = px[a] + dx * t; hy[u] = py[a] + dy * t;
      ctx.moveTo(px[a] + dx * t0, py[a] + dy * t0);
      ctx.lineTo(hx[u], hy[u]);
      any = true;
    }
    if (!any) return;
    ctx.stroke();
    const sprite = this.pulseSprite;
    if (!sprite) return;
    for (let u = 0; u < this.maxPulses; u++) {
      if (!ulive[u]) continue;
      const life = alive[ua[u]] < alive[ub[u]] ? alive[ua[u]] : alive[ub[u]];
      ctx.globalAlpha = life;
      ctx.drawImage(sprite, hx[u] - SPRITE / 4, hy[u] - SPRITE / 4, SPRITE / 2, SPRITE / 2);
    }
    ctx.globalAlpha = 1;
  }
}
