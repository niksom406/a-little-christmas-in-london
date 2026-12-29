import { rrect, seeded, type Loop } from "../WinterVillage/plan";

/**
 * The plan of London inside the snow globe, in metres. x runs east, z runs south. No three.js, no DOM.
 * It is the real map, squeezed: the Thames comes up past Westminster, bends east by the Eye and leaves under Tower Bridge;
 * Regent Street sweeps down to Whitehall, Carnaby Street runs beside it, Covent Garden lies to the east above the river.
 */

export type Turned = { x: number; z: number; turn: number };
export interface Path extends Loop {
  /** The closest point: how far along, and how far to the left (+) or right (-) of the way it runs. */
  near(x: number, z: number): { s: number; d: number };
  closed: boolean;
}

/** A smooth way through some points, travelled at a steady speed. */
export function curve(pts: [number, number][], closed: boolean): Path {
  const n = pts.length;
  const at = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  const p: [number, number][] = [];
  const parts = 14;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < parts; j++) {
      const t = j / parts;
      p.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)) as [number, number]);
    }
  }
  p.push(closed ? p[0] : pts[n - 1]);
  const far = [0];
  for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const length = far[far.length - 1];
  return {
    length,
    closed,
    at(s) {
      s = closed ? ((s % length) + length) % length : Math.max(0, Math.min(length - 1e-6, s));
      let [lo, hi] = [0, p.length - 1];
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (far[m] > s) hi = m;
        else lo = m;
      }
      const [a, b] = [p[lo], p[hi]];
      const l = far[hi] - far[lo] || 1;
      const t = (s - far[lo]) / l;
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l };
    },
    near(x, z) {
      let [best, s, d] = [Infinity, 0, 0];
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]];
        const [ux, uz] = [b[0] - a[0], b[1] - a[1]];
        const l2 = ux * ux + uz * uz || 1e-9;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / l2));
        const [ex, ez] = [x - a[0] - ux * t, z - a[1] - uz * t];
        const q = ex * ex + ez * ez;
        if (q < best) {
          best = q;
          s = far[i - 1] + t * Math.sqrt(l2);
          d = Math.sqrt(q) * (ex * uz - ez * ux >= 0 ? 1 : -1);
        }
      }
      return { s, d };
    },
  };
}
/** A point beside a path: `off` to its left. */
export const beside = (p: Loop, s: number, off: number) => {
  const q = p.at(s);
  return { x: q.x + q.dz * off, z: q.z - q.dx * off, dx: q.dx, dz: q.dz };
};

/** The city stands on a disc of snow under glass. */
export const DISC = 86;
export const GLASS = { y: 16, r: 96 };

/* ───────────── the river ───────────── */

export const THAMES = curve([[2, 104], [2, 74], [2, 48], [5, 24], [15, 4], [34, -8], [62, -12], [104, -12]], false);
export const WATER = -2.1;
/** Half its width: narrow at Westminster, wider towards the sea. */
export const half = (s: number) => 8 + 3 * Math.min(1, Math.max(0, (s / THAMES.length - 0.35) / 0.35));
/** How far a point is from the water (below zero: in it). */
export function offWater(x: number, z: number) {
  const { s, d } = THAMES.near(x, z);
  return Math.abs(d) - half(s);
}

/* ───────────── the road: one ring, over both bridges ───────────── */

export const ROAD = 3.4;
export const KERB = 0.12;
/** From the middle of the road to the house fronts. */
export const FRONT = 6.6;
export const RING = curve(
  [[-46, -44], [-46, -26], [-40, -10], [-28, 0], [-21, 11], [-20, 26], [-18.5, 37], [-12, 43.4], [0, 44], [14, 44], [28, 45], [46, 42], [58, 30], [62, 14], [62, 0], [62, -12], [62, -26], [57, -41], [45, -53], [28, -60], [4, -62], [-20, -61], [-38, -56]],
  true
);
const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};
/** The road climbs a little to cross the river. */
export const deck = (s: number) => {
  const q = RING.at(s);
  return 0.85 * smooth((6 - offWater(q.x, q.z)) / 12);
};
/** On a bridge, or on the last steps of land before it. */
export const onBridge = (x: number, z: number) => Math.abs(RING.near(x, z).d) < 6.1 && offWater(x, z) < 6;

