import * as THREE from "three";
import { Kit, move, snowSolid, solid, type V3 } from "../WinterVillage/kit";
import type { Bulb } from "../WinterVillage/look";
import { STALLS } from "./goods";
import type { Lamp } from "./material";
import { RENTAL, STALL, STALL_SPOTS } from "./plan";
import { cone, fir } from "./products";
import { HUE, S, bow, holly, lit, rod, some } from "./surface";

/** Collected while the square is put together. */
export interface Build { bulbs: Bulb[]; lamps: Lamp[]; boards: Board[] }
/** A painted board: which line of the sign sheet, where, how big. */
export interface Board { text: string; tint: string; m: THREE.Matrix4; w: number; h: number }

export const BULB = ["#ffcf85", "#ff5a4d", "#ffcf85", "#66d08a", "#ffcf85", "#6bb8ff"];
/** Which product stands on the roof, three times life size. */
export const TOPPER = ["pudding", "tree-star", "teddy", "cream-cocoa", "poinsettia", "gift-box", "lollipops", "london-bus"];
export const seat = (o: { x: number; z: number; turn: number }) => move(o.x, 0, o.z, (o.turn * Math.PI) / 2);

/** A garland hung between points, with bulbs, berries and now and then a cone. */
export function swag(k: Kit, b: Build, pts: V3[], size = 0.15, every = 0.22, tone = 0) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const len = curve.getLength();
  const at = (f: number) => curve.getPoint(Math.min(1, f)).toArray() as V3;
  k.add(rod(pts, size * 0.16, Math.ceil(len * 5), 5), HUE.pine, S.leaf);
  fir(k, at, some(Math.round((len / size) * 6.5)), size, size * 0.8);
  const n = Math.round(len / every);
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = at(i / n);
    const p = new THREE.Vector3(x, y - size * 0.18, z + size * 0.5).applyMatrix4(k.frame);
    b.bulbs.push({ p: p.toArray() as V3, c: tone ? BULB[0] : BULB[i % 6], t: 0, size: 0.03 });
    if (i % 4 === 2) k.ball(size * 0.23, x, y - size * 0.4, z + size * 0.45, i % 8 === 2 ? HUE.red : HUE.gold, [0.14, 0.72, 0], [1, 1, 1], 10);
  }
}
export function ringWreath(k: Kit, x: number, y: number, z: number, r: number, turn = 0, c: string = HUE.red) {
  const before = k.frame;
  k.frame = before.clone().multiply(move(x, y, z, turn));
  k.add(new THREE.TorusGeometry(r, r * 0.17, 6, some(24)), "#23402c", S.leaf);
  fir(k, (f) => [Math.cos(f * 6.283) * r, Math.sin(f * 6.283) * r, 0.01], some(130), r * 0.42, r * 0.34);
  for (let i = 0; i < 9; i++) k.ball(r * 0.085, Math.cos(i * 0.7 + 0.2) * r, Math.sin(i * 0.7 + 0.2) * r, r * 0.24, i % 3 ? "#c4202f" : HUE.gold, S.gloss, [1, 1, 1], 8);
  bow(k, 0, -r * 1.05, r * 0.26, r * 0.95, c);
  k.frame = before;
}
/** A little iron lantern, hung or standing; `y` is its foot. */
export function lantern(k: Kit, b: Build, x: number, y: number, z: number, s = 1, hang = 0, power = 0.5) {
  k.box(0.17 * s, 0.025 * s, 0.17 * s, x, y, z, HUE.dark, S.iron, 0.006).box(0.12 * s, 0.2 * s, 0.12 * s, x, y + 0.115 * s, z, "#ffc877", lit(1.25));
  for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(0.014 * s, 0.21 * s, 0.014 * s, x + i * 0.066 * s, y + 0.115 * s, z + j * 0.066 * s, HUE.dark, S.iron);
  k.add(new THREE.ConeGeometry(0.135 * s, 0.09 * s, 4).rotateY(Math.PI / 4), HUE.dark, S.iron, [x, y + 0.265 * s, z]).ball(0.018 * s, x, y + 0.32 * s, z, HUE.brass, S.brass, [1, 1, 1], 7);
  if (hang) k.tube(0.006, 0.006, hang, x, y + 0.32 * s + hang / 2, z, HUE.dark, S.iron, 5);
  const p = new THREE.Vector3(x, y + 0.12 * s, z).applyMatrix4(k.frame);
  b.bulbs.push({ p: p.toArray() as V3, c: "#ffc070", t: 0, size: 0.05 * s });
  if (power) b.lamps.push({ x: p.x, y: p.y, z: p.z, k: power, reach: 4.5 });
}
/** Snow lying along something, slightly lumpy. */
export function drift(k: Kit, w: number, h: number, d: number, x: number, y: number, z: number, turn?: V3) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h * 0.75);
  s.quadraticCurveTo(0, h * 1.45, -w / 2, h * 0.75);
  s.closePath();
  k.add(snowSolid(s, d, h * 0.16, Math.min(h * 0.42, d * 0.3, 0.09)), HUE.snow, S.matt, [x, y, z], turn);
}

