import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * How a surface behaves, per vertex: [takes the house's paint, bare wood until painted, glows at night].
 * Bare wood 1 also gets clapboard lines once painted; 0.9 stays plain.
 */
export type Mask = readonly [number, number, number];
export const FIX: Mask = [0, 0, 0]; // stone, snow, brick
export const TRIM: Mask = [0, 1, 0]; // wood painted in its own colour
export const PAINT: Mask = [1, 1, 0]; // wood painted in the house's colour
export const LOG: Mask = [1, 0.9, 0];
/** Santa and his reindeer carry their own warm glow. */
export const GLOW: Mask = [0, 3.4, 0.008];
export const COAT: Mask = [1, 0, 0]; // the instance's colour from the start
export const GLASS: Mask = [0, 0, 1];
/** Snow on a building: settles once the paint is on. */
export const SNOW: Mask = [-1, 0, 0];
/** Garlands, bows and flower boxes: hung when the village is dressed. */
export const DRESS: Mask = [-2, 0, 0];

export const C = {
  snow: "#f7faff",
  white: "#f6f4ee",
  stone: "#8d939c",
  stoneDark: "#747b86",
  brick: "#9a5140",
  roof: "#54392c",
  glass: "#4a5f78",
  wood: "#8a6242",
  dark: "#2b2a30",
  gold: "#e8b84a",
  red: "#a3262f",
  green: "#2f6b42",
} as const;

export type V3 = [number, number, number];
const color = new THREE.Color();
const id = new THREE.Matrix4();

/** A box with softly rounded edges in 44 triangles: every corner has a point on each of its three faces, shaded as that face. */
export function softBox(w: number, h: number, d: number, r: number) {
  const half = [w / 2, h / 2, d / 2];
  const pos: number[] = [];
  const nor: number[] = [];
  const v = (s: number[], axis: number) => s.map((q, i) => q * (half[i] - (i === axis ? 0 : r)));
  const tri = (...pts: [number[], number][]) => {
    const p = pts.map(([s, a]) => v(s, a));
    const [a, b] = [1, 2].map((k) => p[k].map((x, i) => x - p[0][i]));
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const out = c[0] * (p[0][0] + p[1][0] + p[2][0]) + c[1] * (p[0][1] + p[1][1] + p[2][1]) + c[2] * (p[0][2] + p[1][2] + p[2][2]) > 0;
    for (const i of out ? [0, 1, 2] : [0, 2, 1]) {
      pos.push(...p[i]);
      nor.push(...[0, 1, 2].map((k) => (k === pts[i][1] ? pts[i][0][k] : 0)));
    }
  };
  const quad = (a: [number[], number], b: [number[], number], c: [number[], number], e: [number[], number]) => (tri(a, b, c), tri(a, c, e));
  for (let axis = 0; axis < 3; axis++) {
    const [u, w2] = [(axis + 1) % 3, (axis + 2) % 3];
    const at = (a: number, b: number, c: number) => {
      const s = [0, 0, 0];
      s[axis] = a;
      s[u] = b;
      s[w2] = c;
      return s;
    };
    for (const a of [-1, 1]) {
      quad([at(a, -1, -1), axis], [at(a, 1, -1), axis], [at(a, 1, 1), axis], [at(a, -1, 1), axis]);
      // the edge between this face and the next one round
      for (const b of [-1, 1]) quad([at(a, b, -1), axis], [at(a, b, 1), axis], [at(a, b, 1), u], [at(a, b, -1), u]);
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri([[x, y, z], 0], [[x, y, z], 1], [[x, y, z], 2]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** Collects shapes into one geometry with a colour and a mask per vertex. */
export class Kit {
  /** On phones: sharp little boxes and rounder-by-half balls, for about half the triangles. Set before anything is built. */
  static light = false;
  private list: THREE.BufferGeometry[] = [];
  /** Applied to everything added while it is set, e.g. the face of a wall. */
  frame = id;

  add(g: THREE.BufferGeometry, c: string, mask: Mask, at?: V3, turn?: V3) {
    const n = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(n.attributes)) if (k !== "position" && k !== "normal") n.deleteAttribute(k);
    if (turn) n.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)));
    if (at) n.translate(...at);
    n.applyMatrix4(this.frame);
    const count = n.attributes.position.count;
    color.set(c);
    const [cs, ms] = [new Float32Array(count * 3), new Float32Array(count * 3)];
    for (let i = 0; i < count; i++) {
      cs.set([color.r, color.g, color.b], i * 3);
      ms.set(mask, i * 3);
    }
    n.setAttribute("color", new THREE.BufferAttribute(cs, 3));
    n.setAttribute("mask", new THREE.BufferAttribute(ms, 3));
    this.list.push(n);
    return this;
  }
  /** A box by its centre. r rounds its edges; 0 keeps it sharp (for the tiny things). */
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: string, mask: Mask, r = 0, turn?: V3) {
    const g = r && !Kit.light ? softBox(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    return this.add(g, c, mask, [x, y, z], turn);
  }
  tube(r0: number, r1: number, h: number, x: number, y: number, z: number, c: string, mask: Mask, sides = 12, turn?: V3) {
    return this.add(new THREE.CylinderGeometry(r0, r1, h, sides), c, mask, [x, y, z], turn);
  }
  ball(r: number, x: number, y: number, z: number, c: string, mask: Mask, scale: V3 = [1, 1, 1], detail = 12) {
    if (Kit.light) detail = Math.max(5, Math.round(detail * 0.7));
    return this.add(new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7)).scale(...scale), c, mask, [x, y, z]);
  }
  ring(r: number, tube: number, x: number, y: number, z: number, c: string, mask: Mask, turn?: V3) {
    return this.add(new THREE.TorusGeometry(r, tube, Kit.light ? 5 : 8, Kit.light ? 14 : 20), c, mask, [x, y, z], turn);
  }
  build() {
    const g = mergeGeometries(this.list);
    this.list.forEach((x) => x.dispose());
    this.list = [];
    return g;
  }
}

export const move = (x: number, y: number, z: number, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);

/** A flat outline pushed out into a solid, centred on z. */
export function solid(points: [number, number][], depth: number, bevel = 0) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1 });
  return g.translate(0, 0, -(depth - bevel * 2) / 2);
}

/** Smooth, pillowy snow from an outline. `lumps` pushes the top about a little. */
export function snowSolid(s: THREE.Shape, depth: number, lumps = 0.05, bevel = 0.14) {
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, steps: Math.max(1, Math.round(depth / 1.2)), curveSegments: 4, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2 });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  g.deleteAttribute("uv").deleteAttribute("normal");
  const m = mergeVertices(g, 0.001);
  const p = m.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const inner = Math.min(1, Math.max(0, (depth / 2 - bevel - 0.01 - Math.abs(z)) * 1.5)); // the ends stay flat
    p.setXYZ(i, x, y + Math.sin(x * 1.9 + z * 1.3) * Math.cos(z * 1.7 - x * 0.6) * lumps * inner, z);
  }
  m.computeVertexNormals();
  return m;
}
