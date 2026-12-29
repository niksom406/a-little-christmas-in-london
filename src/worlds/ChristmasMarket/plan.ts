import { ellipse, rrect, type Loop } from "../WinterVillage/plan";

/** The plan of the market square and its fairground, in metres. x runs right, z runs back towards the street. No three.js, no DOM. */

export const STALL = { w: 4.8, d: 2.8, counter: 1.0 };
/** Eight stalls along the promenade, left and right in turn. `turn` in quarters: 1 looks towards +x, 3 towards -x. */
export const STALL_SPOTS = [17.5, 10.5, 3.5, -3.5].flatMap((z) => [
  { x: -9, z, turn: 1 },
  { x: 9, z, turn: 3 },
]);
export const TREES = [
  { x: 0, z: -9.6, h: 9.5, r: 1.6 },
  { x: -5.6, z: 23.4, h: 5.2, r: 0.8 },
  { x: 5.6, z: 23.4, h: 5.2, r: 0.8 },
  { x: -22.5, z: 17, h: 6, r: 0.9 },
  { x: 24, z: 19, h: 6, r: 0.9 },
  { x: -23.5, z: -9, h: 5.4, r: 0.9 },
  { x: 24, z: -9.5, h: 5.4, r: 0.9 },
];

export const CAROUSEL = { x: -12.5, z: -32, r: 5.6 };
export const RINK = { x: 11.5, z: -33.5, hx: 10.5, hz: 8.8, r: 6 };
/** The way onto the ice: the middle of its near side. */
export const GATE = { x: 11.5, z: RINK.z + RINK.hz, half: 1.3 };
export const RENTAL = { x: 18.4, z: -19.2, turn: 3, w: 3.6, d: 2.2 };
export const STAGE = { x: 19.5, z: 5, r: 3 };
/** The little railway runs once round the whole fairground. */
export const TRACK = rrect(-25, -50, 25, -15.6, 8);
export const HALT = { x: -13, z: -18, hx: 4.4, hz: 1.1 };
export const GIFTS = { x: -18.5, z: 11, r: 1.9 };
export const LANTERNS = { x: -18.5, z: -4.5, r: 0.5 };
export const SNOWMEN = [
  { x: -20.6, z: 4.4, turn: 1.1, s: 1.15 },
  { x: -18.9, z: 3.1, turn: 0.7, s: 0.95 },
  { x: -20.9, z: 2.3, turn: 1.5, s: 0.75 },
];
/** Tables with two stools each, round the bandstand and by the hot chocolate. */
export const TABLES = [[15.2, 10.4], [18.6, 11.4], [22.2, 10.2], [14.6, -0.4], [18.2, -1.6], [22, -0.6]].map(([x, z]) => ({ x, z, r: 0.5 }));
export const BENCHES = [
  { x: 0, z: 16.6, turn: 0 }, { x: 0, z: 13.4, turn: 2 }, { x: 0, z: 4.6, turn: 0 }, { x: 0, z: 1.4, turn: 2 },
  { x: 5.5, z: -21.5, turn: 2 }, { x: 8.2, z: -21.5, turn: 2 }, { x: -20.8, z: -23.4, turn: 1 }, { x: -22, z: -40, turn: 1 },
];
export const PLANTERS = [
  [-2.4, 24.2], [2.4, 24.2], [0, 15], [0, 3], [-6.2, 14], [6.2, 14], [-6.2, 7], [6.2, 7], [-6.2, 0], [6.2, 0], [-2.6, -17.6], [2.6, -17.6], [9.2, -22.3], [13.8, -22.3],
].map(([x, z]) => ({ x, z, r: 0.42 }));
export const LAMPS = [
  [0, 21], [0, 9], [-3.2, -6.4], [3.2, -6.4], [-13.5, 14], [14, 14], [-14, -8], [14, -8], [-3.4, -19], [-2.4, -25], [-4.4, -40], [-20.5, -30], [22.6, -21.8], [0, -46], [-14, -46],
].map(([x, z]) => ({ x, z, r: 0.16 }));

/** Lamps along the lane from the village's ring road to the arch. The village keeps them clear (WinterVillage/scenery.ts). */
export const LANE = [[-4.1, 30.6], [4.1, 30.6], [-4.1, 38.4], [4.1, 38.4]].map(([x, z]) => ({ x, z, r: 0.16 }));
/** Through the arch and this far out, you are back in the village. */
export const OUT = 26.3;

export const BOUNDS = { x: 27.2, z0: -53, z1: 27.4 };