export function ground(x: number, z: number) {
  const { s, d } = RING.near(x, z);
  const a = Math.abs(d);
  if (a > 6.1) return KERB + onSteps(x, z);
  return deck(s) + (a > ROAD ? KERB : 0);
}

/** The same for the sole of a boot, which feels every single step up to the red door (see the three steps in townhouse.ts). */
export function footing(x: number, z: number) {
  const { s, d } = RING.near(x, z);
  const a = Math.abs(d);
  if (a <= 6.1) return deck(s) + (a > ROAD ? KERB : 0);
  const [dx, dz, c, n] = [x - TOWNHOUSE.x, z - TOWNHOUSE.z, Math.cos(TOWNHOUSE.turn), Math.sin(TOWNHOUSE.turn)];
  const [side, out] = [Math.abs(dx * c - dz * n), dx * n + dz * c];
  if (side > STEPS.side || out < -4.2) return KERB;
  return KERB + (out > 1.96 ? 0 : out > 1.66 ? 0.17 : out > 1.36 ? 0.34 : 0.51);
}

/* ───────────── districts, and the levers that light them ───────────── */

export type DistrictId = "regent" | "carnaby" | "covent" | "westminster" | "southbank";
/** `lever` is where the lamplighter's post stands; `look` is how the district is seen from above: aim, distance, turn, tilt. */
export const DISTRICTS: { id: DistrictId; lever: Turned; look: { x: number; y: number; z: number; dist: number; az: number; el: number } }[] = [
  { id: "regent", lever: { x: -36, z: -13, turn: 0.66 }, look: { x: -43, y: 6, z: -22, dist: 34, az: 0.55, el: 0.34 } },
  { id: "carnaby", lever: { x: -21.5, z: -20.6, turn: 0 }, look: { x: -21.5, y: 4, z: -33, dist: 27, az: 0.12, el: 0.36 } },
  { id: "covent", lever: { x: 10, z: -27.4, turn: 0.3 }, look: { x: 17, y: 4, z: -37, dist: 38, az: 0.18, el: 0.38 } },
  { id: "westminster", lever: { x: -28, z: 44, turn: -2.21 }, look: { x: -14, y: 14, z: 50, dist: 50, az: 0.95, el: 0.2 } },
  { id: "southbank", lever: { x: 30.5, z: 9.6, turn: 2.9 }, look: { x: 23, y: 10, z: 18, dist: 50, az: 2.5, el: 0.26 } },
];
/** Numbers the shaders use: 0-4 the districts, 5 the finale (Tower Bridge, the buses), 6 what always glows, 7 the living room of the ending. */
export const ZONE = { regent: 0, carnaby: 1, covent: 2, westminster: 3, southbank: 4, all: 5, always: 6, home: 7 } as const;

/* ───────────── houses ───────────── */

