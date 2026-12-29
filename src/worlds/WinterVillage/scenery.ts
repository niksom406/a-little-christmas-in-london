import * as THREE from "three";
import { C, COAT, FIX, GLASS, GLOW, Kit, type V3 } from "./kit";
import { FALL, blocks, spread, type Bulb, type Put } from "./look";
import { BLOCKS, CAROUSEL, FACING, LOTS, RAIL, RINK, RUNWAY, TREE, WALKS, Y, clear, fromMarket, groundAt, hill, inMarket, nearest, onPlatform, rrect, seeded, type Loop } from "./plan";
import { LANE } from "../ChristmasMarket/plan";
import { bareTree, bench, drift, fence, lamp, litterBin, mailbox, pillarBox, pine, planter, postOf, railSignal, rock, shrub, signpost, sledge, snowman, stockings, woodPile } from "./props";
import { OPENING } from "./timeline";

/* ───────────── the big tree ───────────── */

/** 18 metres, in tiers that unfurl one above another. Its baubles are hung later, so they are only listed here. */
function tier(i: number, n: number) {
  const k = new Kit();
  const r = seeded(40 + i);
  const f = i / (n - 1);
  const w = 5.5 * (1 - f) ** 0.9 + 0.75;
  const h = 3.1 - f * 0.9;
  const arms = Math.round(20 - f * 9);
  // boughs: flat drooping blades in two layers, with snow lying on them
  for (let l = 0; l < 2; l++)
    for (let a = 0; a < arms; a++) {
      const ang = ((a + l * 0.5) / arms) * Math.PI * 2 + r() * 0.12;
      const len = w * (l ? 0.8 : 1) * (0.92 + r() * 0.14);
      const g = new THREE.ConeGeometry(0.62 - f * 0.16, len, 5).scale(1, 1, 0.42).rotateZ(-Math.PI / 2).translate(len / 2, 0, 0).rotateX(Math.PI / 2);
      const m = new THREE.Matrix4().makeRotationY(ang).multiply(new THREE.Matrix4().makeRotationZ(-0.5 - l * 0.12)).setPosition(0, h * (0.62 + l * 0.22), 0);
      k.add(g.applyMatrix4(m), ["#1f5a38", "#27683f", "#19492f"][Math.floor(r() * 3)], FIX);
      if (r() > 0.32) k.add(new THREE.SphereGeometry(0.34 - f * 0.08, 7, 5).scale(1.9, 0.34, 0.9).applyMatrix4(new THREE.Matrix4().makeTranslation(len * (0.52 + r() * 0.22), 0.3, 0).premultiply(m)), C.snow, FIX);
    }
  k.add(new THREE.ConeGeometry(w * 0.66, h * 1.25, 14), "#153f29", FIX, [0, h * 0.5, 0]);
  const baubles: { p: V3; r: number; c: string }[] = [];
  const balls = Math.round(12 - f * 7);
  for (let a = 0; a < balls; a++) {
    const ang = ((a + 0.25) / balls) * Math.PI * 2;
    const q = w * 0.86;
    baubles.push({ p: [Math.cos(ang) * q, h * 0.64 - Math.sin(0.52) * q * 0.95 - 0.2, Math.sin(ang) * q], r: 0.27 - f * 0.05, c: [C.red, C.gold, "#dfe7f2", "#1f7f86"][a % 4] });
  }
  return { g: k.build(), w, h, baubles };
}
function star() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const [a, r] = [(i / 10) * Math.PI * 2 + Math.PI / 2, i % 2 ? 0.52 : 1.25];
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelSize: 0.12, bevelThickness: 0.2, bevelSegments: 1 }).translate(0, 0, -0.08);
  return new Kit().add(g, C.gold, [0, 0, 0.9]).tube(0.09, 0.09, 1.1, 0, -1.3, 0, C.gold, FIX, 8).build();
}

/* ───────────── putting it all out ───────────── */

const white = new THREE.Color("#ffffff");
/** When the star lands on the tree. */
export const STAR = OPENING.tree + 3.3;
const place = (x: number, y: number, z: number, turn = 0, s = 1) => new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);

export interface Spot {
  x: number;
  z: number;
  y: number;
}

