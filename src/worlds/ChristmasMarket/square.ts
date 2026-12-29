import * as THREE from "three";
import { Kit, move, solid, type V3 } from "../WinterVillage/kit";
import { seeded } from "../WinterVillage/plan";
import { BENCHES, CAROUSEL, GIFTS, HALT, LAMPS, LANE, LANTERNS, PLANTERS, SNOWMEN, STAGE, STALL_SPOTS, TABLES, TRACK, TREES, offIce } from "./plan";
import { fir } from "./products";
import { BULB, drift, lantern, ringWreath, swag, type Build } from "./stalls";
import { HUE, S, bow, facetStar, holly, lathe, lit, rod, seg, some } from "./surface";

/** The square itself: ground, trees, lamps, seats, the bandstand and everything that stands still. */

/** 0 in the market, rising to 1 at the rim of its ground, where the paving has gone under the village's own dark snow. */
export function rim(x: number, z: number) {
  const ss = THREE.MathUtils.smoothstep;
  if (z > 28) return ss(Math.abs(x), 3.6, 4.7);
  return Math.max(ss(Math.abs(x), 24.5, 28.6), ss(-z, 50, 55.5), Math.min(ss(z, 23.5, 27.6), ss(Math.abs(x), 3.6, 6.5)));
}
/** Paved ground with drifts of snow, trodden thin where people walk, and the lane that leads to the village. A hole is left for the ice. */
export function makeGround(low: boolean) {
  const step = low ? 0.8 : 0.5;
  const [x0, x1, z0, z1] = [-29, 29, -56, 43];
  const [nx, nz] = [Math.round((x1 - x0) / step), Math.round((z1 - z0) / step)];
  const pos: number[] = [];
  const col: number[] = [];
  const at = (i: number, j: number) => [x0 + i * step, z0 + j * step] as const;
  const trodden = (x: number, z: number) => {
    const walk = Math.max(
      1 - Math.max(0, Math.abs(x) - 3.4) / 3.2 - Math.max(0, -15 - z) / 5,
      1 - Math.abs(Math.hypot(x - CAROUSEL.x, z - CAROUSEL.z) - CAROUSEL.r - 1.8) / 2,
      1 - Math.abs(offIce(x, z) - 1.6) / 2,
      z > -26 && z < -17 ? 1 - Math.abs(z + 21.5) / 4 : 0,
    );
    return THREE.MathUtils.lerp(0.86 - 0.62 * THREE.MathUtils.clamp(walk, 0, 1), 1, rim(x, z));
  };
  const put = (x: number, z: number) => (pos.push(x, 0, z), col.push(trodden(x, z), 0, 0));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const [[ax, az], [bx, bz]] = [at(i, j), at(i + 1, j + 1)];
    if (bz > 28 && Math.max(Math.abs(ax), Math.abs(bx)) > 4.8) continue; // beyond the arch there is only the lane
    if ([[ax, az], [bx, az], [ax, bz], [bx, bz]].every(([x, z]) => offIce(x, z) < 0.1)) continue;
    put(ax, az), put(ax, bz), put(bx, bz), put(ax, az), put(bx, bz), put(bx, az);
  }
  const g = new THREE.BufferGeometry();
  const n = pos.length / 3;
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("mask", new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [0.8, 0, -5][i % 3]), 3));
  return g;
}