export type House = "regent" | "georgian" | "carnaby" | "stucco";
/** Width, depth, height of each kind. */
export const SIZE: Record<House, [number, number, number]> = { regent: [7, 7, 16], georgian: [6, 7, 12.4], carnaby: [4.8, 6, 9.8], stucco: [6.2, 7, 12.2] };
export interface Plot extends Turned {
  kind: House;
  /** Which of the kind's two versions, and how wide, tall and deep against the kind's own size. */
  v: 0 | 1;
  sx: number;
  sy: number;
  sz: number;
  tint: string;
  zone: number;
}
/** x, z is the middle of the front, at the pavement; `turn` is the way it looks. */
const TINTS: Record<House, string[]> = {
  regent: ["#d9cfba", "#e0d7c4", "#d2c6ae", "#dcd3c2"],
  georgian: ["#8d4a38", "#a3604a", "#c2a06f", "#7d4234", "#b08a5c", "#94523f"],
  carnaby: ["#3f7f8c", "#c8563f", "#e0a83c", "#5a6fa8", "#c9788a", "#4f8a5b", "#e8dcc4", "#7a5290"],
  stucco: ["#ece7da", "#e6dfd0", "#efe9e2", "#e2d8c6"],
};
export const PLOTS: Plot[] = [];
const dice = seeded(2025);
const add = (kind: House, at: Turned, wide: number, zone: number, deep = 1) => {
  const n = PLOTS.length;
  const tints = TINTS[kind];
  PLOTS.push({ ...at, kind, v: (n % 2) as 0 | 1, sx: wide / SIZE[kind][0], sy: kind === "regent" ? 1 : 0.93 + dice() * 0.15, sz: deep, tint: tints[(n * 3 + Math.floor(dice() * 2)) % tints.length], zone });
};
/** Houses side by side along a line of points: each front runs from corner to corner, so a curved street has no gaps. */
function terrace(kind: House, line: (f: number) => { x: number; z: number }, length: number, zone: (x: number, z: number) => number, deep = 1) {
  const n = Math.max(1, Math.round(length / SIZE[kind][0]));
  for (let i = 0; i < n; i++) {
    const [a, b] = [line(i / n), line((i + 1) / n)];
    const [x, z] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
    // seen from the street, a lies to the right
    add(kind, { x, z, turn: Math.atan2(-(b.z - a.z), b.x - a.x) }, Math.hypot(b.x - a.x, b.z - a.z), zone(x, z), deep);
  }
}
/** Along the ring, on its left (1) or right (-1), between two places. */
function street(kind: House, from: [number, number], to: [number, number], side: 1 | -1, zone: (x: number, z: number) => number) {
  const [s0, s1] = [RING.near(...from).s, RING.near(...to).s];
  const run = ((s1 - s0) % RING.length + RING.length) % RING.length;
  let long = 0;
  for (let i = 0; i < 40; i++) {
    const [a, b] = [beside(RING, s0 + (run * i) / 40, side * FRONT), beside(RING, s0 + (run * (i + 1)) / 40, side * FRONT)];
    long += Math.hypot(b.x - a.x, b.z - a.z);
  }
  terrace(kind, (f) => beside(RING, s0 + run * (side > 0 ? f : 1 - f), side * FRONT), long, zone);
}
const row = (kind: House, a: [number, number], b: [number, number], zone: number, deep = 1) =>
  terrace(kind, (f) => ({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f }), Math.hypot(b[0] - a[0], b[1] - a[1]), () => zone, deep);

street("regent", [-46, -45], [-25, 4], -1, () => 0);
street("regent", [-46, -46], [-45, -21], 1, () => 0);
street("regent", [-21, 14], [-19.6, 32], -1, () => 3);
street("stucco", [17, 44], [45, 42.4], -1, () => 4);
street("stucco", [59.5, 27], [62, 6], -1, () => 4);
street("georgian", [47, -51], [-33, -58], -1, (x) => (x > -9 ? 2 : x > -31 ? 1 : 0));
row("georgian", [-3, -47.4], [36, -47.4], 2, 0.5); // Covent Garden, north
row("georgian", [-4, -27], [-4, -45.4], 2, 0.8); // west
row("georgian", [43, -29.8], [43, -24.2], 2, 0.85); // east, beside the gallery
row("carnaby", [-25, -22], [-25, -50.8], 1);
/** The photographer's shop takes the place of one house on Carnaby Street. */
export const STUDIO: Turned & { w: number; d: number } = { x: -18, z: -36.4, turn: -Math.PI / 2, w: 5.6, d: 6 };
row("carnaby", [-18, -50.8], [-18, -39.2], 1);
row("carnaby", [-18, -33.6], [-18, -24], 1);
row("georgian", [51, 21], [36, 21], 4, 0.9); // behind the South Bank huts
row("stucco", [-25, 62], [-44, 62], 3); // Parliament Square, south
row("stucco", [-49, 60], [-49, 41], 3); // and west
/** The gallery stands on the east side of the piazza, like the opera house. */
export const GALLERY: Turned & { w: number; d: number } = { x: 41, z: -35.8, turn: -Math.PI / 2, w: 11.6, d: 7.6 };

