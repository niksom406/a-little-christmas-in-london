/** The street plan of the village, in metres. x runs right, z runs towards the opening camera. No three.js, no DOM. */

/** A closed loop you can travel along by distance. */
export interface Loop {
  length: number;
  at(s: number): { x: number; z: number; dx: number; dz: number };
}

/** A rounded rectangle, travelled clockwise as seen from above. */
export function rrect(x0: number, z0: number, x1: number, z1: number, r: number): Loop {
  const w = x1 - x0 - 2 * r;
  const h = z1 - z0 - 2 * r;
  const q = (Math.PI / 2) * r;
  const length = 2 * (w + h) + 4 * q;
  // each side: start point, heading, length; each followed by a quarter turn to the right
  const sides = [
    { x: x0 + r, z: z0, dx: 1, dz: 0, l: w },
    { x: x1, z: z0 + r, dx: 0, dz: 1, l: h },
    { x: x1 - r, z: z1, dx: -1, dz: 0, l: w },
    { x: x0, z: z1 - r, dx: 0, dz: -1, l: h },
  ];
  return {
    length,
    at(s) {
      s = ((s % length) + length) % length;
      for (const d of sides) {
        if (s <= d.l) return { x: d.x + d.dx * s, z: d.z + d.dz * s, dx: d.dx, dz: d.dz };
        s -= d.l;
        if (s <= q) {
          const a = s / r;
          const [c, n] = [Math.cos(a), Math.sin(a)];
          const [rx, rz] = [-d.dz, d.dx]; // right of the heading, where the turn is centred
          const [ex, ez] = [d.x + d.dx * d.l, d.z + d.dz * d.l];
          return { x: ex + d.dx * r * n + rx * r * (1 - c), z: ez + d.dz * r * n + rz * r * (1 - c), dx: d.dx * c + rx * n, dz: d.dz * c + rz * n };
        }
        s -= q;
      }
      return { x: x0 + r, z: z0, dx: 1, dz: 0 };
    },
  };
}

export function ellipse(cx: number, cz: number, rx: number, rz: number): Loop {
  const length = Math.PI * (3 * (rx + rz) - Math.sqrt((3 * rx + rz) * (rx + 3 * rz)));
  return {
    length,
    at(s) {
      const a = (s / length) * Math.PI * 2;
      const [dx, dz] = [-Math.sin(a) * rx, Math.cos(a) * rz];
      const l = Math.hypot(dx, dz);
      return { x: cx + Math.cos(a) * rx, z: cz + Math.sin(a) * rz, dx: dx / l, dz: dz / l };
    },
  };
}

/** Where a loop passes closest to a point. */
export function nearest(loop: Loop, x: number, z: number) {
  let [best, s] = [Infinity, 0];
  for (let i = 0; i <= 400; i++) {
    const p = loop.at((i / 400) * loop.length);
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) [best, s] = [d, (i / 400) * loop.length];
  }
  return s;
}

/** Seeded random numbers, so the village is the same on every visit. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ───────────── streets ───────────── */

/** Half the width of a road, and the width of a pavement. */
export const ROAD = 3;
export const PAVE = 1.8;
/** Heights of the ground's layers. */
export const Y = { road: 0.05, pave: 0.17, lawn: 0.26 };

/** The two rings the cars drive round. They never meet. */
export const OUTER = rrect(-74, -52, 74, 68, 9);
export const INNER = rrect(-36, -30, 36, 30, 7);
export const TARMAC = { x0: -77, z0: -55, x1: 77, z1: 71, r: 11 };

/** Everything between the roads: a pavement all round, a garden inside. [x0, z0, x1, z1] */
export const BLOCKS: { name: string; box: [number, number, number, number]; paved?: boolean }[] = [
  { name: "square", box: [-33, -27, 33, 27], paved: true },
  { name: "north", box: [-33, -49, 33, -33] },
  { name: "west-top", box: [-71, -49, -39, -3] },
  { name: "west-low", box: [-71, 3, -39, 65] },
  { name: "east-top", box: [39, -49, 71, -3] },
  { name: "east-low", box: [39, 3, 71, 65] },
  { name: "south-west", box: [-33, 33, -3, 65] },
  { name: "south-east", box: [3, 33, 33, 65] },
];
/** Pavement walks: one round every block, one outside the outer ring. */
export const WALKS: Loop[] = [
  ...BLOCKS.map(({ box: [a, b, c, d] }) => rrect(a + 1, b + 1, c - 1, d - 1, 3.2)),
  rrect(-78, -56, 78, 72, 12),
];

