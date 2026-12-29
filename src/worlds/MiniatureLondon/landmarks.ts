import * as THREE from "three";
import { ringWreath, swag, type Build } from "../ChristmasMarket/stalls";
import { HUE, S, beads, bow, facetStar, lit, rod, some } from "../ChristmasMarket/surface";
import { Kit, move, solid, type V3 } from "../WinterVillage/kit";
import { ASHLAR, pane } from "./city";
import { railings, sash, wreath } from "./houses";
import { BEN, EYE, GALLERY, HALL, PALACE, RING, STUDIO, TOWERS, beside, deck, offWater, type Turned } from "./plan";

/** The places everybody knows, modelled one by one. Each is built where it stands. */

const HONEY = "#c9a96e";
const DEEP = "#b08f58";
const SLATE = "#39424f";
const none = new THREE.Matrix4();
const HALF = Math.PI / 2;
let n = 0;

/** Does something to each of the four sides of a square tower; its face is then at z = `out`. */
const sides = (k: Kit, x: number, z: number, f: (i: number) => void) => {
  for (let i = 0; i < 4; i++) (k.frame = move(x, 0, z, i * HALF)), f(i);
  k.frame = none;
};
const pinnacle = (k: Kit, x: number, y: number, z: number, h: number, c = HONEY, gold = true) => {
  k.box(h * 0.2, h * 0.42, h * 0.2, x, y + h * 0.21, z, c, S.matt).add(new THREE.ConeGeometry(h * 0.15, h * 0.52, 4).rotateY(Math.PI / 4), c, S.matt, [x, y + h * 0.68, z]);
  if (gold) k.ball(h * 0.05, x, y + h * 0.97, z, HUE.gold, S.brass, [1, 1.3, 1], 6);
};
/** A pointed window. */
const lancet = (k: Kit, x: number, y: number, z: number, w: number, h: number, glow = 0.85) => {
  const pts: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.72], [w * 0.3, h * 0.88], [0, h], [-w * 0.3, h * 0.88], [-w / 2, h * 0.72]];
  k.add(solid(pts, 0.04), "#ffffff", pane(n++, glow), [x, y, z]);
  k.box(0.04, h * 0.9, 0.05, x, y + h * 0.45, z + 0.02, DEEP, S.matt);
};

/* ───────────── Westminster ───────────── */

/** Where the four dials hang, for the hands. */
export const DIAL = { y: 23.1, r: 2.02, out: 2.98 };
export function bigBen(k: Kit, b: Build) {
  const { x, z } = BEN;
  k.box(5.9, 0.7, 5.9, x, 0.35, z, DEEP, S.matt, 0.05).box(5.5, 0.6, 5.5, x, 1.0, z, HONEY, S.matt, 0.05).box(5.7, 0.1, 5.7, x, 0.74, z, HUE.snow, S.sugar, 0.04);
  k.box(4.6, 19.2, 4.6, x, 10.8, z, HONEY, S.matt);
  sides(k, x, z, () => {
    // buttresses at the corners, tracery between
    for (const s of [-1, 1]) k.box(0.74, 19.4, 0.74, s * 2.24, 10.8, 2.24, HONEY, S.matt, 0.06).box(0.18, 19, 0.1, s * 2.24, 10.8, 2.64, DEEP, S.matt);
    for (let i = 0; i < 7; i++) k.box(0.13, 18.6, 0.2, (i - 3) * 0.54, 10.8, 2.36, "#d6b981", S.matt);
    for (let j = 0; j < 6; j++) {
      const y = 1.5 + j * 3.15;
      k.box(3.8, 0.2, 0.3, 0, y, 2.38, "#d6b981", S.matt).box(3.8, 0.05, 0.26, 0, y + 0.12, 2.4, HUE.snow, S.sugar);
      for (let i = 0; i < 6; i++) {
        const wx = (i - 2.5) * 0.54;
        if (i % 2 === (j % 2)) lancet(k, wx, y + 0.55, 2.32, 0.24, 1.9, 0.75);
        k.add(solid([[-0.2, 0], [0, 0.3], [0.2, 0]], 0.08), "#d6b981", S.matt, [wx, y + 2.62, 2.36]);
      }
    }
    // the clock stage stands out a little
    k.box(5.5, 0.5, 0.5, 0, 20.35, 2.4, "#d6b981", S.matt, 0.06).box(5.9, 0.3, 0.6, 0, 20.75, 2.55, HONEY, S.matt, 0.05).box(5.8, 0.07, 0.5, 0, 20.93, 2.66, HUE.snow, S.sugar);
    for (let i = 0; i < 11; i++) k.box(0.2, 0.42, 0.14, (i - 5) * 0.5, 20.35, 2.7, DEEP, S.matt);
    const d = DIAL;
    k.box(5.0, 4.9, 0.3, 0, d.y, 2.65, HONEY, S.matt).box(4.55, 4.55, 0.1, 0, d.y, 2.82, "#1d2b45", S.satin);
    k.add(new THREE.CylinderGeometry(d.r, d.r, 0.08, 40).rotateX(HALF), "#fff0cc", lit(0.98), [0, d.y, 2.88]);
    for (const [r, t, c] of [[d.r + 0.06, 0.09, HUE.gold], [d.r * 0.79, 0.025, "#17233b"], [d.r * 0.56, 0.02, "#17233b"], [d.r * 0.2, 0.03, HUE.gold]] as const) k.add(new THREE.TorusGeometry(r, t, 5, 36), c, c === HUE.gold ? S.brass : S.satin, [0, d.y, 2.93]);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const five = i % 5 === 0;
      if (Kit.light && !five) continue;
      const r = d.r * (five ? 0.67 : 0.88);
      k.box(five ? 0.11 : 0.03, five ? 0.4 : 0.12, 0.02, Math.sin(a) * r, d.y + Math.cos(a) * r, 2.93, "#17233b", S.satin, 0, [0, 0, -a]);
      if (five) k.box(0.02, d.r * 0.3, 0.02, Math.sin(a + 0.26) * d.r * 0.38, d.y + Math.cos(a + 0.26) * d.r * 0.38, 2.93, "#17233b", S.satin, 0, [0, 0, -a - 0.26]);
    }
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.add(facetStar(0.3, 0.06, 0.5), HUE.gold, S.brass, [s * 1.95, d.y + t * 1.95, 2.9]);
    for (const s of [-1, 1]) k.box(0.2, 4.7, 0.16, s * 2.38, d.y, 2.86, HUE.gold, S.brass).box(4.9, 0.18, 0.16, 0, d.y + s * 2.38, 2.86, HUE.gold, S.brass);
    // belfry: a row of openings, softly lit
    k.box(5.9, 0.36, 0.6, 0, 25.8, 2.55, HONEY, S.matt, 0.05).box(5.8, 0.08, 0.55, 0, 26.0, 2.62, HUE.snow, S.sugar);
    k.box(4.8, 2.3, 0.2, 0, 27.1, 2.3, DEEP, S.matt);
    for (let i = 0; i < 7; i++) lancet(k, (i - 3) * 0.64, 26.15, 2.44, 0.4, 1.75, 1.05), k.box(0.13, 2.2, 0.3, (i - 3.5) * 0.64, 27.1, 2.44, HONEY, S.matt);
    k.box(0.13, 2.2, 0.3, 2.24, 27.1, 2.44, HONEY, S.matt).box(5.3, 0.3, 0.5, 0, 28.35, 2.45, HUE.gold, S.brass);
    // the iron roof and its little gilded gables
    for (const [y, w, c] of [[28.9, 3, 2.18], [30.1, 2, 1.72]] as const) for (let i = 0; i < w; i++) {
      const gx = (i - (w - 1) / 2) * 1.05;
      k.box(0.46, 0.5, 0.4, gx, y + 0.25, c, SLATE, S.satin).add(solid([[-0.32, 0], [0, 0.42], [0.32, 0]], 0.44), HUE.gold, S.brass, [gx, y + 0.5, c]).box(0.26, 0.34, 0.04, gx, y + 0.24, c + 0.21, "#ffffff", pane(n++, 1.0));
    }
    for (let i = 0; i < 4; i++) lancet(k, (i - 1.5) * 0.52, 32.15, 1.17, 0.32, 1.1, 1.25);
    k.box(2.6, 0.2, 0.3, 0, 32.0, 1.18, HUE.gold, S.brass).box(2.6, 0.2, 0.3, 0, 33.42, 1.18, HUE.gold, S.brass);
  });
  for (const s of [-1, 1]) for (const t of [-1, 1]) pinnacle(k, x + s * 2.62, 25.9, z + t * 2.62, 3.3), k.box(0.74, 5.2, 0.74, x + s * 2.5, 23.2, z + t * 2.5, HONEY, S.matt, 0.05), k.box(0.24, 1.4, 0.24, x + s * 1.16, 32.7, z + t * 1.16, HUE.gold, S.brass);
  k.box(4.7, 5, 4.7, x, 23.3, z, HONEY, S.matt).box(2.2, 1.4, 2.2, x, 32.7, z, DEEP, S.matt);
  const roof = (r0: number, r1: number, h: number, y: number) => k.add(new THREE.CylinderGeometry(r1 * Math.SQRT2, r0 * Math.SQRT2, h, 4).rotateY(Math.PI / 4), SLATE, S.satin, [x, y + h / 2, z]);
  roof(2.55, 1.2, 3.5, 28.45);
  roof(1.45, 0.06, 4.6, 33.5);
  k.tube(0.05, 0.05, 1.7, x, 38.6, z, HUE.gold, S.brass, 6).ball(0.24, x, 38.25, z, HUE.gold, S.brass, [1, 1, 1], 10).add(facetStar(0.62, 0.16), "#ffdf9a", lit(1.8), [x, 39.75, z]).add(facetStar(0.62, 0.16), "#ffdf9a", lit(1.8), [x, 39.75, z], [0, HALF, 0]);
  b.bulbs.push({ p: [x, 39.75, z], c: "#ffd98a", t: 0, size: 0.6 });
  // floodlights at its foot and on every stage
  for (let i = 0; i < 4; i++) {
    const [dx, dz] = [Math.sin(i * HALF), Math.cos(i * HALF)];
    for (const [y, o, p, reach] of [[1, 6, 1.3, 12], [8, 5.6, 1.0, 11], [16, 5.6, 1.0, 10], [21.5, 5.4, 0.7, 7], [28.5, 4.6, 1.0, 7], [34, 3, 0.8, 6]] as const) b.lamps.push({ x: x + dx * o, y, z: z + dz * o, k: p, reach });
  }
}

