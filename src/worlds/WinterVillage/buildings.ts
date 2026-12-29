import * as THREE from "three";
import { C, DRESS, FIX, GLASS, Kit, LOG, PAINT, SNOW, TRIM, move, snowSolid, solid, type Mask, type V3 } from "./kit";
import { PLATFORM, SIZE, seeded, type Kind } from "./plan";
import type { Stage } from "./timeline";

/** One thing that arrives: its shape, the stage it belongs to, when (seconds into that stage) and from how high. Below zero it rises out of the ground. */
export interface Piece {
  g: THREE.BufferGeometry;
  stage: Stage;
  t: number;
  drop: number;
}
export interface Built {
  pieces: Piece[];
  /** Roof-line bulbs, chimney mouth and the glow on the snow by the door, in the building's own space. */
  bulbs: V3[];
  smoke?: V3;
  /** When the bare wood starts to take its colour. */
  paint: number;
}

const T = 0.3; // wall thickness
const BASE = 0.45; // top of the stone base
const DROP = 13;
const RISE = -1.15; // foundations start this far down

const at = (m: THREE.Matrix4, p: V3): V3 => new THREE.Vector3(...p).applyMatrix4(m).toArray() as V3;

/* ───────────── things set into a wall: u across, v up, n out of the wall ───────────── */

function arch(w: number, h: number, depth: number) {
  const pts: [number, number][] = [[-w / 2, -h / 2], [w / 2, -h / 2]];
  const spring = h / 2 - w / 2;
  for (let i = 0; i <= 10; i++) pts.push([Math.cos((i / 10) * Math.PI) * (w / 2), spring + Math.sin((i / 10) * Math.PI) * (w / 2)]);
  return solid(pts, depth);
}

function windowAt(k: Kit, u: number, v: number, w: number, h: number, o: { shutters?: boolean; arched?: boolean; n?: number; bars?: number; flowers?: boolean } = {}) {
  const n = o.n ?? 0;
  if (o.arched) {
    k.add(arch(w + 0.24, h + 0.24, 0.12), C.white, TRIM, [u, v, n + 0.02]);
    k.add(arch(w, h, 0.1), C.glass, GLASS, [u, v, n + 0.05]);
    k.box(0.06, h - 0.1, 0.06, u, v - 0.04, n + 0.1, C.white, TRIM);
    k.box(w - 0.02, 0.06, 0.05, u, v - 0.1, n + 0.09, C.white, TRIM);
  } else {
    k.box(w, h, 0.09, u, v, n - 0.015, C.glass, GLASS);
    for (const s of [-1, 1]) {
      k.box(0.11, h, 0.13, u + s * (w / 2 + 0.055), v, n + 0.035, C.white, TRIM);
      k.box(w + 0.26, 0.12, 0.15, u, v + s * (h / 2 + 0.06), n + 0.04, C.white, TRIM);
    }
    const bars = o.bars ?? 1;
    for (let i = 1; i <= bars; i++) k.box(0.05, h, 0.08, u - w / 2 + (w * i) / (bars + 1), v, n + 0.03, C.white, TRIM);
    k.box(w, 0.05, 0.06, u, v + 0.08, n + 0.026, C.white, TRIM);
  }
  // a sill with its own cushion of snow
  k.box(w + 0.36, 0.09, 0.24, u, v - h / 2 - 0.15, n + 0.08, C.white, TRIM, 0.02);
  k.box(w + 0.3, 0.1, 0.2, u, v - h / 2 - 0.058, n + 0.12, C.snow, SNOW, 0.045);
  if (o.flowers) {
    // a trough of winter greens and berries hung under the sill
    k.box(w + 0.16, 0.2, 0.24, u, v - h / 2 - 0.33, n + 0.17, "#7a5138", DRESS, 0.02);
    for (let i = 0; i < 5; i++) {
      const x = u + ((i - 2) / 5) * (w + 0.1);
      k.ball(0.11, x, v - h / 2 - 0.21, n + 0.21, i % 2 ? "#3f7d4a" : C.green, DRESS, [1.1, 0.8, 0.9], 6);
      k.ball(0.045, x + 0.05, v - h / 2 - 0.14, n + 0.27, i % 2 ? C.white : C.red, DRESS, [1, 1, 1], 5);
    }
  }
  if (o.shutters)
    for (const s of [-1, 1]) {
      k.box(0.4, h + 0.16, 0.07, u + s * (w / 2 + 0.35), v, n + 0.025, "#6d7480", PAINT, 0.02);
      for (const y of [-0.3, 0.3]) k.box(0.27, h * 0.4, 0.03, u + s * (w / 2 + 0.35), v + y * h, n + 0.062, "#8d95a2", PAINT);
    }
}

function doorAt(k: Kit, u: number, w = 1.05, h = 2.05, n = 0, wide = false, sides: number[] = [-1, 1]) {
  k.box(w, h, 0.1, u, h / 2, n, "#7d8794", PAINT, 0.02);
  for (const s of [-1, 1]) k.box(0.15, h + 0.02, 0.16, u + s * (w / 2 + 0.075), h / 2, n + 0.04, C.white, TRIM);
  k.box(w + 0.4, 0.18, 0.2, u, h + 0.1, n + 0.05, C.white, TRIM, 0.02);
  k.box(w + 0.36, 0.12, 0.24, u, h + 0.23, n + 0.08, C.snow, SNOW, 0.05);
  const leaves = wide ? [-w / 4, w / 4] : [0];
  for (const x of leaves) {
    const lw = (wide ? w / 2 : w) - 0.34;
    k.box(lw, 0.55, 0.05, u + x, h * 0.74, n + 0.045, C.glass, GLASS);
    k.box(lw, 0.72, 0.03, u + x, h * 0.28, n + 0.055, "#a3adba", PAINT, 0.01);
    k.ball(0.05, u + x + (x > 0 ? -1 : 1) * (lw / 2 + 0.07), h * 0.48, n + 0.09, C.gold, FIX, [1, 1, 1], 8);
  }
  if (wide) k.box(0.06, h - 0.05, 0.05, u, h / 2, n + 0.05, C.white, TRIM);
  for (const s of sides) lantern(k, u + s * (w / 2 + (wide ? 0.25 : 0.42)), h * 0.84, n);
}

