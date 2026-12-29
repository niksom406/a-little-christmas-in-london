import * as THREE from "three";
import { HUE, S } from "../ChristmasMarket/surface";
import { Kit, solid, type Mask, type V3 } from "../WinterVillage/kit";
import { seeded } from "../WinterVillage/plan";
import { ASHLAR, BRICK, PAINTED, TIMBER, pane } from "./city";
import { SIZE, type House } from "./plan";

/** London's houses, each kind in two versions. The front looks towards +z and stands on z = 0; the house's own paint comes with each copy. */

const CREAM = "#ece4d2";
const STONE = "#cfc6b4";
const LEAD = "#5b6170";
const IRON = "#171a20";
let room = 0;

/** A window on a wall: surround, glass, glazing bars, and a sill with snow on it. `bars` is [across, up]. */
export function sash(k: Kit, x: number, y: number, z: number, w: number, h: number, frame = CREAM, bars: [number, number] = [2, 2], arch = false, glow = 0.8, snow = true, glass?: { c: string; mask: Mask }) {
  room++;
  k.box(w, h, 0.03, x, y + h / 2, z + 0.03, glass?.c ?? "#ffffff", glass?.mask ?? pane(room, glow));
  for (const s of [-1, 1]) k.box(0.09, h + 0.06, 0.11, x + s * (w / 2 + 0.03), y + h / 2, z + 0.05, frame, S.satin);
  if (arch) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 8; i++) pts.push([Math.cos((i / 8) * Math.PI) * (w / 2), Math.sin((i / 8) * Math.PI) * (w / 2)]);
    k.add(solid(pts, 0.03), "#ffffff", pane(room, glow), [x, y + h, z + 0.03]);
    k.add(new THREE.TorusGeometry(w / 2 + 0.03, 0.06, 4, Kit.light ? 6 : 10, Math.PI).scale(1, 1, 0.9), frame, S.satin, [x, y + h, z + 0.05]);
    k.box(0.14, 0.2, 0.15, x, y + h + w / 2 + 0.06, z + 0.06, frame, S.satin);
  } else k.box(w + 0.26, 0.12, 0.15, x, y + h + 0.06, z + 0.06, frame, S.satin);
  if (!Kit.light || w > 1.4) for (let i = 1; i < bars[0]; i++) k.box(0.035, h, 0.04, x - w / 2 + (w * i) / bars[0], y + h / 2, z + 0.045, frame, S.satin);
  for (let i = 1; i < bars[1]; i++) k.box(w, i === bars[1] / 2 ? 0.06 : 0.035, 0.05, x, y + (h * i) / bars[1], z + 0.045, frame, S.satin);
  k.box(w + 0.24, 0.07, 0.2, x, y - 0.03, z + 0.09, frame, S.satin);
  if (snow) k.box(w + 0.14, 0.06, 0.16, x, y + 0.035, z + 0.1, HUE.snow, S.sugar, 0.025);
}
/** A run of moulding across a front. */
export const course = (k: Kit, w: number, y: number, h: number, out: number, c = STONE, z = 0) => {
  k.box(w, h, out, 0, y, z + out / 2 - 0.01, c, S.matt);
  k.box(w, 0.035, out * 0.9, 0, y + h / 2 + 0.017, z + out / 2 - 0.01, HUE.snow, S.sugar);
};
export const stack = (k: Kit, x: number, y: number, z: number, h: number, c: string, pots = 3) => {
  k.box(0.6 + pots * 0.2, h, 0.62, x, y + h / 2, z, c, S.matt).box(0.72 + pots * 0.2, 0.14, 0.74, x, y + h, z, STONE, S.matt).box(0.66 + pots * 0.2, 0.09, 0.68, x, y + h + 0.11, z, HUE.snow, S.sugar, 0.04);
  for (let i = 0; i < pots; i++) k.tube(0.09, 0.12, 0.42, x + (i - (pots - 1) / 2) * 0.3, y + h + 0.32, z, "#a9583a", S.matt, 7);
};
/** Iron railings with spear points, from one place to another along x or z. */
export function railings(k: Kit, x0: number, z0: number, x1: number, z1: number, y = 0, h = 0.95, c = IRON) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const n = Math.max(2, Math.round(len / (Kit.light ? 0.36 : 0.2)));
  for (let i = 0; i <= n; i++) {
    const [x, z] = [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n];
    const post = i % 6 === 0 || i === n;
    k.box(post ? 0.05 : 0.022, h, post ? 0.05 : 0.022, x, y + h / 2, z, c, S.iron);
    if (!Kit.light) k.add(new THREE.ConeGeometry(post ? 0.045 : 0.03, 0.1, 4), post ? HUE.gold : c, S.iron, [x, y + h + 0.04, z]);
  }
  for (const f of [0.16, 0.88]) k.box(along ? len : 0.035, 0.035, along ? 0.035 : len, (x0 + x1) / 2, y + h * f, (z0 + z1) / 2, c, S.iron);
  k.box(along ? len : 0.05, 0.03, along ? 0.05 : len, (x0 + x1) / 2, y + h * 0.88 + 0.03, (z0 + z1) / 2, HUE.snow, S.sugar);
}
/** A garland of boughs along a front: cheap, because there are many. */
function boughs(k: Kit, pts: V3[], r = 0.1, berries = true) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [new THREE.Vector3(...pts[i]), new THREE.Vector3(...pts[i + 1])];
    const n = Math.max(2, Math.round(a.distanceTo(b) / (r * 1.7)));
    for (let j = 0; j < n; j++) {
      const p = a.clone().lerp(b, (j + 0.5) / n);
      k.add(new THREE.ConeGeometry(r, r * 2.6, 5), [HUE.pine, HUE.green, "#205a40"][(i + j) % 3], S.leaf, p.toArray() as V3, [0.5 * Math.sin(j * 2.4), 0, 1.57 + 0.6 * Math.sin(j * 1.7)]);
      if (berries && j % 3 === 1) k.ball(r * 0.42, p.x, p.y - r * 0.5, p.z + r * 0.9, j % 2 ? HUE.red : HUE.gold, [0.2, 0.55, 0], [1, 1, 1], 7);
    }
  }
}
const scallop = (x0: number, x1: number, y: number, z: number, n: number, sag: number): V3[] =>
  Array.from({ length: n * 4 + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / (n * 4), y - sag * Math.sin(((i % 4) / 4) * Math.PI), z]);
