/**
 * Cyberpunk theme: performance controller.
 *
 * Four quality tiers (low, medium, high, ultra) plus a hysteresis controller that
 * lowers the tier quickly when frames are slow and raises it back only after a long
 * stable stretch. After a failed promotion the required stretch doubles, so the
 * theme never flip-flops between two tiers. Pure logic, no DOM access.
 */

export type Tier = 0 | 1 | 2 | 3;
export const TIER_NAMES = ["low", "medium", "high", "ultra"] as const;

export interface TierConfig {
  /** Target particle count (further limited by the screen area). */
  particles: number;
  /** Upper bound for the canvas pixel ratio. */
  dprCap: number;
  /** 1 = a rain column per glyph cell, 2 = every second column. */
  rainStep: number;
  /** Rain trail length multiplier. */
  rainLen: number;
  /** Maximum number of light pulses travelling along fibres at once. */
  pulses: number;
}

export const TIERS: readonly TierConfig[] = [
  { particles: 48, dprCap: 1, rainStep: 3, rainLen: 0.55, pulses: 4 },
  { particles: 80, dprCap: 1, rainStep: 2, rainLen: 0.75, pulses: 8 },
  { particles: 120, dprCap: 1, rainStep: 1, rainLen: 0.9, pulses: 12 },
  { particles: 150, dprCap: 1, rainStep: 1, rainLen: 1, pulses: 16 },
];

/** Highest tier a device may reach. Touch devices and weak CPUs stay at medium. */
export function deviceCap(hasFinePointer: boolean, cores: number, memoryGb?: number): Tier {
  if (!hasFinePointer) return 1;
  if (cores <= 4 || (memoryGb !== undefined && memoryGb <= 2)) return 1;
  if (cores >= 8 && (memoryGb === undefined || memoryGb >= 8)) return 3;
  return 2;
}

/** Start one step below the cap (at most "high"); the controller promotes when it is safe. */
export function startTier(cap: Tier): Tier {
  return Math.min(cap, 1) as Tier;
}

export const WINDOW_FRAMES = 45;   // frames per measurement window
export const SLOW_MS = 21;         // window average above this is "slow" (below ~37 fps)
export const FAST_MS = 17.5;         // window average below this is "healthy" (about 55+ fps at 60 Hz)
export const DOWN_WINDOWS = 1;     // consecutive slow windows before dropping a tier
export const UP_WINDOWS = 12;       // consecutive healthy windows before promoting (about 7 s at 60 fps)
export const UP_WINDOWS_MAX = 40;  // back-off ceiling after failed promotions
const STALL_MS = 250;              // longer frames are tab switches or debugger pauses, not load
const SETTLE_FRAMES = 2;           // frames ignored after a rebuild (atlas and particles are rebuilt)

export class PerformanceController {
  tier: Tier;
  readonly cap: Tier;
  private frames = 0;
  private sum = 0;
  private slow = 0;
  private fast = 0;
  private skip = 0;
  private needFast = UP_WINDOWS;
  private windowsSinceChange = 0;
  private lastChangeWasUp = false;

  constructor(cap: Tier, initial: Tier = startTier(cap)) {
    this.cap = cap;
    this.tier = Math.min(initial, cap) as Tier;
  }

  /** Feed the raw time between two animation frames. Returns the new tier if it changed. */
  sample(frameMs: number): Tier | null {
    if (this.skip > 0) { this.skip--; return null; }
    if (!(frameMs > 0) || frameMs > STALL_MS) return null;
    this.sum += frameMs;
    if (++this.frames < WINDOW_FRAMES) return null;
    const avg = this.sum / this.frames;
    this.frames = 0; this.sum = 0;
    this.windowsSinceChange++;

    if (avg > SLOW_MS) {
      this.fast = 0;
      if (++this.slow >= DOWN_WINDOWS && this.tier > 0) {
        // A drop soon after a promotion means the higher tier is too heavy here: wait longer next time.
        if (this.lastChangeWasUp && this.windowsSinceChange <= this.needFast * 3) {
          this.needFast = Math.min(UP_WINDOWS_MAX, this.needFast * 2);
        }
        return this.change((this.tier - 1) as Tier, false);
      }
    } else if (avg < FAST_MS) {
      this.slow = 0;
      if (++this.fast >= this.needFast && this.tier < this.cap) {
        return this.change((this.tier + 1) as Tier, true);
      }
    } else {
      // middle band: neither clearly slow nor clearly healthy, streaks must be consecutive
      this.slow = 0; this.fast = 0;
    }
    return null;
  }

  /** Forget the running window (tab came back, layout was rebuilt). The tier is kept. */
  reset(): void {
    this.frames = 0; this.sum = 0; this.slow = 0; this.fast = 0;
    this.skip = SETTLE_FRAMES;
  }

  private change(next: Tier, up: boolean): Tier {
    this.tier = next;
    this.slow = 0; this.fast = 0;
    this.windowsSinceChange = 0;
    this.lastChangeWasUp = up;
    return next;
  }
}