/** A little iron lantern on a bracket. */
function lantern(k: Kit, u: number, v: number, n: number) {
  k.box(0.09, 0.2, 0.05, u, v + 0.08, n + 0.03, C.dark, FIX).box(0.04, 0.035, 0.2, u, v + 0.15, n + 0.13, C.dark, FIX);
  k.box(0.13, 0.19, 0.13, u, v - 0.02, n + 0.2, "#ffe2ae", GLASS).box(0.17, 0.03, 0.17, u, v - 0.128, n + 0.2, C.dark, FIX).tube(0.02, 0.13, 0.09, u, v + 0.12, n + 0.2, C.dark, FIX, 4, [0, Math.PI / 4, 0]);
}

/** A swag of greenery from x0 to x1, with a red bow at each end and berries along it. */
function garland(k: Kit, x0: number, x1: number, y: number, z: number, loops = 2) {
  const w = (x1 - x0) / loops;
  for (let i = 0; i < loops; i++) {
    const c = new THREE.CatmullRomCurve3([0, 0.2, 0.5, 0.8, 1].map((f) => new THREE.Vector3(x0 + (i + f) * w, y - Math.sin(f * Math.PI) * 0.2, z)));
    k.add(new THREE.TubeGeometry(c, Kit.light ? 6 : 10, 0.065, 5), i % 2 ? "#3a7a4c" : C.green, DRESS);
    for (const f of [0.25, 0.5, 0.75]) k.ball(0.045, x0 + (i + f) * w, y - Math.sin(f * Math.PI) * 0.2, z + 0.06, f === 0.5 ? C.gold : C.red, DRESS, [1, 1, 1], 5);
  }
  for (let i = 0; i <= loops; i++) for (const s of [-1, 1]) k.box(0.13, 0.09, 0.05, x0 + i * w + s * 0.07, y + 0.01, z + 0.07, C.red, DRESS, 0, [0, 0, s * 0.5]);
}

function wreath(k: Kit, u: number, v: number, n: number, r = 0.27) {
  k.ring(r, r * 0.33, u, v, n, C.green, FIX);
  for (let i = 0; i < 7; i++) k.ball(0.045, u + Math.cos(i * 0.9 + 0.3) * r, v + Math.sin(i * 0.9 + 0.3) * r, n + r * 0.3, C.red, FIX, [1, 1, 1], 6);
  for (const s of [-1, 1]) k.box(0.17, 0.12, 0.06, u + s * 0.1, v - r, n + r * 0.36, C.red, FIX, 0.02, [0, 0, s * 0.5]);
}

function present(k: Kit, x: number, y: number, z: number, s: number, c: string, tie: string, turn = 0) {
  k.box(s, s * 0.8, s, x, y + s * 0.4, z, c, FIX, 0.02, [0, turn, 0]);
  k.box(s * 1.03, s * 0.83, s * 0.2, x, y + s * 0.4, z, tie, FIX, 0, [0, turn, 0]);
  k.box(s * 0.2, s * 0.86, s * 1.03, x, y + s * 0.4, z, tie, FIX, 0, [0, turn, 0]);
  for (const q of [-1, 1]) k.ball(s * 0.16, x + q * s * 0.13, y + s * 0.88, z, tie, FIX, [1, 0.55, 0.7], 8);
}

/* ───────────── walls ───────────── */

const FACE = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };
type Rows = { front: string; back: string; side: string };
interface WallSpec {
  w: number;
  d: number;
  y0: number;
  heights: number[];
  /** One row per floor. Each letter is one block: w window, f window with a flower box, n window without shutters, a arched, d door, D double door, s shopfront, o round, . plain */
  rows: Rows[];
  origin?: THREE.Matrix4;
  t0: number;
}

/** The walls as separate blocks, floor by floor, with their windows and doors already in them. */
function walls(o: WallSpec, pieces: Piece[]) {
  let y = o.y0;
  let t = o.t0;
  const origin = o.origin ?? new THREE.Matrix4();
  o.rows.forEach((rows, f) => {
    const h = o.heights[f];
    const fitted = new Kit(); // this floor's windows and doors, slipped down the outside once its walls stand
    for (const [name, turn] of Object.entries(FACE)) {
      const long = name === "front" || name === "back";
      const W = long ? o.w : o.d - T * 2;
      const D = (long ? o.d : o.w) / 2;
      const row = rows[name === "front" ? "front" : name === "back" ? "back" : "side"];
      const seg = W / row.length;
      [...row].forEach((what, i) => {
        const k = new Kit();
        k.frame = fitted.frame = origin.clone().multiply(move(0, 0, 0, turn)).multiply(new THREE.Matrix4().makeTranslation(0, y, D));
        const u = -W / 2 + seg * (i + 0.5);
        k.box(seg - 0.03, h - 0.03, T, u, h / 2, -T / 2, "#ffffff", PAINT, 0.04);
        const [first, last] = [i === 0, i === row.length - 1];
        // the white band between floors, and white corner posts that wrap round
        const [b0, b1] = [u - seg / 2 + (first && long ? 0.24 : 0.03), u + seg / 2 - (last && long ? 0.24 : 0.03)];
        k.box(b1 - b0, 0.17, 0.11, (b0 + b1) / 2, h - 0.12, 0.035, C.white, TRIM, 0.02);
        if (long) for (const s of [first ? -1 : 0, last ? 1 : 0]) if (s) k.box(0.27, h - 0.06, 0.33, s * (W / 2 - 0.085), h / 2, -0.115, C.white, TRIM, 0.04);
        const cy = h * 0.52;
        const roomy = seg > 2.35;
        if (what === "w" || what === "f") windowAt(fitted, u, cy, roomy ? 1.05 : 0.85, 1.3, { shutters: seg > 1.95, flowers: what === "f" });
        if (what === "n") windowAt(fitted, u, cy, Math.min(1.05, seg * 0.5), 1.3);
        if (what === "a") windowAt(fitted, u, h * 0.5, Math.min(1.1, seg * 0.55), Math.min(2.5, h * 0.62), { arched: true });
        if (what === "d") doorAt(fitted, u);
        if (what === "D") doorAt(fitted, u, 2.3, 2.35, 0, true);
        if (what === "s") {
          // a wide shop window with goods on show, and the door beside it
          doorAt(fitted, u + seg / 2 - 1.05, 1, 2.1, 0, false, [-1]);
          windowAt(fitted, u - 0.85, 1.32, seg - 2.9, 1.6, { bars: 3 });
          const wares = [C.red, "#1f7f86", C.gold, C.green, "#5aa5d6"];
          for (let j = 0; j < 7; j++) {
            const [x, s] = [u - 0.85 + ((j - 3) / 7) * (seg - 3), 0.2 + ((j * 7) % 3) * 0.05];
            if (j % 3 === 1) fitted.tube(0, 0.15, 0.42, x, 0.79, 0.13, C.green, FIX, 7).ball(0.035, x, 1.02, 0.13, C.gold, FIX, [1, 1, 1], 5);
            else fitted.box(s, s, 0.1, x, 0.58 + s / 2, 0.13, wares[j % 5], FIX).box(s * 0.2, s + 0.02, 0.124, x, 0.583 + s / 2, 0.13, C.white, FIX);
          }
          fitted.box(seg - 2.5, 0.5, 0.1, u - 0.85, 0.3, 0.004, "#8d95a2", PAINT, 0.02);
        }
        pieces.push({ g: k.build(), stage: "walls", t, drop: DROP });
        t += 0.11;
      });
    }
    y += h;
    pieces.push({ g: fitted.build(), stage: "joinery", t: t + 0.1, drop: 6 });
    t += 0.4;
    if (f < o.rows.length - 1) {
      const k = new Kit();
      k.frame = origin;
      k.box(o.w - T * 2 - 0.06, 0.16, o.d - T * 2 - 0.06, 0, y - 0.12, 0, C.wood, TRIM);
      pieces.push({ g: k.build(), stage: "walls", t, drop: DROP });
      t += 0.15;
    }
  });
  return { y, t };
}

