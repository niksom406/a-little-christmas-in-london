import * as THREE from "three";
import type { Build } from "../ChristmasMarket/stalls";
import { HUE, S, bow, facetStar, lathe, lit, rod } from "../ChristmasMarket/surface";
import { Kit, type Mask, type V3 } from "../WinterVillage/kit";
import { seeded } from "../WinterVillage/plan";
import { pane } from "./city";
import { giant } from "./landmarks";
import { DISC, FRONT, GLASS, HALL, KERB, PLANES, RING, ROAD, THAMES, TREES, WATER, ZONE, beside, deck, half, offWater, onBridge } from "./plan";

/** The ground, the river's edge, everything that stands in the street, and the lights that hang over it. */

export const PAVED: Mask = [0.8, 0, -5];

/* ───────────── ground ───────────── */

/** Built from triangles, with colour and surface per corner like everything else. */
class Sheet {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  msk: number[] = [];
  private c = new THREE.Color();
  tri(a: V3, b: V3, c: V3, col: [string | number, string | number, string | number] | string, m: Mask) {
    const n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a))).normalize();
    [a, b, c].forEach((p, i) => {
      this.pos.push(...p);
      this.nor.push(n.x, n.y, n.z);
      const v = typeof col === "string" ? col : col[i];
      if (typeof v === "number") this.col.push(v, 0, 0);
      else this.col.push(...this.c.set(v).toArray());
      this.msk.push(...m);
    });
  }
  quad(a: V3, b: V3, c: V3, d: V3, col: string | [string | number, string | number, string | number, string | number], m: Mask) {
    const q = typeof col === "string" ? [col, col, col, col] : col;
    this.tri(a, b, c, [q[0], q[1], q[2]], m);
    this.tri(a, c, d, [q[0], q[2], q[3]], m);
  }
  build() {
    const g = new THREE.BufferGeometry();
    for (const [name, list] of [["position", this.pos], ["normal", this.nor], ["color", this.col], ["mask", this.msk]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    return g;
  }
}
/** Snow lies thin where people walk: how much, for the paving's shader. */
const trodden = (x: number, z: number) => {
  const { d } = RING.near(x, z);
  const walk = Math.max(
    1 - Math.max(0, Math.abs(d) - 6.4) / 2.2,
    x > -25.4 && x < -17.6 && z > -51 && z < -20 ? 1 : 0, // Carnaby Street
    1 - Math.max(0, Math.max(Math.abs(x - HALL.x) - HALL.w / 2 - 2.4, Math.abs(z - HALL.z) - HALL.d / 2 - 2)) / 2.5,
    x > 18 && z < 9 && z > -12 ? 1 - Math.abs(offWater(x, z) - 2.9) / 2.2 : 0,
    1 - Math.abs(Math.hypot(x - TREES.parliament.x, z - TREES.parliament.z) - 5) / 1.8
  );
  return 0.9 - 0.62 * THREE.MathUtils.clamp(walk, 0, 1);
};
/** Beyond the last houses the snow rises to the glass. */
export const bank = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  return 3.2 * THREE.MathUtils.smoothstep(r, DISC - 3, GLASS.r - 1) * THREE.MathUtils.smoothstep(offWater(x, z), 1, 12) * (0.8 + 0.3 * Math.sin(x * 0.21) * Math.cos(z * 0.17));
};
export function makeLand(low: boolean) {
  const s = new Sheet();
  const step = low ? 2 : 1.25;
  const out = GLASS.r - 1.2;
  const n = Math.ceil(out / step);
  // the river's edge and the road's are cut exactly: corners just over the line move onto it
  const keep = (x: number, z: number) => offWater(x, z) > 0.1 && Math.abs(RING.near(x, z).d) > 5.7 && Math.hypot(x, z) < out;
  const snap = (x: number, z: number): V3 => {
    if (offWater(x, z) < 0.1) {
      const q = THAMES.near(x, z);
      const p = beside(THAMES, q.s, Math.sign(q.d) * (half(q.s) + 0.1));
      [x, z] = [p.x, p.z];
    }
    const q = RING.near(x, z);
    if (Math.abs(q.d) < 5.7) {
      const p = beside(RING, q.s, Math.sign(q.d) * 5.7);
      if (offWater(p.x, p.z) > 0) [x, z] = [p.x, p.z];
    }
    const r = Math.hypot(x, z);
    if (r > out) [x, z] = [(x / r) * out, (z / r) * out];
    return [x, KERB - 0.015 + bank(x, z), z];
  };
  const memo = new Map<number, { ok: boolean; p: V3; t: number }>();
  const at = (i: number, j: number) => {
    const key = (i + 500) * 1000 + j + 500;
    let v = memo.get(key);
    if (!v) {
      const [x, z] = [i * step, j * step];
      const p = Math.hypot(x, z) < out + step * 1.5 ? snap(x, z) : ([x, 0, z] as V3);
      memo.set(key, (v = { ok: keep(x, z), p, t: trodden(p[0], p[2]) }));
    }
    return v;
  };
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
    if (!q.some((c) => c.ok)) continue;
    s.quad(q[0].p, q[1].p, q[2].p, q[3].p, [q[0].t, q[1].t, q[2].t, q[3].t], PAVED);
  }
  return s.build();
}