const [W, D] = [STALL.w, STALL.d];
/** The shared bones of a stall: floor, posts, plank walls, panelled counter. */
function bones(k: Kit, tint: string, w: number, d: number, h: number) {
  k.box(w, 0.1, d, 0, 0.05, 0, "#5d4433", S.wood);
  for (const s of [-1, 1]) for (const z of [-1, 1]) k.box(0.15, h, 0.15, s * (w / 2 - 0.08), h / 2, z * (d / 2 - 0.1), HUE.wood, S.wood, 0.02).box(0.2, 0.1, 0.2, s * (w / 2 - 0.08), h - 0.05, z * (d / 2 - 0.1), HUE.gold, S.satin, 0.02);
  // the back and the sides, board by board
  const n = Math.round(w / 0.24);
  for (let i = 0; i < n; i++) k.box(w / n - 0.012, h - 0.12, 0.04, -w / 2 + (i + 0.5) * (w / n), h / 2 + 0.06, -d / 2 + 0.05, i % 3 ? "#7d5434" : "#8d613c", S.wood);
  const m = Math.round((d * 0.62) / 0.24);
  for (const s of [-1, 1]) for (let i = 0; i < m; i++) k.box(0.04, h - 0.12, (d * 0.62) / m - 0.012, s * (w / 2 - 0.04), h / 2 + 0.06, -d / 2 + 0.1 + (i + 0.5) * ((d * 0.62) / m), i % 2 ? "#7d5434" : "#8d613c", S.wood);
  // counter: painted panels with cream mouldings
  const [cz, ch] = [d / 2 - 0.12, STALL.counter - 0.06];
  k.box(w - 0.1, ch, 0.08, 0, ch / 2, cz, tint, S.satin, 0.01);
  const p = Math.round(w / 0.95);
  for (let i = 0; i < p; i++) {
    const [x, pw] = [-w / 2 + (i + 0.5) * (w / p), w / p - 0.16];
    for (const y of [0.17, ch - 0.13]) k.box(pw, 0.035, 0.03, x, y, cz + 0.05, HUE.cream, S.satin);
    for (const s of [-1, 1]) k.box(0.035, ch - 0.27, 0.03, x + (s * (pw - 0.035)) / 2, ch / 2 + 0.02, cz + 0.05, HUE.cream, S.satin);
    if (i % 2 === 0) ringWreath(k, x, ch / 2 + 0.05, cz + 0.07, 0.17);
    else k.add(solid([[0, -0.15], [0.1, 0], [0, 0.15], [-0.1, 0]], 0.03, 0.006), HUE.gold, S.foil, [x, ch / 2 + 0.02, cz + 0.05]);
  }
  for (const s of [-1, 1]) k.box(0.07, ch, d * 0.36, s * (w / 2 - 0.08), ch / 2, d * 0.3, tint, S.satin);
  k.box(w + 0.08, 0.06, 0.8, 0, STALL.counter - 0.03, d / 2 - 0.35, "#6b4429", S.varnish, 0.018);
  drift(k, w + 0.3, 0.1, 0.3, 0, 0, d / 2 + 0.05);
}