/** The palace beside it, and the great square tower at its far end. */
export function palace(k: Kit, b: Build) {
  const { x, z, w, d } = PALACE;
  const top = 8.4;
  k.box(w, top, d, x, top / 2, z, HONEY, S.matt).box(w + 0.4, 0.5, d + 0.4, x, 0.25, z, DEEP, S.matt);
  const wall = (len: number) => {
    const m = Math.round(len / 1.85);
    const step = len / m;
    for (let i = 0; i <= m; i++) {
      const bx = -len / 2 + i * step;
      k.box(0.42, top + 0.5, 0.5, bx, top / 2 + 0.25, 0.12, "#d6b981", S.matt, 0.05).box(0.5, 0.5, 0.62, bx, 0.7, 0.14, DEEP, S.matt);
      pinnacle(k, bx, top + 0.5, 0.12, 1.7);
      if (i === m) break;
      const cx = bx + step / 2;
      lancet(k, cx - 0.3, 1.2, 0.03, 0.46, 2.5);
      lancet(k, cx + 0.3, 1.2, 0.03, 0.46, 2.5);
      lancet(k, cx - 0.3, 4.6, 0.03, 0.46, 2.7);
      lancet(k, cx + 0.3, 4.6, 0.03, 0.46, 2.7);
      k.add(facetStar(0.2, 0.05, 0.5), HUE.gold, S.brass, [cx, 4.15, 0.05]);
      if (!Kit.light) for (let j = 0; j < 3; j++) k.box(0.3, 0.34, 0.3, cx + (j - 1) * 0.42, top + 0.32, 0, HONEY, S.matt);
    }
    for (const [y, h] of [[3.95, 0.16], [4.4, 0.14], [7.7, 0.2], [8.35, 0.26]]) k.box(len, h, 0.24, 0, y, 0.08, "#d6b981", S.matt);
    k.box(len, 0.07, 0.32, 0, top + 0.13, 0.06, HUE.snow, S.sugar);
  };
  for (const s of [-1, 1]) (k.frame = move(x + (s * w) / 2, 0, z, s * HALF)), wall(d);
  k.frame = move(x, 0, z - d / 2, Math.PI), wall(w);
  k.frame = none;
  k.add(solid([[-w / 2 + 0.7, 0], [0, 3.3], [w / 2 - 0.7, 0]], d - 0.8), SLATE, S.matt, [x, top, z]);
  for (const s of [-1, 1]) k.box(3.3, 0.1, d - 0.9, x + s * 1.5, top + 1.95, z, HUE.snow, S.sugar, 0, [0, 0, -s * 0.756]);
  k.add(new THREE.ConeGeometry(1.0, 6.4, 8), SLATE, S.satin, [x, top + 6.4, z - 2]).tube(0.9, 1.0, 2.2, x, top + 2.6, z - 2, HONEY, S.matt, 8);
  for (let i = 0; i < 8; i++) lancet(((k.frame = move(x, 0, z - 2, (i * Math.PI) / 4)), k), 0, top + 1.8, 0.88, 0.4, 1.6, 1.0);
  k.frame = none;
  const [tz, tw, th] = [z + d / 2 - 3, 6, 21];
  k.box(tw, th, tw, x, th / 2, tz, HONEY, S.matt);
  sides(k, x, tz, () => {
    for (const s of [-1, 0, 1]) for (const [y, h] of [[9.8, 4.4], [15.2, 4.2]]) lancet(k, s * 1.4, y, tw / 2 + 0.03, 0.8, h);
    for (const y of [9.2, 14.8, 20.2]) k.box(tw, 0.24, 0.3, 0, y, tw / 2 + 0.05, "#d6b981", S.matt);
    for (const s of [-0.7, 0.7]) k.box(0.2, 11.5, 0.24, s, 14.6, tw / 2 + 0.05, "#d6b981", S.matt);
    k.box(tw, 0.09, 0.5, 0, th + 0.05, tw / 2 - 0.2, HUE.snow, S.sugar);
  });
  for (const s of [-1, 1]) for (const t of [-1, 1]) k.tube(0.62, 0.62, th + 1.4, x + s * (tw / 2 - 0.1), (th + 1.4) / 2, tz + t * (tw / 2 - 0.1), HONEY, S.matt, 8).add(new THREE.ConeGeometry(0.66, 2.6, 8), HONEY, S.matt, [x + s * (tw / 2 - 0.1), th + 2.7, tz + t * (tw / 2 - 0.1)]).ball(0.13, x + s * (tw / 2 - 0.1), th + 4.05, tz + t * (tw / 2 - 0.1), HUE.gold, S.brass, [1, 1.4, 1], 7);
  k.tube(0.05, 0.08, 4.6, x, th + 2.2, tz, "#d9d9de", S.satin, 6);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.lamps.push({ x: x + s * (w / 2 + 2.6), y: 1.2, z: z - d / 2 + 1.5 + i * 3.8, k: 1.15, reach: 9.5 });
  for (const [dx, dz] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) for (const y of [11, 18]) b.lamps.push({ x: x + dx, y, z: tz + dz, k: 0.9, reach: 9 });
  b.lamps.push({ x, y: 2, z: z - d / 2 - 2.6, k: 1, reach: 9 });
}