export function wreath(k: Kit, x: number, y: number, z: number, r: number) {
  k.add(new THREE.TorusGeometry(r, r * 0.3, 5, 12), HUE.green, S.leaf, [x, y, z]);
  for (let i = 0; i < 6; i++) k.ball(r * 0.13, x + Math.cos(i * 1.05) * r, y + Math.sin(i * 1.05) * r, z + r * 0.3, i % 2 ? HUE.gold : "#c4202f", [0.2, 0.3, 0], [1, 1, 1], 6);
  k.box(r * 0.8, r * 0.36, r * 0.2, x, y - r, z + r * 0.3, HUE.red, S.satin, r * 0.1).box(r * 0.2, r * 0.7, r * 0.12, x - r * 0.2, y - r * 1.4, z + r * 0.28, HUE.red, S.satin, 0, [0, 0, -0.25]).box(r * 0.2, r * 0.7, r * 0.12, x + r * 0.2, y - r * 1.4, z + r * 0.28, HUE.red, S.satin, 0, [0, 0, 0.25]);
}
/** A panelled front door with a fanlight and a wreath. */
export function door(k: Kit, x: number, z: number, h = 2.2, w = 1, c = "#ffffff", mask = TIMBER) {
  k.box(w, h, 0.08, x, h / 2, z + 0.04, c, mask);
  for (const s of [-1, 1]) for (const [y, ph] of [[0.24, 0.26], [0.68, 0.36]] as const) k.box(w * 0.34, h * ph, 0.03, x + s * w * 0.22, h * y, z + 0.09, c, mask);
  k.box(w, 0.36, 0.05, x, h + 0.2, z + 0.03, "#ffffff", pane(3, 1.0)).ball(0.045, x + w * 0.38, h * 0.48, z + 0.13, HUE.brass, S.brass, [1, 1, 1], 7);
  for (const s of [-1, 1]) k.box(0.13, h + 0.5, 0.16, x + s * (w / 2 + 0.06), (h + 0.5) / 2, z + 0.07, CREAM, S.satin);
  wreath(k, x, h * 0.68, z + 0.13, 0.2);
}
/** A shop: glazed timber front, a lit display behind the glass, a fascia for the name, an awning or a garland over it. */
function shopfront(k: Kit, w: number, h: number, seed: number, awning: string | null) {
  const r = seeded(seed);
  const side = seed % 2 ? 1 : -1;
  const dx = side * (w / 2 - 0.86);
  const [x0, x1] = side > 0 ? [-w / 2 + 0.24, dx - 0.62] : [dx + 0.62, w / 2 - 0.24];
  const gw = x1 - x0;
  const gx = (x0 + x1) / 2;
  const top = h - 0.72;
  k.box(w, h, 0.16, 0, h / 2, 0.02, "#ffffff", TIMBER);
  k.box(gw, top - 0.62, 0.04, gx, 0.62 + (top - 0.62) / 2, 0.11, "#ffd9a0", pane(4, 1.02));
  // the display: presents, little trees and toys against the light
  const n = Math.floor(gw / 0.42);
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.24 + (i * (gw - 0.48)) / Math.max(1, n - 1);
    const s = 0.26 + r() * 0.2;
    if ((i + seed) % 3 === 0) for (let t = 0; t < 3; t++) k.add(new THREE.ConeGeometry(0.2 - t * 0.05, 0.3, 7).scale(1, 1, 0.4), HUE.green, S.leaf, [x, 0.82 + t * 0.2, 0.17]);
    else k.box(s, s * (0.8 + r() * 0.6), 0.08, x, 0.64 + s * 0.45, 0.17, ["#a92332", "#24548a", "#e0ac4e", "#2d7a50"][Math.floor(r() * 4)], S.satin).box(0.05, s * 1.2, 0.09, x, 0.64 + s * 0.45, 0.175, HUE.cream, S.satin);
  }
  const panes = Math.max(2, Math.round(gw / 0.8));
  for (let i = 0; i <= panes; i++) k.box(0.05, top - 0.6, 0.12, x0 + (gw * i) / panes, 0.62 + (top - 0.62) / 2, 0.17, "#ffffff", TIMBER);
  k.box(gw, 0.05, 0.12, gx, top - 0.5, 0.17, "#ffffff", TIMBER).box(gw + 0.1, 0.09, 0.3, gx, 0.6, 0.2, "#ffffff", TIMBER);
  for (let i = 0; i < panes; i++) k.box(gw / panes - 0.16, 0.34, 0.03, x0 + (gw * (i + 0.5)) / panes, 0.32, 0.115, HUE.gold, [0.5, 0, 0]).box(gw / panes - 0.22, 0.28, 0.035, x0 + (gw * (i + 0.5)) / panes, 0.32, 0.12, "#ffffff", TIMBER);
  // the door
  k.box(0.9, top, 0.05, dx, top / 2, 0.12, "#ffffff", TIMBER).box(0.6, top * 0.55, 0.04, dx, top * 0.62, 0.15, "#ffd9a0", pane(9, 1.0)).ball(0.045, dx - side * 0.36, top * 0.42, 0.2, HUE.brass, S.brass, [1, 1, 1], 7);
  wreath(k, dx, top * 0.68, 0.2, 0.17);
  // pilasters, fascia, cornice
  for (const s of [-1, 1]) k.box(0.2, h, 0.28, s * (w / 2 - 0.1), h / 2, 0.1, "#ffffff", TIMBER).box(0.27, 0.2, 0.36, s * (w / 2 - 0.12), h - 0.12, 0.12, HUE.gold, S.foil, 0.03);
  k.box(w - 0.4, 0.52, 0.12, 0, h - 0.42, 0.14, "#ffffff", TIMBER).box(w + 0.04, 0.12, 0.4, 0, h, 0.16, "#ffffff", TIMBER).box(w, 0.08, 0.36, 0, h + 0.09, 0.16, HUE.snow, S.sugar, 0.035);
  if (awning) {
    const m = Math.round(gw / 0.3);
    for (let i = 0; i < m; i++) {
      const x = x0 + (gw * (i + 0.5)) / m;
      const c = i % 2 ? HUE.cream : awning;
      k.box(gw / m, 0.035, 1.0, x, top - 0.02, 0.6, c, S.cloth, 0, [0.42, 0, 0]).box(gw / m, 0.17, 0.02, x, top - 0.3, 1.055, c, S.cloth);
    }
    k.box(gw, 0.05, 0.6, gx, top + 0.1, 0.42, HUE.snow, S.sugar, 0, [0.42, 0, 0]);
  } else boughs(k, scallop(-w / 2 + 0.2, w / 2 - 0.2, h - 0.68, 0.3, 3, 0.2), 0.1);
}
/** A sloped roof with dormer windows. */
export function mansard(k: Kit, w: number, d: number, y: number, h: number, dormers: number) {
  const g = solid([[0, 0], [-0.9, h], [-d + 0.9, h], [-d, 0]], w).rotateY(-Math.PI / 2);
  k.add(g, LEAD, S.matt, [0, y, 0]);
  k.box(w, 0.1, d - 1.8, 0, y + h + 0.03, -d / 2, HUE.snow, S.sugar, 0.04);
  // snow lying on the slope
  k.box(w - 0.1, 0.05, Math.hypot(0.9, h) * 0.55, 0, y + h * 0.72, -0.6, HUE.snow, S.sugar, 0, [Math.atan2(h, 0.9), 0, 0]);
  for (let i = 0; i < dormers; i++) {
    const x = ((i + 0.5) / dormers - 0.5) * w * 0.9;
    k.box(1.06, h * 0.72, 1.0, x, y + h * 0.36, -0.55, LEAD, S.matt);
    sash(k, x, y + 0.14, -0.06, 0.66, h * 0.44, CREAM, [2, 2], false, 0.75, false);
    k.add(solid([[-0.66, 0], [0, 0.34], [0.66, 0]], 1.15), CREAM, S.satin, [x, y + h * 0.72, -0.52]);
    for (const s of [-1, 1]) k.box(0.74, 0.07, 1.2, x + s * 0.33, y + h * 0.72 + 0.21, -0.52, HUE.snow, S.sugar, 0, [0, 0, -s * 0.476]);
  }
}
/** The walls (unless the house has its own), with plain windows at the back and in the gable ends. */
export const shell = (k: Kit, w: number, d: number, h: number, mask: readonly [number, number, number], c = "#ffffff", walls = true) => {
  if (walls) k.box(w, h, d, 0, h / 2, -d / 2, c, mask);
  for (let y = 1; y < h - 1.9; y += 2.75) for (const x of [-0.31, 0, 0.31]) {
    room++;
    k.box(0.95, 1.5, 0.05, x * w, y + 0.75, -d, "#ffffff", pane(room, 0.62)).box(0.05, 1.5, 0.04, x * w, y + 0.75, -d - 0.03, CREAM, S.satin).box(0.95, 0.05, 0.04, x * w, y + 0.8, -d - 0.03, CREAM, S.satin);
    k.box(1.15, 0.1, 0.16, x * w, y - 0.05, -d - 0.06, CREAM, S.satin).box(1.05, 0.05, 0.14, x * w, y + 0.025, -d - 0.06, HUE.snow, S.sugar);
  }
  for (let y = 3.6; y < h - 1.9; y += 2.75) for (const s of [-1, 1]) for (const z of [-0.3, -0.68]) {
    room++;
    k.box(0.05, 1.4, 0.85, (s * w) / 2, y + 0.7, z * d, "#ffffff", pane(room, 0.62)).box(0.04, 1.4, 0.05, s * (w / 2 + 0.03), y + 0.7, z * d, CREAM, S.satin).box(0.04, 0.05, 0.85, s * (w / 2 + 0.03), y + 0.75, z * d, CREAM, S.satin);
    k.box(0.16, 0.1, 1.05, s * (w / 2 + 0.06), y - 0.05, z * d, CREAM, S.satin).box(0.14, 0.05, 0.95, s * (w / 2 + 0.06), y + 0.025, z * d, HUE.snow, S.sugar);
  }
};