/** The ring road: dark wet tarmac, kerbs, pavements, and the walls that carry it over the river. */
export function makeRoad(low: boolean) {
  const s = new Sheet();
  const n = Math.round(RING.length / (low ? 2 : 1.1));
  const line = (i: number, off: number, y: number): V3 => {
    const at = (i / n) * RING.length;
    const p = beside(RING, at, off);
    return [p.x, deck(at) + y, p.z];
  };
  const strip = (a: number, b: number, ya: number, yb: number, col: string | [string, string] | [number, number], m: Mask) => {
    const [ca, cb] = typeof col === "string" ? [col, col] : col;
    for (let i = 0; i < n; i++) s.quad(line(i, a, ya), line(i, b, yb), line(i + 1, b, yb), line(i + 1, a, ya), [ca, cb, cb, ca], m);
  };
  // from the left kerb (+) across to the right one: tyre tracks run dark and wet between ridges of slush
  const WET: Mask = [0.34, 0, 0];
  const DRY: Mask = [0.55, 0, 0];
  const across: [number, string][] = [[ROAD, "#8b93a8"], [2.95, "#5b6275"], [2.5, "#1d212b"], [0.95, "#1b1f29"], [0.45, "#4b5162"], [0, "#5a6074"], [-0.45, "#4b5162"], [-0.95, "#1b1f29"], [-2.5, "#1d212b"], [-2.95, "#5b6275"], [-ROAD, "#8b93a8"]];
  for (let i = 0; i < across.length - 1; i++) strip(across[i][0], across[i + 1][0], 0, 0, [across[i][1], across[i + 1][1]], Math.abs(across[i][0] + across[i + 1][0]) > 5.5 || Math.abs(across[i][0] + across[i + 1][0]) < 1 ? DRY : WET);
  for (const f of [1, -1]) {
    const go = (a: number, b: number, ya: number, yb: number, col: string | [number, number], m: Mask) => (f > 0 ? strip(a, b, ya, yb, col, m) : strip(-b, -a, yb, ya, typeof col === "string" ? col : [col[1], col[0]], m));
    go(6.12, ROAD + 0.2, KERB, KERB, [0.4, 0.2], PAVED);
    go(ROAD + 0.2, ROAD, KERB, KERB, "#aab0bd", S.matt);
    go(ROAD, ROAD - 0.001, KERB, 0, "#8d93a1", S.matt);
    go(6.121, 6.12, -0.6, KERB, "#8f949c", S.matt);
  }
  // white lines down the middle, and a crossing or two
  for (let i = 0; i < RING.length; i += 3.4) {
    const [a, b] = [i, i + 1.5];
    if (onBridge(RING.at(a).x, RING.at(a).z)) continue;
    const p = (at: number, off: number): V3 => ((q) => [q.x, deck(at) + 0.012, q.z])(beside(RING, at, off)) as V3;
    s.quad(p(a, 0.06), p(a, -0.06), p(b, -0.06), p(b, 0.06), "#c9cedb", S.matt);
  }
  for (const [x, z] of [[-31, -2.4], [-19.6, 33], [30, 45], [-14, -60.6], [47, -51.5]]) {
    const at = RING.near(x, z).s;
    for (let j = 0; j < 9; j++) {
      const off = ROAD - 0.35 - j * 0.76;
      const p = (d: number, o: number): V3 => ((q) => [q.x, deck(at + d) + 0.014, q.z])(beside(RING, at + d, o)) as V3;
      s.quad(p(-1.1, off), p(-1.1, off - 0.4), p(1.1, off - 0.4), p(1.1, off), "#d9deea", S.matt);
    }
  }
  return s.build();
}

