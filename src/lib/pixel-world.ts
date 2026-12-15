/**
 * Pixel world — the hero's pixel field lifted into 3D terrain.
 *
 * Renderer-agnostic model behind the playground's first-person world
 * (pixel-world-three.ts). Each cell of the grid is a column whose
 * height is its field value: islands rise into hills, their peach tops
 * become the peaks, the hero's slow swell lifts one hill high and click
 * ripples roll across as waves.
 *
 * The colour ramp mirrors the live hero (PixelField.astro): same stops,
 * same positions, flattened to opaque colours over the theme's ground so
 * lighting can shade them.
 *
 * Skill islands work as in the hero: every bright core the field grows is
 * tracked from birth to dissolve and carries one skill, dealt from a shuffled
 * deck; merges keep the bigger island's skill, splits deal a new one, and
 * islands are read before waves lift the cells so a wave never reshuffles.
 *
 * The grid wraps on both axes (noise, swell and waves all measure distance
 * around the torus), so a walker never reaches an edge.
 */
import { smooth, mulberry32 } from './pixel-field';

export type RGB = [number, number, number];
type Stop = [number, number, number, number];

// hero ramp — keep in sync with PixelField.astro
const STOP_AT = [0, 0.2, 0.4, 0.52, 0.64, 0.8];
const HERO_LIGHT: Stop[] = [
  [243, 240, 233, 0],
  [203, 218, 196, 0.4], // sage
  [217, 210, 239, 0.5], // lavender
  [242, 230, 188, 0.46], // butter
  [246, 217, 196, 0.52], // peach
  [246, 217, 196, 0.85], // peach, emphasized
];
const HERO_DARK: Stop[] = [
  [20, 20, 16, 0],
  [78, 101, 71, 0.34], // sage
  [88, 80, 132, 0.44], // lavender
  [120, 104, 58, 0.36], // butter
  [126, 88, 64, 0.4], // peach
  [126, 88, 64, 0.72], // peach, emphasized
];

export interface WorldTheme {
  night: boolean;
  /** page ground — the floor and the horizon colour */
  ground: RGB;
  /** sky gradient, top to horizon */
  skyTop: RGB;
  skyHorizon: RGB;
  /** opaque ramp, sampled with colorAt */
  stops: RGB[];
  /** key light (sun by day, moon by night) and the fill from the sky */
  sun: RGB;
  sunIntensity: number;
  ambient: RGB;
  ambientIntensity: number;
  /** night only: peach peaks glow on their own */
  glow: number;
}

const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

// flatten each translucent stop onto the ground it sits on in the hero; the
// paler light ramp gets a little more body so lighting has something to shade
const flatten = (stops: Stop[], ground: RGB, body: number): RGB[] =>
  stops.map(([r, g, b, a]) => mix(ground, [r, g, b], Math.min(1, a * body)));

export const DAY: WorldTheme = (() => {
  const ground: RGB = [243, 240, 233];
  return {
    night: false,
    ground,
    skyTop: mix(ground, [217, 210, 239], 0.55), // lavender haze
    skyHorizon: ground,
    stops: flatten(HERO_LIGHT, ground, 1.6),
    sun: [255, 244, 228], // warm afternoon
    sunIntensity: 0.75,
    ambient: [226, 228, 246],
    ambientIntensity: 0.55,
    glow: 0,
  };
})();

export const NIGHT: WorldTheme = (() => {
  const ground: RGB = [20, 20, 16];
  return {
    night: true,
    ground,
    skyTop: mix(ground, [88, 80, 132], 0.55), // lavender dusk
    skyHorizon: ground,
    stops: flatten(HERO_DARK, ground, 1.8),
    sun: [190, 200, 255], // cool moonlight
    sunIntensity: 0.9,
    ambient: [150, 142, 196],
    ambientIntensity: 1.1,
    glow: 1.4,
  };
})();

/** key light direction, degrees: azimuth around the up axis, elevation above the horizon */
export interface Light {
  azimuth: number;
  elevation: number;
}

export function colorAt(theme: WorldTheme, v: number): RGB {
  const c = Math.min(STOP_AT[STOP_AT.length - 1], Math.max(0, v));
  let i = 0;
  while (i < STOP_AT.length - 2 && c > STOP_AT[i + 1]) i++;
  const t = (c - STOP_AT[i]) / (STOP_AT[i + 1] - STOP_AT[i]);
  return mix(theme.stops[i], theme.stops[i + 1], t);
}

/** how far into the peach peak band a value sits, 0..1 — drives night glow */
export const peakness = (v: number) => smooth(Math.min(1, Math.max(0, (v - 0.66) / 0.14)));

export interface WorldOptions {
  cols?: number;
  rows?: number;
  seed?: number;
  /** tallest column, in cell widths */
  heightScale?: number;
  /** dealt one per island; none means no island tracking */
  skills?: string[];
}