/* ───────────── roofs: the ridge runs along z in the frame, y = 0 at the top of the walls ───────────── */

interface RoofSpec {
  span: number;
  length: number;
  pitch: number;
  eave: number;
  gableEnd: number;
  snow?: number;
}
function roofMaths({ span, pitch, eave }: RoofSpec) {
  const [c, s] = [Math.cos(pitch), Math.sin(pitch)];
  const rise = (Math.tan(pitch) * span) / 2;
  const reach = span / 2 / c + eave;
  /** A point `l` down the slope from the ridge and `off` out from the underside. */
  const pt = (l: number, off: number): [number, number] => [l * c + off * s, rise - l * s + off * c];
  return { rise, reach, pt, apex: (off: number): [number, number] => [0, rise + off / c], under: (x: number) => rise - Math.abs(x) * Math.tan(pitch) };
}
const both = (half: [number, number][]) => [...half, ...half.filter(([x]) => x > 0.001).reverse().map(([x, y]): [number, number] => [-x, y])];

/** `drain`: how far below the eaves the ground is, for houses with gutters. */
function roof(k: Kit, o: RoofSpec, drain?: number) {
  const m = roofMaths(o);
  const { pt, apex, reach } = m;
  const deep = o.length + o.gableEnd * 2;
  const thick = o.snow ?? 0.36;
  // boards
  k.add(solid([apex(0.12), pt(reach, 0.12), pt(reach, 0), apex(0), ...[pt(reach, 0), pt(reach, 0.12)].map(([x, y]): [number, number] => [-x, y])], deep - 0.18), C.roof, TRIM);
  // white boards along the slopes at both ends
  for (const s of [-1, 1])
    k.add(solid([apex(0.13), pt(reach + 0.03, 0.13), pt(reach + 0.03, -0.17), apex(-0.17), ...[pt(reach + 0.03, -0.17), pt(reach + 0.03, 0.13)].map(([x, y]): [number, number] => [-x, y])], 0.12), C.white, TRIM, [0, 0, s * (deep / 2 - 0.02)]);
  // one thick blanket of snow over the ridge, rounded at the eaves
  const [a, b, l] = [0.1, 0.1 + thick, reach + 0.1];
  const sh = new THREE.Shape();
  const q = (c1: [number, number], p: [number, number]) => sh.quadraticCurveTo(...c1, ...p);
  const flip = ([x, y]: [number, number]): [number, number] => [-x, y];
  sh.moveTo(...apex(a));
  sh.lineTo(...pt(l - 0.12, a));
  q(pt(l + 0.06, a), pt(l + 0.07, (a + b) / 2));
  q(pt(l + 0.05, b), pt(l - 0.24, b));
  sh.lineTo(...pt(0.55, b));
  q(apex(b), flip(pt(0.55, b)));
  sh.lineTo(...flip(pt(l - 0.24, b)));
  q(flip(pt(l + 0.05, b)), flip(pt(l + 0.07, (a + b) / 2)));
  q(flip(pt(l + 0.06, a)), flip(pt(l - 0.12, a)));
  k.add(snowSolid(sh, deep + 0.16), C.snow, SNOW);
  if (drain !== undefined) {
    // a gutter under each eave, and a pipe bringing the thaw down to the ground at two corners
    const [gx, gy] = pt(reach + 0.02, -0.1);
    for (const s of [-1, 1]) {
      k.tube(0.075, 0.075, deep - 0.3, s * gx, gy, 0, "#5d6b80", TRIM, 6, [Math.PI / 2, 0, 0]);
      const [px, z] = [o.span / 2 + 0.13, s * (o.length / 2 - 0.12)];
      const run = Math.hypot(gx - px, 0.34);
      k.tube(0.045, 0.045, run, (s * (gx + px)) / 2, gy - 0.2, z, "#5d6b80", TRIM, 6, [0, 0, -s * Math.atan2(gx - px, 0.34)]);
      k.tube(0.045, 0.045, gy - 0.37 + drain, s * px, (gy - 0.37 - drain) / 2, z, "#5d6b80", TRIM, 6);
      for (const f of [0.3, 0.7]) k.box(0.13, 0.05, 0.13, s * px, -drain + (gy - 0.37 + drain) * f, z, "#4b5870", TRIM);
    }
  }
  return m;
}

/** The bulbs along the eaves and up both gable ends. */
function roofBulbs(o: RoofSpec, frame: THREE.Matrix4, gap = 0.75) {
  const { pt, reach } = roofMaths(o);
  const out: V3[] = [];
  const deep = o.length / 2 + o.gableEnd;
  const [ex, ey] = pt(reach + 0.1, -0.1);
  const n = Math.round((deep * 2) / gap);
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) out.push(at(frame, [s * ex, ey - (i % 2) * 0.05, -deep + (i / n) * deep * 2]));
  const m = Math.round(reach / gap);
  for (let i = 0; i < m; i++) for (const s of [-1, 1]) for (const z of [-1, 1]) {
    const [x, y] = pt((i + 0.4) * (reach / m), -0.02);
    out.push(at(frame, [s * x, y, z * (deep + 0.13)]));
  }
  return out;
}