/** A fir with drooping, ragged boughs, dressed from top to bottom. */
export function makeTree(k: Kit, b: Build, { x, z, h, r }: { x: number; z: number; h: number; r: number }, dressed = true) {
  const rand = seeded(Math.round(x * 31 + z * 17 + h * 100));
  const wide = r * 1.55;
  k.tube(0.09 * r + 0.05, 0.14 * r + 0.08, h * 0.25, x, h * 0.12, z, "#4a3222", S.wood, 9);
  const tiers = Math.round(6 + h * 0.8);
  const n = seg(26);
  const greens = [HUE.pine, HUE.green, "#205a40", "#143c2c"];
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers;
    const [y, q, up] = [h * (0.1 + 0.84 * f), wide * (1 - f) ** 0.92 + 0.08, (h * 1.75) / tiers];
    const g = new THREE.ConeGeometry(q, up, n, 3, true);
    const p = g.attributes.position;
    const turn = rand() * 6;
    for (let i = 0; i < p.count; i++) {
      const down = 0.5 - p.getY(i) / up; // 0 at the tip, 1 at the hem
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const jag = 1 + 0.17 * down * Math.sin(a * 11 + turn) + 0.09 * down * Math.sin(a * 23 + turn * 3);
      p.setXYZ(i, p.getX(i) * jag, p.getY(i) - down * down * up * 0.16 - 0.1 * down * up * Math.sin(a * 11 + turn), p.getZ(i) * jag);
    }
    g.computeVertexNormals();
    k.add(g, greens[t % 4], S.leaf, [x, y + up / 2, z]);
    // needles along the hem, and snow resting on the boughs
    fir(k, (u) => [x + Math.cos(u * 6.283 + turn) * q * 0.94, y + 0.02, z + Math.sin(u * 6.283 + turn) * q * 0.94], some(Math.round(26 + q * 26)), 0.17 + h * 0.012, 0.1);
    for (let i = 0; i < 4 + q * 3; i++) {
      const a = rand() * 6.283;
      const d = 0.55 + rand() * 0.32;
      k.ball(0.13 + rand() * 0.1, x + Math.cos(a) * q * d, y + up * (1 - d) * 0.86 + 0.02, z + Math.sin(a) * q * d, HUE.snow, S.sugar, [1.3, 0.34, 1.1], 8);
    }
    if (!dressed) continue;
    const count = Math.round(3 + q * 5);
    for (let i = 0; i < count; i++) {
      const a = ((i + (t % 2) / 2) / count) * 6.283;
      const [bx, bz] = [x + Math.cos(a) * q * 1.02, z + Math.sin(a) * q * 1.02];
      k.ball(0.06 + h * 0.005, bx, y - 0.02, bz, [HUE.red, HUE.gold, "#d8dee8", HUE.gold][(i + t) % 4], [0.14, 0.72, 0], [1, 1, 1], 10);
    }
  }
  k.add(new THREE.ConeGeometry(0.1, h * 0.13, 9), HUE.green, S.leaf, [x, h * 0.98, z]);
  drift(k, wide * 1.8, 0.12, wide * 1.8, x, 0, z);
  if (!dressed) return;
  // lights wound round from the foot to the tip
  const turns = tiers * 0.95;
  const lights = some(Math.round(h * 34));
  for (let i = 0; i < lights; i++) {
    const f = i / lights;
    const a = f * turns * 6.283;
    const q = (wide * (1 - f) ** 0.92 + 0.08) * 1.03;
    b.bulbs.push({ p: [x + Math.cos(a) * q, h * (0.09 + 0.86 * f), z + Math.sin(a) * q], c: BULB[i % 6], t: 0, size: 0.032 + h * 0.0015 });
  }
  const s = 0.16 + h * 0.028;
  k.add(facetStar(s, s * 0.3), "#ffd98a", lit(1.5), [x, h * 1.05 + s * 0.6, z]).add(facetStar(s, s * 0.3), "#ffd98a", lit(1.5), [x, h * 1.05 + s * 0.6, z], [0, Math.PI / 2, 0]);
  b.bulbs.push({ p: [x, h * 1.05 + s * 0.6, z], c: "#ffd98a", t: 0, size: s * 0.8 });
  b.lamps.push({ x, y: h * 0.35, z, k: 0.55, reach: 3 + h * 0.8 }, { x, y: 0.5, z, k: 0.5, reach: 3 + h * 0.4 });
}