/** The embankment: a granite wall with snow along the top, open where the bridges cross; loose ice at its foot. */
export function embankment(k: Kit, b: Build, zone: number) {
  const r = seeded(5 + zone);
  const step = Kit.light ? 2 : 1.15;
  for (const side of [1, -1]) for (let s = 0; s < THAMES.length; s += step) {
    const [p, q] = [beside(THAMES, s, side * (half(s) + 0.05)), beside(THAMES, s + step, side * (half(s + step) + 0.05))];
    const [x, z] = [(p.x + q.x) / 2, (p.z + q.z) / 2];
    if (Math.hypot(x, z) > GLASS.r - 2.4 || zoneAlong(z, side) !== zone) continue;
    const l = Math.hypot(q.x - p.x, q.z - p.z) + 0.04;
    k.frame = new THREE.Matrix4().makeRotationY(Math.atan2(-(q.z - p.z), q.x - p.x)).setPosition(x, 0, z);
    k.box(l, 2.8, 0.5, 0, -1.25, 0, "#767c88", S.matt).box(l, 0.14, 0.62, 0, -0.5, 0, "#8f949c", S.matt);
    if (Math.abs(RING.near(x, z).d) > 6.6) {
      k.box(l, 0.86, 0.36, 0, 0.55, 0, "#8a909c", S.matt).box(l, 0.12, 0.5, 0, 1.0, 0, "#a3a8b2", S.matt).box(l, 0.11, 0.46, 0, 1.1, 0, HUE.snow, S.sugar, 0.04);
      if (Math.round(s / step) % (Kit.light ? 4 : 7) === 0) {
        // a sturgeon lamp on its plinth
        k.box(0.62, 1.5, 0.62, 0, 0.75, 0, "#8a909c", S.matt, 0.04).add(lathe([[0, 0], [0.26, 0], [0.22, 0.14], [0.1, 0.3], [0.09, 1.3], [0.16, 1.4], [0, 1.42]], 10), "#171a20", S.iron, [0, 1.5, 0]).ball(0.27, 0, 3.12, 0, "#fff0cf", lit(1.35), [1, 1.05, 1], 12).tube(0.02, 0.1, 0.14, 0, 3.44, 0, "#171a20", S.iron, 8);
        const at = new THREE.Vector3(0, 3.1, 0).applyMatrix4(k.frame);
        b.lamps.push({ x: at.x, y: at.y, z: at.z, k: 0.95, reach: 7.5 });
        b.bulbs.push({ p: at.toArray() as V3, c: "#ffca80", t: 0, size: 0.17 });
      }
    }
    // ice and snow washed up against the wall
    if (r() > 0.35) k.ball(0.5 + r() * 0.5, (r() - 0.5) * l, WATER, side * -0.35, "#dfe8f4", S.sugar, [1.5, 0.22, 0.8], 7);
  }
  k.frame = new THREE.Matrix4();
}
/** Which district a stretch of the bank belongs to. The river runs north and then east, so its left bank is Westminster's. */
const zoneAlong = (z: number, side: number) => (side < 0 ? ZONE.southbank : z > 4 ? ZONE.westminster : ZONE.covent);

/* ───────────── things in the street ───────────── */