/** Everything that is not a building. Each kind of thing has its own moment once the village is being dressed. */
export function makeScenery(low: boolean) {
  const { dress: arrive, tree: grow } = OPENING;
  const group = new THREE.Group();
  const bulbs: Bulb[] = [];
  const lamps: Spot[] = [];
  const r = seeded(21);
  /** Taken ground: nothing small stands in anything else. */
  const taken: { x: number; z: number; r: number }[] = [
    { x: TREE.x, z: TREE.z, r: 6.8 },
    { x: CAROUSEL.x, z: CAROUSEL.z, r: CAROUSEL.r + 1 },
  ];
  const nearLoop = (loop: Loop, x: number, z: number, d: number) => {
    for (let s = 0; s < loop.length; s += 1.2) {
      const q = loop.at(s);
      if ((q.x - x) ** 2 + (q.z - z) ** 2 < d * d) return true;
    }
    return false;
  };
  const free = (x: number, z: number, rad: number) =>
    clear(x, z, rad + 0.25) &&
    !onPlatform(x, z, rad + 0.3) &&
    !inMarket(x, z, rad + 0.6) &&
    !(Math.abs(z - RUNWAY.z) < RUNWAY.half + 1 + rad && x > RUNWAY.x0 - 3 && x < RUNWAY.x1 + 3) &&
    ((x - RINK.x) / (RINK.rx + 1.2 + rad)) ** 2 + ((z - RINK.z) / (RINK.rz + 1.2 + rad)) ** 2 > 1 &&
    taken.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.r + rad) ** 2) &&
    // front doors stay clear
    LOTS.every((l) => {
      const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][l.turn];
      const [dx, dz] = [x - l.x, z - l.z];
      const [out, side] = [dx * f[0] + dz * f[1], Math.abs(dx * f[1]) + Math.abs(dz * f[0])];
      return out < 0 || out > (f[0] ? l.hx : l.hz) + 4.4 || side > 2.4 + rad;
    }) &&
    WALKS.every((w) => !nearLoop(w, x, z, rad + 0.75)) &&
    !nearLoop(RAIL, x, z, rad + 2.6);

  const add = (g: THREE.BufferGeometry, puts: Put[], shadow = true) => puts.length && group.add(blocks(g, puts, shadow));
  const scatter = (n: number, rad: number, where: () => [number, number], make: (x: number, z: number, i: number) => Put) => {
    const puts: Put[] = [];
    for (let tries = 0; puts.length < n && tries < n * 60; tries++) {
      const [x, z] = where();
      if (!free(x, z, rad)) continue;
      taken.push({ x, z, r: rad });
      puts.push(make(x, z, puts.length));
    }
    return puts;
  };
  const garden = (): [number, number] => {
    for (;;) {
      const { box: [a, b, c, d], paved } = BLOCKS[Math.floor(r() * BLOCKS.length)];
      if (!paved) return [a + 2.4 + r() * (c - a - 4.8), b + 2.4 + r() * (d - b - 4.8)];
    }
  };
  const outside = (): [number, number] => {
    for (;;) {
      const [x, z] = [(r() - 0.5) * 212, (r() - 0.5) * 202];
      if (Math.abs(x) > 81 || z > 75 || z < -58.5) return [x, z];
    }
  };
  const square = (): [number, number] => [(r() - 0.5) * 60, (r() - 0.5) * 48];
  const any = () => (r() < 0.6 ? garden() : outside());
  /** Seconds after the dressing begins: lamps, pines, fences, benches, then the playful things. */
  const WAVE = { lamps: 0.5, pines: 0.9, drifts: 1.2, strings: 2, fences: 2.4, benches: 2.8, play: 3.3 } as const;
  const soon = (i: number, n: number, wave: number): [number, number, number] => [arrive + wave + (i / n) * 1.5 + r() * 0.3, 11, 0];
  const paints = ["#a3262f", "#1f7f86", "#5aa5d6", "#d9a02b", "#3f7d4a", "#d8702e"].map((c) => new THREE.Color(c));
  const lawn = (x: number, z: number) => groundAt(x, z);

  // lamps along the pavements, first come first served so nothing blocks them
  const posts: Put[] = [];
  const lampAt = (x: number, z: number, turn: number) => {
    if (!clear(x, z, 0.35) || taken.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + 0.3) ** 2)) return;
    const y = lawn(x, z);
    taken.push({ x, z, r: 0.4 });
    lamps.push({ x, y, z });
    posts.push({ m: place(x, y, z, turn), t: [arrive + WAVE.lamps + (posts.length % 40) * 0.045, 11, 0], tint: white });
  };
  for (const { box: [a, b, c, d], name } of BLOCKS) {
    const inset = name === "square" ? 0.42 : 2.15;
    const run = rrect(a + inset, b + inset, c - inset, d - inset, 2.4);
    const n = Math.round(run.length / (name.startsWith("south") ? 15 : 19));
    for (let i = 0; i < n; i++) {
      const q = run.at(((i + 0.5) / n) * run.length);
      lampAt(q.x, q.z, Math.atan2(-q.dz, q.dx));
    }
  }
  for (let i = 0; i < 12; i++) lampAt(Math.cos((i / 12) * 6.2832 + 0.26) * 12.6, Math.sin((i / 12) * 6.2832 + 0.26) * 12.6, 0);
  add(lamp(), posts);

  // strings of bulbs across the main street, and out from the square's lamps to the tree
  const poles: Put[] = [];
  const colours = ["#ffcf7a", "#ff5a4d", "#66d08a", "#ffcf7a", "#6bb8ff"];
  const wires: number[] = [];
  const string = (a: V3, b: V3, sag: number, t: number, gap = 0.62) => {
    const pts: number[] = [];
    const n = Math.max(6, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / gap));
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const p: V3 = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * sag, a[2] + (b[2] - a[2]) * f];
      if (i > 0) pts.push(p[0], p[1] + 0.07, p[2]);
      if (i < n) pts.push(p[0], p[1] + 0.07, p[2]);
      bulbs.push({ p, c: colours[i % 5], t: t + f * 0.4 });
    }
    wires.push(...pts);
  };
  for (let i = 0; i < 6; i++) {
    const z = 35 + i * 5.55;
    const t = arrive + WAVE.strings + i * 0.2;
    for (const s of [-1, 1]) {
      poles.push({ m: place(s * 4.95, Y.pave, z), t: [t, 11, 0], tint: white });
      taken.push({ x: s * 4.95, z, r: 0.3 });
    }
    string([-4.95, Y.pave + 6, z], [4.95, Y.pave + 6, z], 1.1, t + 0.8);
  }
  add(postOf(6), poles);

  // gardens and edges
  const greens = ["#2f6b4a", "#2a5f45", "#376f4b", "#28563f"].map((c) => new THREE.Color(c));
  const trees = scatter(low ? 60 : 105, 1.75, any, (x, z, i) => ({ m: place(x, lawn(x, z) - 0.05, z, r() * 6, 0.72 + r() * 0.42), t: soon(i, 105, WAVE.pines), tint: greens[i % 4] }));
  trees.push(...scatter(6, 1.5, square, (x, z, i) => ({ m: place(x, Y.pave, z, r() * 6, 0.8), t: soon(i, 6, WAVE.pines), tint: greens[i % 4] })));
  // each garden pine nearest a street gets its own few bulbs
  trees.slice(0, 26).forEach((p) => {
    const e = p.m.elements;
    const s = Math.hypot(e[0], e[1], e[2]);
    for (let i = 0; i < 26; i++) {
      const f = i / 26;
      const q = (1 - f) * 1.55 + 0.08;
      bulbs.push({ p: [e[12] + Math.cos(i * 2.1) * q * s, e[13] + (1.0 + f * 3.9) * s, e[14] + Math.sin(i * 2.1) * q * s], c: colours[i % 5], t: p.t[0] + 0.9, size: 0.07 });
    }
  });
  add(snowman(), scatter(16, 0.85, () => (r() < 0.25 ? square() : garden()), (x, z, i) => ({ m: place(x, lawn(x, z), z, (r() - 0.5) * 1.6, 0.85 + r() * 0.25), t: soon(i, 16, WAVE.play), tint: paints[i % 6] })));
  add(bench(), [
    ...scatter(10, 1, square, (x, z, i) => ({ m: place(x, lawn(x, z), z, Math.atan2(-x, -z)), t: soon(i, 10, WAVE.benches), tint: paints[(i * 2) % 6] })),
    ...scatter(12, 1, garden, (x, z, i) => ({ m: place(x, lawn(x, z), z, Math.floor(r() * 4) * 1.5708), t: soon(i, 12, WAVE.benches), tint: paints[(i * 2 + 1) % 6] })),
  ]);
  add(sledge(), scatter(16, 0.8, garden, (x, z, i) => ({ m: place(x, lawn(x, z), z, r() * 6), t: soon(i, 16, WAVE.play), tint: paints[i % 6] })));
  add(stockings(), scatter(9, 1.2, garden, (x, z, i) => ({ m: place(x, lawn(x, z), z, Math.floor(r() * 4) * 1.5708), t: soon(i, 9, WAVE.play), tint: white })));
  add(rock(), scatter(low ? 16 : 34, 1, outside, (x, z, i) => ({ m: place(x, lawn(x, z) - 0.05, z, r() * 6, 0.6 + r() * 0.9), t: [-99, 0, 0], tint: white, i })));
  const soft = taken.length; // you can walk through a drift
  add(drift(), scatter(low ? 40 : 90, 1.1, any, (x, z, i) => ({ m: place(x, lawn(x, z) - 0.02, z, r() * 6, 0.55 + r() * 0.6), t: soon(i, 90, WAVE.drifts), tint: white })));
  const firm = taken.length;
  // a letterbox and a run of white fence in front of every other house
  const [boxes, rails]: [Put[], Put[]] = [[], []];
  LOTS.filter((l) => l.height < 10.41 && l.shop === undefined && !["stall", "station"].includes(l.kind)).forEach((l, i) => {
    const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][l.turn];
    const out = (f[0] ? l.hx : l.hz) + (4.75 - (f[0] ? l.hx : l.hz)) ;
    const at = (side: number, o: number): [number, number] => [l.x + f[0] * o + f[1] * side, l.z + f[1] * o - f[0] * side];
    const tint = paints[i % 6];
    const [bx, bz] = at(-2.3, out);
    if (free2(bx, bz, 0.3)) boxes.push({ m: place(bx, lawn(bx, bz), bz, (l.turn * Math.PI) / 2), t: soon(i, 65, WAVE.fences), tint });
    if (i % 2) for (const s of [-1, 1]) {
      const [x, z] = at(s * 3.35, out + 0.02);
      if (free2(x, z, 0.75) && Math.abs(s * 3.35 + 2.3) > 1.2) rails.push({ m: place(x, lawn(x, z), z, (l.turn * Math.PI) / 2), t: soon(i, 65, WAVE.fences), tint: white });
    }
  });
  function free2(x: number, z: number, rad: number) {
    const ok = clear(x, z, rad) && !inMarket(x, z, rad) && taken.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.r + rad) ** 2) && WALKS.every((w) => !nearLoop(w, x, z, 0.8));
    if (ok) taken.push({ x, z, r: rad });
    return ok;
  }
  add(mailbox(), boxes);
  add(fence(), rails);

  // street furniture and greenery, with dice of their own so nothing above ever moves
  const q = seeded(91);
  const some = (n: number) => (low ? Math.ceil(n / 2) : n);
  const upright = (x: number, z: number, turn: number, s = 1) => place(x, lawn(x, z), z, turn, s);
  const inSquare = (): [number, number] => [(q() - 0.5) * 58, (q() - 0.5) * 46];
  const inGarden = (): [number, number] => {
    for (;;) {
      const { box: [a, b, c, d], paved } = BLOCKS[Math.floor(q() * BLOCKS.length)];
      if (!paved) return [a + 2.4 + q() * (c - a - 4.8), b + 2.4 + q() * (d - b - 4.8)];
    }
  };
  const kerbside = (): [number, number] => [(q() < 0.5 ? -1 : 1) * 5.75, 34 + q() * 30]; // between the shops
  const late = (): [number, number, number] => [arrive + 1.6 + q() * 2.4, 11, 0];
  add(pillarBox(), [...scatter(3, 0.4, inSquare, (x, z) => ({ m: upright(x, z, Math.atan2(-x, -z)), t: late(), tint: white })), ...scatter(2, 0.4, kerbside, (x, z) => ({ m: upright(x, z, x < 0 ? 1.5708 : -1.5708), t: late(), tint: white }))]);
  add(litterBin(), [...scatter(some(6), 0.3, inSquare, (x, z) => ({ m: upright(x, z, 0), t: late(), tint: white })), ...scatter(some(4), 0.3, kerbside, (x, z) => ({ m: upright(x, z, 0), t: late(), tint: white }))]);
  add(signpost(), [...scatter(4, 0.5, inSquare, (x, z) => ({ m: upright(x, z, q() * 6), t: late(), tint: white })), ...scatter(1, 0.5, () => [4 + q() * 8, 74.8], (x, z) => ({ m: upright(x, z, 0.4), t: late(), tint: white }))]);
  add(bareTree(), scatter(some(26), 1, () => (q() < 0.6 ? inGarden() : outside()), (x, z) => ({ m: upright(x, z, q() * 6, 0.85 + q() * 0.4), t: late(), tint: white })));
  const [tubs, bushes, logs]: [Put[], Put[], Put[]] = [[], [], []];
  LOTS.forEach((l, i) => {
    const f = FACING[l.turn];
    const [front, wide] = f[0] ? [l.hx, l.hz] : [l.hz, l.hx];
    const spot = (side: number, out: number): [number, number] => [l.x + f[0] * out + f[1] * side, l.z + f[1] * out - f[0] * side];
    const face = (l.turn * Math.PI) / 2;
    if (l.shop !== undefined || l.kind === "inn" || l.kind === "chapel") {
      for (const side of l.shop !== undefined ? [-2.5] : l.kind === "inn" ? [-5.2, 5.2] : [-2.5, 2.5]) {
        const [x, z] = spot(side, front + 0.62);
        if (free2(x, z, 0.35)) tubs.push({ m: upright(x, z, face), t: late(), tint: paints[i % 6] });
      }
    } else if (!["stall", "station", "workshop"].includes(l.kind)) {
      for (const s of low ? [1] : [-1, 1]) {
        const [x, z] = spot(s * (wide - 0.75), front + 0.6);
        if (free2(x, z, 0.36)) bushes.push({ m: upright(x, z, face + s * 0.3, 0.85 + q() * 0.3), t: late(), tint: greens[i % 4] });
      }
      if (l.kind === "cabin" || l.kind === "lodge") {
        const [x, z] = spot(wide + 0.95, -0.6);
        if (free2(x, z, 0.42)) logs.push({ m: upright(x, z, face + Math.PI / 2), t: late(), tint: white });
      }
    }
  });
  add(planter(), tubs);
  add(shrub(), bushes);
  add(woodPile(), logs);
  // a signal at each end of the platform
  add(railSignal(), [-15, 15].map((x) => {
    const at = RAIL.at(nearest(RAIL, x, 92));
    return { m: place(at.x, 0, at.z + 2.3, x < 0 ? 0 : Math.PI), t: [arrive + 2.7, 6, 0] as [number, number, number], tint: white };
  }));

  // round the market: groves of pines, rocks and drifts, with dice of their own
  const w = seeded(57);
  const west = (): [number, number] => [-184 + w() * 96, (w() - 0.5) * 176];
  trees.push(...scatter(low ? 46 : 96, 1.75, west, (x, z, i) => ({ m: place(x, lawn(x, z) - 0.05, z, w() * 6, 0.8 + w() * 0.75), t: late(), tint: greens[i % 4] })));
  // a close row of them behind the market's far fence
  for (let i = 0; i < 20; i++) {
    const { x, z } = fromMarket(-29.5 + i * 3.1 + w() * 0.8, -56.6 - w() * 1.3);
    trees.push({ m: place(x, -0.05, z, w() * 6, 0.85 + w() * 0.4), t: late(), tint: greens[i % 4] });
  }
  add(rock(), scatter(low ? 6 : 14, 1, west, (x, z) => ({ m: place(x, lawn(x, z) - 0.05, z, w() * 6, 0.6 + w() * 0.9), t: [-99, 0, 0], tint: white })));
  add(bareTree(), scatter(some(12), 1, west, (x, z) => ({ m: upright(x, z, w() * 6, 0.85 + w() * 0.4), t: late(), tint: white })));
  LANE.forEach(({ x, z }) => taken.push({ ...fromMarket(x, z), r: 0.3 }));

  /** What stops you on a walk: posts at their full width, trees and benches at about their trunk or seat. */
  const solids = taken.filter((t, i) => (i < soft || i >= firm) && (t.x !== TREE.x || t.z !== TREE.z)).map((t) => ({ x: t.x, z: t.z, r: t.r > 3 ? t.r - 1 : t.r > 0.5 ? t.r * 0.55 : 0.15 }));

  // the forest was always here: thick at the foot of the mountains, thinning uphill
  const forest: Put[] = [];
  for (let tries = 0; forest.length < (low ? 420 : 1250) && tries < 20000; tries++) {
    const [x, z] = [(r() - 0.5) * 430, (r() - 0.5) * 420];
    const h = hill(x, z);
    if (h < 0.25 || h > 34 || r() < h / 40 || (Math.abs(x - 78) < 5 && z < -90)) continue;
    forest.push({ m: place(x, h - 0.35, z, r() * 6, 1.05 + r() * 0.95), t: [-99, 0, 0], tint: greens[Math.floor(r() * 4)] });
  }
  // the mountains beyond the market
  for (let tries = 0, n = 0; n < (low ? 110 : 320) && tries < 6000; tries++) {
    const [x, z] = [-215 - w() * 95, (w() - 0.5) * 420];
    const h = hill(x, z);
    if (h < 0.25 || h > 34 || w() < h / 40) continue;
    n++;
    forest.push({ m: place(x, h - 0.35, z, w() * 6, 1.05 + w() * 0.95), t: [-99, 0, 0], tint: greens[Math.floor(w() * 4)] });
  }
  // one shape for near and far: garden and forest pines share a draw
  group.add(spread(pine(), [...trees, ...forest]));

  // the big tree: closed up small at first, then every tier climbs to its place and opens
  const n = 9;
  let y = Y.pave + 1.5;
  const always = (): Put[] => [{ m: new THREE.Matrix4(), t: [grow, 0, 0], tint: white }];
  const trunk = blocks(new Kit().tube(0.5, 0.66, 2.6, 0, 1.2, 0, "#5b4334", FIX, 10).build(), always());
  trunk.position.set(TREE.x, Y.pave, TREE.z);
  const tiers = new THREE.Group();
  group.add(trunk, tiers);
  const heights: number[] = [];
  const hung: Put[] = [];
  const top = Y.pave + TREE.height - 1.2;
  const step = (top - y - 1.6) / (n - 1);
  for (let i = 0; i < n; i++) {
    const { g, w, h, baubles } = tier(i, n);
    const mesh = blocks(g, always());
    mesh.position.set(TREE.x, y, TREE.z);
    mesh.rotation.y = i * 0.4;
    tiers.add(mesh);
    heights.push(y);
    // baubles from the bottom up, then the lights wound round
    const seat = new THREE.Matrix4().makeRotationY(i * 0.4).setPosition(TREE.x, y, TREE.z);
    baubles.forEach((b, k) => hung.push({ m: new THREE.Matrix4().makeScale(b.r, b.r, b.r).setPosition(new THREE.Vector3(...b.p).applyMatrix4(seat)), t: [arrive + 0.6 + i * 0.28 + k * 0.03, 9, 0], tint: new THREE.Color(b.c) }));
    const count = Math.round(w * 13);
    for (let b = 0; b < count; b++) {
      const a = (b / count) * Math.PI * 2;
      const wob = 0.97 + 0.05 * Math.sin(b * 2.3);
      const drop = (b % 4) / 4;
      const q = w * (0.98 - drop * 0.42) * wob;
      bulbs.push({ p: [TREE.x + Math.cos(a) * q, y + h * 0.62 - Math.sin(0.5) * q + 0.32, TREE.z + Math.sin(a) * q], c: b % 3 === 0 ? colours[(b / 3) % 5 | 0] : "#ffd792", t: arrive + 1.8 + i * 0.28 + (b / count) * 0.3, size: 0.1 });
    }
    y += step;
  }
  add(new Kit().ball(1, 0, 0, 0, "#ffffff", COAT, [1, 1, 1], 12).build(), hung);
  add(star(), [{ m: place(TREE.x, TREE.height + 0.7, TREE.z), t: [STAR - FALL, 14, 0], tint: white }]);
  let grown = -1;
  /** Sets the big tree as it stands at this second of the opening. */
  const growTree = (clock: number, still: boolean) => {
    clock = Math.min(clock, grow + 6);
    if (clock === grown) return;
    grown = clock;
    trunk.position.y = Y.pave - (still ? 0 : 3 * (1 - THREE.MathUtils.smootherstep(clock, grow, grow + 1)));
    tiers.children.forEach((o, i) => {
      if (still) return void (o.position.y = heights[i], o.scale.setScalar(1));
      const s = Math.max(0, clock - grow - 0.25 - i * 0.2);
      const up = THREE.MathUtils.smootherstep(s, 0, 1.3);
      // opens like an umbrella: a little too far, then back
      const e = Math.max(0, s - 0.35);
      const open = 1 - Math.exp(-e * 4.2) * Math.cos(e * 5.2);
      const wide = Math.max(0.1, 0.1 + 0.9 * open);
      o.position.y = heights[0] - 1.2 + (heights[i] - heights[0] + 1.2) * up;
      o.scale.set(wide, 1 + 0.55 * (1 - Math.min(1, open)), wide);
      o.visible = s > 0;
    });
  };
  // presents round its foot
  const gift = new Kit().box(1, 0.8, 1, 0, 0.4, 0, "#ffffff", COAT, 0.03).box(1.03, 0.83, 0.2, 0, 0.4, 0, C.gold, FIX).box(0.2, 0.86, 1.03, 0, 0.4, 0, C.gold, FIX);
  for (const s of [-1, 1]) gift.ball(0.17, s * 0.15, 0.9, 0, C.gold, FIX, [1, 0.6, 0.7], 8);
  add(gift.build(), Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2;
    const q = 5.3 + (i % 3) * 0.42;
    return { m: place(Math.cos(a) * q, Y.pave + 0.15, Math.sin(a) * q, a * 3, 0.55 + r() * 0.45), t: [arrive + WAVE.play + 0.6 + i * 0.03, 9, 0] as [number, number, number], tint: paints[i % 6] };
  }));

  // fence of candy canes round the rink
  const cane = new Kit();
  for (let i = 0; i < 5; i++) cane.tube(0.07, 0.07, 0.2, 0, 0.1 + i * 0.2, 0, i % 2 ? C.red : C.snow, FIX, 8);
  cane.ball(0.12, 0, 1.06, 0, C.red, FIX, [1, 1, 1], 8);
  const canes: Put[] = [];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    if (Math.abs(a - Math.PI) < 0.35) continue; // the way in
    const [x, z] = [RINK.x + Math.cos(a) * (RINK.rx + 0.45), RINK.z + Math.sin(a) * (RINK.rz + 0.45)];
    canes.push({ m: place(x, Y.pave + 0.36, z), t: [arrive + WAVE.strings - 0.4 + i * 0.03, 11, 0], tint: white });
    const c = ((i + 1) / 30) * Math.PI * 2;
    if (Math.abs(c - Math.PI) >= 0.35) string([x, Y.pave + 1.42, z], [RINK.x + Math.cos(c) * (RINK.rx + 0.45), Y.pave + 1.42, RINK.z + Math.sin(c) * (RINK.rz + 0.45)], 0.2, arrive + 3.1, 0.34);
  }
  add(cane.build(), canes);
  // runway lights
  for (let x = RUNWAY.x0; x <= RUNWAY.x1; x += 5) for (const s of [-1, 1]) bulbs.push({ p: [x, 0.2, RUNWAY.z + s * (RUNWAY.half - 0.4)], c: x % 10 ? "#ffcf7a" : "#ff5a4d", t: arrive + 3, size: 0.12 });
  const cord = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: "#33404f" }));
  group.add(cord);
  /** The cords go up once their poles stand. */
  const cordAt = arrive + WAVE.strings + 1.6;
  return { group, bulbs, lamps, cord, cordAt, solids, growTree };
}