function gables(o: RoofSpec, frame: THREE.Matrix4, t: number, pieces: Piece[], mask: Mask = PAINT, light: "round" | "square" | "none" = "square") {
  const { rise } = roofMaths(o);
  for (const s of [1, -1]) {
    const k = new Kit();
    k.frame = frame.clone().multiply(move(0, 0, 0, s > 0 ? 0 : Math.PI)).multiply(new THREE.Matrix4().makeTranslation(0, 0, o.length / 2));
    k.add(solid([[-o.span / 2, 0.01], [o.span / 2, 0.01], [0, rise - 0.03]], T), "#ffffff", mask, [0, 0, -T / 2]);
    if (light === "square") windowAt(k, 0, rise * 0.36, 0.8, Math.min(1.05, rise * 0.36));
    if (light === "round") {
      k.ring(0.5, 0.09, 0, rise * 0.38, 0.03, C.white, TRIM);
      k.tube(0.46, 0.46, 0.1, 0, rise * 0.38, 0.0, C.glass, GLASS, 20, [Math.PI / 2, 0, 0]);
      k.box(0.05, 0.9, 0.05, 0, rise * 0.38, 0.05, C.white, TRIM);
      k.box(0.9, 0.05, 0.04, 0, rise * 0.38, 0.046, C.white, TRIM);
    }
    pieces.push({ g: k.build(), stage: "roof", t: t + (s > 0 ? 0 : 0.14), drop: DROP });
  }
}

function chimney(o: RoofSpec, frame: THREE.Matrix4, x: number, z: number, t: number, pieces: Piece[]): V3 {
  const { rise, under } = roofMaths(o);
  const k = new Kit();
  const [y0, y1] = [under(x) - 0.7, Math.max(rise + 0.75, under(x) + 1.7)];
  k.frame = frame.clone().multiply(move(x, 0, z));
  k.box(0.86, y1 - y0, 0.86, 0, (y0 + y1) / 2, 0, C.brick, FIX, 0.03);
  for (let i = 0; i < 4; i++) k.box(0.3, 0.13, 0.04, i % 2 ? 0.2 : -0.16, y1 - 0.45 - i * 0.24, 0.44, "#b0654f", FIX);
  k.box(1.06, 0.16, 1.06, 0, y1 + 0.05, 0, C.stoneDark, FIX, 0.03);
  k.tube(0.2, 0.24, 0.42, 0, y1 + 0.3, 0, "#b26a4c", FIX, 12);
  k.box(1, 0.17, 1, 0, y1 + 0.19, 0, C.snow, SNOW, 0.08);
  pieces.push({ g: k.build(), stage: "roof", t, drop: DROP });
  return at(k.frame, [0, y1 + 0.55, 0]);
}

/** Rough stone base with a floor inside, front steps and a cleared path. */
function base(w: number, d: number, door: number | null, pieces: Piece[], path = 4.6 - d / 2, origin = new THREE.Matrix4()) {
  const k = new Kit();
  const r = seeded(Math.round(w * 100 + d));
  k.frame = origin;
  k.box(w + 0.36, 0.95, d + 0.36, 0, BASE - 0.475, 0, C.stone, FIX, 0.07);
  k.box(w - T * 2 - 0.05, 0.06, d - T * 2 - 0.05, 0, BASE + 0.02, 0, C.wood, FIX);
  for (const [ww, dd, turn] of [[w, d, 0], [w, d, Math.PI], [d, w, Math.PI / 2], [d, w, -Math.PI / 2]] as const) {
    k.frame = origin.clone().multiply(move(0, 0, 0, turn));
    for (let u = -ww / 2 + 0.3; u < ww / 2 - 0.3; u += 0.72) {
      if (turn === 0 && door !== null && Math.abs(u - door) < 1.2) continue;
      k.box(0.42 + r() * 0.2, 0.2 + r() * 0.08, 0.12, u, 0.1 + r() * 0.16, dd / 2 + 0.17, r() > 0.5 ? C.stoneDark : "#a2a8b0", FIX, 0.05);
    }
  }
  k.frame = origin;
  if (door !== null) {
    k.box(1.9, 0.5, 0.75, door, 0.14, d / 2 + 0.5, "#a2a8b0", FIX, 0.05);
    k.box(1.7, 0.36, 0.5, door, 0.03, d / 2 + 1.02, "#959ca6", FIX, 0.05);
    k.box(1.35, 0.08, path, door, 0.02, d / 2 + 1.27 + path / 2, "#c3ccd8", FIX);
  }
  pieces.push({ g: k.build(), stage: "foundation", t: 0, drop: RISE });
}

/** Wreath, presents by the door, icicles: they go on last and only drop the last little bit. */
function extras(door: number, d: number, h: number, seed: number, pieces: Piece[], n = 0) {
  const k = new Kit();
  const r = seeded(seed);
  wreath(k, door, BASE + h, d / 2 + n + 0.14);
  const s = door > 0 ? -1 : 1;
  const wraps = [C.red, "#1f7f86", C.gold, "#5aa5d6", C.green];
  for (let i = 0; i < 3; i++) present(k, door + s * (1.35 + (i % 2) * 0.62), 0, d / 2 + 0.72 + i * 0.36, 0.4 + r() * 0.22, wraps[Math.floor(r() * 5)], i % 2 ? C.gold : C.white, r());
  pieces.push({ g: k.build(), stage: "dress", t: 0, drop: 0.7 });
}

/* ───────────── painted timber houses ───────────── */