/** The railway goes round everything, the market too, and crosses nothing. */
export const RAIL = rrect(-187, -93, 98, 92, 42);
/** Where people cross: the middle of the road, and which way you walk over it. */
export const CROSSINGS: { x: number; z: number; over: "x" | "z" }[] = [
  ...[-9.5, 9.5].flatMap((x) => [{ x, z: 30, over: "z" as const }, { x, z: 68, over: "z" as const }]), // square to shops, shops to station
  { x: 0, z: -30, over: "z" },
  { x: -74, z: 0, over: "x" }, // from the west street to the market
  ...[41, 60].map((z) => ({ x: 0, z, over: "x" as const })), // the main street
  ...[-36, 36].flatMap((x) => [-14, 14].map((z) => ({ x, z, over: "x" as const }))),
  ...[-46, 46].map((x) => ({ x, z: 0, over: "z" as const })),
];
/** The station's platform, between its front door and the train. */
export const PLATFORM = { x0: -11, x1: 11, z0: 85.2, z1: 89.8, y: 0.42 };
export const onPlatform = (x: number, z: number, grow = 0) => x > PLATFORM.x0 - grow && x < PLATFORM.x1 + grow && z > PLATFORM.z0 - grow && z < PLATFORM.z1 + grow;
export const RUNWAY = { x0: -60, x1: 60, z: -66, half: 4 };
/** Santa's round: up off the runway, over the railway, the shops and the square, and down again. [x, height, z] */
export const FLIGHT: [number, number, number][] = [
  [0, 0.1, -66], [20, 0.1, -66], [40, 0.6, -66], [66, 9, -64], [94, 26, -34], [92, 35, 14], [58, 37, 52], [6, 36, 60], [-46, 35, 46], [-66, 34, 6], [-40, 33, -30],
  [4, 32, -42], [38, 33, -34], [52, 33, -12], [40, 34, 8], [0, 35, 6], [-38, 35, 10], [-78, 35, 14], [-102, 33, -10], [-112, 24, -46], [-86, 11, -65], [-58, 3.4, -66], [-36, 0.3, -66], [-20, 0.1, -66],
];
/** Flat ground reaches this far; the mountains start beyond. */
export const FLAT = { x0: -201, x1: 112, z: 107 };

/**
 * The Christmas market, a square of its own in the west of the valley, at the end of the west street. It has a plan of
 * its own (ChristmasMarket/plan.ts) with its arch towards +z; here it stands turned a quarter, so the arch looks east.
 * `hx` and `hz` are its fence, `arch` is where you walk in and `half` how wide the way in is.
 */
export const MARKET = { x: -121.4, y: 0.1, z: 0, turn: Math.PI / 2, id: -3, cx: -135.8, hx: 39.8, hz: 28, arch: -96, half: 3, lane: -78.6 };
export const toMarket = (x: number, z: number) => ({ x: MARKET.z - z, z: x - MARKET.x });
export const fromMarket = (x: number, z: number) => ({ x: MARKET.x + z, z: MARKET.z - x });
/** What can be seen of the village by somebody standing in the market: the rows nearest to it, and whatever lies along the street. */
export const fromTheMarket = (x: number, z: number) => x < -45 || Math.abs(z) < 25;
/** On the market's ground, or the lane that leads there from the ring road. */
export const inMarket = (x: number, z: number, grow = 0) =>
  (Math.abs(x - MARKET.cx) < MARKET.hx + 1 + grow && Math.abs(z) < MARKET.hz + 1 + grow) || (x >= MARKET.arch && x < MARKET.lane + grow && Math.abs(z) < 5.2 + grow);

export const TREE = { x: 0, z: 0, height: 18 };
export const RINK = { x: 20, z: 8, rx: 9.5, rz: 7.5 };
export const CAROUSEL = { x: -20.5, z: 9, r: 5.4 };

/* ───────────── buildings ───────────── */

export type Kind = "eaves" | "gable" | "tall" | "porch" | "cabin" | "lodge" | "shopA" | "shopB" | "chapel" | "inn" | "workshop" | "station" | "stall";
export interface Lot {
  kind: Kind;
  x: number;
  z: number;
  /** Which way the front door looks: 0 is towards +z, quarter turns anticlockwise. */
  turn: number;
  tint: string;
  /** Half extents on the ground, already turned. */
  hx: number;
  hz: number;
  height: number;
  shop?: number;
}