// skill islands — same thresholds as the hero
const SKILL_LEVEL = 0.48;
const ISLAND_MIN_CELLS = 10;
const ISLAND_MATCH = 4; // cells a centre may jump between frames and keep its identity

export interface Island {
  skill: string;
  /** centre, in cells (wrapped into the grid) */
  x: number;
  y: number;
  size: number;
  /** tallest column in the island, in cell widths */
  top: number;
}

// hero motion constants, converted from px to cells (hero cell = 16px)
const CELLS_PER_NODE = 5; // hero: 10 noise nodes across 48 cells
const RIPPLE = { speed: 45, width: 7, life: 1.35, gain: 0.5 };
const BOOST = { cycle: 14, gain: 0.42 };
const MAX_RIPPLES = 6;

export interface World {
  cols: number;
  rows: number;
  heightScale: number;
  /** field value per cell, refreshed by update() */
  values: Float32Array;
  /** column height per cell, in cell widths */
  heights: Float32Array;
  update(t: number): void;
  /** send a wave from cell (x, y) at time t seconds */
  ripple(x: number, y: number, t: number): void;
  /** true while a wave is still rolling */
  busy(t: number): boolean;
  /** islands carrying a skill, refreshed by update() */
  islands: Island[];
  /** the island a cell belongs to, or null */
  islandAt(cell: number): Island | null;
}