/* ───────────── bridges ───────────── */

/** Both sides of the ring's bridge near a place: arches down to the water, a parapet along the pavement. */
export function bridge(k: Kit, b: Build, near: [number, number], iron: string, trim: string, spans: number, lamps: boolean) {
  const mid = RING.near(...near).s;
  const wet = (s: number) => offWater(RING.at(s).x, RING.at(s).z) < 1.6;
  let [s0, s1] = [mid, mid];
  while (wet(s0)) s0 -= 0.4;
  while (wet(s1)) s1 += 0.4;
  const len = s1 - s0;
  const m = Math.round(len / (Kit.light ? 1.1 : 0.62));
  for (const side of [1, -1] as const) for (let i = 0; i < m; i++) {
    const [a, c] = [s0 + (len * i) / m, s0 + (len * (i + 1)) / m];
    const [p, q] = [beside(RING, a, side * 6.14), beside(RING, c, side * 6.14)];
    const y = (deck(a) + deck(c)) / 2 + 0.12;
    const l = Math.hypot(q.x - p.x, q.z - p.z);
    k.frame = move((p.x + q.x) / 2, 0, (p.z + q.z) / 2, Math.atan2(-(q.z - p.z), q.x - p.x));
    // under the deck the arch opens: thin at the crown, deep at the piers
    const f = (((i + 0.5) / m) * spans) % 1;
    const arch = -2.6 + (y + 1.95) * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2));
    k.box(l + 0.02, y - arch, 0.36, 0, (y + arch) / 2, 0, iron, S.satin);
    k.box(l + 0.02, 0.1, 0.46, 0, arch + 0.02, 0, trim, S.satin);
    k.box(l + 0.02, 0.16, 0.5, 0, y, 0, trim, S.satin).box(l + 0.02, 0.09, 0.26, 0, y + 0.98, 0, trim, S.satin).box(l + 0.02, 0.07, 0.26, 0, y + 1.05, 0, HUE.snow, S.sugar).box(l + 0.02, 0.08, 0.14, 0, y + 0.2, 0, iron, S.satin);
    k.add(new THREE.TorusGeometry(Math.min(l * 0.42, 0.28), 0.035, 4, 8), iron, S.satin, [0, y + 0.58, 0]).box(0.06, 0.8, 0.12, l / 2, y + 0.55, 0, trim, S.satin);
    b.bulbs.push({ p: V(k, 0, y + 1.15, 0), c: "#ffd792", t: 0, size: 0.06 });
  }
  k.frame = none;
  // stone piers, and three-armed lamps above them
  for (let j = 0; j <= spans; j++) {
    const s = s0 + (len * j) / spans;
    for (const side of [1, -1] as const) {
      const p = beside(RING, s, side * 6.3);
      const y = deck(s) + 0.12;
      k.box(1.3, y + 5.2, 1.3, p.x, (y - 3) / 2 + 0.35, p.z, "#8f949c", S.matt, 0.1).box(1.5, 0.2, 1.5, p.x, y + 1.1, p.z, "#a7abb2", S.matt, 0.05).box(1.45, 0.1, 1.45, p.x, y + 1.24, p.z, HUE.snow, S.sugar, 0.04);
      if (!lamps) continue;
      k.tube(0.05, 0.1, 2.6, p.x, y + 2.5, p.z, iron, S.iron, 8);
      for (let a = 0; a < 3; a++) {
        const [dx, dz, dy] = a === 2 ? [0, 0, 0.45] : [p.dx * (a ? 0.55 : -0.55), p.dz * (a ? 0.55 : -0.55), 0];
        k.ball(0.23, p.x + dx, y + 3.75 + dy, p.z + dz, "#fff0cf", lit(1.4), [1, 1.15, 1], 10).tube(0.03, 0.14, 0.2, p.x + dx, y + 4.05 + dy, p.z + dz, iron, S.iron, 8);
        if (a < 2) k.add(rod([[p.x, y + 3.0, p.z], [p.x + dx * 0.7, y + 3.05, p.z + dz * 0.7], [p.x + dx, y + 3.5, p.z + dz]], 0.03, 8, 5), iron, S.iron);
      }
      b.lamps.push({ x: p.x, y: y + 3.6, z: p.z, k: 0.9, reach: 7.5 });
    }
  }
  return { s0, s1 };
}
const V = (k: Kit, x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(k.frame).toArray() as V3;

/** The two towers over the eastern bridge, their high walkways and blue chains. */
export function towerBridge(k: Kit, b: Build) {
  const [STONE, BLUE, WHITE] = ["#bdb6a4", "#2f6f9f", "#e6ecf2"];
  for (const { x, z } of TOWERS) {
    for (const s of [-1, 1]) {
      k.box(3.1, 16.2, 4.9, x + s * 4.5, 5.0, z, STONE, S.matt).box(3.7, 2.6, 5.5, x + s * 4.5, -1.8, z, "#8f949c", S.matt, 0.12);
      for (const t of [-1, 1]) k.box(0.3, 13, 0.3, x + s * 2.95, 6.6, z + t * 2.4, "#d2ccbc", S.matt);
    }
    // the arch over the road
    const arch = new THREE.Shape([[-2.95, 13.1], [2.95, 13.1], [2.95, 4.4], ...Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * Math.PI) * 2.95, 4.4 + Math.sin((i / 8) * Math.PI) * 1.9]), [-2.95, 4.4]].map(([u, v]) => new THREE.Vector2(u, v)));
    k.add(new THREE.ExtrudeGeometry(arch, { depth: 4.6, bevelEnabled: false }).translate(0, 0, -2.3), STONE, S.matt, [x, 0, z]);
    k.box(12.4, 0.3, 5.3, x, 13.1, z, "#d2ccbc", S.matt, 0.05).box(12.3, 0.09, 5.2, x, 13.3, z, HUE.snow, S.sugar, 0.04);
    k.box(10.4, 4.3, 4.4, x, 15.4, z, STONE, S.matt).box(10.9, 0.26, 4.9, x, 17.6, z, "#d2ccbc", S.matt, 0.05);
    for (const t of [-1, 1]) {
      k.frame = move(x, 0, z, t > 0 ? 0 : Math.PI);
      for (const wx of [-4.5, -1.5, 0, 1.5, 4.5]) lancet(k, wx, 7.8, Math.abs(wx) > 3 ? 2.48 : 2.33, 0.8, 2.3), lancet(k, wx, 14.0, 2.23, 0.8, 2.5);
      for (const wx of [-4.5, 4.5]) lancet(k, wx, 3.4, 2.48, 0.8, 2.2);
      for (const y of [7.0, 10.9]) k.box(12.2, 0.2, 0.3, 0, y, 2.45, "#d2ccbc", S.matt);
      k.add(solid([[-2.1, 0], [0, 2.7], [2.1, 0]], 0.5), STONE, S.matt, [0, 17.6, 2.1]).add(new THREE.TorusGeometry(0.55, 0.1, 5, 14), "#d2ccbc", S.matt, [0, 18.6, 2.38]);
      k.add(new THREE.CircleGeometry(0.5, 14), "#ffffff", pane(n++, 1.1), [0, 18.6, 2.37]);
      ringWreath(k, 0, 6.95, 2.6, 0.62);
    }
    k.frame = none;
    k.add(new THREE.CylinderGeometry(0.4, 4.4, 5.6, 4).rotateY(Math.PI / 4).scale(1.35, 1, 0.62), SLATE, S.satin, [x, 20.4, z]).box(1.0, 0.12, 0.5, x, 23.25, z, HUE.gold, S.brass).tube(0.03, 0.06, 1.6, x, 24, z, HUE.gold, S.brass, 6);
    b.bulbs.push({ p: [x, 24.8, z], c: "#ffd98a", t: 0, size: 0.34 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const [cx, cz] = [x + s * 5.3, z + t * 2.35];
      k.tube(0.72, 0.72, 19.6, cx, 9.0, cz, STONE, S.matt, 8).tube(0.86, 0.86, 0.3, cx, 13.2, cz, "#d2ccbc", S.matt, 8).tube(0.86, 0.86, 0.3, cx, 18.7, cz, "#d2ccbc", S.matt, 8).add(new THREE.ConeGeometry(0.8, 3.4, 8), SLATE, S.satin, [cx, 20.5, cz]).ball(0.13, cx, 22.3, cz, HUE.gold, S.brass, [1, 1.6, 1], 7);
      for (let i = 0; i < 9; i++) b.bulbs.push({ p: [cx + s * 0.75, 1.5 + i * 1.95, cz + t * 0.4], c: "#ffd792", t: 0, size: 0.07 });
    }
    for (const [dx, dz] of [[0, 5.4], [0, -5.4], [7.6, 0], [-7.6, 0]]) for (const y of [2.5, 11]) b.lamps.push({ x: x + dx, y, z: z + dz, k: 1.05, reach: 11 });
    b.lamps.push({ x, y: 4, z, k: 0.9, reach: 5 });
  }
  const [z0, z1] = [TOWERS[0].z, TOWERS[1].z];
  const x = TOWERS[0].x;
  // walkways high above the river
  for (const s of [-1, 1]) {
    const [len, cz] = [z0 - z1 - 4.4, (z0 + z1) / 2];
    k.box(1.7, 0.22, len, x + s * 3.2, 14.0, cz, WHITE, S.satin).box(1.9, 0.24, len, x + s * 3.2, 16.2, cz, WHITE, S.satin).box(1.9, 0.09, len, x + s * 3.2, 16.36, cz, HUE.snow, S.sugar).box(1.5, 1.9, len, x + s * 3.2, 15.1, cz, "#ffffff", pane(n++, 0.7));
    for (let i = 0; i <= 6; i++) for (const t of [-1, 1]) k.box(0.1, 2, 0.12, x + s * 3.2 + t * 0.82, 15.1, cz - len / 2 + (len * i) / 6, BLUE, S.satin);
    for (let i = 0; i < 6; i++) for (const t of [-1, 1]) for (const q of [-1, 1]) k.box(0.07, 2.2, 0.08, x + s * 3.2 + t * 0.83, 15.1, cz - len / 2 + (len * (i + 0.5)) / 6, WHITE, S.satin, 0, [q * 0.52, 0, 0]);
    // chains down to the banks
    for (const [from, dir] of [[z0 + 2.4, 1], [z1 - 2.4, -1]] as const) {
      const at = (f: number): V3 => {
        const p = RING.near(x, from + dir * f * 11.5);
        const q = beside(RING, p.s, RING.near(x + s * 6, from).d > 0 ? 6.14 : -6.14);
        return [q.x, 12.6 - 10.6 * f - Math.sin(f * Math.PI) * 2.6, q.z];
      };
      const pts = Array.from({ length: 13 }, (_, i) => at(i / 12));
      k.add(rod(pts, 0.15, 24, 6), BLUE, S.satin).add(rod(pts.map(([a, y, c]) => [a, y + 0.42, c]), 0.05, 24, 5), WHITE, S.satin);
      for (let i = 1; i < 12; i++) k.box(0.05, pts[i][1] - 0.9, 0.05, pts[i][0], (pts[i][1] + 0.9) / 2, pts[i][2], WHITE, S.satin);
      for (let i = 0; i < 40; i++) {
        const [a, y, c] = at(i / 40);
        b.bulbs.push({ p: [a, y + 0.5, c], c: i % 3 ? "#bfe0ff" : "#ffd792", t: 0, size: 0.07 });
      }
    }
  }
}

