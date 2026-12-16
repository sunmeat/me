import { useEffect } from "react";
import { FiberNetwork, type FiberStyle } from "./cyberpunk/fibers";
import { PerformanceController, TIERS, deviceCap } from "./cyberpunk/performance";
import { MAX_PAIRS, limitAccel, pairForces } from "./cyberpunk/swarm";

/**
 * Cyberpunk festival theme: canvas effects, custom cursor and glitch headings.
 *
 * Everything below is created only while <html data-festival="cyberpunk"> is set
 * and is fully removed when the theme is switched off, so other themes pay no cost.
 * The visual styling lives in src/styles/themes/cyberpunk.css.
 *
 * Performance notes:
 *  - two canvases: rain behind the content, swarm + fibres above it (one clear and one composite each per frame);
 *  - rain glyphs are pre-rendered into a sprite atlas, so a frame is drawImage calls only;
 *  - fibres between particles live in src/cyberpunk/fibers.ts: persistent links on a spatial grid,
 *    stroked in at most 24 batches, with travelling pulses and branching;
 *  - time-based animation (stays fast on slow frames);
 *  - four adaptive quality tiers (src/cyberpunk/performance.ts) with slow-down and careful recovery;
 *  - the loop is stopped in hidden tabs and restarted without a physics jump;
 *  - no allocations in the per-frame path (columns are recycled in place, neighbour offsets are constants).
 */

const FESTIVAL = "cyberpunk";
const GLYPHS = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789<>/{}=+*";
const GLYPH_FONT = '"MS Gothic","Noto Sans Mono CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",monospace';
const HEADINGS = ".page h1, .page h2";
const INTERACTIVE = "a,button,summary,select,label,input,textarea,[role=button],.app-card,.site-card,.repo-card,.skill-card";
// Reading surfaces stay free of the magnetic swarm and its foreground trails.
const QUIET_SURFACES = ".advisor-chat,.advisor-result,.language-switcher__menu,input,textarea,.photo-lightbox";
const QUIET_MASKS = ".advisor-chat,.advisor-result,.language-switcher__menu,.about-card__photo-wrap";
const SHADES = 7; // 0 = glowing head, 1..6 = fading trail
// Neural magnetic swarm (px). Zones: core < CORE_R, swarm < SWARM_R, magnetic influence < INFLUENCE_R.
const CORE_R = 35;
const SWARM_R = 140;
const INFLUENCE_R = 260;
const MAX_SPEED = 760;      // px/s
const FAR_DOT = 0.45;       // opacity of particles far from the cursor (they float above the content)
const RING_LEN = 40;        // glyph ring buffer per rain column

type Palette = {
  head: string; headGlow: string; trail: string; rainAlpha: number;
  dots: [number, number, number][]; // rgb for cyan, magenta, mint particles
  dotAlpha: number;
  fiber: FiberStyle;
};

const DARK: Palette = {
  head: "#edf7ff", headGlow: "#00f0ff", trail: "0,240,255", rainAlpha: 0.62,
  dots: [[0, 240, 255], [255, 45, 150], [157, 78, 221]], dotAlpha: 1,
  fiber: { channels: ["0,240,255", "255,45,150", "157,78,221"], pulse: "252,238,10", peak: 0.8 },
};
const LIGHT: Palette = {
  head: "#a3085a", headGlow: "#c20a6b", trail: "0,112,138", rainAlpha: 0.3,
  dots: [[0, 112, 138], [194, 10, 107], [111, 47, 181]], dotAlpha: 0.9,
  fiber: { channels: ["0,112,138", "194,10,107", "111,47,181"], pulse: "138,106,0", peak: 0.62 },
};

type Column = { x: number; head: number; speed: number; len: number; ring: Uint8Array };