interface House {
  ridge: "x" | "z";
  pitch: number;
  rows: Rows[];
  door: number;
  heights?: number[];
  porch?: boolean;
  balcony?: boolean;
  bay?: number;
  dormers?: number[];
  shop?: boolean;
  eave?: number;
  round?: boolean;
  path?: number;
  chimney?: [number, number];
}
function timber(kind: Kind, o: House): Built {
  const [w, d] = SIZE[kind];
  const pieces: Piece[] = [];
  base(w, d, o.door, pieces, o.path);
  const heights = o.heights ?? [2.8, 2.65];
  // whatever hangs on the front goes on between the floors, so nothing ever drops through it
  const low = walls({ w, d, y0: BASE, heights: heights.slice(0, 1), rows: o.rows.slice(0, 1), t0: 0.6 }, pieces);
  let t = low.t;
  const front = (f: (k: Kit) => void) => {
    const k = new Kit();
    f(k);
    pieces.push({ g: k.build(), stage: "walls", t, drop: DROP });
    t += 0.3;
  };
  const z = d / 2;
  if (o.porch)
    front((k) => {
      const [pw, top] = [w * 0.56, BASE + heights[0] - 0.42];
      for (const s of [-1, 1]) {
        k.box(0.2, top, 0.2, o.door + s * (pw / 2 - 0.2), top / 2, z + 1.55, C.white, TRIM, 0.03);
        k.box(0.34, 0.2, 0.34, o.door + s * (pw / 2 - 0.2), top - 0.12, z + 1.55, C.white, TRIM, 0.03);
      }
      k.box(pw, 0.18, 1.72, o.door, top + 0.08, z + 0.98, C.white, TRIM, 0.03);
      k.box(pw + 0.24, 0.36, 1.83, o.door, top + 0.3, z + 1.05, C.snow, SNOW, 0.16);
      garland(k, o.door - pw / 2 + 0.2, o.door + pw / 2 - 0.2, top - 0.02, z + 1.76, pw > 6 ? 4 : 2);
    });
  if (o.bay !== undefined)
    front((k) => {
      const [u, y] = [o.bay!, BASE + 0.35];
      k.box(2.1, 1.95, 0.85, u, y + 0.97, z + 0.56, "#ffffff", PAINT, 0.05);
      k.frame = move(0, 0, z + 0.985);
      windowAt(k, u, y + 1.1, 1.5, 1.15, { bars: 2 });
      k.frame = new THREE.Matrix4();
      k.box(2.3, 0.14, 1.0, u, y + 2.03, z + 0.62, C.white, TRIM, 0.03);
      k.box(2.36, 0.3, 1.03, u, y + 2.22, z + 0.65, C.snow, SNOW, 0.13);
    });
  if (o.shop)
    front((k) => {
      // striped awning with a scalloped edge
      const [n, aw, y] = [9, w - 0.35, BASE + heights[0] - 0.5];
      for (let i = 0; i < n; i++) {
        const u = -aw / 2 + (aw / n) * (i + 0.5);
        const [c, m] = i % 2 ? ["#ffffff", PAINT] as const : [C.white, TRIM] as const;
        k.box(aw / n - 0.006, 0.07, 1.62, u, y - 0.27, z + 0.84, c, m, 0, [0.38, 0, 0]);
        k.box(aw / n - 0.006, 0.26, 0.05, u, y - 0.68, z + 1.6, c, m, 0.02);
        k.tube(aw / n / 2 - 0.006, aw / n / 2 - 0.006, 0.028, u, y - 0.81, z + 1.6, c, m, 14, [Math.PI / 2, 0, 0]);
      }
      k.box(aw - 0.1, 0.16, 0.9, 0, y - 0.03, z + 0.5, C.snow, SNOW, 0.07, [0.38, 0, 0]);
    });
  if (o.balcony)
    front((k) => {
      const y = BASE + heights[0];
      k.box(w * 0.62, 0.16, 1.3, 0, y - 0.1, z + 0.72, C.white, TRIM, 0.03);
      k.box(w * 0.62, 0.09, 0.09, 0, y + 0.86, z + 1.28, C.white, TRIM, 0.02);
      for (let i = 0; i <= 8; i++) k.box(0.07, 0.84, 0.07, -w * 0.3 + (i / 8) * w * 0.6, y + 0.4, z + 1.28, C.white, TRIM);
      for (const s of [-1, 1]) k.box(0.07, 0.07, 1.1, s * w * 0.3, y + 0.8, z + 0.72, C.white, TRIM);
      k.box(w * 0.62, 0.12, 0.17, 0, y + 0.95, z + 1.28, C.snow, SNOW, 0.05);
      garland(k, -w * 0.3, w * 0.3, y + 0.78, z + 1.4, 3);
    });
  let y = low.y;
  if (heights.length > 1) {
    const floor = new Kit();
    floor.box(w - T * 2 - 0.06, 0.16, d - T * 2 - 0.06, 0, y - 0.12, 0, C.wood, TRIM);
    pieces.push({ g: floor.build(), stage: "walls", t, drop: DROP });
    ({ y, t } = walls({ w, d, y0: y, heights: heights.slice(1), rows: o.rows.slice(1), t0: t + 0.15 }, pieces));
  }
  const long = o.ridge === "x";
  const spec: RoofSpec = { span: long ? d : w, length: long ? w : d, pitch: o.pitch, eave: o.eave ?? 0.5, gableEnd: o.eave !== undefined ? 0.2 : 0.42 };
  const frame = move(0, y, 0, long ? Math.PI / 2 : 0);
  gables(spec, frame, t, pieces, PAINT, o.round ? "round" : "square");
  t += 0.42;
  const top = new Kit();
  top.frame = frame;
  const { under } = roof(top, spec, o.shop ? undefined : y - 0.1);
  pieces.push({ g: top.build(), stage: "roof", t, drop: DROP });
  t += 0.4;
  for (const u of o.dormers ?? []) {
    const k = new Kit();
    const mini: RoofSpec = { span: 1.7, length: 2.3, pitch: 0.75, eave: 0.2, gableEnd: 0.14, snow: 0.24 };
    const zf = z - 0.75;
    const yb = y + under(zf) - 0.25;
    k.box(1.7, 1.7, 2.3, u, yb + 0.85, zf - 1.15, "#ffffff", PAINT, 0.04);
    k.frame = move(u, yb + 1.68, zf - 1.15);
    k.add(solid([[-0.85, 0], [0.85, 0], [0, roofMaths(mini).rise - 0.03]], 2.28), "#ffffff", PAINT);
    roof(k, mini);
    k.frame = move(u, yb, zf);
    windowAt(k, 0, 1.0, 0.85, 0.95);
    pieces.push({ g: k.build(), stage: "roof", t, drop: DROP });
    t += 0.16;
  }
  const [cx, cz] = o.chimney ?? [spec.span * 0.24, -spec.length * 0.24];
  const smoke = chimney(spec, frame, cx, cz, t, pieces);
  const paint = t + 0.55;
  extras(o.door, d, o.porch ? 1.5 : 1.52, w * 77 + d, pieces);
  return { pieces, bulbs: roofBulbs(spec, frame), smoke, paint };
}

/* ───────────── log cabins ───────────── */