/* ───────────── the wheel ───────────── */

export const PODS = 24;
/** What stands still under the Eye: legs, axle, boarding platform. */
export function eyeLegs(k: Kit, b: Build) {
  const { x, y, z, turn, r } = EYE;
  const [ax, az] = [-Math.sin(turn), -Math.cos(turn)]; // towards the land
  const hub: V3 = [x + ax * 2.3, y, z + az * 2.3];
  const W = "#dfe6ee";
  k.add(rod([[x - ax * 0.9, y, z - az * 0.9], hub], 0.62, 4, 14), W, S.satin).add(rod([[x - ax * 1.1, y, z - az * 1.1], [x - ax * 0.8, y, z - az * 0.8]], 0.95, 2, 16), "#b9c4d2", S.satin);
  for (const foot of [[x + 9.5, 0, z - 7], [x + 11.5, 0, z + 5.4]] as V3[]) {
    k.add(rod([foot, [(foot[0] + hub[0]) / 2, y * 0.5, (foot[2] + hub[2]) / 2], hub], 0.42, 8, 12), W, S.satin).box(1.7, 0.5, 1.7, foot[0], 0.25, foot[2], "#8f949c", S.matt, 0.08).box(1.8, 0.1, 1.8, foot[0], 0.54, foot[2], HUE.snow, S.sugar, 0.04);
    for (let i = 0; i < 16; i++) b.bulbs.push({ p: [foot[0] + (hub[0] - foot[0]) * (i / 16) - ax * 0.5, 0.8 + (y - 0.8) * (i / 16), foot[2] + (hub[2] - foot[2]) * (i / 16) - az * 0.5], c: "#9fd0ff", t: 0, size: 0.09 });
  }
  for (const f of [[x + 15.5, 0.3, z - 5], [x + 16.4, 0.3, z + 3]] as V3[]) k.add(rod([f, hub], 0.045, 2, 5), "#cfd8e2", S.satin);
  // the boarding stage, with rails and a red carpet
  k.frame = move(x, 0, z, turn);
  k.box(9, 0.5, 3.4, 0, 0.25, -0.4, "#7c838e", S.matt, 0.05).box(9, 0.03, 1.0, 0, 0.515, -1.4, HUE.red, S.cloth).box(9, 0.03, 0.8, 0, 0.515, 0.6, HUE.snow, S.sugar);
  for (const zz of [1.25, -2.05]) {
    k.box(9, 0.05, 0.05, 0, 1.4, zz, W, S.satin).box(9, 0.04, 0.04, 0, 1.0, zz, W, S.satin);
    for (let i = 0; i <= 9; i++) k.box(0.05, 0.9, 0.05, -4.5 + i, 0.95, zz, W, S.satin), b.bulbs.push({ p: V(k, -4.5 + i, 1.5, zz), c: "#ffd792", t: 0, size: 0.06 });
  }
  k.frame = none;
  b.boards.push({ text: "London Eye", tint: "#1b3f78", m: move(x + ax * 2.25, 2.35, z + az * 2.25, turn + Math.PI), w: 3.6, h: 0.62 });
  k.frame = move(x + ax * 2.2, 0, z + az * 2.2, turn + Math.PI);
  for (const s of [-1, 1]) k.box(0.1, 2.7, 0.1, s * 1.75, 1.35, -0.03, W, S.satin);
  k.box(3.8, 0.76, 0.06, 0, 2.35, -0.05, W, S.satin);
  k.frame = none;
  b.lamps.push({ x: x + ax * 3, y: 2.4, z: z + az * 3, k: 1, reach: 9 }, { x: x - ax * 2, y: 2.2, z: z - az * 2, k: 0.7, reach: 7 }, { x: x + ax * 5, y: y - 2, z: z + az * 5, k: 0.8, reach: r });
}
/** The wheel itself, round z, about its own middle. */
export function eyeRim(k: Kit) {
  const { r } = EYE;
  const W = "#e8eef5";
  const round = Kit.light ? 48 : 96;
  for (const s of [-0.5, 0.5]) k.add(new THREE.TorusGeometry(r, 0.11, 6, round), W, S.satin, [0, 0, s]);
  k.add(new THREE.TorusGeometry(r - 0.85, 0.09, 6, round), W, S.satin);
  const m = Kit.light ? 32 : 64;
  for (let i = 0; i < m; i++) {
    const a = (i / m) * Math.PI * 2;
    const c = ((i + 0.5) / m) * Math.PI * 2;
    for (const s of [-0.5, 0.5]) {
      const [p, q] = [new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, s), new THREE.Vector3(Math.cos(c) * (r - 0.85), Math.sin(c) * (r - 0.85), 0)];
      const d = p.clone().sub(q);
      k.add(new THREE.BoxGeometry(0.05, d.length(), 0.05).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())), W, S.satin, p.add(q).multiplyScalar(0.5).toArray() as V3);
    }
    if (i % 2 === 0) k.box(0.035, r - 1.2, 0.035, Math.cos(a) * (r / 2), Math.sin(a) * (r / 2), i % 4 ? 0.3 : -0.3, "#b8c6d8", S.satin, 0, [0, 0, a - HALF]);
  }
  k.add(new THREE.CylinderGeometry(0.8, 0.8, 1.3, 16).rotateX(HALF), W, S.satin);
}
/** One capsule, hanging level. */
export function eyePod(k: Kit) {
  k.ball(0.66, 0, 0, 0, "#c4d8ff", pane(5, 0.42), [1, 0.86, 1.5], 14);
  for (const z of [-0.5, 0, 0.5]) k.add(new THREE.TorusGeometry(0.67 * Math.sqrt(1 - (z / 1.0) ** 2) * 0.99, 0.045, 4, 16).scale(1, 0.87, 1), "#f0f4f8", S.satin, [0, 0, z]);
  k.box(1.0, 0.12, 1.4, 0, -0.5, 0, "#dfe6ee", S.satin, 0.05).box(0.5, 0.07, 1.1, 0, 0.58, 0, HUE.snow, S.sugar, 0.03);
}