export function CyberpunkEffects() {
  useEffect(() => {
    const root = document.documentElement;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

    let teardown: (() => void) | null = null;

    const start = () => {
      const reduced = motion.matches;
      const hasCursor = finePointer.matches && !reduced;
      const cleanups: Array<() => void> = [];
      let isLight = false;
      let palette = isLight ? LIGHT : DARK;

      // ---------- DOM ----------
      const canvas = document.createElement("canvas");
      canvas.className = "cyber-canvas";
      canvas.setAttribute("aria-hidden", "true");
      const shapes = document.createElement("div");
      shapes.className = "cyber-shapes";
      shapes.setAttribute("aria-hidden", "true");
      shapes.innerHTML = '<i class="cyber-shape cyber-shape--1"></i><i class="cyber-shape cyber-shape--2"></i><i class="cyber-shape cyber-shape--3"></i><i class="cyber-shape cyber-shape--4"></i>';
      // Rain stays behind the content; the swarm and fibres live on a second canvas above it,
      // so they stay visible over opaque panels (pointer-events: none, hidden under modals by CSS).
      const front = document.createElement("canvas");
      front.className = "cyber-canvas cyber-canvas--front";
      front.setAttribute("aria-hidden", "true");
      document.body.prepend(canvas, front, shapes);
      cleanups.push(() => { canvas.remove(); front.remove(); shapes.remove(); });

      // Cursor elements are direct children of <body> with the maximum z-index,
      // so the ring and the dot stay visible above menus, dropdowns and modals.
      let ring: HTMLElement | null = null;
      let dot: HTMLElement | null = null;
      let pulse: HTMLElement | null = null;
      if (hasCursor) {
        ring = document.createElement("div");
        ring.className = "cyber-cursor";
        dot = document.createElement("div");
        dot.className = "cyber-cursor-dot";
        for (const el of [ring, dot]) el.setAttribute("aria-hidden", "true");
        pulse = document.createElement("i");
        pulse.className = "cyber-cursor-pulse";
        ring.append(pulse);
        document.body.append(ring, dot);
        root.classList.add("cyber-cursor-on");
        cleanups.push(() => { ring?.remove(); dot?.remove(); pulse = null; root.classList.remove("cyber-cursor-on"); });
      }

      const ctx = canvas.getContext("2d", { alpha: true });
      const fctx = front.getContext("2d", { alpha: true });
      if (!ctx || !fctx) { cleanups.forEach(fn => fn()); return () => undefined; }

      // ---------- state ----------
      let W = 0, H = 0, dpr = 1, fontSize = 16, cell = 22, pad = 3;
      const webglPage = /^\/dotnet(?:\/|$)/.test(window.location.pathname);
      const perf = new PerformanceController(deviceCap(
        hasCursor,
        navigator.hardwareConcurrency ?? 8,
        (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
      ));
      let cfg = TIERS[perf.tier];
      let mx = -9999, my = -9999, rx = -9999, ry = -9999, rAng = 0, rStretch = 1, ringLocked = false;
      let cvx = 0, cvy = 0, pmx = 0, pmy = 0, swarmT = 0; // cursor velocity (px/s) and swarm clock
      const RING_RATE = 75; // 1/s: ~13 ms time constant, ring settles within 2-3 frames
      let pointerSeen = false;
      let overQuietSurface = false;
      let raf = 0, last = 0, lastRain = 0;
      let columns: Column[] = [];
      let atlas: HTMLCanvasElement | null = null;
      const dotSprites: HTMLCanvasElement[] = [];

      // particles (structure of arrays)
      let count = 0, cap = 0;
      let px = new Float32Array(0), py = new Float32Array(0), pvx = new Float32Array(0), pvy = new Float32Array(0);
      let plife = new Float32Array(0), pmax = new Float32Array(0), psize = new Float32Array(0), phue = new Uint8Array(0);
      let palpha = new Float32Array(0); // per-particle opacity, shared by the dots and the fibres
      const swarmIdx = new Int32Array(MAX_PAIRS); // particles inside the swarm radius this frame
      const fibers = new FiberNetwork();

      // ---------- sprites ----------
      const buildAtlas = () => {
        const size = Math.ceil(cell * dpr);
        const a = document.createElement("canvas");
        a.width = size * GLYPHS.length;
        a.height = size * SHADES;
        const c = a.getContext("2d");
        if (!c) return;
        c.scale(dpr, dpr);
        c.font = `bold ${fontSize}px ${GLYPH_FONT}`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        for (let s = 0; s < SHADES; s++) {
          for (let g = 0; g < GLYPHS.length; g++) {
            const cx = (g * size) / dpr + cell / 2;
            const cy = (s * size) / dpr + cell / 2;
            if (s === 0) {
              c.shadowColor = palette.headGlow;
              c.shadowBlur = 9;
              c.fillStyle = palette.head;
              c.globalAlpha = Math.min(1, palette.rainAlpha + 0.38);
            } else {
              c.shadowBlur = 0;
              c.fillStyle = `rgb(${palette.trail})`;
              c.globalAlpha = palette.rainAlpha * Math.pow(1 - (s - 1) / SHADES, 1.5);
            }
            c.fillText(GLYPHS[g], cx, cy + 1);
          }
        }
        atlas = a;
      };

      const buildDotSprites = () => {
        dotSprites.length = 0;
        const size = 48;
        for (const [r, g, b] of palette.dots) {
          const s = document.createElement("canvas");
          s.width = s.height = size;
          const c = s.getContext("2d");
          if (!c) continue;
          const grad = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
          grad.addColorStop(0, `rgba(255,255,255,${isLight ? 0.55 : 0.95})`);
          grad.addColorStop(0.18, `rgba(${r},${g},${b},1)`);
          grad.addColorStop(0.5, `rgba(${r},${g},${b},${isLight ? 0.28 : 0.35})`);
          grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
          c.fillStyle = grad;
          c.fillRect(0, 0, size, size);
          dotSprites.push(s);
        }
      };

      // ---------- rain ----------
      // Recycles a column in place: no new objects or typed arrays while the loop is running.
      const resetColumn = (col: Column, scatter: boolean) => {
        const len = Math.round((10 + Math.random() * 16) * cfg.rainLen);
        const rows = Math.ceil(H / fontSize);
        col.len = len;
        col.head = scatter ? Math.random() * (rows + len) : -Math.random() * rows * 0.8 - len;
        col.speed = 9 + Math.random() * 17; // rows per second
        for (let k = 0; k < RING_LEN; k++) col.ring[k] = (Math.random() * GLYPHS.length) | 0;
      };

      const buildColumns = () => {
        columns = [];
        for (let x = 0; x * fontSize < W; x += cfg.rainStep) {
          const col: Column = { x: x * fontSize, head: 0, speed: 0, len: 0, ring: new Uint8Array(RING_LEN) };
          resetColumn(col, true);
          columns.push(col);
        }
      };

      const drawRain = (dt: number) => {
        if (!atlas) return;
        const src = Math.ceil(cell * dpr);
        for (const col of columns) {
          const prevRow = Math.floor(col.head);
          if (dt > 0) col.head += col.speed * dt;
          const row = Math.floor(col.head);
          for (let r = prevRow + 1; r <= row; r++) col.ring[((r % RING_LEN) + RING_LEN) % RING_LEN] = (Math.random() * GLYPHS.length) | 0;
          if (dt > 0 && Math.random() < 0.06) col.ring[(Math.random() * RING_LEN) | 0] = (Math.random() * GLYPHS.length) | 0; // flicker
          if ((row - col.len) * fontSize > H) { resetColumn(col, false); continue; }
          for (let k = 0; k < col.len; k++) {
            const r = row - k;
            const y = r * fontSize;
            if (y > H) continue;
            if (y < -fontSize) break;
            const shade = k === 0 ? 0 : 1 + Math.min(SHADES - 2, Math.floor((k / col.len) * (SHADES - 1)));
            const g = col.ring[((r % RING_LEN) + RING_LEN) % RING_LEN];
            ctx.drawImage(atlas, g * src, shade * src, src, src, col.x - pad, y - pad, cell, cell);
          }
        }
      };

      // ---------- particles ----------
      const spawn = (i: number, x = Math.random() * W, y = Math.random() * H) => {
        fibers.drop(i); // links and pulses of the previous particle are gone
        px[i] = x; py[i] = y;
        pvx[i] = (Math.random() - 0.5) * 0.9 * 60;
        pvy[i] = (Math.random() - 0.5) * 0.9 * 60;
        pmax[i] = plife[i] = 2 + Math.random() * 4; // seconds
        psize[i] = 0.6 + Math.random() * 2.2;
        const r = Math.random();
        phue[i] = r > 0.6 ? 0 : r > 0.3 ? 1 : 2;
      };

      const buildParticles = () => {
        const target = Math.min(cfg.particles, Math.max(hasCursor ? 48 : 20, Math.floor((W * H) / (webglPage ? 20000 : 15000))));
        cap = target + 40; // headroom for click bursts
        px = new Float32Array(cap); py = new Float32Array(cap); pvx = new Float32Array(cap); pvy = new Float32Array(cap);
        plife = new Float32Array(cap); pmax = new Float32Array(cap); psize = new Float32Array(cap); phue = new Uint8Array(cap);
        palpha = new Float32Array(cap);
        fibers.resize(cap, W, H, cfg.pulses);
        count = target;
        for (let i = 0; i < count; i++) spawn(i);
      };

      const burst = (x: number, y: number) => {
        // radial shockwave: nearby particles are thrown outward and the swarm pulls them back
        for (let i = 0; i < count; i++) {
          const dx = px[i] - x, dy = py[i] - y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 230) { const f = (1 - d / 230) * 620; pvx[i] += (dx / d) * f; pvy[i] += (dy / d) * f; }
        }
        for (let n = 0; n < 12; n++) {
          let i: number;
          if (count < cap) i = count++; else i = (Math.random() * count) | 0;
          spawn(i, x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 40);
          pvx[i] = (Math.random() - 0.5) * 6 * 60;
          pvy[i] = (Math.random() - 0.5) * 6 * 60;
          pmax[i] = plife[i] = 1.4;
        }
        fibers.flash(x, y); // lines flare up and a few pulses leave the click point
      };

      const drawParticles = (dt: number) => {
        const mouseOn = dt > 0 && hasCursor && pointerSeen && !overQuietSurface && mx >= 0 && my >= 0 && mx <= W && my <= H;
        const damp = Math.pow(0.98, dt * 60);
        swarmT += dt;
        if (mouseOn) {
          // local forces inside the swarm radius: repulsion keeps them apart, cohesion forms small clusters
          let m = 0;
          for (let i = 0; i < count && m < MAX_PAIRS; i++) {
            const dx = mx - px[i], dy = my - py[i];
            if (dx * dx + dy * dy < SWARM_R * SWARM_R) swarmIdx[m++] = i;
          }
          pairForces(px, py, pvx, pvy, swarmIdx, m, dt);
        }
        for (let i = 0; i < count; i++) {
          if (dt > 0) {
            const ovx = pvx[i], ovy = pvy[i];
            let near = false;
            if (mouseOn) {
              const dx = mx - px[i], dy = my - py[i];
              const d = Math.hypot(dx, dy);
              if (d > 0.5 && d < INFLUENCE_R) {
                const ux = dx / d, uy = dy / d; // unit vector to the cursor
                if (d >= SWARM_R) {
                  // magnetic influence: gentle, growing pull
                  const f = (INFLUENCE_R - d) / (INFLUENCE_R - SWARM_R);
                  pvx[i] += ux * 900 * f * dt; pvy[i] += uy * 900 * f * dt;
                } else {
                  near = true;
                  // each particle owns an orbit radius: every 4th lives in the energy core, the rest in the swarm shell
                  const h = (i * 37) % 100 / 100;
                  let r0 = i % 4 === 0 ? 6 + h * (CORE_R - 14) : CORE_R + 12 + h * (SWARM_R - CORE_R - 40);
                  r0 *= 1 + 0.07 * Math.sin(swarmT * 3.2 + i); // slow pulse
                  const ar = (d - r0) * 22; // spring towards the orbit
                  const dir = i % 5 === 0 ? -1 : 1;
                  const at = (i % 4 === 0 ? 150 : 260) * dir; // swirl, faster in the shell
                  pvx[i] += (ux * ar - uy * at) * dt; pvy[i] += (uy * ar + ux * at) * dt;
                  if (d < 9) { pvx[i] -= ux * 500 * dt; pvy[i] -= uy * 500 * dt; } // avoid collapsing into one point
                  // drag along with the cursor: beams stretch on fast moves, stragglers catch up
                  const follow = Math.min(1, dt * 7) * (1 - d / SWARM_R * 0.5);
                  pvx[i] += (cvx * 0.85 - pvx[i]) * follow * 0.5; pvy[i] += (cvy * 0.85 - pvy[i]) * follow * 0.5;
                }
                if (plife[i] < pmax[i]) plife[i] = Math.min(pmax[i], plife[i] + dt * 1.4); // swarm members stay alive
              }
            }
            limitAccel(pvx, pvy, i, ovx, ovy, dt);
            const nearDamp = near ? Math.exp(-dt * 5) : damp;
            pvx[i] *= nearDamp; pvy[i] *= nearDamp;
            const sp2 = pvx[i] * pvx[i] + pvy[i] * pvy[i];
            if (sp2 > MAX_SPEED * MAX_SPEED) { const q = MAX_SPEED / Math.sqrt(sp2); pvx[i] *= q; pvy[i] *= q; }
            px[i] += pvx[i] * dt; py[i] += pvy[i] * dt;
            plife[i] -= dt;
            if (px[i] < 0 || px[i] > W || py[i] < 0 || py[i] > H || plife[i] <= 0) spawn(i);
          }
        }

        // opacity per particle: fades out at the end of its life; shared by fibres and dots
        for (let i = 0; i < count; i++) palpha[i] = Math.min(1, plife[i] / pmax[i] * 1.6);

        // fibres: persistent links, travelling pulses (see src/cyberpunk/fibers.ts)
        const activity = Math.min(1, Math.hypot(cvx, cvy) / 700);
        fibers.update(dt, count, px, py, palpha, mouseOn, mx, my, activity);
        fibers.draw(fctx);

        // glowing dots: they float above the content, so the far field is dimmed and the swarm is full strength
        for (let i = 0; i < count; i++) {
          const sprite = dotSprites[phue[i]];
          if (!sprite) continue;
          let k = FAR_DOT;
          if (mouseOn) {
            const dx = px[i] - mx, dy = py[i] - my;
            const d2 = dx * dx + dy * dy;
            if (d2 < INFLUENCE_R * INFLUENCE_R) k = FAR_DOT + (1 - FAR_DOT) * (1 - Math.sqrt(d2) / INFLUENCE_R);
          }
          const size = psize[i] * 7.5;
          fctx.globalAlpha = palpha[i] * palette.dotAlpha * k;
          fctx.drawImage(sprite, px[i] - size / 2, py[i] - size / 2, size, size);
        }
        fctx.globalAlpha = 1;
      };

      // Keep foreground particles and fibres away from sidebar labels and lesson text.
      // Measure at most every 100 ms (including during sidebar resize/scroll), not per frame.
      let quietRects: Array<{ x: number; y: number; width: number; height: number }> = [];
      let lastQuietMeasure = -Infinity;
      const clearQuietSurfaces = (time: number) => {
        if (time - lastQuietMeasure >= 250) {
          lastQuietMeasure = time;
          quietRects = Array.from(document.querySelectorAll<HTMLElement>(QUIET_MASKS), el => {
            const rect = el.getBoundingClientRect();
            return { x: rect.left - 8, y: rect.top - 8, width: rect.width + 16, height: rect.height + 16 };
          }).filter(rect => rect.x < W && rect.y < H && rect.x + rect.width > 0 && rect.y + rect.height > 0);
        }
        for (const rect of quietRects) fctx.clearRect(rect.x, rect.y, rect.width, rect.height);
      };

      // ---------- layout ----------
      const layout = (force = false) => {
        const w = window.innerWidth, h = window.innerHeight;
        if (!force && W && Math.abs(w - W) < 2 && Math.abs(h - H) < 150) return;
        W = w; H = h;
        // The full-screen effect is deliberately rendered at CSS-pixel resolution.
        dpr = Math.min(window.devicePixelRatio || 1, cfg.dprCap, webglPage ? .75 : 1);
        fontSize = W < 600 ? 14 : 16;
        pad = 3;
        cell = fontSize + pad * 2;
        canvas.width = Math.ceil(W * dpr);
        canvas.height = Math.ceil(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        front.width = canvas.width;
        front.height = canvas.height;
        fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        buildAtlas();
        buildDotSprites();
        fibers.setStyle(palette.fiber);
        buildColumns();
        buildParticles();
        lastQuietMeasure = -Infinity;
        lastRain = 0;
        if (reduced) renderStatic();
      };

      const renderStatic = () => {
        ctx.clearRect(0, 0, W, H);
        fctx.clearRect(0, 0, W, H);
        drawRain(0);
        drawParticles(0);
        clearQuietSurfaces(performance.now());
      };

      // ---------- main loop ----------
      const frame = (t: number) => {
        raf = requestAnimationFrame(frame);
        const rawMs = t - last;
        const dtMs = Math.min(rawMs, 100); // physics never sees a long frame as one huge step
        last = t;
        const dt = dtMs / 1000;

        if (ring && pointerSeen) {
          // Frame-time based smoothing: same feel at 60/120/144 Hz, tiny trailing inertia only.
          const k = 1 - Math.exp(-dt * RING_RATE);
          const ox = mx - rx, oy = my - ry;
          rx += ox * k; ry += oy * k;
          // Slight stretch along the motion direction proportional to the remaining lag.
          const lag = Math.hypot(ox, oy);
          const target = 1 + Math.min(lag / 90, 0.35);
          rStretch += (target - rStretch) * (1 - Math.exp(-dt * 30));
          if (lag > 2) rAng = Math.atan2(oy, ox);
          // The targeting frame over interactive elements stays axis-aligned.
          ring.style.transform = ringLocked
            ? `translate3d(${rx.toFixed(2)}px,${ry.toFixed(2)}px,0)`
            : `translate3d(${rx.toFixed(2)}px,${ry.toFixed(2)}px,0) rotate(${rAng.toFixed(3)}rad) scale(${rStretch.toFixed(3)},${(1 / Math.sqrt(rStretch)).toFixed(3)})`;
        }

        if (pointerSeen && dt > 0) {
          const kv = 1 - Math.exp(-dt * 14);
          cvx += (Math.max(-1500, Math.min(1500, (mx - pmx) / dt)) - cvx) * kv;
          cvy += (Math.max(-1500, Math.min(1500, (my - pmy) / dt)) - cvy) * kv;
        }
        pmx = mx; pmy = my;

        // Rain does not need the same refresh rate as the interactive swarm.
        if (!lastRain || t - lastRain >= 1000 / (webglPage ? 15 : 24) - 2) {
          const rainDt = lastRain ? Math.min((t - lastRain) / 1000, .12) : dt;
          lastRain = t;
          ctx.clearRect(0, 0, W, H);
          drawRain(rainDt);
        }
        fctx.clearRect(0, 0, W, H);
        drawParticles(dt);
        clearQuietSurfaces(t);

        // adaptive quality: drop fast when slow, climb back only after a long stable stretch
        const next = perf.sample(rawMs);
        if (next !== null) { cfg = TIERS[next]; layout(true); perf.reset(); }
      };

      // The loop runs only while the tab is visible; coming back never produces a physics jump.
      const stopLoop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
      const startLoop = () => {
        if (raf || reduced || document.hidden) return;
        last = performance.now();
        lastRain = 0;
        pmx = mx; pmy = my; cvx = cvy = 0;
        perf.reset();
        raf = requestAnimationFrame(frame);
      };

      // ---------- events ----------
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        mx = e.clientX; my = e.clientY;
        overQuietSurface = Boolean((e.target as Element | null)?.closest?.(QUIET_SURFACES));
        if (!pointerSeen) { pointerSeen = true; rx = mx; ry = my; pmx = mx; pmy = my; cvx = cvy = 0; ring?.classList.add("is-visible"); dot?.classList.add("is-visible"); }
        if (reduced && ring) ring.style.transform = `translate3d(${mx}px,${my}px,0)`;
        if (dot) dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
      };
      const onOver = (e: PointerEvent) => {
        const hit = (e.target as Element | null)?.closest?.(INTERACTIVE);
        ringLocked = Boolean(hit);
        ring?.classList.toggle("is-large", ringLocked);
        dot?.classList.toggle("is-large", Boolean(hit));
      };
      const onDown = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        ring?.classList.add("is-down");
        pulse?.animate(
          [{ transform: "scale(1)", opacity: 0.9 }, { transform: "scale(2.6)", opacity: 0 }],
          { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" }
        );
        if (!reduced && !(e.target as Element | null)?.closest?.(QUIET_SURFACES)) burst(e.clientX, e.clientY);
      };
      const onUp = () => ring?.classList.remove("is-down");
      const onOut = (e: MouseEvent) => {
        if (e.relatedTarget) return;
        pointerSeen = false; overQuietSurface = false; mx = my = -9999;
        ring?.classList.remove("is-visible"); dot?.classList.remove("is-visible");
      };
      const onVisibility = () => { if (document.hidden) stopLoop(); else startLoop(); };
      let resizeRaf = 0;
      const onResize = () => { cancelAnimationFrame(resizeRaf); resizeRaf = requestAnimationFrame(() => layout()); };

      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerover", onOver, { passive: true });
      document.addEventListener("pointerdown", onDown, { passive: true });
      document.addEventListener("pointerup", onUp, { passive: true });
      document.addEventListener("mouseout", onOut);
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("resize", onResize);
      cleanups.push(() => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerover", onOver);
        document.removeEventListener("pointerdown", onDown);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("mouseout", onOut);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("resize", onResize);
        stopLoop();
        cancelAnimationFrame(resizeRaf);
      });

      // ---------- glitch headings ----------
      const headingText = new WeakMap<HTMLElement,string>();
      const decorate = () => {
        document.querySelectorAll<HTMLElement>(HEADINGS).forEach(el => {
          // Avoid forced layout reads on every news, translation or chat update.
          const raw = el.textContent ?? "";
          if (headingText.get(el) === raw) return;
          headingText.set(el, raw);
          const text = (el.innerText ?? raw).replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
          if (!text) return;
          if (el.dataset.cyberText !== text) el.dataset.cyberText = text;
          el.classList.add("cyber-glitch");
        });
      };
      let decorateTimer = 0;
      const scheduleDecorate = () => { window.clearTimeout(decorateTimer); decorateTimer = window.setTimeout(decorate, 250); };
      const content = document.getElementById("root") ?? document.body;
      const headingObserver = new MutationObserver(scheduleDecorate);
      headingObserver.observe(content, { childList: true, subtree: true, characterData: true });
      decorate();
      cleanups.push(() => { headingObserver.disconnect(); window.clearTimeout(decorateTimer); document.querySelectorAll<HTMLElement>(HEADINGS).forEach(el => { el.classList.remove("cyber-glitch"); delete el.dataset.cyberText; }); });

      // ---------- light / dark switch while running ----------
      const themeObserver = new MutationObserver(() => {
        const nextLight = false;
        if (nextLight === isLight) return;
        isLight = nextLight;
        palette = isLight ? LIGHT : DARK;
        buildAtlas();
        buildDotSprites();
        fibers.setStyle(palette.fiber);
        if (reduced) renderStatic();
      });
      themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
      cleanups.push(() => themeObserver.disconnect());

      layout(true);
      startLoop();

      return () => { for (const fn of cleanups.reverse()) fn(); };
    };

    const sync = () => {
      const should = root.dataset.jpCyberpunk === FESTIVAL;
      if (should && !teardown) teardown = start();
      else if (!should && teardown) { teardown(); teardown = null; }
    };
    // A change of motion preference or pointer type rebuilds the effects.
    const rebuild = () => { if (teardown) { teardown(); teardown = null; } sync(); };

    const attrObserver = new MutationObserver(sync);
    attrObserver.observe(root, { attributes: true, attributeFilter: ["data-jp-cyberpunk"] });
    motion.addEventListener("change", rebuild);
    finePointer.addEventListener("change", rebuild);
    sync();

    return () => {
      attrObserver.disconnect();
      motion.removeEventListener("change", rebuild);
      finePointer.removeEventListener("change", rebuild);
      if (teardown) { teardown(); teardown = null; }
    };
  }, []);

  return null;
}