/* ───────────── the kinds ───────────── */

/** Regent Street: pale stone, one great cornice, arched shop windows, tall pilasters. */
function regent(k: Kit, v: 0 | 1) {
  const [w, d] = SIZE.regent;
  shell(k, w, d, 12.6, ASHLAR);
  k.box(w, 4.1, 0.14, 0, 2.05, 0.05, "#f3ecdd", ASHLAR);
  // arcade of shop windows
  const n = v ? 3 : 2;
  const aw = v ? 1.55 : 2.5;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w;
    const isDoor = v === 1 && i === 1;
    const base = isDoor ? 0.05 : 0.55;
    room += 2;
    k.box(aw, 3.35 - aw / 2 - base, 0.05, x, (3.35 - aw / 2 + base) / 2, 0.13, "#ffd9a0", pane(4 + i, 1.02));
    const arc: [number, number][] = Array.from({ length: 11 }, (_, j) => [Math.cos((j / 10) * Math.PI) * (aw / 2), Math.sin((j / 10) * Math.PI) * (aw / 2)]);
    k.add(solid(arc, 0.05), "#ffd9a0", pane(4 + i, 1.02), [x, 3.35 - aw / 2, 0.13]);
    k.add(new THREE.TorusGeometry(aw / 2 + 0.08, 0.12, 5, Kit.light ? 8 : 14, Math.PI), CREAM, S.matt, [x, 3.35 - aw / 2, 0.14]);
    for (const s of [-1, 1]) k.box(0.24, 3.35 - aw / 2, 0.2, x + s * (aw / 2 + 0.08), (3.35 - aw / 2) / 2, 0.14, CREAM, S.matt).box(0.32, 0.16, 0.28, x + s * (aw / 2 + 0.08), 3.35 - aw / 2, 0.15, CREAM, S.matt);
    for (let j = 1; j < (v ? 2 : 4); j++) k.box(0.045, 2.9 - base, 0.07, x - aw / 2 + (aw * j) / (v ? 2 : 4), (2.9 + base) / 2, 0.17, IRON, S.iron);
    k.box(aw, 0.06, 0.07, x, 3.35 - aw / 2, 0.17, IRON, S.iron);
    if (isDoor) wreath(k, x, 1.65, 0.22, 0.26);
    else {
      k.box(aw + 0.1, base, 0.2, x, base / 2, 0.16, "#ffffff", TIMBER);
      for (let j = 0; j < Math.floor(aw / 0.55); j++) {
        const gx = x - aw / 2 + 0.35 + j * 0.55;
        if ((j + v) % 3 === 1) for (let t = 0; t < 3; t++) k.add(new THREE.ConeGeometry(0.26 - t * 0.06, 0.42, 7).scale(1, 1, 0.35), HUE.green, S.leaf, [gx, base + 0.28 + t * 0.28, 0.2]);
        else k.box(0.38, 0.34 + (j % 2) * 0.16, 0.08, gx, base + 0.2 + (j % 2) * 0.08, 0.2, ["#a92332", "#e0ac4e", "#24548a"][j % 3], S.satin).box(0.06, 0.36 + (j % 2) * 0.16, 0.09, gx, base + 0.2 + (j % 2) * 0.08, 0.205, HUE.cream, S.satin);
      }
    }
    k.box(0.26, 0.4, 0.3, x, 3.46, 0.2, CREAM, S.matt);
  }
  course(k, w, 4.12, 0.3, 0.44);
  boughs(k, scallop(-w / 2 + 0.15, w / 2 - 0.15, 4.0, 0.46, v ? 3 : 2, 0.3), 0.13);
  // three storeys tied together by pilasters
  const bays = 3;
  for (let i = 0; i <= bays; i++) k.box(0.42, 7.5, 0.22, (i / bays - 0.5) * (w - 0.42), 8.1, 0.09, "#f3ecdd", S.matt).box(0.56, 0.36, 0.34, (i / bays - 0.5) * (w - 0.5), 11.8, 0.13, CREAM, S.matt, 0.05).box(0.54, 0.24, 0.3, (i / bays - 0.5) * (w - 0.5), 4.48, 0.12, CREAM, S.matt);
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5) / bays - 0.5) * (w - 0.42);
    sash(k, x, 4.95, 0, 1.02, 1.95, CREAM, [2, 3], v === 1);
    if (!v) k.add(solid([[-0.78, 0], [0, 0.36], [0.78, 0]], 0.26), CREAM, S.matt, [x, 7.06, 0.12]).box(1.5, 0.05, 0.2, x, 7.05, 0.2, HUE.snow, S.sugar);
    sash(k, x, v ? 7.95 : 7.85, 0, 0.98, 1.45, CREAM, [2, 2]);
    sash(k, x, 10.1, 0, 0.92, 1.15, CREAM, [2, 2]);
  }
  course(k, w, 12.3, 0.34, 0.3);
  course(k, w, 12.75, 0.4, 0.66);
  if (!Kit.light) for (let i = 0; i < 14; i++) k.box(0.2, 0.18, 0.46, ((i + 0.5) / 14 - 0.5) * w, 12.45, 0.24, CREAM, S.matt);
  // balustrade
  for (let i = 0; i < (Kit.light ? 9 : 17); i++) k.tube(0.05, 0.08, 0.5, ((i + 0.5) / (Kit.light ? 9 : 17) - 0.5) * w, 13.2, 0.3, CREAM, S.matt, 6);
  k.box(w, 0.12, 0.24, 0, 13.5, 0.3, CREAM, S.matt).box(w, 0.07, 0.24, 0, 13.59, 0.3, HUE.snow, S.sugar);
  mansard(k, w, d, 12.95, 2.5, v ? 3 : 2);
  stack(k, v ? 2.4 : -2.4, 14.6, -d / 2, 2.1, "#cabfa9", 4);
}