function cabin(kind: Kind, ridge: "x" | "z"): Built {
  const [w, d] = SIZE[kind];
  const pieces: Piece[] = [];
  base(w, d, -1.4, pieces);
  const r = 0.2;
  const step = 0.375;
  const courses = 13;
  // log by log: front and back, then the two sides resting between them
  let t = 0.6;
  const log = (len: number) => {
    const g = new THREE.CylinderGeometry(r, r, len, 10, 1, true).rotateZ(Math.PI / 2);
    return { g, end: (s: number) => new THREE.CircleGeometry(r, 10).rotateY((s * Math.PI) / 2).translate((s * len) / 2, 0, 0) };
  };
  for (let i = 0; i < courses; i++)
    for (const [turn, len, D, lift] of [[0, w + 0.7, d / 2 - r, 0], [Math.PI, w + 0.7, d / 2 - r, 0], [Math.PI / 2, d + 0.7, w / 2 - r, step / 2], [-Math.PI / 2, d + 0.7, w / 2 - r, step / 2]] as const) {
      const k = new Kit();
      k.frame = move(0, BASE + r + i * step + lift, 0, turn).multiply(new THREE.Matrix4().makeTranslation(0, 0, D));
      const { g, end } = log(len);
      k.add(end(1), "#e2bd8b", FIX).add(end(-1), "#e2bd8b", FIX).add(g, i % 2 ? "#f2f2f2" : "#ffffff", LOG);
      pieces.push({ g: k.build(), stage: "walls", t, drop: DROP });
      t += 0.045;
    }
  const y = BASE + r + courses * step - 0.05;
  // windows and doors slip down the outside of the finished walls
  const fit = (turn: number, D: number, list: [number, number, "w" | "d"][]) => {
    const k = new Kit();
    k.frame = move(0, 0, 0, turn).multiply(new THREE.Matrix4().makeTranslation(0, 0, D));
    for (const [u, v, what] of list) {
      if (what === "w") {
        k.box(1.55, 1.75, 0.2, u, v, -0.06, "#c9a06c", TRIM, 0.03);
        windowAt(k, u, v, 1.05, 1.2, { shutters: false, n: 0.05 });
      } else {
        k.box(1.6, 2.45, 0.2, u, BASE + 1.16, -0.06, "#c9a06c", TRIM, 0.03);
        const keep = k.frame;
        k.frame = keep.clone().multiply(new THREE.Matrix4().makeTranslation(0, BASE, 0));
        doorAt(k, u, 1.05, 2.0, 0.05);
        k.frame = keep;
      }
    }
    pieces.push({ g: k.build(), stage: "joinery", t, drop: DROP });
    t += 0.13;
  };
  const [lo, hi] = [BASE + 1.4, BASE + 3.75];
  fit(0, d / 2, [[-1.4, 0, "d"], [1.6, lo, "w"], [-1.8, hi, "w"], [1.8, hi, "w"]]);
  fit(Math.PI / 2, w / 2, [[-1.5, lo, "w"], [1.5, hi, "w"]]);
  fit(-Math.PI / 2, w / 2, [[1.5, lo, "w"], [-1.5, hi, "w"]]);
  fit(Math.PI, d / 2, [[0, lo, "w"], [-1.8, hi, "w"], [1.8, hi, "w"]]);
  const long = ridge === "x";
  const spec: RoofSpec = { span: long ? d : w, length: long ? w : d, pitch: 0.74, eave: 0.62, gableEnd: 0.5, snow: 0.44 };
  const frame = move(0, y, 0, long ? Math.PI / 2 : 0);
  gables(spec, frame, t, pieces, PAINT, "square");
  t += 0.42;
  const k = new Kit();
  k.frame = frame;
  roof(k, spec);
  pieces.push({ g: k.build(), stage: "roof", t, drop: DROP });
  t += 0.4;
  const smoke = chimney(spec, frame, -spec.span * 0.22, spec.length * 0.2, t, pieces);
  const paint = t + 0.55;
  extras(-1.4, d, 1.5, w * 31, pieces, 0.06);
  return { pieces, bulbs: roofBulbs(spec, frame), smoke, paint };
}

/* ───────────── the special ones ───────────── */

function chapel(): Built {
  const pieces: Piece[] = [];
  const nave = move(0, 0, -1.8);
  const [w, d] = [7, 8.4];
  base(w, d, null, pieces, 0, nave);
  const k0 = new Kit();
  const tz = 4.2;
  k0.box(3.9, 1, 3.9, 0, BASE - 0.485, tz + 0.02, C.stoneDark, FIX, 0.07);
  k0.box(2, 0.4, 0.7, 0, 0.1, tz + 2.2, "#a2a8b0", FIX, 0.05);
  pieces.push({ g: k0.build(), stage: "foundation", t: 0.25, drop: RISE });
  let { y, t } = walls({ w, d, y0: BASE, heights: [4.1], rows: [{ front: "..", back: "a.a", side: "aaa" }], origin: nave, t0: 0.6 }, pieces);
  const spec: RoofSpec = { span: w, length: d, pitch: 0.88, eave: 0.42, gableEnd: 0.05, snow: 0.36 };
  const frame = nave.clone().multiply(move(0, y, 0));
  gables(spec, frame, t, pieces, PAINT, "none");
  t += 0.42;
  const k = new Kit();
  k.frame = frame;
  roof(k, spec);
  pieces.push({ g: k.build(), stage: "roof", t, drop: DROP });
  t += 0.4;
  // the tower goes up in front, block on block
  const s = 3.4;
  const front = tz + s / 2;
  y = BASE;
  for (let i = 0; i < 4; i++) {
    const h = i === 3 ? 2.3 : 2.75;
    const b = new Kit();
    b.box(s, h - 0.03, s, 0, y + h / 2, tz, "#ffffff", PAINT, 0.05);
    for (const a of [-1, 1]) for (const c of [-1, 1]) b.box(0.3, h - 0.06, 0.3, a * (s / 2 - 0.08), y + h / 2, tz + c * (s / 2 - 0.08), C.white, TRIM, 0.04);
    b.box(s - 0.6, 0.17, s + 0.12, 0, y + h - 0.14, tz, C.white, TRIM, 0.02);
    b.box(s + 0.12, 0.17, s - 0.6, 0, y + h - 0.13, tz, C.white, TRIM, 0.02);
    for (const turn of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
      if (turn === Math.PI && i < 3) continue;
      b.frame = move(0, y, tz, turn).multiply(new THREE.Matrix4().makeTranslation(0, 0, s / 2));
      if (i === 0 && turn === 0) {
        doorAt(b, 0, 1.5, 2.1, 0, true);
      } else if (i === 3) windowAt(b, 0, 1.1, 1.25, 1.5, { arched: true });
      else if (i > 0) windowAt(b, 0, 1.35, 0.8, 1.6, { arched: true });
    }
    pieces.push({ g: b.build(), stage: "walls", t, drop: DROP });
    t += 0.24;
    y += h;
  }
  const spire = new Kit();
  spire.box(s + 0.7, 0.18, s + 0.7, 0, y + 0.07, tz, C.white, TRIM, 0.04);
  spire.tube(0.06, 2.45, 5.2, 0, y + 2.75, tz, "#5d6b80", TRIM, 8, [0, Math.PI / 8, 0]);
  spire.tube(0.34, 2.05, 3.7, 0, y + 2.22, tz, C.snow, SNOW, 16);
  spire.box(s + 0.62, 0.2, s + 0.62, 0, y + 0.22, tz, C.snow, SNOW, 0.09);
  spire.tube(0.05, 0.05, 1, 0, y + 5.6, tz, C.gold, FIX, 8);
  spire.box(0.62, 0.1, 0.1, 0, y + 5.75, tz, C.gold, FIX, 0.02);
  pieces.push({ g: spire.build(), stage: "roof", t, drop: DROP });
  const paint = t + 0.6;
  const e = new Kit();
  wreath(e, 0, BASE + 3.1, front + 0.22, 0.42);
  pieces.push({ g: e.build(), stage: "dress", t: 0, drop: 0.7 });
  return { pieces, bulbs: roofBulbs(spec, frame), paint };
}