/** Footprint (width across the front, depth) and height of each kind. */
export const SIZE: Record<Kind, [number, number, number]> = {
  eaves: [8.6, 7, 9.4],
  gable: [7.2, 8, 10],
  tall: [6.4, 7.6, 10.4],
  porch: [8.4, 7.2, 9.6],
  cabin: [8.2, 7, 9],
  lodge: [7.2, 7.8, 9.4],
  shopA: [6.3, 8, 10.4],
  shopB: [6.3, 8, 10.2],
  chapel: [7, 12, 17],
  inn: [14, 8.6, 11.6],
  workshop: [13, 8.6, 11.4],
  station: [10, 4.6, 6.6],
  stall: [3.4, 2.6, 3.6],
};

/** Deep red, teal, sky blue, mustard, green and warm orange. */
const PAINTS = ["#a3262f", "#1f7f86", "#5aa5d6", "#d9a02b", "#3f7d4a", "#d8702e"];
const LOGS = ["#8a5a35", "#7a4c2c", "#96683f"];

const lot = (kind: Kind, x: number, z: number, turn: number, tint: string, shop?: number): Lot => {
  const [w, d, height] = SIZE[kind];
  const side = turn % 2 !== 0;
  return { kind, x, z, turn, tint, hx: (side ? d : w) / 2, hz: (side ? w : d) / 2, height, shop };
};

export const LOTS: Lot[] = (() => {
  const out: Lot[] = [];
  // shops face each other across the main street
  for (let i = 0; i < 4; i++) {
    const z = 38.6 + i * 7.1;
    out.push(lot(i % 2 ? "shopB" : "shopA", -10.8, z, 1, PAINTS[(i * 2 + 1) % 6], i));
    out.push(lot(i % 2 ? "shopA" : "shopB", 10.8, z, 3, PAINTS[(i * 2 + 4) % 6], i + 4));
  }
  out.push(lot("chapel", -21, -15, 0, "#f1f2f0"), lot("inn", 20.5, -17, 0, "#a3262f"), lot("workshop", 0, -80, 0, "#a3262f"), lot("station", 0, 80.4, 0, "#3f7d4a"));
  for (const z of [13.6, 18, 22.4]) out.push(lot("stall", -7, z, 1, z === 18 ? "#1f7f86" : "#a3262f"), lot("stall", 7, z, 3, z === 18 ? "#a3262f" : "#1f7f86"));

  // houses: rows of plots along the streets, each looking at its road
  const r = seeded(7);
  const kinds: Kind[] = ["eaves", "gable", "cabin", "tall", "porch", "lodge"];
  let [k, c] = [0, 0];
  const house = (x: number, z: number, turn: number) => {
    let kind = kinds[k++ % kinds.length];
    if (r() < 0.25) kind = kinds[Math.floor(r() * kinds.length)];
    c += 1 + Math.floor(r() * 2);
    const logs = kind === "cabin" || kind === "lodge";
    // no two along a street stand quite in line
    const back = r() * 0.5;
    const [bx, bz] = [[0, -1], [-1, 0], [0, 1], [1, 0]][turn];
    const along = (r() - 0.5) * 1.1;
    out.push(lot(kind, x + bx * back + (bx ? 0 : along), z + bz * back + (bz ? 0 : along), turn, logs ? LOGS[c % 3] : PAINTS[c % 6]));
  };
  const row = (from: number, to: number, n: number, f: (v: number) => void) => {
    for (let i = 0; i < n; i++) f(n === 1 ? (from + to) / 2 : from + ((to - from) * i) / (n - 1));
  };
  const front = ROAD + PAVE + 5.9; // road centre to house centre
  for (const s of [-1, 1]) {
    const [away, inward] = s < 0 ? [3, 1] : [1, 3];
    row(-41, -10, 3, (z) => house(s * (74 - front), z, away)); // looking out at the ring
    row(9.5, 58.5, 5, (z) => house(s * (74 - front), z, away));
    row(-41, -10, 3, (z) => house(s * (36 + front), z, inward)); // looking in at the square
    row(9.5, 58.5, 5, (z) => house(s * (36 + front), z, inward));
    row(40, 58, 2, (z) => house(s * (36 - front), z, away)); // behind the shops
    row(-38, 56, 8, (z) => {
      house(s * (74 + front), z, inward); // outside the ring
      if (s < 0 && Math.abs(z) < 4) out.pop(); // the way to the market
    });
    row(17, 62, 4, (x) => house(s * x, 68 + front, 2)); // the south side
  }
  row(-25.5, 25.5, 5, (x) => house(x, -41.6, 0));
  return out;
})();