/** Georgian brick: a shop below, sash windows above, a parapet hiding the roof. */
function georgian(k: Kit, v: 0 | 1) {
  const [w, d, h] = SIZE.georgian;
  const top = h - 1.3;
  shell(k, w, d, top, BRICK);
  if (v === 0) shopfront(k, w, 3.35, 12, null);
  else {
    // a private house: steps, a black area with railings, a fanlight over the door
    k.box(w, 3.1, 0.08, 0, 1.55, 0.02, CREAM, ASHLAR);
    const x = -w / 2 + 1.15;
    k.box(1.7, 0.18, 0.9, x, 0.09, 0.45, STONE, S.matt).box(1.5, 0.16, 0.5, x, 0.25, 0.25, STONE, S.matt).box(1.6, 0.04, 0.4, x, 0.2, 0.72, HUE.snow, S.sugar);
    k.frame = new THREE.Matrix4().makeTranslation(0, 0.33, 0.05);
    door(k, x, 0, 2.15, 1.0);
    k.frame = new THREE.Matrix4();
    for (const s of [-1, 1]) k.tube(0.1, 0.12, 2.6, x + s * 0.78, 1.63, 0.42, CREAM, S.satin, 10).box(0.3, 0.16, 0.3, x + s * 0.78, 2.98, 0.42, CREAM, S.satin);
    k.box(2.05, 0.3, 0.72, x, 3.2, 0.34, CREAM, S.satin).box(2.0, 0.08, 0.7, x, 3.39, 0.34, HUE.snow, S.sugar, 0.03);
    for (const wx of [0.55, 2.05]) sash(k, wx, 0.85, 0.06, 0.98, 1.75, CREAM, [2, 4]);
    railings(k, x + 1.05, 0.62, w / 2 - 0.05, 0.62);
    boughs(k, scallop(x + 1.05, w / 2 - 0.05, 0.86, 0.66, 3, 0.16), 0.08);
  }
  const bays = 3;
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5) / bays - 0.5) * (w - 0.3);
    sash(k, x, 4.15, 0, 0.98, 1.95, CREAM, [2, 4], v === 0);
    sash(k, x, 7.0, 0, 0.94, 1.55, CREAM, [2, 4]);
    sash(k, x, 9.35, 0, 0.88, 1.02, CREAM, [2, 2]);
    if (v === 1 && !Kit.light) railings(k, x - 0.62, 0.34, x + 0.62, 0.34, 4.05, 0.6), k.box(1.36, 0.07, 0.36, x, 4.04, 0.18, STONE, S.matt);
  }
  course(k, w, 6.65, 0.16, 0.12);
  course(k, w, top - 0.12, 0.3, 0.38);
  k.box(w, 0.9, 0.3, 0, top + 0.45, -0.15, "#ffffff", BRICK).box(w + 0.02, 0.12, 0.42, 0, top + 0.94, -0.13, STONE, S.matt).box(w, 0.1, 0.38, 0, top + 1.04, -0.13, HUE.snow, S.sugar, 0.04);
  // the roof behind it
  k.add(solid([[-0.3, 0], [-d / 2, 1.3], [-d, 0]], w).rotateY(-Math.PI / 2), LEAD, S.matt, [0, top, 0]);
  for (const s of [0, 1]) k.box(w, 0.08, 3.2, 0, top + 0.72, s ? -d + 1.75 : -1.95, HUE.snow, S.sugar, 0, [s ? -0.38 : 0.38, 0, 0]);
  stack(k, v ? w / 2 - 0.7 : -w / 2 + 0.7, top + 0.2, -d / 2, 2.0, "#8a5444", 4);
}