/* ───────────── landmarks ───────────── */

export const BEN = { x: -14, z: 54.4, w: 5.2 };
export const PALACE = { x: -14, z: 68.4, w: 8.4, d: 22 };
/** The wheel turns in the plane of the river bank; its legs stand on the land side. */
export const EYE = { x: 18.4, z: 24, turn: -1.42, r: 13, y: 16.2 };
export const TOWERS = [-6.6, -17.4].map((z) => ({ x: 62, z }));
export const HALL = { x: 21, z: -38, w: 20, d: 9.4 };
export const HUTS = [36, 41, 46, 51].map((x) => ({ x, z: 9.8, turn: Math.PI, w: 3.8, d: 2.6 }));

/* ───────────── small things ───────────── */

export const TREES = { covent: { x: 3.6, z: -37.6, h: 12.5, r: 2.1 }, parliament: { x: -36, z: 50, h: 9.4, r: 1.6 } };
export const PHONES: Turned[] = [
  { x: -29.6, z: -8.4, turn: -0.75 }, { x: -28.2, z: -9.9, turn: -0.75 }, { x: -24.4, z: 41.4, turn: 0.9 }, { x: 33, z: -29, turn: 0 }, { x: 16.6, z: 38.3, turn: Math.PI },
];
export const POSTS: Turned[] = [{ x: -26.2, z: -11.6, turn: -0.75 }, { x: 0.4, z: -28, turn: 0 }, { x: 33.6, z: 38.3, turn: 0 }];

/**
 * The Christmas home, at the end of Carnaby Street, looking at the circus. Its red door leads to the living room, and
 * whoever leaves the living room comes out of it. `yard` is how far its steps and railings reach.
 */
export const TOWNHOUSE: Turned & { w: number; d: number; yard: number } = { x: -14, z: -17.6, turn: -1.17, w: 7.4, d: 7, yard: 1.95 };
/** A point so far in front of the townhouse. */
const ahead = (far: number, side = 0) => ({ x: TOWNHOUSE.x + Math.sin(TOWNHOUSE.turn) * far + Math.cos(TOWNHOUSE.turn) * side, z: TOWNHOUSE.z + Math.cos(TOWNHOUSE.turn) * far - Math.sin(TOWNHOUSE.turn) * side });
/** Its steps: they rise to the door over this stretch in front of it, between the railings. */
const STEPS = { near: 1.3, far: 2.0, side: 1.7, rise: 0.51 };
const onSteps = (x: number, z: number) => {
  const [dx, dz, c, s] = [x - TOWNHOUSE.x, z - TOWNHOUSE.z, Math.cos(TOWNHOUSE.turn), Math.sin(TOWNHOUSE.turn)];
  const [side, out] = [Math.abs(dx * c - dz * s), dx * s + dz * c];
  return side > STEPS.side || out < -1 ? 0 : STEPS.rise * smooth((STEPS.far - out) / (STEPS.far - STEPS.near));
};