/** A London street lamp with a wreath round its neck. */
function lamp(k: Kit, b: Build, x: number, z: number, i: number) {
  k.add(lathe([[0, 0], [0.2, 0], [0.2, 0.1], [0.14, 0.16], [0.12, 0.5], [0.07, 0.58], [0.055, 1.2], [0.045, 3.1], [0.075, 3.16], [0.03, 3.22], [0, 3.22]], 12), "#1c2723", S.iron, [x, 0, z]);
  k.tube(0.02, 0.02, 0.62, x, 2.86, z, "#1c2723", S.iron, 6, [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) k.ball(0.035, x + s * 0.31, 2.86, z, HUE.brass, S.brass, [1, 1, 1], 8);
  k.tube(0.17, 0.11, 0.42, x, 3.45, z, "#ffcf88", lit(1.5), 6);
  for (let j = 0; j < 6; j++) k.box(0.016, 0.46, 0.016, x + Math.cos(j * 1.047 + 0.52) * 0.145, 3.45, z + Math.sin(j * 1.047 + 0.52) * 0.145, "#1c2723", S.iron, 0, [Math.sin(j * 1.047 + 0.52) * 0.14, 0, -Math.cos(j * 1.047 + 0.52) * 0.14]);
  k.add(new THREE.ConeGeometry(0.24, 0.2, 6), "#1c2723", S.iron, [x, 3.76, z]).ball(0.15, x, 3.8, z, HUE.snow, S.sugar, [1.2, 0.5, 1.2], 10).ball(0.03, x, 3.92, z, HUE.brass, S.brass, [1, 1.4, 1], 8);
  fir(k, (f) => [x + Math.cos(f * 6.283 * 5) * 0.07, 1.0 + f * 1.7, z + Math.sin(f * 6.283 * 5) * 0.07], some(110), 0.1, 0.06);
  for (let j = 0; j < 14; j++) b.bulbs.push({ p: [x + Math.cos(j * 2.24) * 0.11, 1.05 + j * 0.12, z + Math.sin(j * 2.24) * 0.11], c: BULB[j % 6], t: 0, size: 0.026 });
  for (const t of [0, Math.PI]) k.frame = move(x, 0, z, t), bow(k, 0, 2.62, 0.09, 0.3, i % 2 ? HUE.red : HUE.gold);
  k.frame = new THREE.Matrix4();
  drift(k, 0.6, 0.1, 0.6, x, 0, z);
  b.bulbs.push({ p: [x, 3.45, z], c: "#ffc070", t: 0, size: 0.15 });
  b.lamps.push({ x, y: 3.2, z, k: 1.0, reach: 7.5 });
}
function bench(k: Kit, { x, z, turn }: { x: number; z: number; turn: number }) {
  k.frame = move(x, 0, z, (turn * Math.PI) / 2);
  for (let i = 0; i < 4; i++) k.box(1.6, 0.03, 0.09, 0, 0.45, -0.17 + i * 0.115, HUE.wood, S.varnish, 0.01);
  for (let i = 0; i < 3; i++) k.box(1.6, 0.09, 0.03, 0, 0.6 + i * 0.13, -0.27 - i * 0.022, HUE.wood, S.varnish, 0.01, [-0.17, 0, 0]);
  for (const s of [-0.72, 0.72]) {
    k.add(rod([[s, 0, 0.24], [s, 0.42, 0.18], [s, 0.44, -0.2], [s, 0.94, -0.33]], 0.022, 14, 6), "#1c2723", S.iron).add(rod([[s, 0.42, -0.18], [s, 0, -0.3]], 0.022, 4, 6), "#1c2723", S.iron);
    k.add(rod([[s, 0.62, -0.26], [s, 0.68, 0.1], [s, 0.62, 0.22], [s, 0.46, 0.19]], 0.018, 12, 6), "#1c2723", S.iron);
  }
  drift(k, 1.5, 0.05, 0.1, 0, 0.925, -0.325);
  drift(k, 0.55, 0.05, 0.3, -0.48, 0.465, 0.0);
  k.frame = new THREE.Matrix4();
}
function planter(k: Kit, b: Build, x: number, z: number, i: number) {
  k.box(0.7, 0.5, 0.7, x, 0.25, z, "#2a4a3c", S.satin, 0.02).box(0.78, 0.07, 0.78, x, 0.5, z, HUE.cream, S.satin, 0.02).box(0.74, 0.06, 0.74, x, 0.03, z, HUE.cream, S.satin, 0.01);
  for (let t = 0; t < 4; t++) k.frame = move(x, 0, z, (t * Math.PI) / 2), k.add(solid([[0, -0.1], [0.07, 0], [0, 0.1], [-0.07, 0]], 0.02), HUE.gold, S.foil, [0, 0.26, 0.355]);
  k.frame = new THREE.Matrix4();
  drift(k, 0.68, 0.09, 0.68, x, 0.52, z);
  if (i % 2) {
    // a clipped ball of holly
    k.ball(0.33, x, 0.88, z, HUE.pine, S.leaf, [1, 1, 1], 14);
    for (let j = 0; j < 16; j++) {
      const [a, h] = [j * 2.4, -0.5 + ((j * 0.618) % 1) * 1.4];
      const q = Math.sqrt(Math.max(0, 1 - h * h)) * 0.32;
      holly(k, x + Math.cos(a) * q, 0.88 + h * 0.31, z + Math.sin(a) * q, 0.17);
    }
    k.ball(0.2, x, 1.17, z, HUE.snow, S.sugar, [1.2, 0.35, 1.2], 12);
  } else {
    for (let t = 0; t < 4; t++) {
      k.add(new THREE.ConeGeometry(0.34 - t * 0.07, 0.4, seg(12)), t % 2 ? HUE.green : HUE.pine, S.leaf, [x, 0.75 + t * 0.21, z]);
      fir(k, (f) => [x + Math.cos(f * 6.283) * (0.32 - t * 0.07), 0.58 + t * 0.21, z + Math.sin(f * 6.283) * (0.32 - t * 0.07)], some(34), 0.11, 0.05);
    }
    for (let j = 0; j < 14; j++) b.bulbs.push({ p: [x + Math.cos(j * 2.2) * (0.37 - j * 0.021), 0.6 + j * 0.06, z + Math.sin(j * 2.2) * (0.37 - j * 0.021)], c: BULB[j % 6], t: 0, size: 0.024 });
    k.ball(0.13, x, 1.5, z, HUE.snow, S.sugar, [1, 0.45, 1], 8);
  }
}
/** Bulbs strung across the way, a dark wire to carry them. */
function string(k: Kit, b: Build, from: V3, to: V3, sag: number, every = 0.42, size = 0.055) {
  const pts = Array.from({ length: 9 }, (_, i): V3 => {
    const f = i / 8;
    return [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f - Math.sin(f * Math.PI) * sag, from[2] + (to[2] - from[2]) * f];
  });
  k.add(rod(pts, 0.008, 16, 4), "#16181f", S.matt);
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const n = Math.round(curve.getLength() / every);
  for (let i = 1; i < n; i++) {
    const [x, y, z] = curve.getPoint(i / n).toArray();
    k.tube(0.012, 0.016, 0.04, x, y - 0.02, z, "#16181f", S.matt, 5);
    b.bulbs.push({ p: [x, y - 0.075, z], c: BULB[0], t: 0, size });
  }
}

export function makeArch(k: Kit, b: Build) {
  for (const s of [-1, 1]) {
    const x = s * 3.6;
    k.box(0.62, 0.5, 0.62, x, 0.25, 25.4, "#7b7f88", S.matt, 0.03).box(0.36, 3.7, 0.36, x, 2.3, 25.4, HUE.red, S.satin, 0.03).box(0.5, 0.12, 0.5, x, 4.18, 25.4, HUE.gold, S.foil, 0.02);
    for (const [dx, dz] of [[0.19, 0], [-0.19, 0], [0, 0.19], [0, -0.19]]) k.box(dx ? 0.02 : 0.2, 3.1, dz ? 0.02 : 0.2, x + dx, 2.3, 25.4 + dz, HUE.cream, S.satin);
    fir(k, (f) => [x + Math.cos(f * 25) * 0.3, 0.6 + f * 3.4, 25.4 + Math.sin(f * 25) * 0.3], some(260), 0.17, 0.12);
    for (let i = 0; i < 34; i++) b.bulbs.push({ p: [x + Math.cos(i * 0.74) * 0.37, 0.65 + i * 0.1, 25.4 + Math.sin(i * 0.74) * 0.37], c: BULB[i % 6], t: 0, size: 0.036 });
    lantern(k, b, s * 2.75, 3.2, 25.4, 1.5, 0.35, 0.8);
    k.add(facetStar(0.26, 0.09), HUE.gold, S.brass, [x, 4.55, 25.4]);
    drift(k, 0.9, 0.14, 0.9, x, 0, 25.4);
  }
  const arc = Array.from({ length: 11 }, (_, i): V3 => [-3.6 + i * 0.72, 4.15 + Math.sin((i / 10) * Math.PI) * 1.15, 25.4]);
  k.add(rod(arc, 0.11, 40, 8), HUE.red, S.satin).add(rod(arc.map(([x, y, z]) => [x, y - 0.42, z]), 0.055, 40, 7), HUE.gold, S.foil);
  for (const z of [25.52, 25.28]) swag(k, b, arc.map(([x, y]) => [x, y + 0.05, z]), 0.22, 0.2);
  k.box(5.0, 0.78, 0.09, 0, 4.28, 25.4, HUE.gold, S.foil, 0.03);
  for (const f of [1, -1]) b.boards.push({ text: "Christmas Market", tint: "#a92332", m: move(0, 4.28, 25.4 + f * 0.06, f > 0 ? 0 : Math.PI), w: 4.8, h: 0.62 });
  for (const s of [-1, 1]) bow(k, s * 2.55, 4.7, 25.52, 0.6, HUE.red);
  drift(k, 4.8, 0.09, 0.16, 0, 4.66, 25.4);
}

const TINTS = ["#a92332", "#1f5a3a", "#24548a", "#e0ac4e", "#7a3a6a"];
/** The gift tower without the lid of its middle present, which opens (see fair.ts). */
export const LID = { x: GIFTS.x + 0.15, y: 1.32, z: GIFTS.z + 0.9, w: 1.0, turn: 1.25 };
function gifts(k: Kit, b: Build) {
  const box = (x: number, y: number, z: number, w: number, h: number, turn: number, c: string, r: string, open = false) => {
    k.frame = move(GIFTS.x + x, y, GIFTS.z + z, turn);
    k.box(w, h, w, 0, h / 2, 0, c, S.satin, 0.015).box(w * 1.012, h * 1.004, w * 0.14, 0, h / 2, 0, r, S.foil).box(w * 0.14, h * 1.006, w * 1.012, 0, h / 2, 0, r, S.foil);
    if (!open) {
      k.box(w * 1.06, h * 0.16, w * 1.06, 0, h * 0.95, 0, c, S.satin, 0.015).box(w * 1.072, h * 0.165, w * 0.15, 0, h * 0.95, 0, r, S.foil).box(w * 0.15, h * 0.17, w * 1.072, 0, h * 0.95, 0, r, S.foil);
      bow(k, 0, h * 1.05, 0, w * 0.62, r, 0.4, S.foil);
    }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.add(facetStar(w * 0.055, 0.008), HUE.cream, S.satin, [s * w * 0.3, h * (0.22 + i * 0.19), w / 2 + 0.006]);
  };
  box(-0.55, 0, -0.6, 1.7, 1.5, 0.3, TINTS[0], HUE.gold);
  box(-0.45, 1.62, -0.55, 1.2, 1.05, 0.9, TINTS[1], HUE.cream);
  box(-0.5, 2.78, -0.5, 0.8, 0.72, 0.4, TINTS[3], HUE.red);
  box(0.15, 0.42, 0.9, 0.94, 0.86, LID.turn, TINTS[2], HUE.gold, true);
  k.frame = move(GIFTS.x + 0.15, 0, GIFTS.z + 0.9, 1.0);
  k.box(1.15, 0.42, 1.1, 0, 0.21, 0, TINTS[4], S.satin, 0.015).box(1.16, 0.425, 0.16, 0, 0.21, 0, HUE.gold, S.foil);
  box(-1.1, 0, 0.95, 0.72, 0.62, 0.7, TINTS[3], HUE.red);
  box(0.95, 0, -0.55, 0.8, 0.9, 0.2, TINTS[1], HUE.gold);
  k.frame = new THREE.Matrix4();
  drift(k, 3.8, 0.16, 3.8, GIFTS.x, 0, GIFTS.z);
  b.lamps.push({ x: GIFTS.x + 2.4, y: 2.8, z: GIFTS.z + 0.6, k: 1.0, reach: 6 });
  lantern(k, b, GIFTS.x + 1.75, 0.1, GIFTS.z + 1.3, 1.3, 0, 0.6);
}
function snowman(k: Kit, b: Build, { x, z, turn, s }: (typeof SNOWMEN)[number], i: number) {
  k.frame = move(x, 0, z, turn).multiply(new THREE.Matrix4().makeScale(s, s, s));
  k.ball(0.52, 0, 0.42, 0, HUE.snow, S.sugar, [1.05, 0.92, 1.05], 20).ball(0.37, 0, 1.07, 0, HUE.snow, S.sugar, [1, 0.95, 1], 18).ball(0.265, 0, 1.6, 0, HUE.snow, S.sugar, [1, 1, 1], 18);
  k.add(new THREE.ConeGeometry(0.045, 0.3, 9).rotateX(Math.PI / 2), "#e0762a", S.satin, [0, 1.6, 0.37]);
  for (const e of [-1, 1]) {
    k.ball(0.034, e * 0.095, 1.68, 0.235, HUE.dark, S.gloss, [1, 1.1, 0.7], 8);
    k.add(rod([[e * 0.32, 1.14, 0], [e * 0.6, 1.32, 0.08], [e * 0.85, 1.55, 0.06]], 0.024, 8, 6), "#4a3222", S.wood).add(rod([[e * 0.72, 1.43, 0.07], [e * 0.86, 1.38, 0.14]], 0.016, 3, 5), "#4a3222", S.wood);
  }
  for (let j = -2; j <= 2; j++) k.ball(0.02, j * 0.05, 1.5 + Math.abs(j) * 0.018, 0.245 - Math.abs(j) * 0.012, HUE.dark, S.gloss, [1, 1, 0.7], 7);
  for (let j = 0; j < 3; j++) k.ball(0.036, 0, 0.92 + j * 0.15, 0.355 - Math.abs(j - 1) * 0.02, HUE.dark, S.gloss, [1, 1, 0.6], 8);
  const c = [HUE.red, HUE.green, HUE.blue][i];
  k.add(new THREE.TorusGeometry(0.25, 0.068, 9, 22).rotateX(Math.PI / 2), c, S.cloth, [0, 1.37, 0.01]).box(0.14, 0.44, 0.06, 0.16, 1.14, 0.32, c, S.cloth, 0.02, [-0.12, 0.3, 0.12]).box(0.145, 0.05, 0.065, 0.185, 0.97, 0.34, HUE.cream, S.cloth, 0, [-0.12, 0.3, 0.12]);
  k.frame = new THREE.Matrix4();
  drift(k, 1.5 * s, 0.12, 1.5 * s, x, 0, z);
}
/** The hats sit on by themselves: they get raised. */
export function makeHat(i: number) {
  const k = new Kit();
  const c = ["#23262f", "#4a2a1c", "#1f3f2c"][i];
  k.tube(0.32, 0.33, 0.035, 0, 0.018, 0, c, S.satin, 22).add(lathe([[0, 0.03], [0.2, 0.03], [0.185, 0.18], [0.205, 0.34], [0, 0.345]], 20), c, S.satin).tube(0.203, 0.203, 0.055, 0, 0.066, 0, [HUE.red, HUE.gold, HUE.red][i], S.cloth, 20);
  holly(k, 0.12, 0.1, 0.19, 0.14);
  k.ball(0.17, 0, 0.345, 0, HUE.snow, S.sugar, [1.1, 0.22, 1.1], 10);
  return k.build();
}

function lanternStand(k: Kit, b: Build) {
  const { x, z } = LANTERNS;
  k.add(lathe([[0, 0], [0.42, 0], [0.42, 0.12], [0.16, 0.2], [0.09, 0.3], [0.06, 2.7], [0, 2.72]], 14), HUE.wood, S.varnish, [x, 0, z]).ball(0.1, x, 2.78, z, HUE.gold, S.brass, [1, 1, 1], 12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    const y = 2.5 - (i % 2) * 0.62;
    const [px, pz] = [x + Math.cos(a) * 0.55, z + Math.sin(a) * 0.55];
    k.add(rod([[x, y + 0.1, z], [x + Math.cos(a) * 0.4, y + 0.16, z + Math.sin(a) * 0.4], [px, y, pz]], 0.014, 10, 5), HUE.dark, S.iron);
    const c = ["#ff9a52", "#ffcf7a", "#ff7a5a", "#ffe0a0"][i % 4];
    k.add(lathe([[0.09, 0], [0.15, 0.1], [0.155, 0.2], [0.1, 0.32], [0, 0.33]], 12), c, lit(1.05), [px, y - 0.4, pz]).add(new THREE.TorusGeometry(0.09, 0.012, 5, 14).rotateX(Math.PI / 2), HUE.wood, S.wood, [px, y - 0.4, pz]);
    b.bulbs.push({ p: [px, y - 0.25, pz], c: "#ffb060", t: 0, size: 0.09 });
  }
  k.box(1.1, 0.5, 0.5, x + 1.05, 0.25, z + 0.85, "#a9784a", S.wood, 0.02);
  for (let i = 0; i < 4; i++) k.add(lathe([[0.09, 0], [0.15, 0.08], [0.15, 0.12], [0.1, 0.2], [0, 0.205]], 12), HUE.paper, S.matt, [x + 0.7 + i * 0.24, 0.5, z + 0.82 + (i % 2) * 0.1]);
  b.lamps.push({ x, y: 2.1, z, k: 1.1, reach: 6, c: "#ffa860" });
}
function table(k: Kit, b: Build, { x, z }: { x: number; z: number }, i: number) {
  k.tube(0.46, 0.46, 0.045, x, 0.75, z, HUE.pale, S.varnish, 24).tube(0.045, 0.06, 0.72, x, 0.38, z, "#1c2723", S.iron, 9).add(lathe([[0, 0], [0.26, 0], [0.24, 0.03], [0.06, 0.07], [0, 0.07]], 16), "#1c2723", S.iron, [x, 0, z]);
  for (const s of [-1, 1]) {
    k.add(lathe([[0, 0], [0.19, 0], [0.13, 0.12], [0.09, 0.36], [0.17, 0.42], [0, 0.42]], 14), HUE.wood, S.wood, [x + s * 0.95, 0, z]).add(lathe([[0, 0.42], [0.19, 0.42], [0.2, 0.46], [0.17, 0.5], [0, 0.505]], 16), i % 2 ? HUE.red : HUE.green, S.cloth, [x + s * 0.95, 0, z]);
    // a mug each, half drunk
    k.add(lathe([[0, 0], [0.05, 0], [0.055, 0.1], [0.05, 0.1], [0.045, 0.07], [0, 0.07]], 14), s > 0 ? HUE.red : HUE.cream, S.gloss, [x + s * 0.26, 0.773, z + 0.1 * s]).add(lathe([[0, 0.075], [0.047, 0.075]], 12), HUE.milk, S.gloss, [x + s * 0.26, 0.773, z + 0.1 * s]);
  }
  k.add(lathe([[0, 0], [0.08, 0], [0.09, 0.02], [0, 0.02]], 12), HUE.brass, S.brass, [x, 0.773, z]).tube(0.03, 0.033, 0.14, x, 0.86, z, HUE.cream, S.satin, 10).ball(0.013, x, 0.955, z, "#ffb04a", lit(4), [1, 2, 1], 7);
  b.bulbs.push({ p: [x, 0.96, z], c: "#ffb04a", t: 0, size: 0.045 });
  b.lamps.push({ x, y: 1.25, z, k: 0.7, reach: 2.8 });
}

function bandstand(k: Kit, b: Build) {
  const { x, z, r } = STAGE;
  k.frame = move(x, 0, z);
  const oct = (q: number): [number, number][] => Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * 0.7854) * q, Math.sin((i + 0.5) * 0.7854) * q]);
  k.add(solid(oct(r), 0.4).rotateX(-Math.PI / 2), HUE.red, S.satin, [0, 0.2, 0]).add(solid(oct(r + 0.12), 0.07).rotateX(-Math.PI / 2), HUE.cream, S.satin, [0, 0.4, 0]).add(solid(oct(r - 0.05), 0.02).rotateX(-Math.PI / 2), HUE.pale, S.wood, [0, 0.44, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * 0.7854;
    const [px, pz] = [Math.cos(a) * (r - 0.22), Math.sin(a) * (r - 0.22)];
    k.add(lathe([[0, 0.45], [0.12, 0.45], [0.12, 0.6], [0.06, 0.66], [0.055, 2.9], [0.12, 3.0], [0.12, 3.08], [0, 3.08]], 12), HUE.cream, S.satin, [px, 0, pz]);
    // railings, left open at the front, towards the square
    const next = (i + 1.5) * 0.7854;
    if (i !== 3) {
      const [qx, qz] = [Math.cos(next) * (r - 0.22), Math.sin(next) * (r - 0.22)];
      for (const y of [0.62, 1.2]) k.add(rod([[px, y, pz], [qx, y, qz]], 0.025, 2, 6), HUE.gold, S.brass);
      for (let j = 1; j < 9; j++) k.tube(0.012, 0.012, 0.58, px + ((qx - px) * j) / 9, 0.91, pz + ((qz - pz) * j) / 9, "#1c2723", S.iron, 5);
      swag(k, b, [[px, 1.24, pz], [(px + qx) / 2, 1.0, (pz + qz) / 2], [qx, 1.24, qz]], 0.13, 0.26);
    }
    const [qx, qz] = [Math.cos(next) * (r + 0.1), Math.sin(next) * (r + 0.1)];
    swag(k, b, [[Math.cos(a) * (r + 0.1), 3.14, Math.sin(a) * (r + 0.1)], [((Math.cos(a) + Math.cos(next)) * (r + 0.1)) / 2, 2.88, ((Math.sin(a) + Math.sin(next)) * (r + 0.1)) / 2], [qx, 3.14, qz]], 0.15, 0.24, 1);
  }
  k.add(new THREE.CylinderGeometry(r + 0.28, r + 0.28, 0.16, 8).rotateY(0.3927), HUE.cream, S.satin, [0, 3.16, 0]);
  const roof = new THREE.LatheGeometry([[r + 0.35, 3.24], [r * 0.82, 3.72], [r * 0.45, 4.35], [r * 0.16, 4.75], [0.02, 4.95]].map(([q, y]) => new THREE.Vector2(q, y)), 8).rotateY(0.3927).toNonIndexed();
  roof.computeVertexNormals();
  k.add(roof, HUE.green, S.satin);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * 0.7854;
    const at = (q: number, y: number): V3 => [Math.cos(a) * q, y, Math.sin(a) * q];
    k.add(rod([at(r + 0.35, 3.27), at(r * 0.82, 3.75), at(r * 0.45, 4.38), at(r * 0.16, 4.78)], 0.045, 14, 6), HUE.gold, S.brass);
    for (let j = 0; j < 12; j++) {
      const f = j / 12;
      const v = at((r + 0.3) * (1 - f) + 0.15, 3.4 + f * 1.45 + Math.sin(f * 3.14) * 0.12);
      b.bulbs.push({ p: [v[0] + x, v[1], v[2] + z], c: BULB[0], t: 0, size: 0.04 });
    }
  }
  k.ball(0.75, 0, 4.42, 0, HUE.snow, S.sugar, [1.5, 0.5, 1.5], 18).add(facetStar(0.36, 0.12), "#ffd98a", lit(1.4), [0, 5.3, 0], [0, Math.PI / 2, 0]).tube(0.03, 0.03, 0.4, 0, 5.0, 0, HUE.gold, S.brass, 7);
  // songbooks on their stands, and a step up
  k.box(0.32, 0.22, 1.7, -r - 0.18, 0.11, 0, HUE.pale, S.wood, 0.02);
  k.frame = new THREE.Matrix4();
  b.boards.push({ text: "Carols All Evening", tint: "#1f5a3a", m: move(x - r - 0.365, 3.2, z, -Math.PI / 2), w: 2.1, h: 0.32 });
  k.box(0.05, 0.42, 2.25, x - r - 0.335, 3.2, z, HUE.gold, S.foil, 0.01);
  b.lamps.push({ x, y: 2.9, z, k: 1.25, reach: 6.5 });
}