/** Carnaby Street: small, painted, every one different. */
function carnaby(k: Kit, v: 0 | 1) {
  const [w, d, h] = SIZE.carnaby;
  const top = v ? h - 1.9 : h - 0.7;
  shell(k, w, d, top, PAINTED);
  shopfront(k, w, 2.95, v ? 31 : 44, v ? "#a92332" : "#24548a");
  for (const x of v ? [-1.15, 1.15] : [-1.4, 0, 1.4]) {
    sash(k, x, 3.65, 0, v ? 1.25 : 0.86, 1.45, "#ffffff", [2, 3]);
    sash(k, x, 6.0, 0, v ? 1.15 : 0.82, 1.2, "#ffffff", [2, 2], !v);
  }
  // window boxes
  for (const x of v ? [-1.15, 1.15] : [-1.4, 0, 1.4]) {
    k.box(v ? 1.3 : 0.9, 0.2, 0.24, x, 3.52, 0.24, "#ffffff", TIMBER);
    boughs(k, [[x - (v ? 0.6 : 0.4), 3.7, 0.26], [x + (v ? 0.6 : 0.4), 3.7, 0.26]], 0.1);
  }
  for (const s of [-1, 1]) k.box(0.16, top - 3, 0.1, s * (w / 2 - 0.08), (top + 3) / 2, 0.04, CREAM, S.satin);
  if (v) {
    // a gable to the street
    k.add(solid([[-w / 2, 0], [-w / 2 + 0.5, 0.75], [-0.75, 1.45], [0, 1.9], [0.75, 1.45], [w / 2 - 0.5, 0.75], [w / 2, 0]], 0.4), "#ffffff", PAINTED, [0, top, -0.2]);
    k.box(0.62, 0.62, 0.05, 0, top + 0.72, 0.02, "#ffffff", pane(2, 0.8)).box(0.8, 0.07, 0.08, 0, top + 1.05, 0.04, CREAM, S.satin).box(0.8, 0.07, 0.08, 0, top + 0.38, 0.04, CREAM, S.satin).box(0.05, 0.62, 0.08, 0, top + 0.72, 0.04, CREAM, S.satin);
    for (const s of [-1, 1]) {
      k.box(1.0, 0.1, 0.46, s * 1.22, top + 1.13, -0.2, HUE.snow, S.sugar, 0, [0, 0, -s * 0.44]).box(0.92, 0.1, 0.46, s * 0.4, top + 1.72, -0.2, HUE.snow, S.sugar, 0, [0, 0, -s * 0.54]);
      k.add(new THREE.PlaneGeometry(d - 0.4, 2.95).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), HUE.snow, S.sugar, [s * 1.2, top + 0.85, -d / 2 - 0.2], [0, 0, -s * 0.62]);
    }
  } else {
    course(k, w, top - 0.1, 0.24, 0.32, CREAM);
    k.box(w, 0.6, 0.26, 0, top + 0.3, -0.13, "#ffffff", PAINTED).box(w, 0.1, 0.34, 0, top + 0.64, -0.12, HUE.snow, S.sugar, 0.04).box(w - 0.1, 0.2, d - 0.4, 0, top + 0.08, -d / 2 - 0.1, HUE.snow, S.sugar, 0.06);
  }
  stack(k, v ? -w / 2 + 0.55 : w / 2 - 0.65, top - 0.1, -d + 1, v ? 2.4 : 1.6, "#8a5444", 2);
}