export interface Box extends Turned { hx: number; hz: number; h: number }
const boxOf = (p: Turned, w: number, d: number, h: number): Box => ({ x: p.x - (Math.sin(p.turn) * d) / 2, z: p.z - (Math.cos(p.turn) * d) / 2, turn: p.turn, hx: w / 2, hz: d / 2, h });
/** Things with walls. */
export const BOXES: Box[] = [
  ...PLOTS.map((p) => boxOf(p, SIZE[p.kind][0] * p.sx, SIZE[p.kind][1] * p.sz, SIZE[p.kind][2] * p.sy)),
  boxOf(STUDIO, STUDIO.w, STUDIO.d, 10),
  boxOf(GALLERY, GALLERY.w, GALLERY.d + 0.4, 13),
  { x: BEN.x, z: BEN.z, turn: 0, hx: BEN.w / 2 + 0.3, hz: BEN.w / 2 + 0.3, h: 36 },
  { x: PALACE.x, z: PALACE.z, turn: 0, hx: PALACE.w / 2, hz: PALACE.d / 2, h: 13 },
  { x: HALL.x, z: HALL.z, turn: 0, hx: HALL.w / 2, hz: HALL.d / 2, h: 7 },
  ...HUTS.map((h) => ({ x: h.x, z: h.z, turn: 0, hx: h.w / 2, hz: h.d / 2, h: 3.6 })),
];
/** How far a point is outside a box (below zero: inside). */
export function offBox(b: Box, x: number, z: number) {
  const [c, s] = [Math.cos(b.turn), Math.sin(b.turn)];
  const [dx, dz] = [x - b.x, z - b.z];
  const [u, v] = [Math.abs(dx * c - dz * s) - b.hx, Math.abs(dx * s + dz * c) - b.hz];
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0);
}
export const clear = (x: number, z: number, r: number) => BOXES.every((b) => offBox(b, x, z) > r);

/** Where people stroll. */
const there = (p: Path, s0: number, s1: number, a: number, b: number): Loop => {
  const run = ((s1 - s0) % p.length + p.length) % p.length;
  const pts: [number, number][] = [];
  const n = Math.max(3, Math.round(run / 5));
  for (let i = 0; i <= n; i++) pts.push(Object.values(beside(p, s0 + (run * i) / n, a)).slice(0, 2) as [number, number]);
  for (let i = n; i >= 0; i--) pts.push(Object.values(beside(p, s0 + (run * i) / n, b)).slice(0, 2) as [number, number]);
  return curve(pts, true);
};
const on = (from: [number, number], to: [number, number], a: number, b: number) => there(RING, RING.near(...from).s, RING.near(...to).s, a, b);
export const STROLLS: { loop: Loop; people: number; speed: number }[] = [
  { loop: on([-46, -44], [-27, 1], -5, -5.9), people: 8, speed: 1.1 }, // Regent Street
  { loop: on([-46, -44], [-45, -23], 5, 5.9), people: 4, speed: 1.05 },
  { loop: rrect(-23.6, -49.6, -19.4, -25, 1.6), people: 9, speed: 0.95 }, // Carnaby Street
  { loop: rrect(HALL.x - 12.4, HALL.z - 6.7, HALL.x + 12.6, HALL.z + 6.9, 3), people: 10, speed: 0.9 }, // round the market hall
  { loop: on([-21, 13], [-19.6, 33], -5, -5.9), people: 4, speed: 1.15 }, // Whitehall
  { loop: on([-11, 43.5], [13, 44], 5, 5.55), people: 5, speed: 1.0 }, // over Westminster Bridge
  { loop: there(THAMES, THAMES.near(37, -9).s, THAMES.near(53, -11).s, -(half(1e9) + 2.2), -(half(1e9) + 3.6)), people: 8, speed: 0.9 }, // the South Bank
  { loop: on([20, 44.4], [44, 42.6], -5, -5.9), people: 3, speed: 1.1 },
];

