import * as THREE from "three";
import { fir } from "../ChristmasMarket/products";
import { BULB, lantern, swag, type Build } from "../ChristmasMarket/stalls";
import { HUE, S, bow, facetStar, lathe, lit, rod, seg, some } from "../ChristmasMarket/surface";
import { Kit, move, softBox, type Mask, type V3 } from "../WinterVillage/kit";
import { seeded } from "../WinterVillage/plan";

/** Walls, floors, windows and furniture the two rooms share. Metres; every wall is built facing +z and turned into place. */

/** Gold leaf on wood: softer than brass, so it stays gold in a dim room. */
export const GILT: Mask = [0.36, 0.42, 0];

/** A flat surface with enough points on it to carry lamplight. */
export function sheet(k: Kit, w: number, h: number, c: string, mask: Mask, at: V3, turn?: V3, step = 0.3) {
  const n = Kit.light ? step * 1.5 : step;
  k.add(new THREE.PlaneGeometry(w, h, Math.ceil(w / n), Math.ceil(h / n)), c, mask, at, turn);
}
/** Runs `f` with the kit turned to face a wall. */
export function facing(k: Kit, m: THREE.Matrix4, f: () => void) {
  const before = k.frame;
  k.frame = before.clone().multiply(m);
  f();
  k.frame = before;
}

export function boards(k: Kit, x0: number, x1: number, z0: number, z1: number, tones: string[]) {
  const r = seeded(21);
  const w = 0.19;
  for (let x = x0, i = 0; x < x1; x += w, i++) {
    for (let z = z0 - r() * 1.6; z < z1; ) {
      const l = 1.4 + r() * 1.5;
      const [a, b] = [Math.max(z0, z), Math.min(z1, z + l)];
      if (b - a > 0.05) k.add(new THREE.PlaneGeometry(w - 0.008, b - a - 0.008, 1, Math.ceil((b - a) / (Kit.light ? 0.7 : 0.4))).rotateX(-Math.PI / 2), tones[Math.floor(r() * tones.length)], S.varnish, [x + w / 2, 0, (a + b) / 2]);
      z += l;
    }
  }
  sheet(k, x1 - x0, z1 - z0, "#1a100b", S.matt, [(x0 + x1) / 2, -0.012, (z0 + z1) / 2], [-Math.PI / 2, 0, 0], 2);
}