export function createWorld(opts: WorldOptions = {}): World {
  const cols = opts.cols ?? 96;
  const rows = opts.rows ?? 96;
  const rand = opts.seed === undefined ? Math.random : mulberry32(opts.seed);

  // the hero's drifting value noise, on a node grid that wraps
  const NX = Math.max(2, Math.round(cols / CELLS_PER_NODE));
  const NY = Math.max(2, Math.round(rows / CELLS_PER_NODE));
  const phase = new Float32Array(NX * NY);
  const speed = new Float32Array(NX * NY);
  const bias = new Float32Array(NX * NY);
  for (let i = 0; i < NX * NY; i++) {
    phase[i] = rand() * Math.PI * 2;
    speed[i] = 0.15 + rand() * 0.25;
    bias[i] = rand() * 0.5;
  }
  const nodeV = new Float32Array(NX * NY);
  const drift = (x: number, y: number) => {
    const gx = (x / cols) * NX;
    const gy = (y / rows) * NY;
    const x0 = Math.floor(gx) % NX;
    const y0 = Math.floor(gy) % NY;
    const x1 = (x0 + 1) % NX;
    const y1 = (y0 + 1) % NY;
    const tx = smooth(gx - Math.floor(gx));
    const ty = smooth(gy - Math.floor(gy));
    const a = nodeV[y0 * NX + x0];
    const b = nodeV[y0 * NX + x1];
    const c = nodeV[y1 * NX + x0];
    const d = nodeV[y1 * NX + x1];
    const top = a + (b - a) * tx;
    const bot = c + (d - c) * tx;
    return top + (bot - top) * ty;
  };
  // shortest distance between two cells on the torus
  const dist = (ax: number, ay: number, bx: number, by: number) => {
    let dx = Math.abs(ax - bx);
    let dy = Math.abs(ay - by);
    if (dx > cols / 2) dx = cols - dx;
    if (dy > rows / 2) dy = rows - dy;
    return Math.hypot(dx, dy);
  };
  const values = new Float32Array(cols * rows);
  const heights = new Float32Array(cols * rows);
  const ripples: { x: number; y: number; t0: number }[] = [];

  // ---- skill islands ----
  const skills = opts.skills ?? [];
  const calm = new Float32Array(cols * rows); // value before waves
  const grid = new Int32Array(cols * rows); // clump index per cell, -1 for none
  type Clump = { x: number; y: number; size: number; top: number; owner: Island | null };
  let clumps: Clump[] = [];
  let islands: Island[] = [];
  let deck: string[] = [];
  const shuffle = <T,>(a: T[]) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // no skill repeats until the rest have been dealt, and a held one isn't dealt twice
  const deal = () => {
    if (!deck.length) {
      const held = new Set(islands.map((i) => i.skill));
      deck = shuffle(skills.filter((k) => !held.has(k)));
      if (!deck.length) deck = shuffle([...skills]);
    }
    return deck.pop()!;
  };
  const ux = new Float32Array(cols * rows); // unwrapped offsets, so a centre can straddle the wrap
  const uy = new Float32Array(cols * rows);
  const findIslands = () => {
    grid.fill(-1);
    clumps = [];
    const stack: number[] = [];
    for (let i = 0; i < calm.length; i++) {
      if (calm[i] <= SKILL_LEVEL || grid[i] >= 0) continue;
      const id = clumps.length;
      grid[i] = id;
      ux[i] = i % cols;
      uy[i] = (i / cols) | 0;
      stack.push(i);
      let sx = 0;
      let sy = 0;
      let n = 0;
      let top = 0;
      while (stack.length) {
        const j = stack.pop()!;
        const x = j % cols;
        const y = (j / cols) | 0;
        sx += ux[j];
        sy += uy[j];
        n++;
        top = Math.max(top, heights[j]);
        const visit = (k: number, dx: number, dy: number) => {
          if (calm[k] <= SKILL_LEVEL || grid[k] >= 0) return;
          grid[k] = id;
          ux[k] = ux[j] + dx;
          uy[k] = uy[j] + dy;
          stack.push(k);
        };
        visit(y * cols + ((x + cols - 1) % cols), -1, 0);
        visit(y * cols + ((x + 1) % cols), 1, 0);
        visit(((y + rows - 1) % rows) * cols + x, 0, -1);
        visit(((y + 1) % rows) * cols + x, 0, 1);
      }
      const wrapC = (v: number, m: number) => ((v % m) + m) % m;
      clumps.push({ x: wrapC(sx / n + 0.5, cols), y: wrapC(sy / n + 0.5, rows), size: n, top, owner: null });
    }

    // carry identities over: biggest islands claim first, so on a merge the
    // bigger one keeps its skill; on a split the other piece is dealt a new one
    const next: Island[] = [];
    for (const isl of islands.sort((a, b) => b.size - a.size)) {
      let c: Clump | null = clumps[grid[Math.floor(isl.y) * cols + Math.floor(isl.x)]] ?? null;
      if (!c || c.size < ISLAND_MIN_CELLS || c.owner) {
        c = null;
        let best = ISLAND_MATCH;
        for (const k of clumps) {
          if (k.size < ISLAND_MIN_CELLS || k.owner) continue;
          const d = dist(k.x, k.y, isl.x, isl.y);
          if (d < best) (best = d), (c = k);
        }
      }
      if (!c) continue; // dissolved, or swallowed by a bigger island
      c.owner = isl;
      Object.assign(isl, { x: c.x, y: c.y, size: c.size, top: c.top });
      next.push(isl);
    }
    for (const c of clumps) {
      if (c.size < ISLAND_MIN_CELLS || c.owner) continue;
      c.owner = { skill: deal(), x: c.x, y: c.y, size: c.size, top: c.top };
      next.push(c.owner);
    }
    islands = next;
    world.islands = islands;
  };

  let boostCycle = -1;
  let boostX = 0;
  let boostY = 0;
  const boostR = 14; // cells — the hero's swell on its 48×30 grid

  const world: World = {
    cols,
    rows,
    heightScale: opts.heightScale ?? 4,
    values,
    heights,
    islands: [],
    islandAt(cell) {
      if (!skills.length) return null;
      return clumps[grid[cell]]?.owner ?? null;
    },
    update(t) {
      const cycle = Math.floor(t / BOOST.cycle);
      if (cycle !== boostCycle) {
        boostCycle = cycle;
        boostX = rand() * cols;
        boostY = rand() * rows;
      }
      const swell = Math.sin(Math.PI * ((t % BOOST.cycle) / BOOST.cycle)) ** 2;
      for (let i = 0; i < nodeV.length; i++) {
        nodeV[i] = bias[i] + 0.5 * (0.5 + 0.5 * Math.sin(t * 2 * speed[i] + phase[i]));
      }
      while (ripples.length && t - ripples[0].t0 > RIPPLE.life) ripples.shift();

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const cx = x + 0.5;
          const cy = y + 0.5;
          let v = drift(x, y);
          const d = dist(cx, cy, boostX, boostY);
          if (d < boostR) v += BOOST.gain * swell * smooth(1 - d / boostR);
          // islands are read before waves lift the cells
          calm[y * cols + x] = v - 0.18;
          for (const r of ripples) {
            const e = t - r.t0;
            if (e < 0) continue;
            const band = Math.abs(dist(cx, cy, r.x, r.y) - e * RIPPLE.speed);
            if (band < RIPPLE.width) {
              v += Math.cos((band / RIPPLE.width) * (Math.PI / 2)) * (1 - e / RIPPLE.life) * RIPPLE.gain;
            }
          }
          const i = y * cols + x;
          v -= 0.18;
          values[i] = v;
          // a low floor everywhere, islands rising out of it
          heights[i] = 0.12 + smooth(Math.min(1, Math.max(0, (v - 0.18) / 0.7))) * world.heightScale;
        }
      }
      if (skills.length) findIslands();
    },
    ripple(x, y, t) {
      ripples.push({ x, y, t0: t });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
    },
    busy(t) {
      return ripples.some((r) => t - r.t0 < RIPPLE.life);
    },
  };
  return world;
}