/** How far a point is outside the ice (below zero: on it). */
export function offIce(x: number, z: number) {
  const [qx, qz] = [Math.abs(x - RINK.x) - RINK.hx + RINK.r, Math.abs(z - RINK.z) - RINK.hz + RINK.r];
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - RINK.r;
}
export const onIce = (x: number, z: number) => offIce(x, z) < -0.1;
export const atGate = (x: number, z: number) => Math.abs(x - GATE.x) < GATE.half && Math.abs(z - GATE.z) < 2;

export const ground = (x: number, z: number) => {
  if (Math.hypot(x - STAGE.x, z - STAGE.z) < STAGE.r) return 0.45;
  if (Math.abs(x - HALT.x) < HALT.hx && Math.abs(z - HALT.z) < HALT.hz) return 0.3;
  return onIce(x, z) ? 0.06 : 0;
};

export interface Box { x: number; z: number; hx: number; hz: number; h: number }
/** Things with walls: you walk round them and the camera stays out of them. */
export const BOXES: Box[] = [
  ...STALL_SPOTS.map(({ x, z }) => ({ x, z, hx: STALL.d / 2 + 0.1, hz: STALL.w / 2 + 0.1, h: 3.7 })),
  { x: RENTAL.x, z: RENTAL.z, hx: RENTAL.d / 2 + 0.1, hz: RENTAL.w / 2 + 0.1, h: 3.4 },
];
export const ROUND: { x: number; z: number; r: number }[] = [
  ...TREES, ...PLANTERS, ...LAMPS, ...TABLES, GIFTS, LANTERNS, { ...CAROUSEL, r: CAROUSEL.r + 0.35 }, { ...STAGE, r: STAGE.r + 0.1 },
  ...SNOWMEN.map(({ x, z, s }) => ({ x, z, r: 0.62 * s })),
  ...BENCHES.flatMap(({ x, z, turn }) => [-0.55, 0, 0.55].map((o) => ({ x: x + (turn % 2 ? 0 : o), z: z + (turn % 2 ? o : 0), r: 0.3 }))),
  ...TABLES.flatMap(({ x, z }) => [-0.95, 0.95].map((o) => ({ x: x + o, z, r: 0.22 }))),
  // the two posts of the arch
  { x: -3.6, z: 25.4, r: 0.35 }, { x: 3.6, z: 25.4, r: 0.35 },
];

/** Moves a walker out of whatever it stepped into. `was` is where it stood before, so nobody hops over the rink's barrier. */
export function settle(p: { x: number; z: number }, was: { x: number; z: number }, r = 0.32) {
  p.x = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, p.x));
  // the fence; only the arch lets you out
  p.z = Math.max(BOUNDS.z0, Math.min(Math.abs(p.x) < 3.4 ? BOUNDS.z1 : 24.8, p.z));
  for (const o of ROUND) {
    const [dx, dz] = [p.x - o.x, p.z - o.z];
    const d = Math.hypot(dx, dz);
    if (d < o.r + r) [p.x, p.z] = [o.x + (dx / (d || 1)) * (o.r + r), o.z + (dz / (d || 1)) * (o.r + r)];
  }
  // the barrier: you stay on the side you were on, except at the gate
  if (!(atGate(p.x, p.z) && atGate(was.x, was.z))) {
    const inside = offIce(was.x, was.z) < 0;
    for (let i = 0; i < 3; i++) {
      const d = offIce(p.x, p.z);
      const over = inside ? d + 0.42 : 0.42 - d;
      if (over <= 0) break;
      const e = 0.01;
      const [gx, gz] = [offIce(p.x + e, p.z) - offIce(p.x - e, p.z), offIce(p.x, p.z + e) - offIce(p.x, p.z - e)];
      const l = Math.hypot(gx, gz) || 1;
      const s = (inside ? -1 : 1) * over;
      p.x += (gx / l) * s;
      p.z += (gz / l) * s;
    }
  }
  for (const b of BOXES) {
    const [dx, dz] = [p.x - b.x, p.z - b.z];
    const [ox, oz] = [b.hx + r - Math.abs(dx), b.hz + r - Math.abs(dz)];
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) p.x += Math.sign(dx || 1) * ox;
    else p.z += Math.sign(dz || 1) * oz;
  }
}

/** Where people stroll. None of these cross the railway. */
export const STROLLS: { loop: Loop; people: number; speed: number }[] = [
  { loop: rrect(-5.1, -13.4, 5.1, 21.8, 3), people: 7, speed: 1.05 },
  { loop: ellipse(CAROUSEL.x, CAROUSEL.z, CAROUSEL.r + 1.9, CAROUSEL.r + 1.9), people: 4, speed: 1.0 },
  { loop: rrect(RINK.x - RINK.hx - 1.4, RINK.z - RINK.hz - 1.4, RINK.x + RINK.hx + 1.4, RINK.z + RINK.hz + 0.95, 6), people: 4, speed: 1.1 },
];