function workshop(): Built {
  const b = timber("workshop", { ridge: "x", pitch: 0.72, door: 0, rows: [{ front: "wwDww", back: "wwww", side: "ww" }, { front: "wwwww", back: "wwww", side: "ww" }], dormers: [-4, 4], path: 3.2, chimney: [2.4, -4.6] });
  // two giant candy canes and a sack of presents
  const k = new Kit();
  const z = SIZE.workshop[1] / 2 + 1.9;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) k.tube(0.17, 0.17, 0.345, s * 2.4, 0.17 + i * 0.35, z, i % 2 ? C.red : C.snow, FIX, 12);
    for (let i = 0; i < 7; i++) {
      const [a, c] = [(i / 7) * Math.PI, ((i + 1) / 7) * Math.PI];
      const g = new THREE.TorusGeometry(0.5, 0.17, 10, 4, c - a - 0.01).rotateZ(a);
      k.add(g, i % 2 ? C.red : C.snow, FIX, [s * 2.4 - s * 0.5, 2.8, z]);
    }
  }
  k.ball(0.75, 4.2, 0.6, z - 0.3, "#8f5d3a", FIX, [1, 1.05, 0.9], 16);
  k.ring(0.42, 0.09, 4.2, 1.32, z - 0.3, C.gold, FIX, [Math.PI / 2, 0, 0]);
  present(k, 4.1, 1.3, z - 0.3, 0.5, C.red, C.gold, 0.4);
  present(k, 5.3, 0, z, 0.7, "#1f7f86", C.white, 0.3);
  present(k, 3.2, 0, z + 0.4, 0.55, C.gold, C.red, 0.7);
  b.pieces.push({ g: k.build(), stage: "dress", t: 0, drop: 0.7 });
  return b;
}

function station(): Built {
  const b = timber("station", { ridge: "x", pitch: 0.62, door: 0, heights: [2.9], rows: [{ front: "wDw", back: "w.w", side: "w" }], eave: 0.5, path: 1.2, chimney: [-1, -3.4] });
  // the platform runs along the track in front, and was there first
  const { x0, x1, y } = PLATFORM;
  const [w, z0, z1] = [x1 - x0, 4.8, 9.4];
  const p = new Kit();
  p.box(w, y + 0.3, z1 - z0, 0, y / 2 - 0.15, (z0 + z1) / 2, "#aab3c0", FIX, 0.03);
  p.box(w - 0.1, 0.02, 0.3, 0, y + 0.006, z1 - 0.32, "#f4f7fc", FIX);
  p.box(2.4, 0.22, 0.5, 0, 0.08, z0 - 0.26, "#959ca6", FIX, 0.03);
  for (const s of [-1, 1]) p.box(3.4, 0.09, 1.5, s * 8.6, y + 0.02, z0 + 0.95, C.snow, SNOW, 0.04);
  b.pieces.push({ g: p.build(), stage: "foundation", t: 0, drop: RISE });
  // a canopy on six posts, with room beneath it to wait in the dry
  const [cz, top] = [7.1, 3.3];
  const posts = new Kit();
  for (const x of [-5.4, 0, 5.4])
    for (const z of [cz - 1.4, cz + 1.4]) {
      posts.tube(0.075, 0.09, top - y, x, (top + y) / 2, z, "#ffffff", PAINT, 8).tube(0.15, 0.17, 0.22, x, y + 0.11, z, C.dark, FIX, 8);
      for (const s of [-1, 1]) posts.box(0.06, 0.62, 0.06, x + s * 0.24, top - 0.28, z, C.white, TRIM, 0, [0, 0, -s * 0.8]);
    }
  b.pieces.push({ g: posts.build(), stage: "walls", t: b.paint - 0.6, drop: DROP });
  const roofing = new Kit();
  roofing.box(12.4, 0.14, 3.9, 0, top + 0.06, cz, C.white, TRIM, 0.02).box(12.7, 0.34, 4.1, 0, top + 0.3, cz, C.snow, SNOW, 0.15);
  // a toothed valance all along both edges
  for (const z of [cz - 1.96, cz + 1.96]) for (let i = 0; i < 31; i++) roofing.add(solid([[-0.17, 0], [0.17, 0], [0.17, -0.16], [0, -0.32], [-0.17, -0.16]], 0.04), i % 2 ? "#ffffff" : C.white, i % 2 ? PAINT : TRIM, [-6 + i * 0.4, top, z]);
  for (const x of [-2.7, 2.7]) roofing.box(0.22, 0.32, 0.22, x, top - 0.36, cz, "#ffe2ae", GLASS).box(0.03, 0.22, 0.03, x, top - 0.1, cz, C.dark, FIX).box(0.28, 0.05, 0.28, x, top - 0.18, cz, C.dark, FIX);
  b.pieces.push({ g: roofing.build(), stage: "roof", t: b.paint - 0.25, drop: DROP });
  // luggage and a bench
  const bits = new Kit();
  bits.box(1.7, 0.09, 0.5, -2.7, y + 0.46, cz - 0.6, C.red, FIX, 0.02).box(1.7, 0.42, 0.07, -2.7, y + 0.82, cz - 0.86, C.red, FIX, 0.02);
  for (const s of [-1, 1]) bits.box(0.09, 0.44, 0.46, -2.7 + s * 0.7, y + 0.215, cz - 0.6, C.dark, FIX);
  bits.box(0.8, 0.5, 0.34, 2.5, y + 0.25, cz - 0.7, "#8f5d3a", FIX, 0.04).box(0.62, 0.36, 0.3, 2.55, y + 0.68, cz - 0.7, "#1f7f86", FIX, 0.04).box(0.5, 0.62, 0.3, 3.35, y + 0.31, cz - 0.62, C.red, FIX, 0.04);
  present(bits, 1.75, y, cz - 0.6, 0.42, C.gold, C.red, 0.4);
  b.pieces.push({ g: bits.build(), stage: "dress", t: 0, drop: 0.7 });
  for (let i = 0; i <= 20; i++) for (const s of [-1, 1]) b.bulbs.push([-6.1 + i * 0.61, top - 0.02, cz + s * 2.02]);
  return b;
}