/** Bare plane trees wound with lights, along the river, round the squares. */
export const PLANES = (() => {
  const out: { x: number; z: number; turn: number; s: number; zone: number }[] = [];
  const busy = (x: number, z: number) =>
    !clear(x, z, 2.2) || Math.abs(RING.near(x, z).d) < 7.6 || offWater(x, z) < 1.2 || Math.hypot(x, z) > DISC - 5 ||
    [...Object.values(TREES), ...DISTRICTS.map((d) => d.lever), ...PHONES, ...POSTS].some((o) => Math.hypot(o.x - x, o.z - z) < 4) ||
    Math.hypot(x - EYE.x - 5, z - EYE.z) < 12 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 5.2) ||
    STROLLS.some(({ loop }) => Array.from({ length: Math.ceil(loop.length) }, (_, i) => loop.at(i)).some((q) => Math.hypot(q.x - x, q.z - z) < 1.1));
  const put = (x: number, z: number, zone: number) => !busy(x, z) && out.push({ x, z, turn: dice() * 6, s: 0.85 + dice() * 0.3, zone });
  // both embankments
  for (let s = 0; s < THAMES.length; s += 7.4) for (const side of [1, -1]) {
    const q = beside(THAMES, s, side * (half(s) + (side > 0 ? 2.6 : 5.4)));
    put(q.x, q.z, q.z > 26 ? (q.x < 0 ? 3 : 4) : side > 0 ? (q.x < 0 ? 3 : 2) : 4);
  }
  for (let i = 0; i < 400; i++) {
    const [x, z] = [(dice() - 0.5) * 2 * DISC, (dice() - 0.5) * 2 * DISC];
    if (z > 36 && x < -24) put(x, z, 3);
    else if (x > 28 && z > 24 && z < 40) put(x, z, 4);
    else if (x > -20 && x < 4 && z > -16 && z < 24) put(x, z, 2);
    else if (x > 14 && x < 34 && z > 26 && z < 38) put(x, z, 4);
    else if (x > 44 && z < -26 && z > -42) put(x, z, 2);
  }
  return out;
})();
/** Dark firs behind the last houses, up to the glass. */
export const FIRS = (() => {
  const out: { x: number; z: number; s: number; turn: number }[] = [];
  for (let i = 0; i < 1500 && out.length < 150; i++) {
    const [a, r] = [dice() * 6.2832, DISC - 1 - dice() * 13];
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    if (!clear(x, z, 1.3) || Math.abs(RING.near(x, z).d) < 8 || offWater(x, z) < 2 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 2.1)) continue;
    out.push({ x, z, s: 0.8 + dice() * 0.75, turn: dice() * 6 });
  }
  return out;
})();
export const LAMPS = (() => {
  const out: { x: number; z: number; zone: number }[] = [];
  const zoneOf = (x: number, z: number) => (z > 6 && x < 6 ? 3 : x > 14 && z > -4 ? 4 : x > -10 && z < -14 ? 2 : x > -32 && z < -14 ? 1 : 0);
  const put = (x: number, z: number) => {
    if (!clear(x, z, 0.6) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 6) || [...PLANES, ...PHONES, ...POSTS, ...DISTRICTS.map((d) => d.lever)].some((o) => Math.hypot(o.x - x, o.z - z) < 1.6)) return;
    out.push({ x, z, zone: zoneOf(x, z) });
  };
  const n = Math.round(RING.length / 12.5);
  for (let i = 0; i < n; i++) for (const side of [1, -1]) {
    const q = beside(RING, ((i + (side > 0 ? 0 : 0.5)) / n) * RING.length, side * 3.95);
    if (offWater(q.x, q.z) > 3) put(q.x, q.z);
  }
  for (const [x, z] of [[8, -44.6], [21, -44.4], [34, -44.4], [8, -31.2], [21, -30.4], [34, -31.2], [-40, 42], [-30, 56], [-42, 56]]) put(x, z);
  for (let x = 33.4; x < 57; x += 5) put(x, 7);
  return out;
})();
// only now: the lamps and trees above were laid out before this house was, and none of them may move. Those between its door and the circus are felled.
for (const list of [PLANES, FIRS, LAMPS] as { x: number; z: number }[][]) {
  const path = boxOf({ ...ahead(13), turn: TOWNHOUSE.turn }, 7, 13, 0);
  list.splice(0, list.length, ...list.filter((o) => offBox(path, o.x, o.z) > 0.8));
}
/** The house itself. Its steps are free to walk up, between the railings on either side. */
export const HOUSE_BOX = boxOf(TOWNHOUSE, TOWNHOUSE.w + 0.3, TOWNHOUSE.d, 13);
BOXES.push(HOUSE_BOX, ...[-1, 1].map((s) => boxOf({ ...ahead(TOWNHOUSE.yard, s * 2.78), turn: TOWNHOUSE.turn }, 2.1, TOWNHOUSE.yard, 1.1)));