function platform(k: Kit, b: Build) {
  const { x, z, hx, hz } = HALT;
  k.box(hx * 2, 0.28, hz * 2, x, 0.14, z, "#8c8f97", S.matt, 0.03).box(hx * 2, 0.03, 0.16, x, 0.295, z + hz - 0.12, HUE.cream, S.matt).box(hx * 2 - 0.1, 0.03, hz * 2 - 0.34, x, 0.295, z - 0.12, HUE.snow, S.sugar);
  for (const s of [-1, 1]) for (const e of [-0.72]) {
    const [px, pz] = [x + s * 2.6, z + e];
    k.tube(0.05, 0.07, 2.4, px, 1.5, pz, "#1f3f63", S.iron, 9).add(rod([[px, 2.2, pz], [px, 2.6, pz + 0.3], [px, 2.68, pz + 0.95]], 0.03, 10, 6), "#1f3f63", S.iron);
  }
  // a glazed canopy with a wooden fringe
  k.box(6.6, 0.07, 1.9, x, 2.8, z + 0.05, "#2f5a86", S.satin, 0.01, [-0.08, 0, 0]);
  drift(k, 6.5, 0.14, 1.8, x, 2.84, z + 0.05, [-0.08, 0, 0]);
  for (let i = 0; i < 28; i++) k.add(solid([[-0.11, 0], [0.11, 0], [0.11, -0.16], [0, -0.26], [-0.11, -0.16]], 0.025), i % 2 ? HUE.cream : "#2f5a86", S.satin, [x - 3.19 + i * 0.236, 2.86, z + 0.99]);
  swag(k, b, [[x - 3.2, 2.76, z + 1.03], [x - 1.6, 2.6, z + 1.05], [x, 2.78, z + 1.05], [x + 1.6, 2.6, z + 1.05], [x + 3.2, 2.76, z + 1.03]], 0.12, 0.24);
  for (const s of [-1, 1]) lantern(k, b, x + s * 1.6, 2.2, z + 0.1, 1, 0.3, 0.7);
  k.box(3.3, 0.5, 0.06, x, 2.2, z - 0.72, HUE.gold, S.foil, 0.02);
  b.boards.push({ text: "Mistletoe Miniature Railway", tint: "#24548a", m: move(x, 2.2, z - 0.76, Math.PI), w: 3.15, h: 0.36 }, { text: "Mistletoe Miniature Railway", tint: "#24548a", m: move(x, 2.2, z - 0.68), w: 3.15, h: 0.36 });
  k.box(0.5, 0.36, 0.3, x + 1.9, 0.49, z - 0.6, "#7a4a28", S.varnish, 0.02).box(0.4, 0.26, 0.28, x + 1.86, 0.8, z - 0.6, HUE.red, S.satin, 0.02).box(0.06, 0.38, 0.32, x + 1.8, 0.49, z - 0.6, HUE.gold, S.brass);
}
/** Sleepers and rails all the way round, and boards to walk over them. */
function railway(k: Kit) {
  const n = Math.round(TRACK.length / 0.62);
  for (let i = 0; i < n; i++) {
    const q = TRACK.at((i / n) * TRACK.length);
    k.box(1.0, 0.05, 0.16, q.x, 0.035, q.z, i % 3 ? "#5d4433" : "#6d5340", S.wood, 0, [0, Math.atan2(q.dx, q.dz), 0]);
  }
  for (const s of [-0.34, 0.34]) {
    const count = some(240);
    const pts = Array.from({ length: count }, (_, i): V3 => {
      const q = TRACK.at((i / count) * TRACK.length);
      return [q.x - q.dz * s, 0.09, q.z + q.dx * s];
    });
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true), pts.length * 2, 0.028, 4, true), "#a9adb6", [0.35, 1, 0]);
  }
  // the crossing in the middle, in line with the promenade
  for (const [z, w] of [[-15.6, 6.4]]) for (const o of [-0.62, -0.18, 0, 0.18, 0.62]) k.box(w, 0.06, Math.abs(o) > 0.5 ? 0.42 : 0.17, 0, 0.055, z + o, "#6d5340", S.wood, 0.01);
}
function crossingPosts(k: Kit, b: Build) {
  for (const x of [-3.5, 3.5]) for (const z of [-14.5, -16.7]) {
    k.tube(0.05, 0.06, 1.9, x, 0.95, z, HUE.cream, S.satin, 9);
    for (let i = 0; i < 4; i++) k.tube(0.056, 0.061, 0.22, x, 0.35 + i * 0.44, z, HUE.red, S.satin, 9);
    k.ball(0.11, x, 2.0, z, "#ff6a4a", lit(1.6), [1, 1, 1], 12);
    b.bulbs.push({ p: [x, 2.0, z], c: "#ff6a4a", t: 0, size: 0.17 });
  }
}
/** Iron railings all round, with garlands beside the arch. The row of pines behind them belongs to the village (WinterVillage/scenery.ts). */
function edge(k: Kit, b: Build) {
  const gap = Kit.light ? 0.9 : 0.45;
  for (let x = -27.6; x <= 27.6; x += gap) k.box(0.025, 0.95, 0.025, x, 0.55, -54.2, "#1c2723", S.iron);
  for (const y of [0.25, 0.92]) {
    k.box(55.4, 0.035, 0.035, 0, y, -54.2, "#1c2723", S.iron);
    for (const s of [-1, 1]) k.box(0.035, 0.035, 79.6, s * 27.7, y, -14.4, "#1c2723", S.iron).box(23.8, 0.035, 0.035, s * 15.8, y, 25.4, "#1c2723", S.iron);
  }
  for (const s of [-1, 1]) {
    for (let z = -53.8; z <= 25.2; z += gap) k.box(0.025, 0.95, 0.025, s * 27.7, 0.55, z, "#1c2723", S.iron);
    for (let x = 4.2; x <= 27.6; x += gap) k.box(0.025, 0.95, 0.025, s * x, 0.55, 25.4, "#1c2723", S.iron);
    drift(k, 0.8, 0.14, 79, s * 27.7, 0, -14.4);
    drift(k, 23, 0.14, 0.8, s * 15.8, 0, 25.4);
    for (let i = 0; i < 6; i++) {
      const [x0, x1] = [4.2 + i * 3.9, 8.1 + i * 3.9];
      swag(k, b, [[s * x0, 0.98, 25.45], [(s * (x0 + x1)) / 2, 0.72, 25.45], [s * x1, 0.98, 25.45]], 0.13, 0.3);
      if (i % 2) k.frame = move(s * x0, 0, 25.4), bow(k, 0, 1.0, 0.1, 0.34, HUE.red), (k.frame = new THREE.Matrix4());
    }
  }
  drift(k, 54, 0.14, 0.8, 0, 0, -54.2);
}