/** White stucco with a columned porch, a balcony and black railings. */
function stucco(k: Kit, v: 0 | 1) {
  const [w, d, h] = SIZE.stucco;
  const top = h - 1.2;
  shell(k, w, d, top, PAINTED);
  for (let i = 1; i < 6; i++) k.box(w, 0.03, 0.06, 0, i * 0.55, 0.0, "#a9a698", S.matt);
  const x = (v ? 1 : -1) * (w / 2 - 1.25);
  k.box(1.9, 0.18, 1.0, x, 0.09, 0.45, STONE, S.matt).box(1.7, 0.16, 0.6, x, 0.25, 0.3, STONE, S.matt).box(1.7, 0.04, 0.4, x, 0.2, 0.74, HUE.snow, S.sugar);
  k.frame = new THREE.Matrix4().makeTranslation(0, 0.33, 0);
  door(k, x, 0.02, 2.2, 1.02);
  k.frame = new THREE.Matrix4();
  for (const s of [-1, 1]) k.tube(0.12, 0.15, 2.5, x + s * 0.76, 1.62, 0.6, "#f4f0e6", S.satin, 12).box(0.36, 0.14, 0.36, x + s * 0.76, 2.92, 0.6, "#f4f0e6", S.satin).box(0.36, 0.14, 0.36, x + s * 0.76, 0.42, 0.6, "#f4f0e6", S.satin);
  k.box(2.1, 0.36, 0.95, x, 3.15, 0.44, "#f4f0e6", S.satin);
  for (const s of [-0.4, 1.1]) sash(k, -Math.sign(x) * (0.35 + s), 0.95, 0, 1.0, 1.85, CREAM, [2, 2]);
  railings(k, -Math.sign(x) * (w / 2 - 0.05), 0.62, x - Math.sign(x) * 1.1, 0.62);
  boughs(k, scallop(-Math.sign(x) * (w / 2 - 0.05), x - Math.sign(x) * 1.1, 0.88, 0.67, 3, 0.16), 0.08);
  // the balcony runs the whole width
  k.box(w, 0.13, 0.75, 0, 3.42, 0.36, "#f4f0e6", S.satin).box(w, 0.05, 0.72, 0, 3.51, 0.36, HUE.snow, S.sugar);
  railings(k, -w / 2 + 0.04, 0.68, w / 2 - 0.04, 0.68, 3.48, 0.72);
  for (let i = 0; i < 3; i++) {
    const bx = ((i + 0.5) / 3 - 0.5) * (w - 0.2);
    sash(k, bx, 3.75, 0, 1.05, 2.25, CREAM, [2, 4], false, 0.85, false);
    k.box(1.5, 0.12, 0.34, bx, 6.28, 0.16, "#f4f0e6", S.satin).box(1.45, 0.06, 0.3, bx, 6.37, 0.16, HUE.snow, S.sugar);
    sash(k, bx, 7.05, 0, 0.98, 1.5, CREAM, [2, 2], v === 1);
    sash(k, bx, 9.3, 0, 0.92, 1.0, CREAM, [2, 2]);
  }
  course(k, w, 8.95, 0.12, 0.12, "#f4f0e6");
  course(k, w, top - 0.1, 0.36, 0.5, "#f4f0e6");
  k.box(w, 0.7, 0.28, 0, top + 0.4, -0.05, "#ffffff", PAINTED).box(w, 0.1, 0.38, 0, top + 0.8, -0.04, HUE.snow, S.sugar, 0.04).box(w - 0.1, 0.22, d - 0.5, 0, top + 0.1, -d / 2 - 0.15, HUE.snow, S.sugar, 0.07);
  stack(k, -x * 0.8, top, -d / 2, 1.9, "#d8d2c2", 4);
}