/** A stall. Its front looks towards +z. */
export function makeStall(k: Kit, b: Build, i: number) {
  const { tint, name } = STALLS[i];
  k.frame = seat(STALL_SPOTS[i]);
  bones(k, tint, W, D, 2.75);
  // the raised back row of the display, dressed with cloth, and shelves behind the keeper
  k.box(W - 0.3, 0.27, 0.5, 0, 1.135, 0.36, tint, S.cloth, 0.01).box(W - 0.24, 0.025, 0.56, 0, 1.262, 0.37, HUE.cream, S.cloth, 0.008);
  for (const [n, y] of [1.42, 2.02].entries()) {
    k.box(W - 0.3, 0.045, 0.36, 0, y, -1.13, HUE.pale, S.wood, 0.008);
    for (let s = -2; s <= 2; s++) k.box(0.035, 0.16, 0.26, s * 1.05, y - 0.1, -1.18, HUE.wood, S.wood);
    if (!n) k.box(W - 0.3, 0.02, 0.02, 0, y + 0.04, -0.96, HUE.gold, S.brass);
  }
  const light = (x: number, y: number, z: number, p: number, reach: number) => {
    const v = new THREE.Vector3(x, y, z).applyMatrix4(k.frame);
    b.lamps.push({ x: v.x, y: v.y, z: v.z, k: p, reach });
  };
  light(-1.2, 2.45, 0.7, 0.95, 5);
  light(1.2, 2.45, 0.7, 0.95, 5);
  light(0, 2.3, 2.6, 0.5, 5.5);
  for (const x of [-1.25, 1.25]) lantern(k, b, x, 2.2, 0.75, 1, 0.35, 0);

  if (i % 2 === 0) awningRoof(k, b, tint);
  else gableRoof(k, b, tint);
  const sign = i % 2 === 0 ? move(0, 3.02, 2.02).multiply(new THREE.Matrix4().makeRotationX(-0.08)) : move(0, 3.05, 1.93);
  const [sw, sh] = i % 2 === 0 ? [3.3, 0.46] : [2.75, 0.4];
  k.frame = k.frame.clone().multiply(sign);
  k.box(sw + 0.14, sh + 0.14, 0.05, 0, 0, -0.035, HUE.gold, S.foil, 0.02);
  for (const s of [-1, 1]) holly(k, s * (sw / 2 + 0.02), sh / 2 + 0.03, 0, 0.2);
  b.boards.push({ text: name, tint, m: k.frame.clone(), w: sw, h: sh });
  k.frame = seat(STALL_SPOTS[i]);
  // things left beside it: a crate, a barrel, a sack or a churn
  const side = i % 4 < 2 ? 1 : -1;
  const x = side * (W / 2 + 0.36);
  for (let n = 0; n < 4; n++) k.box(0.56, 0.1, 0.5, x, 0.07 + n * 0.125, -0.5, n % 2 ? HUE.pale : "#a9784a", S.wood, 0.01);
  drift(k, 0.52, 0.08, 0.46, x, 0.49, -0.5);
  for (let n = 0; n < 5; n++) cone(k, x + Math.cos(n * 2.4) * 0.13, 0.55, -0.5 + Math.sin(n * 2.4) * 0.12, 0.11);
  k.add(new THREE.SphereGeometry(0.3, 14, 9).scale(0.85, 1.25, 0.85), "#7a4f30", S.wood, [x, 0.36, 0.25]).tube(0.235, 0.235, 0.03, x, 0.7, 0.25, HUE.wood, S.wood, 14);
  for (const y of [0.17, 0.55]) k.add(new THREE.TorusGeometry(0.245, 0.013, 5, 18).rotateX(Math.PI / 2), HUE.dark, S.iron, [x, y, 0.25]);
  drift(k, 0.4, 0.07, 0.4, x, 0.71, 0.25);
  k.frame = new THREE.Matrix4();
}
/** Striped canvas out over the counter, a snowy roof behind it. */
function awningRoof(k: Kit, b: Build, tint: string) {
  const [ridge, eave] = [3.62, 2.72];
  const slab = (z0: number, y0: number, z1: number, y1: number, f: (len: number, tilt: number, z: number, y: number) => void) => f(Math.hypot(z1 - z0, y1 - y0), Math.atan2(y0 - y1, z1 - z0), (z0 + z1) / 2, (y0 + y1) / 2);
  slab(0, ridge, -1.72, eave, (len, tilt, z, y) => {
    k.box(W + 0.4, 0.06, len, 0, y, z, "#5a3b2a", S.wood, 0.01, [-Math.atan2(ridge - eave, 1.72), 0, 0]);
    void tilt;
    drift(k, W + 0.36, 0.17, len * 0.98, 0, y + 0.03, z, [-Math.atan2(ridge - eave, 1.72), 0, 0]);
  });
  const n = 13;
  slab(0, ridge, 1.95, eave, (len, tilt, z, y) => {
    for (let i = 0; i < n; i++) {
      const [x, w] = [-(W + 0.3) / 2 + (i + 0.5) * ((W + 0.3) / n), (W + 0.3) / n];
      const c = i % 2 ? HUE.cream : tint;
      k.box(w, 0.035, len, x, y, z, c, S.cloth, 0, [tilt, 0, 0]);
      // scalloped edge
      k.add(solid([[-w / 2, 0], [-w / 2, -0.13], [-w * 0.32, -0.2], [0, -0.23], [w * 0.32, -0.2], [w / 2, -0.13], [w / 2, 0]], 0.02), c, S.cloth, [x, eave + 0.015, 1.95]);
    }
    drift(k, W + 0.2, 0.15, len * 0.42, 0, ridge - 0.17, 0.4, [tilt, 0, 0]);
  });
  // plank gables at both ends
  for (const s of [-1, 1]) k.add(solid([[-1.55, 0], [1.5, 0], [0, ridge - eave - 0.08]], 0.05), "#7d5434", S.wood, [s * (W / 2 - 0.05), eave, 0], [0, -Math.PI / 2, 0]);
  k.tube(0.07, 0.07, W + 0.5, 0, ridge + 0.04, 0, HUE.gold, S.satin, 8, [0, 0, Math.PI / 2]);
  k.box(0.62, 0.09, 0.62, 0, ridge + 0.13, 0, HUE.wood, S.varnish, 0.02);
  swag(k, b, [[-2.5, 2.74, 2.0], [-1.7, 2.52, 2.04], [-0.85, 2.7, 2.04], [0, 2.5, 2.05], [0.85, 2.7, 2.04], [1.7, 2.52, 2.04], [2.5, 2.74, 2.0]]);
  for (const x of [-2.45, -0.85, 0.85, 2.45]) bow(k, x, 2.72, 2.1, 0.26, HUE.red);
}
/** A steep little chalet roof with its gable to the front, edged like gingerbread. */
function gableRoof(k: Kit, b: Build, tint: string) {
  const [ridge, eave, half] = [3.95, 2.72, W / 2 + 0.28];
  const [tilt, len] = [Math.atan2(ridge - eave, half), Math.hypot(ridge - eave, half)];
  for (const s of [-1, 1]) {
    k.box(len, 0.07, D + 0.95, (s * half) / 2, (ridge + eave) / 2, 0.2, "#5a3b2a", S.wood, 0.01, [0, 0, -s * tilt]);
    const before = k.frame;
    k.frame = before.clone().multiply(move((s * half) / 2, (ridge + eave) / 2 + 0.04, 0.2)).multiply(new THREE.Matrix4().makeRotationZ(-s * tilt));
    drift(k, len * 0.97, 0.17, D + 0.82, 0, 0, 0);
    k.frame = before;
    // the carved edge: a board with little discs along it
    k.box(len + 0.06, 0.17, 0.05, (s * half) / 2, (ridge + eave) / 2 - 0.06, 1.68, HUE.cream, S.satin, 0.01, [0, 0, -s * tilt]);
    for (let i = 0; i < 9; i++) {
      const f = (i + 0.5) / 9;
      k.tube(0.095, 0.095, 0.04, s * half * f, ridge - (ridge - eave) * f - 0.17, 1.68, i % 2 ? tint : HUE.cream, S.satin, 12, [Math.PI / 2, 0, 0]);
      const p = new THREE.Vector3(s * half * f, ridge - (ridge - eave) * f + 0.02, 1.75).applyMatrix4(k.frame);
      b.bulbs.push({ p: p.toArray() as V3, c: BULB[i % 6], t: 0, size: 0.036 });
    }
  }
  k.add(solid([[-W / 2, 0], [W / 2, 0], [0, ridge - eave - 0.12]], 0.05), tint, S.satin, [0, eave, 1.35]);
  for (let i = -4; i <= 4; i++) k.box(0.025, (ridge - eave - 0.16) * (1 - Math.abs(i) / 4.9), 0.03, i * 0.5, eave + ((ridge - eave - 0.16) * (1 - Math.abs(i) / 4.9)) / 2, 1.38, HUE.cream, S.satin);
  k.add(solid([[-W / 2, 0], [W / 2, 0], [0, ridge - eave - 0.12]], 0.05), "#7d5434", S.wood, [0, eave, -1.33]);
  k.box(W + 0.1, 0.13, 0.12, 0, eave - 0.02, 1.4, HUE.wood, S.wood, 0.02);
  k.box(0.62, 0.09, 0.62, 0, ridge + 0.17, 1.2, HUE.wood, S.varnish, 0.02).box(0.3, 0.16, 0.3, 0, ridge + 0.06, 1.2, HUE.wood, S.wood);
  swag(k, b, [[-2.35, 2.68, 1.5], [-1.18, 2.45, 1.54], [0, 2.68, 1.54], [1.18, 2.45, 1.54], [2.35, 2.68, 1.5]]);
  for (const x of [-2.35, 0, 2.35]) bow(k, x, 2.66, 1.6, 0.26, HUE.red);
}
/** Where the big product stands on a roof. */
export const topperAt = (i: number): V3 => (i % 2 === 0 ? [0, 3.8, 0] : [0, 4.17, 1.2]);