export function lampPost(k: Kit) {
  const IRON = "#1c2723";
  k.add(lathe([[0, 0], [0.2, 0], [0.2, 0.1], [0.14, 0.16], [0.12, 0.5], [0.07, 0.58], [0.055, 1.2], [0.045, 3.1], [0.075, 3.16], [0.03, 3.22], [0, 3.22]], 10), IRON, S.iron).box(0.62, 0.035, 0.035, 0, 2.86, 0, IRON, S.iron);
  k.tube(0.18, 0.12, 0.44, 0, 3.45, 0, "#ffcf88", lit(1.5), 6).add(new THREE.ConeGeometry(0.25, 0.2, 6), IRON, S.iron, [0, 3.77, 0]).ball(0.15, 0, 3.81, 0, HUE.snow, S.sugar, [1.2, 0.5, 1.2], 8).ball(0.035, 0, 3.93, 0, HUE.gold, S.brass, [1, 1.4, 1], 6);
  for (let j = 0; j < 6; j++) k.box(0.018, 0.48, 0.018, Math.cos(j * 1.047 + 0.52) * 0.155, 3.45, Math.sin(j * 1.047 + 0.52) * 0.155, IRON, S.iron);
  // a wreath and a red bow round the neck
  for (const f of [0, Math.PI]) {
    k.frame = new THREE.Matrix4().makeRotationY(f);
    k.add(new THREE.TorusGeometry(0.24, 0.075, 5, 12), HUE.green, S.leaf, [0, 2.4, 0.1]);
    for (let i = 0; i < 5; i++) k.ball(0.034, Math.cos(i * 1.257) * 0.24, 2.4 + Math.sin(i * 1.257) * 0.24, 0.18, i % 2 ? HUE.gold : "#c4202f", [0.2, 0.3, 0], [1, 1, 1], 6);
    bow(k, 0, 2.16, 0.17, 0.26, HUE.red);
  }
  k.frame = new THREE.Matrix4();
  k.ball(0.34, 0, 0.02, 0, HUE.snow, S.sugar, [1.2, 0.3, 1.2], 8);
}
export function phoneBox(k: Kit) {
  const R = "#c01a26";
  k.box(1.0, 0.14, 1.0, 0, 0.07, 0, "#3a3d44", S.matt).box(0.96, 0.2, 0.96, 0, 0.24, 0, R, S.gloss, 0.02).box(0.72, 1.9, 0.72, 0, 1.3, 0, "#fff0d2", pane(4, 0.75));
  for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(0.13, 2.05, 0.13, s * 0.4, 1.36, t * 0.4, R, S.gloss, 0.02);
  for (let i = 0; i < 4; i++) {
    k.frame = new THREE.Matrix4().makeRotationY((i * Math.PI) / 2);
    if (i !== 2) {
      for (let j = 0; j <= 8; j++) k.box(0.7, 0.028, 0.05, 0, 0.42 + j * 0.225, 0.4, R, S.gloss);
      for (const q of [-0.2, 0.2]) k.box(0.028, 1.85, 0.05, q, 1.32, 0.4, R, S.gloss);
    } else k.box(0.7, 1.95, 0.06, 0, 1.35, 0.4, R, S.gloss);
    k.box(0.72, 0.17, 0.05, 0, 2.5, 0.47, "#fff6e2", lit(0.95)).box(0.94, 0.26, 0.08, 0, 2.5, 0.42, R, S.gloss, 0.02);
    // the crown, pierced in gold
    k.add(new THREE.CylinderGeometry(0.43, 0.43, 0.06, 14, 1, false, -0.85, 1.7).rotateX(Math.PI / 2).rotateZ(0), R, S.gloss, [0, 2.33, 0.4]).ball(0.055, 0, 2.7, 0.44, HUE.gold, S.brass, [1.3, 1, 0.6], 7);
  }
  k.frame = new THREE.Matrix4();
  k.box(1.0, 0.07, 1.0, 0, 2.63, 0, R, S.gloss, 0.02).add(new THREE.SphereGeometry(0.64, 14, 6, 0, 6.2832, 0, 1.0), R, S.gloss, [0, 2.29, 0]).ball(0.46, 0, 2.76, 0, HUE.snow, S.sugar, [1, 0.4, 1], 12);
}
export function postBox(k: Kit) {
  const R = "#c01a26";
  k.add(lathe([[0, 0], [0.33, 0], [0.33, 0.12], [0.29, 0.16], [0.28, 1.42], [0.34, 1.46], [0.34, 1.54], [0.26, 1.62], [0.12, 1.68], [0, 1.69]], 20), R, S.gloss);
  k.box(0.32, 0.05, 0.04, 0, 1.24, 0.28, "#141418", S.matt).box(0.24, 0.17, 0.02, 0, 1.02, 0.285, "#fff6e2", S.satin).box(0.3, 0.75, 0.02, 0, 0.62, 0.275, "#a9141f", S.gloss).add(facetStar(0.06, 0.02), HUE.gold, S.brass, [0, 0.72, 0.29]);
  k.ball(0.3, 0, 1.66, 0, HUE.snow, S.sugar, [1, 0.42, 1], 12).ball(0.42, 0, 0.02, 0, HUE.snow, S.sugar, [1.1, 0.24, 1.1], 9);
}
/** A bare plane tree, with snow along its branches. */
export function planeTree(k: Kit) {
  const r = seeded(14);
  const BARK = "#6d5f50";
  k.add(rod([[0, 0, 0], [0.05, 1.4, 0.03], [-0.03, 2.6, 0]], 0.2, 6, 8), BARK, S.wood);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r() * 0.5;
    const [o, up] = [1.1 + r() * 0.9, 2.4 + r() * 1.5];
    const y0 = 2.0 + (i / 9) * 0.7;
    const at = (f: number): V3 => [Math.cos(a) * o * f, y0 + up * f ** 0.8, Math.sin(a) * o * f];
    k.add(rod([[0, y0 - 0.2, 0], at(0.35), at(0.7), at(1)], 0.075, 6, 5), BARK, S.wood);
    k.add(rod([at(0.5), [at(0.75)[0], at(0.75)[1] + 0.07, at(0.75)[2]], [at(1)[0], at(1)[1] + 0.05, at(1)[2]]], 0.045, 3, 4), HUE.snow, S.sugar);
    if (Kit.light) continue;
    for (let j = 0; j < 3; j++) {
      const [f, b] = [0.4 + j * 0.24, a + (j % 2 ? 0.9 : -0.9)];
      const p = at(f);
      k.add(rod([p, [p[0] + Math.cos(b) * 0.4, p[1] + 0.45, p[2] + Math.sin(b) * 0.4], [p[0] + Math.cos(b) * 0.62, p[1] + 1.0, p[2] + Math.sin(b) * 0.62]], 0.03, 3, 4), BARK, S.wood);
    }
  }
  k.ball(0.6, 0, 0, 0, HUE.snow, S.sugar, [1.2, 0.24, 1.2], 9);
}
/** The same tree's fairy lights, wound up the trunk and out along the branches. */
export function planeBulbs(few: boolean): V3[] {
  const r = seeded(14);
  const out: V3[] = [];
  const n = few ? 10 : 22;
  for (let i = 0; i < n; i++) out.push([Math.cos(i * 1.1) * 0.23, 0.3 + (i / n) * 2.2, Math.sin(i * 1.1) * 0.23]);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + r() * 0.5;
    const [o, up] = [1.1 + r() * 0.9, 2.4 + r() * 1.5];
    const m = few ? 5 : 11;
    for (let j = 1; j <= m; j++) out.push([Math.cos(a) * o * (j / m), 2.0 + (i / 9) * 0.7 + up * (j / m) ** 0.8 + 0.08, Math.sin(a) * o * (j / m)]);
  }
  return out;
}
export function firTree(k: Kit) {
  k.tube(0.13, 0.18, 0.7, 0, 0.3, 0, "#4a3222", S.wood, 6);
  for (let t = 0; t < 4; t++) k.add(new THREE.ConeGeometry(1.35 - t * 0.3, 1.7, 8), ["#143c2c", "#1a4a34", "#174630", "#205a40"][t], S.leaf, [0, 1.25 + t * 0.95, 0], [0, t * 0.6, 0]).add(new THREE.ConeGeometry(0.98 - t * 0.24, 0.86, 8), HUE.snow, S.sugar, [0, 1.69 + t * 0.95, 0], [0, t * 0.6 + 0.1, 0]);
}
/** The lamplighter's post: a red and brass column with a glass lantern that is always awake. The arm is separate, because it moves. */
export function leverPost(k: Kit) {
  k.box(1.2, 0.16, 1.2, 0, 0.08, 0, "#8f949c", S.matt, 0.03).add(lathe([[0, 0.16], [0.44, 0.16], [0.44, 0.28], [0.34, 0.36], [0.32, 1.1], [0.4, 1.16], [0.4, 1.26], [0.2, 1.36], [0.09, 1.5], [0.08, 2.5], [0.17, 2.56], [0.06, 2.64], [0, 2.64]], 16), HUE.red, S.gloss);
  for (const y of [0.32, 1.2, 1.44, 2.54]) k.add(new THREE.TorusGeometry(y < 1 ? 0.37 : y < 1.3 ? 0.4 : y < 2 ? 0.11 : 0.15, 0.035, 6, 16).rotateX(Math.PI / 2), HUE.gold, S.brass, [0, y, 0]);
  k.add(facetStar(0.16, 0.05), HUE.gold, S.brass, [0, 0.74, 0.33]);
  // the slot the arm swings in
  k.box(0.14, 0.62, 0.12, 0.36, 0.78, 0, HUE.brass, S.brass, 0.02).box(0.05, 0.52, 0.13, 0.41, 0.78, 0, "#141418", S.matt);
  k.box(0.38, 0.05, 0.38, 0, 2.68, 0, HUE.brass, S.brass).box(0.28, 0.42, 0.28, 0, 2.92, 0, "#ffc261", lit(1.5)).add(new THREE.ConeGeometry(0.3, 0.24, 4).rotateY(Math.PI / 4), HUE.red, S.gloss, [0, 3.26, 0]).ball(0.06, 0, 3.42, 0, HUE.gold, S.brass, [1, 1, 1], 8);
  for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(0.03, 0.46, 0.03, s * 0.15, 2.92, t * 0.15, HUE.brass, S.brass);
  k.ball(0.17, 0, 3.32, 0, HUE.snow, S.sugar, [1.2, 0.4, 1.2], 9);
}
export function leverArm(k: Kit) {
  k.tube(0.035, 0.045, 0.62, 0, 0.31, 0, HUE.brass, S.brass, 8).ball(0.1, 0, 0.66, 0, HUE.red, S.gloss, [1, 1, 1], 12).add(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12).rotateZ(Math.PI / 2), HUE.brass, S.brass);
}