/* ───────────── Covent Garden ───────────── */

/** The market hall: granite columns, iron and glass roofs, great baubles at the ends. */
export function marketHall(k: Kit, b: Build) {
  const { x, z, w, d } = HALL;
  const [STONE, IRON] = ["#c8bda5", "#1f4a3c"];
  k.box(w + 0.8, 0.16, d + 0.8, x, 0.08, z, "#8f949c", S.matt, 0.03);
  k.box(w - 2.4, 3.7, d - 2.4, x, 1.95, z, STONE, ASHLAR);
  for (const s of [-1, 1]) {
    k.frame = move(x, 0, z + (s * d) / 2, s > 0 ? 0 : Math.PI);
    const m = 11;
    for (let i = 0; i < m; i++) {
      const cx = (i / (m - 1) - 0.5) * (w - 0.7);
      k.tube(0.2, 0.25, 3.2, cx, 1.76, -0.35, STONE, S.matt, 12).box(0.62, 0.18, 0.62, cx, 3.42, -0.35, STONE, S.matt, 0.03).box(0.58, 0.2, 0.58, cx, 0.22, -0.35, STONE, S.matt, 0.03);
      if (i === m - 1) break;
      const mx = cx + (w - 0.7) / (m - 1) / 2;
      // little shops under the colonnade
      k.box(1.35, 1.9, 0.05, mx, 1.6, -1.17, "#ffd9a0", pane(4, 1.05)).box(1.5, 0.5, 0.1, mx, 0.42, -1.14, IRON, S.satin).box(1.5, 0.34, 0.12, mx, 2.75, -1.13, IRON, S.satin);
      for (const q of [-0.34, 0.34]) k.box(0.05, 1.9, 0.08, mx + q, 1.6, -1.14, IRON, S.satin);
      for (let g = 0; g < 3; g++) k.box(0.28, 0.26 + (g % 2) * 0.12, 0.1, mx - 0.42 + g * 0.42, 0.82, -1.08, [HUE.red, HUE.gold, "#24548a", "#2d7a50"][(i + g) % 4], S.satin);
      swag(k, b, [[cx + 0.1, 3.3, -0.05], [mx, 2.86, 0.0], [cx + (w - 0.7) / (m - 1) - 0.1, 3.3, -0.05]], 0.17, 0.2, 1);
      if (i % 2 === 0) b.lamps.push(lampIn(k, mx, 2.5, -0.5, 0.95, 5.5));
    }
    k.box(w, 0.44, 0.85, 0, 3.72, -0.35, STONE, S.matt, 0.04).box(w + 0.1, 0.14, 1.0, 0, 4.0, -0.33, "#d8ceb8", S.matt, 0.03).box(w, 0.08, 0.9, 0, 4.1, -0.33, HUE.snow, S.sugar, 0.03);
  }
  // the ends: a tall arch between two pediments
  for (const s of [-1, 1]) {
    k.frame = move(x + (s * w) / 2, 0, z, s * HALF);
    for (const t of [-1, 1]) {
      k.box(2.7, 4.1, 0.9, t * 3.2, 2.05, -0.45, STONE, ASHLAR);
      lancetless(k, t * 3.2, 0.6, 0.02, 1.4, 2.4);
      k.add(solid([[-1.6, 0], [0, 1.1], [1.6, 0]], 1.0), STONE, S.matt, [t * 3.2, 4.15, -0.45]);
      for (const q of [-1, 1]) k.box(1.9, 0.08, 1.1, t * 3.2 + q * 0.8, 4.73, -0.45, HUE.snow, S.sugar, 0, [0, 0, -q * 0.602]);
      wreath(k, t * 3.2, 4.55, 0.08, 0.24);
      for (const q of [-1.2, 1.2]) k.tube(0.16, 0.2, 3.5, t * 3.2 + q, 1.95, 0.15, STONE, S.matt, 10);
    }
    k.box(3.7, 0.7, 0.7, 0, 4.25, -0.4, STONE, S.matt);
    k.add(solid([[-2.3, 0], [0, 1.6], [2.3, 0]], 0.8), STONE, S.matt, [0, 4.6, -0.4]).add(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 20).rotateX(HALF), "#fff0cc", lit(0.9), [0, 5.15, 0.04]);
    for (const q of [-1, 1]) k.box(2.8, 0.1, 1.0, q * 1.15, 5.44, -0.4, HUE.snow, S.sugar, 0, [0, 0, -q * 0.608]);
    b.boards.push({ text: "Covent Garden", tint: "#174630", m: k.frame.clone().multiply(move(0, 4.25, 0.0)), w: 3.4, h: 0.56 });
    // the way in glows, with a giant bauble and two bells
    k.box(3.5, 3.8, 0.1, 0, 1.95, -1.6, "#ffcf8a", pane(4, 0.95));
    giant(k, b, 0, 2.95, -0.2, 0.62, HUE.red);
    for (const t of [-1, 1]) giant(k, b, t * 1.15, 3.3, -0.3, 0.32, HUE.gold);
    b.lamps.push(lampIn(k, 0, 2.6, 2.4, 1.0, 8), lampIn(k, 3.2, 3, 2.2, 0.7, 6), lampIn(k, -3.2, 3, 2.2, 0.7, 6));
  }
  k.frame = none;
  // three glass roofs, the middle one highest, lit from below
  for (const [dz, y, h, half] of [[-2.8, 4.1, 1.5, 1.75], [2.8, 4.1, 1.5, 1.75], [0, 5.1, 1.9, 1.7]] as const) {
    if (dz === 0) for (const s of [-1, 1]) k.box(w - 1.2, 1.1, 0.06, x, 4.65, z + s * 1.7, "#ffd9a0", pane(4, 0.8));
    const slope = Math.hypot(half, h);
    for (const s of [-1, 1]) {
      k.box(w - 1.2, 0.05, slope, x, y + h / 2, z + dz + (s * half) / 2, "#ffd9a0", pane(6, 0.55), 0, [s * Math.atan2(h, half), 0, 0]);
      const bars = Kit.light ? 14 : 27;
      for (let i = 0; i <= bars; i++) k.box(0.05, 0.08, slope, x + (i / bars - 0.5) * (w - 1.2), y + h / 2 + 0.03, z + dz + (s * half) / 2, IRON, S.satin, 0, [s * Math.atan2(h, half), 0, 0]);
      k.box(w - 1.2, 0.07, slope * 0.36, x, y + h * 0.8, z + dz + s * half * 0.22, HUE.snow, S.sugar, 0, [s * Math.atan2(h, half), 0, 0]);
    }
    k.box(w - 1.1, 0.14, 0.3, x, y + h + 0.02, z + dz, IRON, S.satin).box(w - 1.1, 0.07, 0.26, x, y + h + 0.12, z + dz, HUE.snow, S.sugar);
    for (const s of [-1, 1]) k.add(solid([[-half, 0], [0, h], [half, 0]], 0.08).rotateY(HALF), "#ffd9a0", pane(7, 0.8), [x + (s * (w - 1.2)) / 2, y, z + dz]);
    for (let i = 0; i < 46; i++) b.bulbs.push({ p: [x + (i / 45 - 0.5) * (w - 1.1), y + h + 0.22, z + dz], c: "#ffd792", t: 0, size: 0.06 });
  }
}
const lampIn = (k: Kit, x: number, y: number, z: number, power: number, reach: number) => {
  const p = V(k, x, y, z);
  return { x: p[0], y: p[1], z: p[2], k: power, reach };
};
const lancetless = (k: Kit, x: number, y: number, z: number, w: number, h: number) => sash(k, x, y, z, w, h, "#e6dcc4", [2, 3], true, 0.9);
/** A bauble as big as a barrel, hung with a bow. */
export function giant(k: Kit, b: Build, x: number, y: number, z: number, r: number, c: string) {
  k.ball(r, x, y, z, c, [0.12, 0.65, 0], [1, 1, 1], 20).tube(r * 0.2, r * 0.24, r * 0.24, x, y + r * 1.05, z, HUE.gold, S.brass, 10).tube(0.012, 0.012, 0.7, x, y + r * 1.15 + 0.35, z, HUE.dark, S.matt, 5);
  const before = k.frame;
  k.frame = before.clone().multiply(move(x, y, z));
  beads(k, some(18), r * 1.0, 0, r * 0.06, HUE.gold, S.brass);
  k.frame = before;
  bow(k, x, y + r * 1.15, z + r * 0.3, r * 1.1, c === HUE.red ? HUE.gold : HUE.red);
  for (let i = 0; i < 10; i++) b.bulbs.push({ p: V(k, x + Math.cos(i * 0.628) * r * 1.02, y, z + Math.sin(i * 0.628) * r * 1.02), c: "#ffd792", t: 0, size: 0.05 });
}
/** A wooden chalet on the South Bank. */
export function hut(k: Kit, b: Build, at: Turned, tint: string, name: string) {
  k.frame = move(at.x, 0, at.z, at.turn);
  const [w, d] = [3.6, 2.4];
  k.box(w, 0.12, d, 0, 0.06, 0, "#4b3323", S.wood).box(w, 2.5, 0.1, 0, 1.3, -d / 2 + 0.05, HUE.wood, S.wood);
  for (const s of [-1, 1]) k.box(0.1, 2.5, d, s * (w / 2 - 0.05), 1.3, 0, HUE.wood, S.wood).box(0.14, 2.5, 0.14, s * (w / 2 - 0.07), 1.3, d / 2 - 0.07, HUE.pale, S.wood);
  k.box(w - 0.1, 1.0, 0.12, 0, 0.55, d / 2 - 0.1, tint, S.satin).box(w + 0.1, 0.08, 0.6, 0, 1.08, d / 2 - 0.12, HUE.pale, S.varnish, 0.02).box(w - 0.3, 1.25, 0.05, 0, 1.78, -d / 2 + 0.14, "#ffc877", pane(4, 0.95));
  for (let i = 0; i < 9; i++) k.box(0.2, 0.18 + (i % 3) * 0.08, 0.2, (i - 4) * 0.36, 1.24 + (i % 3) * 0.04, d / 2 - 0.12, [HUE.red, HUE.gold, HUE.cream, "#2d7a50", "#24548a"][i % 5], S.satin, 0.02);
  k.add(solid([[-w / 2 - 0.35, 0], [0, 1.25], [w / 2 + 0.35, 0]], d + 0.7), HUE.pale, S.wood, [0, 2.5, 0.1]);
  for (const s of [-1, 1]) k.box(2.55, 0.13, d + 0.9, s * 1.08, 3.2, 0.1, HUE.snow, S.sugar, 0.05, [0, 0, -s * 0.523]);
  swag(k, b, [[-w / 2 - 0.2, 2.6, d / 2 + 0.5], [-0.9, 3.05, d / 2 + 0.52], [0, 3.6, d / 2 + 0.52], [0.9, 3.05, d / 2 + 0.52], [w / 2 + 0.2, 2.6, d / 2 + 0.5]], 0.15, 0.17);
  b.boards.push({ text: name, tint, m: k.frame.clone().multiply(move(0, 2.62, d / 2 + 0.47)), w: 2.5, h: 0.42 });
  b.lamps.push(lampIn(k, 0, 2.3, d / 2 + 0.7, 1.0, 5.5));
  k.frame = none;
}