/** Every still part of the square, in pieces that can be left out of view one by one. */
export function makeSquare(b: Build) {
  const parts: THREE.BufferGeometry[] = [];
  const part = (f: (k: Kit) => void) => {
    const k = new Kit();
    f(k);
    parts.push(k.build());
  };
  part((k) => {
    makeArch(k, b);
    TREES.slice(1, 3).forEach((t) => makeTree(k, b, t));
  });
  part((k) => makeTree(k, b, TREES[0]));
  part((k) => {
    makeTree(k, b, TREES[3]);
    makeTree(k, b, TREES[5]);
    gifts(k, b);
    SNOWMEN.forEach((s, i) => snowman(k, b, s, i));
    lanternStand(k, b);
  });
  part((k) => {
    makeTree(k, b, TREES[4]);
    makeTree(k, b, TREES[6]);
    bandstand(k, b);
    TABLES.forEach((t, i) => table(k, b, t, i));
  });
  part((k) => {
    [...LAMPS, ...LANE].forEach(({ x, z }, i) => lamp(k, b, x, z, i));
    BENCHES.forEach((o) => bench(k, o));
    PLANTERS.forEach(({ x, z }, i) => planter(k, b, x, z, i));
  });
  part((k) => {
    // bulbs across the promenade, from roof to roof and zigzagging between
    const zs = [...new Set(STALL_SPOTS.map((s) => s.z))];
    const high = 4.3;
    for (const z of zs) for (const o of [-1.6, 1.6]) string(k, b, [-7.4, high, z + o], [7.4, high, z + o], 0.75);
    zs.slice(1).forEach((z, i) => {
      string(k, b, [-7.4, high, zs[i] - 1.6], [7.4, high, z + 1.6], 0.65);
      string(k, b, [7.4, high, zs[i] - 1.6], [-7.4, high, z + 1.6], 0.65);
    });
    // the poles that carry them
    for (const z of zs) for (const s of [-1, 1]) for (const o of [-1.6, 1.6]) k.tube(0.035, 0.045, 1.6, s * 7.4, 3.6, z + o, HUE.wood, S.wood, 7).ball(0.06, s * 7.4, 4.42, z + o, HUE.gold, S.brass, [1, 1, 1], 9);
    for (const z of zs) b.lamps.push({ x: 0, y: 3.4, z, k: 0.8, reach: 9 });
    const hub: V3 = [0, 9.2, -9.6];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283 + 0.5;
      string(k, b, hub, [Math.cos(a) * 6.4, 3.3, -9.6 + Math.sin(a) * 4.8], 0.5, 0.36, 0.045);
    }
    // and over the lane, from lamp to lamp
    for (const [a, c] of [[0, 1], [2, 3], [0, 3], [1, 2]]) string(k, b, [LANE[a].x, 3.9, LANE[a].z], [LANE[c].x, 3.9, LANE[c].z], 0.5);
    ringWreath(k, 0, 5.05, 25.66, 0.42);
  });
  part((k) => {
    railway(k);
    crossingPosts(k, b);
    platform(k, b);
  });
  part((k) => edge(k, b));
  return parts;
}