/** A figure of eight on the ice, travelled at a steady speed. */
function eight(cx: number, cz: number, rx: number, rz: number): Loop {
  const n = 400;
  const at = (a: number) => [cx + Math.sin(a) * rx, cz + Math.sin(a * 2) * rz];
  const far = [0];
  for (let i = 1; i <= n; i++) {
    const [a, b] = [at(((i - 1) / n) * 2 * Math.PI), at((i / n) * 2 * Math.PI)];
    far.push(far[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = far[n];
  return {
    length,
    at(s) {
      s = ((s % length) + length) % length;
      let [lo, hi] = [0, n];
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (far[m] > s) hi = m;
        else lo = m;
      }
      const a = ((lo + (s - far[lo]) / (far[hi] - far[lo] || 1)) / n) * 2 * Math.PI;
      const [x, z] = at(a);
      const [dx, dz] = [Math.cos(a) * rx, 2 * Math.cos(a * 2) * rz];
      const l = Math.hypot(dx, dz);
      return { x, z, dx: dx / l, dz: dz / l };
    },
  };
}
export const SKATING: { loop: Loop; people: number; speed: number }[] = [
  { loop: rrect(RINK.x - 8.9, RINK.z - 7.2, RINK.x + 8.9, RINK.z + 7.2, 5.2), people: 5, speed: 3.1 },
  { loop: ellipse(RINK.x, RINK.z, 6.4, 4.7), people: 3, speed: 2.4 },
  { loop: eight(RINK.x, RINK.z, 4, 2.2), people: 1, speed: 2.7 },
];

/** Everything you can go to and do something at. Stalls are "stall-0" to "stall-7". `out` is where you stand. */
export interface Spot { id: string; name: string; do: string; x: number; z: number; r: number; out: { x: number; z: number; turn: number } }
const face = (x: number, z: number, tx: number, tz: number) => ({ x, z, turn: Math.atan2(tx - x, tz - z) });
export const FAIR: Spot[] = [
  { id: "carousel", name: "The Carousel", do: "Ride the carousel", x: CAROUSEL.x, z: CAROUSEL.z, r: CAROUSEL.r + 3.4, out: face(-8.4, -24.6, CAROUSEL.x, CAROUSEL.z) },
  { id: "rink", name: "The Ice Rink", do: "Put your skates on", x: GATE.x, z: GATE.z, r: 3.2, out: face(GATE.x, GATE.z + 2.4, RINK.x, RINK.z) },
  { id: "rental", name: "Skate Hire", do: "Put your skates on", x: RENTAL.x, z: RENTAL.z, r: 3.4, out: face(15.6, -19.2, RENTAL.x, RENTAL.z) },
  { id: "train", name: "The Little Train", do: "Ride the little train", x: HALT.x, z: HALT.z, r: 4.2, out: face(-13, -20.6, HALT.x, HALT.z) },
  { id: "band", name: "The Bandstand", do: "Ask for a carol", x: STAGE.x, z: STAGE.z, r: STAGE.r + 2.6, out: face(14.4, 5, STAGE.x, STAGE.z) },
  { id: "gifts", name: "The Gift Tower", do: "Peek inside a present", x: GIFTS.x, z: GIFTS.z, r: 4, out: face(-15.2, 11, GIFTS.x, GIFTS.z) },
  { id: "snowmen", name: "The Snowman Family", do: "Say hello", x: SNOWMEN[1].x - 1, z: 3.3, r: 4, out: face(-16.4, 3.6, -20, 3.3) },
  { id: "lanterns", name: "The Wishing Lanterns", do: "Send up a lantern", x: LANTERNS.x, z: LANTERNS.z, r: 3.4, out: face(-15.8, -4.5, LANTERNS.x, LANTERNS.z) },
  { id: "seat", name: "A Table by the Band", do: "Sit down for a while", x: TABLES[0].x, z: TABLES[0].z, r: 1.9, out: face(TABLES[0].x - 0.95, TABLES[0].z + 1.1, STAGE.x, STAGE.z) },
];
/** In front of a stall's counter. */
export const front = (i: number, out = 3.1) => {
  const s = STALL_SPOTS[i];
  const f = s.turn === 1 ? 1 : -1;
  return { x: s.x + f * out, z: s.z, turn: s.turn === 1 ? -Math.PI / 2 : Math.PI / 2 };
};