export const HOUSES: Record<House, (k: Kit, v: 0 | 1) => void> = { regent, georgian, carnaby, stucco };
/** Light from a house's own shop and porch on its front, and from the street below. */
export const HOUSE_LAMPS: Record<House, { x: number; y: number; z: number; k: number; reach: number }[]> = {
  regent: [-2.2, 0, 2.2].flatMap((x) => [{ x, y: 4.7, z: 1.1, k: 1.0, reach: 7 }, { x, y: 2.4, z: 1.7, k: 0.7, reach: 4 }]).concat([-2, 2].map((x) => ({ x, y: 13.1, z: 1.2, k: 0.7, reach: 5 }))),
  georgian: [-1.8, 1.8].flatMap((x) => [{ x, y: 3.6, z: 1.3, k: 0.95, reach: 6.5 }, { x, y: 1.6, z: 1.8, k: 0.7, reach: 4 }]),
  carnaby: [-1.5, 1.5].flatMap((x) => [{ x, y: 3.3, z: 1.6, k: 1.1, reach: 6.5 }, { x, y: 7.6, z: 1.6, k: 0.6, reach: 4.5 }]),
  stucco: [-1.8, 1.8].flatMap((x) => [{ x, y: 3.9, z: 1.3, k: 0.95, reach: 6.5 }, { x, y: 1.6, z: 1.8, k: 0.6, reach: 4 }]),
};
/** Where fairy lights hang on a front, in its own frame. */
export function houseBulbs(kind: House, light: boolean): V3[] {
  const [w, , h] = SIZE[kind];
  const every = light ? 0.55 : 0.32;
  const line = (y: number, z: number, n: number, sag: number): V3[] => Array.from({ length: Math.round(w / every) }, (_, i, ) => {
    const f = (i + 0.5) / Math.round(w / every);
    return [(f - 0.5) * (w - 0.3), y - sag * Math.abs(Math.sin(f * n * Math.PI)), z];
  });
  if (kind === "regent") return [...line(3.95, 0.62, 2, 0.3), ...line(12.55, 0.72, 1, 0)];
  if (kind === "georgian") return [...line(3.05, 0.52, 3, 0.18), ...line(h - 1.62, 0.44, 1, 0)];
  if (kind === "carnaby") return [...line(3.12, 0.46, 1, 0), ...line(h - 1.05, 0.4, 3, 0.2)];
  return [...line(3.3, 0.8, 3, 0.12), ...line(h - 1.6, 0.58, 1, 0)];
}
/** Where a shop's name goes: height, depth, how wide a share of the front, how tall. None for private houses. */
export const NAMEPLATE: Partial<Record<`${House}${0 | 1}`, [number, number, number, number]>> = { regent0: [4.13, 0.5, 0.62, 0.36], regent1: [4.13, 0.5, 0.62, 0.36], georgian0: [2.93, 0.215, 0.84, 0.42], carnaby0: [2.53, 0.215, 0.84, 0.42], carnaby1: [2.53, 0.215, 0.84, 0.42] };