/* ───────────── lights over the streets ───────────── */

const wire = (k: Kit, from: V3, to: V3, sag: number) => {
  const pts = Array.from({ length: 7 }, (_, i): V3 => [from[0] + ((to[0] - from[0]) * i) / 6, from[1] + ((to[1] - from[1]) * i) / 6 - Math.sin((i / 6) * Math.PI) * sag, from[2] + ((to[2] - from[2]) * i) / 6]);
  k.add(rod(pts, 0.014, 12, 4), "#16181f", S.matt);
  return (f: number): V3 => [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f - Math.sin(f * Math.PI) * sag, from[2] + (to[2] - from[2]) * f];
};
/** Regent Street: great angels of light with their wings spread from house to house. */
export function angels(k: Kit, b: Build, low: boolean) {
  const [s0, s1] = [RING.near(-46, -40).s, RING.near(-34, -4.5).s];
  const n = 5;
  for (let a = 0; a < n; a++) {
    const s = s0 + ((s1 - s0) * a) / (n - 1);
    const p = RING.at(s);
    const across = (u: number, y: number, out = 0): V3 => [p.x + p.dz * u + p.dx * out, y, p.z - p.dx * u + p.dz * out];
    const at = wire(k, across(-FRONT - 0.2, 11.4), across(FRONT + 0.2, 11.4), 0.5);
    for (let i = 1; i < 24; i++) b.bulbs.push({ p: at(i / 24), c: "#cfe2ff", t: 0, size: 0.05 });
    const put = (u: number, y: number, c = "#fff0d0", size = 0.075) => b.bulbs.push({ p: across(u, y), c, t: 0, size });
    // robe, arms, head and halo
    const rows = low ? 7 : 12;
    for (let i = 0; i < rows; i++) {
      const f = i / (rows - 1);
      const w = 0.16 + f ** 1.6 * 0.95;
      const m = Math.round(2 + f * (low ? 4 : 7));
      for (let j = 0; j < m; j++) put((j / (m - 1) - 0.5) * 2 * w + Math.sin(f * 3) * 0.12, 10.1 - f * 3.0, f > 0.85 ? "#ffd98a" : "#fff6e6");
    }
    for (let i = 0; i < 10; i++) put(Math.cos(i * 0.628) * 0.22, 10.55 + Math.sin(i * 0.628) * 0.25, "#fff6e6", 0.06), put(Math.cos(i * 0.628) * 0.4, 11.0 + Math.sin(i * 0.628) * 0.1, "#ffcf6a", 0.06);
    // wings: long feathers, sweeping up and out
    const feathers = low ? 7 : 11;
    for (const side of [-1, 1]) for (let i = 0; i < feathers; i++) {
      const f = i / (feathers - 1);
      const ang = 1.05 - f * 1.75;
      const len = 4.9 * (1 - 0.52 * f);
      const m = low ? 8 : 15;
      for (let j = 1; j <= m; j++) {
        const q = j / m;
        put(side * (0.25 + Math.cos(ang) * len * q * 1.05), 9.7 + Math.sin(ang) * len * q * 0.42 - 0.9 * f * q + 0.55 * Math.sin(q * 2.6), j === m ? "#ffd98a" : q > 0.6 ? "#d8e8ff" : "#ffffff", 0.05 + 0.03 * q);
      }
    }
    b.lamps.push({ x: p.x, y: 8.2, z: p.z, k: 0.75, reach: 11 });
  }
}
/** Carnaby Street: an arch at each end, and a roof of coloured lanterns and giant baubles. */
export function carnabyLights(k: Kit, b: Build, sign: string) {
  const [x0, x1] = [-24.95, -18.05];
  const mid = (x0 + x1) / 2;
  const tints = ["#ff4f7b", "#ffb52e", "#35c2c9", "#8c6bff", "#5fd06a", "#ff7a3d"];
  for (let r = 0; r < 9; r++) {
    const z = -49 + r * 3.05;
    if (Math.abs(z + 36.4) < 0.6) continue;
    const at = wire(k, [x0, 6.9 + (r % 2) * 0.35, z], [x1, 6.9 + ((r + 1) % 2) * 0.35, z], 0.7);
    for (let i = 1; i < 14; i++) b.bulbs.push({ p: at(i / 14), c: tints[(i + r) % 6], t: 0, size: 0.055 });
    for (const [i, f] of [0.2, 0.5, 0.8].entries()) {
      const [x, y] = at(f);
      const c = tints[(r * 2 + i) % 6];
      const s = 0.36 + ((r + i) % 3) * 0.1;
      const drop = 0.35 + ((r * 2 + i) % 3) * 0.3;
      k.tube(0.01, 0.01, drop, x, y - drop / 2, z, "#16181f", S.matt, 4);
      if ((r + i) % 2) {
        k.ball(s, x, y - drop - s, z, c, lit(0.82), [1, 1, 1], 16);
        for (const t of [-0.5, 0, 0.5]) k.add(new THREE.TorusGeometry(s * Math.sqrt(1 - t * t) * 1.01, 0.018, 4, 18).rotateX(Math.PI / 2), "#fff3d8", S.satin, [x, y - drop - s + t * s, z]);
      } else for (const q of [0, Math.PI / 2]) k.add(facetStar(s * 1.35, s * 0.35), c, lit(0.95), [x, y - drop - s, z], [0, q, 0]);
      b.bulbs.push({ p: [x, y - drop - s, z], c, t: 0, size: s * 0.42 });
    }
    if (r % 2 === 0) b.lamps.push({ x: mid, y: 5.4, z, k: 0.95, reach: 8 });
  }
  const z = -23.1;
  for (const s of [-1, 1]) {
    k.box(0.34, 5.4, 0.34, mid + s * 3.1, 2.7, z, "#1b2c52", S.satin, 0.03).box(0.62, 0.5, 0.62, mid + s * 3.1, 0.25, z, HUE.gold, S.satin, 0.03).add(facetStar(0.3, 0.1), HUE.gold, S.brass, [mid + s * 3.1, 5.75, z]);
    for (let i = 0; i < 22; i++) b.bulbs.push({ p: [mid + s * 3.1 + Math.cos(i * 1.57) * 0.22, 0.7 + i * 0.21, z + Math.sin(i * 1.57) * 0.22], c: tints[i % 6], t: 0, size: 0.05 });
  }
  const arc = Array.from({ length: 11 }, (_, i): V3 => [mid - 3.1 + i * 0.62, 5.1 + Math.sin((i / 10) * Math.PI) * 1.2, z]);
  k.add(rod(arc, 0.1, 30, 7), HUE.gold, S.foil).box(5.4, 0.86, 0.14, mid, 5.0, z, "#1b2c52", S.satin, 0.03);
  for (let i = 0; i < 40; i++) {
    const f = i / 39;
    b.bulbs.push({ p: [mid - 3.1 + f * 6.2, 5.26 + Math.sin(f * Math.PI) * 1.2, z], c: tints[i % 6], t: 0, size: 0.06 });
  }
  for (const t of [1, -1]) b.boards.push({ text: sign, tint: "#c02b58", m: new THREE.Matrix4().makeRotationY(t > 0 ? 0 : Math.PI).setPosition(mid, 5.0, z + t * 0.08), w: 5.1, h: 0.7 });
  b.lamps.push({ x: mid, y: 4.2, z: z + 1.8, k: 0.9, reach: 7 });
}
/** Covent Garden: strings from the hall's roof out to the houses, baubles as big as barrels between them. */
export function coventLights(k: Kit, b: Build) {
  const top = HALL.z - HALL.d / 2;
  for (let i = 0; i < 7; i++) {
    const x = HALL.x - 9 + i * 3;
    const at = wire(k, [x, 6.2, top + 1.2], [x + 0.6, 7.4, -47.3], 0.7);
    for (let j = 1; j < 14; j++) b.bulbs.push({ p: at(j / 14), c: j % 4 === 2 ? "#ff6a55" : "#ffd792", t: 0, size: 0.06 });
  }
  for (const [x, c] of [[HALL.x - 7.4, HUE.gold], [HALL.x - 1.4, HUE.red], [HALL.x + 4.6, HUE.gold]] as const) giant(k, b, x, 5.4, top - 1.0, 0.5, c), b.lamps.push({ x, y: 4.6, z: top - 1.2, k: 0.7, reach: 7 });
  // over the open side, from the hall to four posts by the river walk
  for (let i = 0; i < 5; i++) {
    const x = HALL.x - 10 + i * 5;
    k.add(lathe([[0, 0], [0.18, 0], [0.12, 0.3], [0.06, 0.5], [0.05, 5.2], [0, 5.25]], 8), "#1c2723", S.iron, [x, 0, -28.6]).add(facetStar(0.24, 0.08), HUE.gold, S.brass, [x, 5.5, -28.6]);
    const at = wire(k, [x, 6.2, HALL.z + HALL.d / 2 - 1.2], [x, 5.15, -28.6], 0.6);
    for (let j = 1; j < 16; j++) b.bulbs.push({ p: at(j / 16), c: j % 4 === 2 ? "#ff6a55" : "#ffd792", t: 0, size: 0.06 });
    if (i < 4) {
      const along = wire(k, [x, 5.15, -28.6], [x + 5, 5.15, -28.6], 0.7);
      for (let j = 1; j < 12; j++) b.bulbs.push({ p: along(j / 12), c: "#ffd792", t: 0, size: 0.055 });
    }
    b.lamps.push({ x, y: 4.6, z: -29.6, k: 0.75, reach: 7 });
  }
}
/** Lights between the plane trees on the South Bank. */
export function bankLights(k: Kit, b: Build) {
  const row = PLANES.filter((t) => t.zone === ZONE.southbank && offWater(t.x, t.z) < 7 && t.x > 14).sort((a, c) => THAMES.near(a.x, a.z).s - THAMES.near(c.x, c.z).s);
  for (let i = 0; i < row.length - 1; i++) {
    const [p, q] = [row[i], row[i + 1]];
    if (Math.hypot(p.x - q.x, p.z - q.z) > 13) continue;
    const at = wire(k, [p.x, 3.2, p.z], [q.x, 3.2, q.z], 0.6);
    const n = Math.round(Math.hypot(p.x - q.x, p.z - q.z) / 0.5);
    for (let j = 1; j < n; j++) b.bulbs.push({ p: at(j / n), c: j % 3 ? "#8fc4ff" : "#ffffff", t: 0, size: 0.06 });
  }
}