/* ───────────── two houses you can go into ───────────── */

export function studioFront(k: Kit, b: Build, name: string) {
  const { x, z, turn, w, d } = STUDIO;
  k.frame = move(x, 0, z, turn);
  const C = "#2f6d70";
  k.box(w, 9.2, d, 0, 4.6, -d / 2, C, S.matt);
  k.box(w, 3.4, 0.18, 0, 1.7, 0.02, "#17363c", S.satin);
  // a wide window with pictures on easels, and the door beside it
  k.box(3.0, 2.15, 0.05, -0.95, 1.72, 0.12, "#ffd9a0", pane(4, 1.05));
  for (const px of [-2.45, -0.95, 0.55]) k.box(0.07, 2.2, 0.12, px, 1.72, 0.18, HUE.gold, S.satin);
  k.box(3.1, 0.07, 0.12, -0.95, 2.78, 0.18, HUE.gold, S.satin).box(3.2, 0.1, 0.34, -0.95, 0.62, 0.2, HUE.gold, S.satin);
  ["#c9d6e8", "#e9d8b8", "#cfe0cf"].forEach((c, i) => {
    const px = -1.95 + i * 1.0;
    k.box(0.66, 0.84, 0.05, px, 1.22 + (i % 2) * 0.12, 0.17, HUE.gold, S.foil).box(0.52, 0.7, 0.06, px, 1.22 + (i % 2) * 0.12, 0.175, c, S.matt);
    k.ball(0.11, px, 1.36 + (i % 2) * 0.12, 0.21, "#e3b58f", S.matt, [1, 1.1, 0.4], 10).box(0.32, 0.26, 0.03, px, 1.06 + (i % 2) * 0.12, 0.205, [HUE.red, HUE.green, "#24548a"][i], S.matt).add(new THREE.ConeGeometry(0.11, 0.18, 8).scale(1, 1, 0.4), HUE.red, S.matt, [px, 1.52 + (i % 2) * 0.12, 0.21]);
  });
  k.box(1.15, 2.6, 0.1, 1.55, 1.3, 0.12, HUE.red, S.gloss).box(0.8, 1.3, 0.05, 1.55, 1.75, 0.16, "#ffd9a0", pane(4, 1.05)).ball(0.05, 1.15, 1.1, 0.22, HUE.brass, S.brass, [1, 1, 1], 7);
  wreath(k, 1.55, 1.85, 0.22, 0.24);
  k.box(w + 0.1, 0.62, 0.24, 0, 3.24, 0.1, "#17363c", S.satin).box(w + 0.2, 0.12, 0.46, 0, 3.6, 0.16, HUE.gold, S.satin).box(w + 0.1, 0.08, 0.42, 0, 3.69, 0.16, HUE.snow, S.sugar, 0.03);
  b.boards.push({ text: name, tint: "#17363c", m: k.frame.clone().multiply(move(0, 3.24, 0.225)), w: 5.0, h: 0.52 });
  for (const wx of [-1.75, 0, 1.75]) sash(k, wx, 4.35, 0, 1.1, 1.7, HUE.cream, [2, 3], true), sash(k, wx, 7.0, 0, 1.0, 1.25, HUE.cream, [2, 2]);
  k.box(w + 0.2, 0.3, 0.4, 0, 9.0, 0.1, HUE.cream, S.matt).box(w + 0.1, 0.12, 0.44, 0, 9.22, 0.1, HUE.snow, S.sugar, 0.04).box(w, 0.7, 0.3, 0, 9.5, -0.15, C, S.matt).box(w, 0.12, 0.4, 0, 9.9, -0.14, HUE.snow, S.sugar, 0.04).box(w - 0.1, 0.2, d - 0.4, 0, 9.28, -d / 2 - 0.1, HUE.snow, S.sugar, 0.06);
  // the sign over the street: an old camera, twice as big as a head
  k.add(rod([[0.2, 5.9, 0.05], [0.2, 6.0, 0.9], [0.2, 5.85, 1.5]], 0.035, 10, 6), HUE.dark, S.iron);
  k.box(0.6, 0.72, 0.86, 0.2, 5.1, 1.3, "#5b3420", S.varnish, 0.05).box(0.66, 0.1, 0.92, 0.2, 5.46, 1.3, HUE.brass, S.brass).box(0.66, 0.1, 0.92, 0.2, 4.76, 1.3, HUE.brass, S.brass);
  for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.24, 0.3, 0.32, 18).rotateZ(HALF), HUE.brass, S.brass, [0.2 + s * 0.42, 5.1, 1.3]).add(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 18).rotateZ(HALF), "#fff0cc", lit(1.4), [0.2 + s * 0.59, 5.1, 1.3]);
  swag(k, b, [[-w / 2 + 0.1, 3.95, 0.3], [-w / 4, 3.7, 0.42], [0, 3.95, 0.34], [w / 4, 3.7, 0.42], [w / 2 - 0.1, 3.95, 0.3]], 0.18, 0.18);
  b.lamps.push(lampIn(k, 0, 3.9, 1.6, 1.1, 7), lampIn(k, 0, 1.8, 1.9, 0.9, 5), lampIn(k, 0, 7.5, 2, 0.6, 5));
  k.frame = none;
}
export function galleryFront(k: Kit, b: Build, name: string) {
  const { x, z, turn, w, d } = GALLERY;
  k.frame = move(x, 0, z, turn);
  const STONE = "#e2d9c6";
  k.box(w, 10.6, d, 0, 5.3, -d / 2, STONE, ASHLAR);
  for (let i = 0; i < 3; i++) k.box(w - 0.6 - i * 0.6, 0.2, 2.6 - i * 0.42, 0, 0.1 + i * 0.2, 1.1 - i * 0.2, "#c9c2b2", S.matt, 0.02), k.box(w - 1.4 - i * 0.6, 0.03, 0.2, 0, 0.215 + i * 0.2, 2.26 - i * 0.42, HUE.snow, S.sugar);
  // six columns carry a pediment
  for (let i = 0; i < 6; i++) {
    const cx = (i / 5 - 0.5) * (w - 2.4);
    k.tube(0.32, 0.4, 6.0, cx, 3.7, 1.15, STONE, S.matt, 16).box(0.98, 0.22, 0.98, cx, 0.72, 1.15, STONE, S.matt, 0.03).box(0.98, 0.3, 0.98, cx, 6.82, 1.15, STONE, S.matt, 0.06);
    if (!Kit.light) for (let j = 0; j < 10; j++) k.box(0.05, 5.7, 0.05, cx + Math.cos(j * 0.628) * 0.37, 3.7, 1.15 + Math.sin(j * 0.628) * 0.37, "#d3c9b4", S.matt);
    for (let j = 0; j < 26; j++) b.bulbs.push({ p: V(k, cx + Math.cos(j * 0.9) * 0.45, 0.95 + j * 0.22, 1.15 + Math.sin(j * 0.9) * 0.45), c: "#ffd792", t: 0, size: 0.045 });
  }
  k.box(w - 1.2, 0.8, 2.0, 0, 7.36, 0.62, STONE, S.matt, 0.04).box(w - 1.0, 0.16, 2.2, 0, 7.83, 0.62, "#d3c9b4", S.matt, 0.03);
  k.add(solid([[-(w - 1.1) / 2, 0], [0, 2.1], [(w - 1.1) / 2, 0]], 1.9), STONE, S.matt, [0, 7.9, 0.62]);
  for (const s of [-1, 1]) k.box(5.7, 0.14, 2.3, s * 2.62, 9.04, 0.62, HUE.snow, S.sugar, 0.05, [0, 0, -s * 0.381]);
  ringWreath(k, 0, 8.75, 1.62, 0.55);
  b.boards.push({ text: name, tint: "#7d1523", m: k.frame.clone().multiply(move(0, 7.36, 1.63)), w: 6.4, h: 0.68 });
  // tall doors standing open on a golden hall, windows either side
  k.box(2.1, 4.3, 0.06, 0, 2.75, 0.02, "#ffdb9c", lit(1.0)).box(2.5, 0.3, 0.3, 0, 5.05, 0.1, "#d3c9b4", S.matt);
  for (const s of [-1, 1]) k.box(0.2, 4.5, 0.2, s * 1.15, 2.85, 0.08, "#d3c9b4", S.matt).box(0.1, 4.2, 1.0, s * 1.08, 2.72, 0.5, HUE.red, S.gloss).box(0.12, 1.5, 0.6, s * 1.08, 3.6, 0.5, HUE.deep, S.gloss), sash(k, s * 3.1, 1.5, 0, 1.3, 2.9, "#f1ead9", [2, 4], true, 0.95);
  for (const s of [-1, 1]) {
    k.box(1.0, 4.1, 0.05, s * 5.05, 5.2, 0.12, HUE.red, S.cloth).add(solid([[-0.5, 0], [0.5, 0], [0, -0.6]], 0.05), HUE.red, S.cloth, [s * 5.05, 3.15, 0.12]).add(facetStar(0.34, 0.06), HUE.gold, S.foil, [s * 5.05, 5.6, 0.16]).box(1.2, 0.08, 0.1, s * 5.05, 7.28, 0.12, HUE.brass, S.brass);
    // a clipped tree in a tub on each side of the steps
    k.box(0.8, 0.7, 0.8, s * 4.7, 0.35, 2.75, "#17363c", S.satin, 0.04);
    for (let t = 0; t < 4; t++) k.add(new THREE.ConeGeometry(0.62 - t * 0.13, 0.75, 12), t % 2 ? HUE.green : HUE.pine, S.leaf, [s * 4.7, 1.05 + t * 0.44, 2.75]);
    for (let i = 0; i < 30; i++) b.bulbs.push({ p: V(k, s * 4.7 + Math.cos(i * 2.2) * (0.64 - i * 0.02), 0.8 + i * 0.062, 2.75 + Math.sin(i * 2.2) * (0.64 - i * 0.02)), c: ["#ffcf85", "#ff5a4d", "#ffcf85", "#66d08a"][i % 4], t: 0, size: 0.045 });
  }
  k.box(w + 0.3, 0.34, 0.5, 0, 10.5, 0.02, "#d3c9b4", S.matt).box(w + 0.2, 0.1, 0.5, 0, 10.72, 0.02, HUE.snow, S.sugar, 0.04).box(w - 0.1, 0.24, d - 0.3, 0, 10.7, -d / 2 - 0.1, HUE.snow, S.sugar, 0.07);
  for (const wx of [-4.6, 4.6]) sash(k, wx, 8.4, 0, 1.0, 1.3, "#f1ead9", [2, 2]);
  b.lamps.push(lampIn(k, 0, 3, 2.2, 1.1, 8), lampIn(k, -3.6, 4.5, 2.6, 0.9, 7), lampIn(k, 3.6, 4.5, 2.6, 0.9, 7), lampIn(k, 0, 8.4, 3.4, 0.8, 7), lampIn(k, 0, 5.5, 0.4, 0.7, 4));
  k.frame = none;
}