/** Where each product of a stall stands: on the counter, on the riser behind it, and spares on the back shelves. */
export function shelf(i: number): { id: string; p: V3; spare: boolean }[] {
  const goods = STALLS[i].goods;
  const front = goods.length > 6 ? Math.ceil(goods.length / 2) : Math.min(4, goods.length);
  const row = (n: number, j: number, w: number) => (n < 2 ? 0 : -w / 2 + (j / (n - 1)) * w);
  const wide = (n: number) => Math.min(W - 0.85, (n - 1) * 0.92);
  const back = goods.length - front;
  const spares = [0, 1].flatMap((level) => Array.from({ length: 6 }, (_, j) => ({ id: goods[(j * 2 + level * 3 + 1) % goods.length].id, p: [row(6, j, W - 1), level ? 2.045 : 1.445, -1.11] as V3, spare: true })));
  return [...goods.map((g, j) => ({ id: g.id, p: (j < front ? [row(front, j, wide(front)), STALL.counter + 0.001, 1.08] : [row(back, j - front, wide(back)), 1.276, 0.38]) as V3, spare: false })), ...spares];
}

/** The hut where skates are hired out: racks of boots, a bench of blankets. */
export function makeRental(k: Kit, b: Build) {
  k.frame = seat(RENTAL);
  const { w, d } = RENTAL;
  bones(k, "#2d5f8f", w, d, 2.55);
  const [tilt, len] = [0.36, 1.62];
  for (const s of [-1, 1]) {
    k.box(w + 0.4, 0.06, len, 0, 2.86, s * 0.7, "#3b4a66", S.wood, 0.01, [s * tilt, 0, 0]);
    drift(k, w + 0.34, 0.16, len * 0.97, 0, 2.89, s * 0.7, [s * tilt, 0, 0]);
    k.add(solid([[-1.1, 0], [1.1, 0], [0, 0.5]], 0.05), "#7d5434", S.wood, [s * (w / 2 - 0.05), 2.53, 0], [0, Math.PI / 2, 0]);
  }
  for (const [n, y] of [1.35, 1.85].entries()) {
    k.box(w - 0.3, 0.04, 0.3, 0, y, -0.86, HUE.pale, S.wood);
    for (let i = 0; i < 7; i++) skate(k, -1.35 + i * 0.45, y + 0.02, -0.84, ["#f3efe6", "#a92332", "#24548a"][(i + n) % 3]);
  }
  for (let i = 0; i < 4; i++) skate(k, -1.2 + i * 0.55, STALL.counter, 0.85, ["#f3efe6", "#2f7d4f", "#a92332", "#f3efe6"][i]);
  k.box(0.5, 0.09, 0.34, 1.25, 1.045, 0.8, HUE.red, S.cloth, 0.03).box(0.48, 0.08, 0.33, 1.25, 1.13, 0.8, HUE.cream, S.cloth, 0.03).box(0.5, 0.08, 0.32, 1.25, 1.21, 0.8, HUE.green, S.cloth, 0.03);
  const v = new THREE.Vector3(0, 2.2, 0.6).applyMatrix4(k.frame);
  b.lamps.push({ x: v.x, y: v.y, z: v.z, k: 1.1, reach: 5.5 });
  for (const x of [-0.95, 0.95]) lantern(k, b, x, 1.98, 0.7, 0.9, 0.3, 0);
  swag(k, b, [[-1.95, 2.56, 1.5], [-0.98, 2.34, 1.53], [0, 2.54, 1.53], [0.98, 2.34, 1.53], [1.95, 2.56, 1.5]], 0.13);
  k.box(2.44, 0.52, 0.05, 0, 2.98, 1.42, HUE.gold, S.foil, 0.02);
  b.boards.push({ text: "Skate Hire", tint: "#2d5f8f", m: k.frame.clone().multiply(move(0, 2.98, 1.455)), w: 2.3, h: 0.38 });
  k.frame = new THREE.Matrix4();
}
/** An ice skate, its toe to the front. */
export function skate(k: Kit, x: number, y: number, z: number, c: string) {
  k.box(0.09, 0.15, 0.1, x, y + 0.16, z - 0.05, c, S.satin, 0.03).box(0.09, 0.075, 0.24, x, y + 0.088, z + 0.02, c, S.satin, 0.03).box(0.085, 0.02, 0.23, x, y + 0.045, z + 0.015, HUE.dark, S.satin);
  k.box(0.012, 0.03, 0.27, x, y + 0.016, z + 0.02, HUE.steel, S.brass);
  for (let i = 0; i < 3; i++) k.box(0.05, 0.008, 0.008, x, y + 0.14 + i * 0.035, z + 0.006 - i * 0.002, HUE.cream, S.cloth);
}