export const ROUND: { x: number; z: number; r: number }[] = [
  ...LAMPS.map((l) => ({ ...l, r: 0.16 })), ...PLANES.map((t) => ({ ...t, r: 0.3 * t.s })), ...FIRS.map((t) => ({ ...t, r: 0.9 * t.s })), ...Object.values(TREES),
  ...PHONES.map((p) => ({ ...p, r: 0.6 })), ...POSTS.map((p) => ({ ...p, r: 0.3 })), ...DISTRICTS.map((d) => ({ ...d.lever, r: 0.5 })),
  // the wheel's feet
  { x: EYE.x + 9.5, z: EYE.z - 7, r: 0.8 }, { x: EYE.x + 11.5, z: EYE.z + 5.4, r: 0.8 },
  { x: -34, z: -2, r: 0 },
  // the porch: its columns, and the potted trees behind them
  ...[-1, 1].flatMap((s) => [{ ...ahead(0.98, s * 1.24), r: 0.2 }, { ...ahead(0.55, s * 1.05), r: 0.2 }]),
];

/** Moves a walker out of whatever it stepped into: walls, trees, the river (but not off the bridges). */
export function settle(p: { x: number; z: number }, r = 0.32) {
  const far = Math.hypot(p.x, p.z);
  if (far > DISC - 4) [p.x, p.z] = [(p.x / far) * (DISC - 4), (p.z / far) * (DISC - 4)];
  for (const o of ROUND) {
    if (!o.r) continue;
    const [dx, dz] = [p.x - o.x, p.z - o.z];
    const d = Math.hypot(dx, dz);
    if (d < o.r + r) [p.x, p.z] = [o.x + (dx / (d || 1)) * (o.r + r), o.z + (dz / (d || 1)) * (o.r + r)];
  }
  const wet = offWater(p.x, p.z);
  if (wet < 1.1) {
    const at = RING.near(p.x, p.z);
    if (Math.abs(at.d) < 6.2) {
      if (Math.abs(at.d) > 5.65) ({ x: p.x, z: p.z } = beside(RING, at.s, Math.sign(at.d) * 5.65));
    } else {
      const w = THAMES.near(p.x, p.z);
      ({ x: p.x, z: p.z } = beside(THAMES, w.s, Math.sign(w.d) * (half(w.s) + 1.1)));
    }
  }
  // Tower Bridge's feet stand in the pavement: the way through is under the arch
  for (const t of TOWERS) if (Math.abs(p.z - t.z) < 2.9 && Math.abs(p.x - t.x) > 2.9 && Math.abs(p.x - t.x) < 6.5) p.x = t.x + Math.sign(p.x - t.x) * 2.9;
  for (const b of BOXES) {
    if (offBox(b, p.x, p.z) >= r) continue;
    const [c, s] = [Math.cos(b.turn), Math.sin(b.turn)];
    const [dx, dz] = [p.x - b.x, p.z - b.z];
    let [u, v] = [dx * c - dz * s, dx * s + dz * c];
    const [ou, ov] = [b.hx + r - Math.abs(u), b.hz + r - Math.abs(v)];
    if (ou < ov) u += Math.sign(u || 1) * ou;
    else v += Math.sign(v || 1) * ov;
    [p.x, p.z] = [b.x + u * c + v * s, b.z - u * s + v * c];
  }
}