export interface Opening { x: number; w: number; y0: number; y1: number }
/** A papered wall over wooden panelling, `w` wide and `h` high, with room left for windows. */
export function wall(k: Kit, w: number, h: number, paper: string, stripe: string, wood: string, gaps: Opening[] = []) {
  const dado = 1.02;
  const cuts = [...gaps].sort((a, b) => a.x - b.x);
  // bays between the windows, and the pieces above and below each
  let x = -w / 2;
  const bay = (a: number, b: number, y0: number, y1: number) => {
    if (b - a < 0.01 || y1 - y0 < 0.01) return;
    sheet(k, b - a, y1 - y0, paper, S.cloth, [(a + b) / 2, (y0 + y1) / 2, 0]);
    for (let s = Math.ceil((a + 0.05) / 0.32) * 0.32; s < b - 0.05; s += 0.32) k.add(new THREE.PlaneGeometry(0.1, y1 - y0, 1, Math.ceil((y1 - y0) / 0.35)), stripe, S.satin, [s, (y0 + y1) / 2, 0.004]);
  };
  for (const g of cuts) {
    bay(x, g.x - g.w / 2, dado, h);
    bay(g.x - g.w / 2, g.x + g.w / 2, dado, g.y0);
    bay(g.x - g.w / 2, g.x + g.w / 2, g.y1, h);
    x = g.x + g.w / 2;
  }
  bay(x, w / 2, dado, h);
  sheet(k, w, dado, wood, S.satin, [0, dado / 2, 0.012]);
  const n = Math.round(w / 0.82);
  for (let i = 0; i < n; i++) {
    const [px, pw] = [-w / 2 + (i + 0.5) * (w / n), w / n - 0.2];
    for (const s of [-1, 1]) k.box(0.026, 0.62, 0.024, px + (s * pw) / 2, 0.54, 0.022, wood, S.satin, 0.008).box(pw, 0.026, 0.024, px, 0.54 + s * 0.31, 0.022, wood, S.satin, 0.008);
  }
  const rail = (y: number, rh: number, d: number, c = wood) => {
    const len = Math.ceil(w / 0.5);
    k.add(new THREE.BoxGeometry(w, rh, d, len, 1, 1), c, S.satin, [0, y, d / 2 + 0.01]);
  };
  rail(0.08, 0.16, 0.03);
  rail(dado, 0.05, 0.06);
  rail(dado - 0.04, 0.04, 0.035);
  rail(h - 0.05, 0.1, 0.14, "#e8d8b8");
  rail(h - 0.14, 0.08, 0.08, "#e8d8b8");
  rail(h - 0.21, 0.03, 0.05, HUE.gold);
}
/** A sash window with a deep sill, its frame painted cream, snow in the corners of the panes. */
export function sash(k: Kit, b: Build, { x, w, y0, y1 }: Opening) {
  const [h, y] = [y1 - y0, (y0 + y1) / 2];
  const c = "#efe4cc";
  for (const s of [-1, 1]) k.box(0.11, h + 0.2, 0.09, x + s * (w / 2 + 0.03), y, 0.035, c, S.satin, 0.014).box(0.07, h, 0.3, x + s * (w / 2 - 0.02), y, -0.14, c, S.satin);
  k.box(w + 0.34, 0.13, 0.12, x, y1 + 0.05, 0.045, c, S.satin, 0.016).box(w, 0.07, 0.3, x, y1 - 0.02, -0.14, c, S.satin);
  k.box(w + 0.36, 0.055, 0.42, x, y0 - 0.02, -0.02, c, S.satin, 0.014).box(w + 0.2, 0.1, 0.06, x, y0 - 0.09, 0.03, c, S.satin, 0.012);
  const [nx, ny] = [3, 4];
  for (let i = 1; i < nx; i++) k.box(0.028, h, 0.04, x - w / 2 + (i * w) / nx, y, -0.2, c, S.satin);
  for (let j = 1; j < ny; j++) k.box(w, j === 2 ? 0.05 : 0.028, j === 2 ? 0.07 : 0.04, x, y0 + (j * h) / ny, -0.2, c, S.satin);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const [px, py] = [x - w / 2 + (i * w) / nx, y0 + (j * h) / ny];
    k.ball(0.075, px + w / nx / 2, py + 0.02, -0.225, HUE.snow, S.sugar, [2.2, 0.42 + ((i + j) % 2) * 0.2, 0.3], 10);
  }
  swag(k, b, [[x - w / 2 - 0.1, y1 + 0.14, 0.12], [x, y1 + 0.02, 0.15], [x + w / 2 + 0.1, y1 + 0.14, 0.12]], 0.12, 0.17);
  bow(k, x, y1 + 0.03, 0.2, 0.26, HUE.red);
  for (const s of [-1, 1]) candle(k, b, x + s * w * 0.36, y0 + 0.01, 0.06, 0.16 + (s > 0 ? 0.05 : 0));
  // the night comes in blue
  const p = new THREE.Vector3(x, y, 0.35).applyMatrix4(k.frame);
  b.lamps.push({ x: p.x, y: p.y, z: p.z, k: 0.35, reach: 2.6, c: "#7f9be0" });
}
export function candle(k: Kit, b: Build, x: number, y: number, z: number, h = 0.18, power = 0) {
  k.add(lathe([[0, 0], [0.05, 0], [0.055, 0.012], [0.03, 0.022], [0.02, 0.04], [0, 0.04]], 14), HUE.brass, S.brass, [x, y, z]);
  k.tube(0.017, 0.019, h, x, y + 0.035 + h / 2, z, "#f7ecd6", S.satin, 10).tube(0.0018, 0.0018, 0.02, x, y + h + 0.045, z, HUE.dark, S.matt, 4);
  k.add(lathe([[0, 0], [0.0085, 0.014], [0.0065, 0.03], [0, 0.055]], 8), "#ffc46a", lit(1.9), [x, y + h + 0.045, z]);
  const p = new THREE.Vector3(x, y + h + 0.075, z).applyMatrix4(k.frame);
  b.bulbs.push({ p: p.toArray() as V3, c: "#ffb866", t: 0, size: 0.045 });
  if (power) b.lamps.push({ x: p.x, y: p.y, z: p.z, k: power, reach: 2.2 });
}
/** What is outside: a snowy street of houses with their lights on, seen from a first floor. Stands behind a wall that faces +z. */
export function outside(k: Kit, seed: number, across = 16) {
  const r = seeded(seed);
  for (let x = -across / 2; x < across / 2; ) {
    const [w, h, z] = [1.7 + r() * 0.8, 3.1 + r() * 1.7, -8.5 - r() * 0.8];
    const c = ["#3a3350", "#2f3858", "#4a3546", "#2b3a4e"][Math.floor(r() * 4)];
    k.box(w, h + 4, 2, x + w / 2, h / 2 - 2, z, c, S.matt);
    k.add(new THREE.ConeGeometry(w * 0.72, 0.9, 4).rotateY(Math.PI / 4).scale(1, 1, 1.4), "#c3cee8", S.matt, [x + w / 2, h + 0.45, z]);
    k.box(0.28, 0.8, 0.28, x + w * 0.78, h + 0.75, z, c, S.matt).box(0.36, 0.1, 0.36, x + w * 0.78, h + 1.18, z, "#c3cee8", S.matt);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      const on = r() < 0.6;
      k.box(0.26, 0.46, 0.03, x + w * (0.22 + i * 0.28), h - 0.6 - j * 0.95, z + 1.01, on ? ["#ffcf7a", "#ffb552", "#ffe0a0"][j % 3] : "#161d36", on ? lit(0.8 + r() * 0.3) : S.satin);
      k.box(0.34, 0.05, 0.08, x + w * (0.22 + i * 0.28), h - 0.86 - j * 0.95, z + 1.04, "#c3cee8", S.matt);
    }
    x += w + 0.02;
  }
  k.add(new THREE.PlaneGeometry(60, 30), "#0f1a3c", lit(0.35), [0, 6, -22]);
  k.add(new THREE.PlaneGeometry(40, 9).rotateX(-Math.PI / 2), "#6f80b5", S.matt, [0, -2.6, -5]);
  for (let i = 0; i < 26; i++) k.ball(0.03, (r() - 0.5) * 34, 5 + r() * 7, -21, "#e8eeff", lit(1.1), [1, 1, 1], 5);
}
/** Heavy cloth hanging in folds, `gather` 0..1 drawn in at the waist towards one side. */
export function drape(k: Kit, w: number, h: number, c: string, at: V3, turn: V3 = [0, 0, 0], tie: 0 | 1 | -1 = 0, folds = 7) {
  const g = new THREE.PlaneGeometry(w, h, seg(folds * 9), seg(18));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) / w + 0.5, 0.5 - p.getY(i) / h]; // v 0 at the rail
    const waist = tie ? Math.exp(-(((v - 0.62) / 0.24) ** 2)) * 0.62 : 0;
    const side = tie > 0 ? 1 : 0;
    const q = u + (side - u) * waist;
    p.setXYZ(i, (q - 0.5) * w, p.getY(i), Math.sin(u * folds * 6.283 + Math.sin(v * 4) * 0.35) * 0.062 * (1 - waist * 0.5) + Math.sin(u * folds * 12.57) * 0.012 * v);
  }
  g.computeVertexNormals();
  // cloth is seen from the front only, so its back needs no light
  k.add(g, c, S.cloth, at, turn);
}
/** Presents under a tree. */
export function parcel(k: Kit, x: number, y: number, z: number, w: number, h: number, turn: number, c: string, r: string) {
  facing(k, move(x, y, z, turn), () => {
    k.box(w, h, w * 0.86, 0, h / 2, 0, c, S.satin, 0.012).box(w * 1.012, h * 1.006, w * 0.12, 0, h / 2, 0, r, S.foil).box(w * 0.12, h * 1.008, w * 0.872, 0, h / 2, 0, r, S.foil);
    bow(k, 0, h * 1.02, 0, w * 0.62, r, 0.4, S.foil);
  });
}
/** A round rug with a woven border and a star in its middle. */
export function rug(k: Kit, x: number, z: number, r: number, c: string, d: string, squash = 1) {
  const ring = (a: number, b: number, y: number, t: string) => k.add(new THREE.RingGeometry(a, b, seg(56), 3).rotateX(-Math.PI / 2).scale(1, 1, squash), t, S.cloth, [x, y, z]);
  ring(0.001, r * 0.72, 0.014, c);
  ring(r * 0.72, r * 0.78, 0.015, HUE.cream);
  ring(r * 0.78, r * 0.94, 0.014, d);
  ring(r * 0.94, r, 0.016, HUE.gold);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    k.add(new THREE.CircleGeometry(r * 0.045, 4).rotateX(-Math.PI / 2).rotateY(i % 2 ? 0.78 : 0), HUE.cream, S.cloth, [x + Math.cos(a) * r * 0.86, 0.018, z + Math.sin(a) * r * 0.86 * squash]);
  }
  k.add(facetStar(r * 0.34, 0.004, 0.5).rotateX(-Math.PI / 2).scale(1, 1, squash), HUE.cream, S.cloth, [x, 0.017, z]);
}
/** Beams across the ceiling, with a garland and lanterns. */
export function ceiling(k: Kit, b: Build, w: number, d: number, h: number, wood: string, at: number[]) {
  sheet(k, w, d, "#d9c4a0", S.matt, [0, h, 0], [Math.PI / 2, 0, 0], 0.5);
  for (const z of at) {
    k.add(new THREE.BoxGeometry(w, 0.2, 0.2, Math.ceil(w / 0.4), 1, 1), wood, S.satin, [0, h - 0.1, z]);
    const n = Math.round(w / 1.5);
    const pts: V3[] = Array.from({ length: n * 2 + 1 }, (_, i): V3 => [-w / 2 + (i * w) / (n * 2), h - 0.2 - (i % 2 ? 0.2 : 0.02), z + 0.13]);
    swag(k, b, pts, 0.12, 0.2);
  }
}
export function hanging(k: Kit, b: Build, x: number, y: number, z: number, drop: number, power = 0.6) {
  lantern(k, b, x, y, z, 1.3, drop, power);
}
/** Round bulbs along a line, each in its own little brass cup. */
export function marquee(k: Kit, b: Build, pts: V3[], size = 0.028) {
  for (const [x, y, z] of pts) {
    k.add(new THREE.CylinderGeometry(size * 0.9, size * 1.2, 0.02, 10).rotateX(Math.PI / 2), HUE.brass, S.brass, [x, y, z]).ball(size, x, y, z + size * 0.9, "#ffe2a8", lit(1.15), [1, 1, 1], 10);
    b.bulbs.push({ p: new THREE.Vector3(x, y, z + size).applyMatrix4(k.frame).toArray() as V3, c: BULB[0], t: 0, size: size * 1.35 });
  }
}
export { bow, fir, lantern, rod, softBox, some, swag };