function stall(): Built {
  const [w, d] = SIZE.stall;
  const pieces: Piece[] = [];
  const a = new Kit();
  a.box(w, 0.22, d, 0, -0.02, 0, C.wood, TRIM, 0.03);
  a.box(w - 0.1, 0.95, 0.14, 0, 0.58, d / 2 - 0.3, "#ffffff", PAINT, 0.03);
  a.box(w + 0.1, 0.1, 0.7, 0, 1.1, d / 2 - 0.35, C.wood, TRIM, 0.02);
  a.box(w - 0.1, 2.2, 0.12, 0, 1.2, -d / 2 + 0.12, "#c9a06c", TRIM, 0.03);
  pieces.push({ g: a.build(), stage: "walls", t: 0, drop: DROP });
  const p = new Kit();
  for (const sx of [-1, 1]) p.box(0.14, 2.35, 0.14, sx * (w / 2 - 0.12), 1.28, d / 2 - 0.12, C.white, TRIM, 0.02);
  // what is for sale
  const goods = [C.red, C.gold, C.green, "#5aa5d6", "#d8702e"];
  for (let i = 0; i < 9; i++) p.ball(0.12, -1.3 + i * 0.32, 1.26, d / 2 - 0.28 - (i % 2) * 0.22, goods[i % 5], FIX, [1, 1, 1], 8);
  for (const u of [-0.9, 0, 0.9]) p.box(0.5, 0.34, 0.1, u, 1.75, -d / 2 + 0.24, C.gold, GLASS, 0.04);
  pieces.push({ g: p.build(), stage: "joinery", t: 0.25, drop: DROP });
  const k = new Kit();
  const n = 8;
  for (let i = 0; i < n; i++) {
    const [c, m] = i % 2 ? ["#ffffff", PAINT] as const : [C.white, TRIM] as const;
    const u = -(w + 0.5) / 2 + ((w + 0.5) / n) * (i + 0.5);
    for (const s of [-1, 1]) k.box((w + 0.5) / n - 0.006, 0.08, 1.78, u, 2.86, s * 0.8, c, m, 0, [s * 0.45, 0, 0]);
    k.box((w + 0.5) / n - 0.006, 0.28, 0.05, u, 2.36, 1.64, c, m, 0.02);
  }
  for (const s of [-1, 1]) k.box(w + 0.42, 0.24, 1.3, 0, 3.08, s * 0.6, C.snow, SNOW, 0.11, [s * 0.45, 0, 0]);
  pieces.push({ g: k.build(), stage: "roof", t: 0.5, drop: DROP });
  const bulbs: V3[] = [];
  for (let i = 0; i < 9; i++) bulbs.push([-w / 2 - 0.2 + (i / 8) * (w + 0.4), 2.18, 1.7]);
  return { pieces, bulbs, paint: 1.1 };
}

/** Every kind of building, taken apart. Same kind, same pieces: that is what makes 80 buildings cheap to draw. */
export const makeBuildings = (): Record<Kind, Built> => ({
  eaves: timber("eaves", { ridge: "x", pitch: 0.76, door: 0, rows: [{ front: "wdw", back: "w.w", side: "ww" }, { front: "fwf", back: "ww", side: "ww" }], dormers: [0] }),
  gable: timber("gable", { ridge: "z", pitch: 0.82, door: -1.8, balcony: true, rows: [{ front: "df", back: "ww", side: "w.w" }, { front: "ww", back: "ww", side: "ww" }] }),
  tall: timber("tall", { ridge: "z", pitch: 0.95, door: 1.6, bay: -1.45, round: true, rows: [{ front: ".d", back: "ww", side: "ww" }, { front: "nn", back: "ww", side: "ww" }] }),
  porch: timber("porch", { ridge: "x", pitch: 0.7, door: 0, porch: true, rows: [{ front: "fdf", back: "w.w", side: "ww" }, { front: "wnw", back: "ww", side: "ww" }] }),
  cabin: cabin("cabin", "x"),
  lodge: cabin("lodge", "z"),
  shopA: timber("shopA", { ridge: "z", pitch: 0.86, door: 2.1, shop: true, eave: 0.1, heights: [3.4, 2.65], rows: [{ front: "s", back: "ww", side: "..." }, { front: "ww", back: "ww", side: "w.w" }], path: 0.7 }),
  shopB: timber("shopB", { ridge: "x", pitch: 0.8, door: 2.1, shop: true, eave: 0.1, heights: [3.4, 2.65], rows: [{ front: "s", back: "ww", side: "..." }, { front: "nnn", back: "ww", side: "ww" }], dormers: [0], path: 0.7 }),
  chapel: chapel(),
  inn: timber("inn", { ridge: "x", pitch: 0.74, door: 0, porch: true, rows: [{ front: "wwDww", back: "wwww", side: "ww" }, { front: "fwwwf", back: "wwww", side: "ww" }], dormers: [-4.4, 0, 4.4], path: 3 }),
  workshop: workshop(),
  station: station(),
  stall: stall(),
});