/**
 * Where the living room itself stands for the ending: a house twice life size at the western edge, its open front towards
 * the glass and Big Ben in its window. Only the ending builds it. `w` and `d` are half its width and depth, in the city's metres.
 */
export const HOME = { x: -62, z: 14, turn: 3.604, scale: 2, w: 10, d: 8.6 };
export const offHome = (x: number, z: number) => offBox({ x: HOME.x, z: HOME.z, turn: HOME.turn, hx: HOME.w, hz: HOME.d, h: 14 }, x, z);

/** Is this spot free of the house, and of the view into its open front as the camera draws away from it? */
export const clearOfHome = (x: number, z: number, r: number) => {
  const [dx, dz, c, s] = [x - HOME.x, z - HOME.z, Math.cos(HOME.turn), Math.sin(HOME.turn)];
  const [side, out] = [dx * c - dz * s, dx * s + dz * c];
  return offHome(x, z) > r && !(out > 0 && Math.abs(side) < HOME.w + r + out * 0.1);
};

/** Everything you can go to and do something at. `out` is where you stand. */
export interface Spot { id: string; x: number; z: number; r: number; out: Turned }
const face = (x: number, z: number, tx: number, tz: number): Turned => ({ x, z, turn: Math.atan2(tx - x, tz - z) });
export const SPOTS: Spot[] = [
  ...DISTRICTS.map(({ id, lever: l }) => {
    // beside the handle, so that neither the post nor the view is behind the visitor's back
    const [s, c] = [Math.sin(l.turn), Math.cos(l.turn)];
    return { id, x: l.x, z: l.z, r: 3, out: { x: l.x + s * 1.5 + c * 1.05, z: l.z + c * 1.5 - s * 1.05, turn: l.turn + Math.PI } };
  }),
  { id: "ben", x: BEN.x, z: BEN.z - 3, r: 3.6, out: face(-15.5, 49.4, BEN.x, BEN.z) },
  { id: "eye", x: 23, z: 20, r: 4.4, out: face(25.6, 20.6, EYE.x, EYE.z) },
  { id: "bus", x: -31.6, z: -4.2 - 5, r: 2.2, out: face(-32.4, -8.6, -36, -4) },
  { id: "phone", x: PHONES[3].x, z: PHONES[3].z, r: 2.2, out: face(33, -27.2, 33, -29) },
  { id: "studio", x: -18.6, z: STUDIO.z, r: 2.6, out: face(-20.4, STUDIO.z, -18, STUDIO.z) },
  { id: "gallery", x: 40, z: GALLERY.z, r: 4.2, out: face(37, GALLERY.z, 41, GALLERY.z) },
  // a step to the side, so that nobody hides the door from themselves
  { id: "home", ...ahead(1.4), r: 2.9, out: face(ahead(3.6, 0.8).x, ahead(3.6, 0.8).z, ahead(-6).x, ahead(-6).z) },
];
/** Where somebody stands who has just come out of the Christmas home: below its steps, looking out over the street. */
export const DOORSTEP: Turned = { ...ahead(3.3), turn: TOWNHOUSE.turn };
/** The way there from the opening: down the pavement of Regent Street, past the lever, over the circus and up to the steps. */
export const WAY_HOME: { x: number; z: number }[] = [
  ...[-36, -28, -21.5, -17].map((z) => beside(RING, RING.near(-45.5, z).s, 5)).map(({ x, z }) => ({ x, z })),
  { x: -33.5, z: -15.6 }, { x: -27, z: -13.4 }, ahead(3.6, 0.8),
];
/** Where a walk begins: on the circus at the foot of Regent Street. */
export const START = { x: -27, z: -14.6, turn: -1.85 };