/** What the visitor can discover: the shops and the landmarks, by lot. */
export const PLACES = LOTS.flatMap((l, i) => (l.shop !== undefined || ["chapel", "inn", "workshop", "station"].includes(l.kind) ? [i] : []));
export const placeId = (i: number) => (LOTS[i].shop !== undefined ? `shop-${LOTS[i].shop}` : LOTS[i].kind);

/** Which way a front door looks, by quarter turn. */
export const FACING = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
/** The building whose front door you are standing at, if any. */
export function atDoor(x: number, z: number): number | null {
  const i = LOTS.findIndex((l) => {
    const [fx, fz] = FACING[l.turn];
    const out = (fx ? l.hx : l.hz) + 1.6;
    return Math.hypot(x - l.x - fx * out, z - l.z - fz * out) < 2.6;
  });
  return i < 0 ? null : i;
}

/** Is a disc of radius r at (x, z) clear of buildings? */
export const clear = (x: number, z: number, r: number) => LOTS.every((l) => Math.hypot(Math.max(0, Math.abs(x - l.x) - l.hx), Math.max(0, Math.abs(z - l.z) - l.hz)) > r);
export const inBlock = (x: number, z: number, inset: number) => BLOCKS.find(({ box: [a, b, c, d] }) => x > a + inset && x < c - inset && z > b + inset && z < d - inset);

/** Push a point out of any building it is inside (r = how wide the thing is). */
export function slide(p: { x: number; z: number }, r: number) {
  for (const l of LOTS) {
    const [dx, dz] = [p.x - l.x, p.z - l.z];
    const [ox, oz] = [l.hx + r - Math.abs(dx), l.hz + r - Math.abs(dz)];
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) p.x += Math.sign(dx || 1) * ox;
    else p.z += Math.sign(dz || 1) * oz;
  }
  // the market is fenced all round; you come in by the arch
  const [mx, mz] = [p.x - MARKET.cx, p.z - MARKET.z];
  const [ox, oz] = [MARKET.hx + r - Math.abs(mx), MARKET.hz + r - Math.abs(mz)];
  if (ox > 0 && oz > 0 && !(mx > 0 && ox < 4 && Math.abs(mz) < MARKET.half)) {
    if (ox < oz) p.x += Math.sign(mx || 1) * ox;
    else p.z += Math.sign(mz || 1) * oz;
  }
  // the big tree
  const d = Math.hypot(p.x - TREE.x, p.z - TREE.z);
  if (d < 6 + r) {
    p.x = TREE.x + ((p.x - TREE.x) / (d || 1)) * (6 + r);
    p.z = TREE.z + ((p.z - TREE.z) / (d || 1)) * (6 + r);
  }
}

const onTarmac = (x: number, z: number, grow = 0) => {
  const { x0, z0, x1, z1, r } = TARMAC;
  const [qx, qz] = [Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 - grow + r, Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 - grow + r];
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) < r;
};

/** Smooth hills: 0 in the valley, a ring of snowy mountains beyond. */
export function hill(x: number, z: number) {
  const [qx, qz] = [Math.max(0, x - FLAT.x1 + 42, FLAT.x0 + 42 - x), Math.max(0, Math.abs(z) - FLAT.z + 42)];
  const out = Math.hypot(qx, qz) - 42;
  if (out <= 0) return 0;
  const fold = (v: number) => 1 - Math.abs(Math.sin(v)); // sharp along the top, wide in the valleys
  const big = fold(x * 0.0225 + Math.sin(z * 0.019) * 1.1 + 0.4) * 0.6 + fold(z * 0.0245 + Math.sin(x * 0.017 + 1.2) * 1.2) * 0.6;
  const mid = fold(x * 0.055 + z * 0.031 + Math.sin(z * 0.04)) * fold(z * 0.061 - x * 0.027 + 0.8);
  const fine = fold(x * 0.17 + z * 0.09) * fold(z * 0.19 - x * 0.07);
  const up = Math.min(1, out / 110);
  const rise = up * up * (3 - 2 * up);
  return rise * (15 + 38 * big + 18 * mid + 7 * fine * up) + Math.min(1, out / 12) * Math.min(out, 60) * 0.03 * (1 + Math.sin(x * 0.11) * Math.cos(z * 0.13));
}

/** How high the ground is under a point. */
export function groundAt(x: number, z: number) {
  if (onPlatform(x, z)) return PLATFORM.y;
  const b = inBlock(x, z, 0);
  if (b) return b.paved || !inBlock(x, z, PAVE) ? Y.pave : Y.lawn;
  if (onTarmac(x, z)) return Y.road;
  if (onTarmac(x, z, PAVE)) return Y.pave;
  if (inMarket(x, z)) return MARKET.y;
  return hill(x, z);
}