/* ───────────── things with moving parts ───────────── */

export function makeCarousel() {
  const group = new THREE.Group();
  const still = new Kit();
  const { r } = CAROUSEL;
  still.tube(r, r + 0.15, 0.4, 0, 0.2, 0, C.red, GLOW, 40).tube(r - 0.12, r - 0.12, 0.1, 0, 0.4, 0, "#c9a06c", GLOW, 40);
  for (let i = 0; i < 24; i++) still.ball(0.1, Math.cos(i * 0.2618) * (r + 0.1), 0.22, Math.sin(i * 0.2618) * (r + 0.1), C.gold, GLOW, [1, 1, 1], 6);
  const turn = new Kit();
  turn.tube(0.75, 0.75, 3.6, 0, 2.3, 0, C.white, GLOW, 16).tube(0.8, 0.8, 0.3, 0, 1.6, 0, C.gold, GLOW, 16).tube(0.8, 0.8, 0.3, 0, 3.2, 0, C.gold, GLOW, 16);
  for (let i = 0; i < 16; i++) {
    // striped canopy, scalloped round the edge
    const a = (i / 16) * Math.PI * 2;
    turn.add(new THREE.ConeGeometry(r + 0.3, 1.7, 3, 1, true, a, Math.PI / 8), i % 2 ? C.red : C.white, GLOW, [0, 4.95, 0]);
    const q = (r + 0.2) * Math.cos(Math.PI / 16);
    turn.box(2 * (r + 0.2) * Math.sin(Math.PI / 16), 0.42, 0.08, Math.sin(a + Math.PI / 16) * q, 3.93, Math.cos(a + Math.PI / 16) * q, i % 2 ? C.white : C.red, GLOW, 0.02, [0, a + Math.PI / 16, 0]);
  }
  turn.ball(0.32, 0, 5.95, 0, C.gold, GLOW);
  turn.tube(r + 0.12, r + 0.12, 0.06, 0, 4.1, 0, "#c9a06c", GLOW, 32);
  const one = (): Put[] => [{ m: new THREE.Matrix4(), t: [-99, 0, 0], tint: white }];
  const [base, top] = [blocks(still.build(), one()), blocks(turn.build(), one())];
  // a horse: barrel, neck, head, legs, saddle, pole
  const h = new Kit();
  h.tube(0.035, 0.035, 3.6, 0, 0.55, 0, C.gold, FIX, 8);
  h.ball(0.34, 0, 0, 0, "#ffffff", COAT, [1.75, 1, 0.85], 14).ball(0.2, 0.62, 0.42, 0, "#ffffff", COAT, [1, 1.9, 0.75], 10).ball(0.16, 0.86, 0.72, 0, "#ffffff", COAT, [1.7, 0.95, 0.8], 10);
  for (const s of [-1, 1]) {
    h.tube(0.075, 0.05, 0.62, 0.52, -0.38, s * 0.15, "#ffffff", COAT, 7, [0, 0, 0.7]).tube(0.075, 0.05, 0.62, -0.5, -0.38, s * 0.15, "#ffffff", COAT, 7, [0, 0, -0.6]);
    h.tube(0.02, 0.05, 0.14, 0.76, 0.95, s * 0.07, "#ffffff", COAT, 5);
  }
  for (let i = 0; i < 4; i++) h.ball(0.1, 0.5 - i * 0.05, 0.78 - i * 0.17, 0, C.gold, FIX, [0.8, 1.2, 0.7], 6);
  h.ball(0.14, -0.72, 0.02, 0, C.gold, FIX, [0.8, 2, 0.7], 8).box(0.5, 0.12, 0.62, -0.02, 0.31, 0, C.red, FIX, 0.05);
  const hg = h.build();
  const tints = ["#f6f4ee", "#e7c9a5", "#c98f5d", "#dfe7f2"].map((c) => new THREE.Color(c));
  const n = 10;
  const horses = blocks(hg, Array.from({ length: n }, (_, i) => ({ m: new THREE.Matrix4(), t: [-99, 0, 0] as [number, number, number], tint: tints[i % 4] })));
  group.add(base, top, horses);
  group.position.set(CAROUSEL.x, Y.pave, CAROUSEL.z);
  const bulbs: V3[] = Array.from({ length: 40 }, (_, i) => [CAROUSEL.x + Math.cos((i / 40) * 6.2832) * (r + 0.32), Y.pave + 3.72, CAROUSEL.z + Math.sin((i / 40) * 6.2832) * (r + 0.32)]);
  const m = new THREE.Matrix4();
  return {
    group,
    bulbs,
    tick(t: number) {
      const a = t * 0.32;
      top.rotation.y = a;
      for (let i = 0; i < n; i++) {
        const b = -a + (i / n) * Math.PI * 2;
        const q = i % 2 ? 3 : 4.3;
        horses.setMatrixAt(i, m.makeRotationY(-b - Math.PI / 2 + Math.PI).setPosition(Math.cos(b) * q, 1.55 + Math.sin(t * 1.7 + i * 1.9) * 0.28, Math.sin(b) * q));
      }
      horses.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The cable car: a hut in the valley, a hut on the mountain, pylons, two cabins that pass half way. */
export function makeCableCar() {
  const group = new THREE.Group();
  const [ax, az] = [78, -76];
  const [bx, bz] = [78, -176];
  const line: V3[] = [];
  const stops: [number, number][] = [[az, 5.4]];
  for (const z of [-108, -132, -154]) stops.push([z, hill(ax, z) + 10]);
  stops.push([bz, hill(bx, bz) + 5.4]);
  const curve = (f: number): V3 => {
    const z = az + (bz - az) * f;
    let i = 0;
    while (i < stops.length - 2 && z < stops[i + 1][0]) i++;
    const [[z0, y0], [z1, y1]] = [stops[i], stops[i + 1]];
    const g = (z - z0) / (z1 - z0);
    return [ax, y0 + (y1 - y0) * g - Math.sin(g * Math.PI) * 1.3, z];
  };
  for (let i = 0; i <= 80; i++) line.push(curve(i / 80));
  const k = new Kit();
  const hut = (z: number, y: number, face: number) => {
    k.frame = new THREE.Matrix4().makeRotationY(face).setPosition(ax, y, z);
    k.box(7, 1.6, 5, 0, -0.5, 0, C.stone, FIX, 0.06).box(6.6, 3, 4.4, 0, 1.8, -0.4, C.red, FIX, 0.05).box(7.6, 0.24, 6.4, 0, 6.7, 0.2, C.roof, FIX, 0.04).box(7.8, 0.5, 6.6, 0, 7.05, 0.2, C.snow, FIX, 0.2);
    for (const s of [-1, 1]) for (const d of [-2.4, 2.6]) k.box(0.3, 6.4, 0.3, s * 3.3, 3.4, d, C.white, FIX, 0.03);
    for (const x of [-2, 0, 2]) k.box(1.1, 1.2, 0.1, x, 2.2, 1.79, "#ffe2ae", GLASS).box(1.3, 0.1, 0.16, x, 2.86, 1.82, C.white, FIX);
    k.frame = new THREE.Matrix4();
  };
  hut(az + 2, 0, Math.PI);
  hut(bz - 2, hill(bx, bz) - 0.2, 0);
  for (const [z, y] of stops.slice(1, -1)) {
    const g = hill(ax, z);
    k.tube(0.16, 0.42, y - g + 1.4, ax, (y + g) / 2 - 0.5, z, "#5c6575", FIX, 8).box(4.4, 0.22, 0.3, ax, y + 0.12, z, "#5c6575", FIX, 0.03).box(4.5, 0.12, 0.36, ax, y + 0.27, z, C.snow, FIX, 0.05);
  }
  const huts = blocks(k.build(), [{ m: new THREE.Matrix4(), t: [-99, 0, 0], tint: white }]);
  group.add(huts);
  const wire = new THREE.LineBasicMaterial({ color: "#4a5568" });
  for (const s of [-1.9, 1.9]) group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line.map(([x, y, z]) => new THREE.Vector3(x + s, y, z))), wire));
  const c = new Kit();
  c.box(2, 2.1, 2.6, 0, -2.6, 0, "#ffffff", COAT, 0.22).box(2.04, 0.85, 2.0, 0, -2.3, 0, "#ffe2ae", GLASS, 0.06).box(1.4, 0.85, 2.64, 0, -2.3, 0, "#ffe2ae", GLASS, 0.06).box(1.9, 0.3, 2.5, 0, -1.46, 0, C.snow, FIX, 0.13).box(0.09, 1.4, 0.09, 0, -0.75, 0, "#3a4654", FIX).box(0.16, 0.16, 0.9, 0, -0.03, 0, "#3a4654", FIX);
  const cabins = blocks(c.build(), [C.red, "#1f7f86"].map((tint) => ({ m: new THREE.Matrix4(), t: [-99, 0, 0] as [number, number, number], tint: new THREE.Color(tint) })));
  group.add(cabins);
  const m = new THREE.Matrix4();
  return {
    group,
    tick(t: number) {
      // up in 34 s, a pause at each end
      const p = (t % 88) / 44;
      const f = p < 1 ? p : 2 - p;
      const e = THREE.MathUtils.smootherstep(f, 0.1, 0.9);
      [e, 1 - e].forEach((q, i) => {
        const [x, y, z] = curve(0.02 + q * 0.96);
        cabins.setMatrixAt(i, m.makeRotationX(Math.sin(t * 0.8 + i * 2) * 0.025).setPosition(x + (i ? 1.9 : -1.9), y, z));
      });
      cabins.instanceMatrix.needsUpdate = true;
    },
  };
}

