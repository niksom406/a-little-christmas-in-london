import * as THREE from "three";

/** Cloth, skin and hair for a skeleton: every shape is a skin stretched over rings, and every point knows which bones carry it. */

export const BONES = [
  "root", "pelvis", "spine", "chest", "neck", "head", "lid",
  "armL", "foreL", "handL", "armR", "foreR", "handR",
  "thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR",
  "coatFL", "coatFR", "coatBL", "coatBR", "scarf", "scarfEnd", "hairB", "hairEnd", "hairL", "hairR", "bag",
] as const;
export type Bone = (typeof BONES)[number];
export type Weights = Partial<Record<Bone, number>>;
export type V3 = [number, number, number];

/** What a surface is made of (see avatar-material.ts). Skin goes from 1 to 1.9 with the shadow of a beard. */
export const K = { plain: 0, skin: 1, hair: 2, wool: 3, teddy: 4, knit: 5, festive: 6, leather: 7, metal: 8, eye: 9, twill: 10 } as const;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (v: number, a = 0, b = 1) => ((t) => t * t * (3 - 2 * t))(clamp((v - a) / (b - a)));
/** From one bone to the next. */
export const blend = (a: Weights, b: Weights, t: number): Weights => {
  const out: Weights = {};
  for (const [w, k] of [[a, 1 - t], [b, t]] as const) for (const n of Object.keys(w) as Bone[]) if (w[n]! * k > 0.001) out[n] = (out[n] ?? 0) + w[n]! * k;
  return out;
};

export interface Ring {
  at: V3;
  /** Half its width and half its depth; `sq` 2 is an ellipse, more is squarer. */
  x: number;
  z: number;
  sq?: number;
  w: Weights;
  c?: string;
  /** For a ribbon that lies on something: which way is off its surface. */
  n?: V3;
}
interface Style {
  c: string;
  kind: number;
  /** Points round, and how many rings between two given ones. */
  round: number;
  fine?: number;
  /** Rings lie flat; otherwise they stand across the way from ring to ring, with `side` along their width. */
  along?: boolean;
  side?: V3;
  /** From which angle to which, for something open such as a coat. 0 is the front, and it goes round by the left. */
  open?: [number, number];
  /** Pushes a point outwards, in metres. */
  bump?: (p: THREE.Vector3, a: number, t: number) => number;
  /** Bones that depend on where round the ring a point is. */
  weigh?: (p: THREE.Vector3, w: Weights, a: number) => Weights;
  tint?: (p: THREE.Vector3, a: number, t: number) => string | THREE.Color | null;
  /** Metres per unit of the pattern. */
  uv?: number;
  /** Rounds the ends off. */
  closed?: boolean;
}

const C = new THREE.Color();
export class Skin {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private uv: number[] = [];
  private kind: number[] = [];
  private bone: number[] = [];
  private weight: number[] = [];
  private index: number[] = [];

  /** A grid of points, u round and v along. `wrap` joins the last column to the first. */
  sheet(cols: number, rows: number, wrap: boolean, f: (u: number, v: number) => { p: THREE.Vector3; w: Weights; c: string | THREE.Color; kind: number; uv?: [number, number] }) {
    const base = this.pos.length / 3;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const q = f(i / (cols - 1), j / (rows - 1));
      pts.push(q.p);
      this.pos.push(q.p.x, q.p.y, q.p.z);
      C.set(q.c);
      this.col.push(C.r, C.g, C.b);
      this.uv.push(...(q.uv ?? [0, 0]));
      this.kind.push(q.kind);
      const top = (Object.entries(q.w) as [Bone, number][]).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = top.reduce((s, [, k]) => s + k, 0) || 1;
      for (let n = 0; n < 4; n++) this.bone.push(top[n] ? BONES.indexOf(top[n][0]) : 0), this.weight.push(top[n] ? top[n][1] / sum : 0);
    }
    const n = pts.map(() => new THREE.Vector3());
    const [A, B] = [new THREE.Vector3(), new THREE.Vector3()];
    const tri = (a: number, b: number, c: number) => {
      A.subVectors(pts[b], pts[a]).cross(B.subVectors(pts[c], pts[a]));
      if (A.lengthSq() < 1e-16) return;
      for (const i of [a, b, c]) n[i].add(A);
      this.index.push(base + a, base + b, base + c);
    };
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const [a, b] = [j * cols + i, (j + 1) * cols + i];
      tri(a, b, a + 1);
      tri(a + 1, b, b + 1);
    }
    if (wrap) for (let j = 0; j < rows; j++) {
      const [a, b] = [j * cols, j * cols + cols - 1];
      n[a].add(n[b]);
      n[b].copy(n[a]);
    }
    // the point where a shape closes: one direction for all of them, and never none (that would turn the picture black)
    for (const j of [0, rows - 1]) if (pts[j * cols].distanceTo(pts[j * cols + (cols >> 1)]) < 1e-4) {
      const s = new THREE.Vector3();
      for (let i = 0; i < cols; i++) s.add(n[j * cols + i]);
      for (let i = 0; i < cols; i++) n[j * cols + i].copy(s);
    }
    for (const q of n) q.lengthSq() < 1e-18 ? q.set(0, 1, 0) : q.normalize(), this.nor.push(q.x, q.y, q.z);
    return this;
  }

  /** A skin over a row of rings, from the top down (or along a way). */
  loft(given: Ring[], s: Style) {
    const fine = s.fine ?? 3;
    const rings = weave(given, fine);
    const wrap = !s.open;
    const [a0, a1] = s.open ?? [0, Math.PI * 2];
    // where each ring's width and depth point
    const frames = rings.map((r, i) => {
      if (!s.along) return { x: new THREE.Vector3(1, 0, 0), z: new THREE.Vector3(0, 0, 1) };
      const d = new THREE.Vector3(...rings[Math.min(rings.length - 1, i + 1)].at).sub(new THREE.Vector3(...rings[Math.max(0, i - 1)].at)).normalize();
      const z = r.n ? new THREE.Vector3(...r.n).addScaledVector(d, -d.dot(new THREE.Vector3(...r.n))).normalize() : new THREE.Vector3().crossVectors(new THREE.Vector3(...(s.side ?? [1, 0, 0])), d).normalize();
      return { x: new THREE.Vector3().crossVectors(d, z).normalize(), z };
    });
    let way = 0;
    const ways = rings.map((r, i) => (i ? (way += Math.hypot(...r.at.map((q, k) => q - rings[i - 1].at[k]))) : 0));
    const ends = s.closed ? 2 : 0;
    const rows = rings.length + ends * 2;
    return this.sheet(s.round + 1, rows, wrap, (u, v) => {
      const row = Math.round(v * (rows - 1));
      const i = clamp(row - ends, 0, rings.length - 1);
      // how far a rounded end is drawn in, and pushed out
      const over = row < ends ? ends - row : row > rows - 1 - ends ? row - (rows - 1 - ends) : 0;
      const small = over === 0 ? 1 : over === 1 ? 0.72 : 0;
      const [r, f] = [rings[i], frames[i]];
      const a = lerp(a0, a1, u);
      const e = 2 / (r.sq ?? 2);
      const [sx, cz] = [Math.sin(a), Math.cos(a)];
      const x = Math.sign(sx) * Math.abs(sx) ** e;
      const z = Math.sign(cz) * Math.abs(cz) ** e;
      const p = new THREE.Vector3(...r.at).addScaledVector(f.x, x * r.x * small).addScaledVector(f.z, z * r.z * small);
      if (over) {
        const d = new THREE.Vector3().crossVectors(f.x, f.z).multiplyScalar(row < ends ? 1 : -1);
        if (!s.along) d.set(0, row < ends ? 1 : -1, 0);
        else d.copy(new THREE.Vector3().crossVectors(f.z, f.x)).multiplyScalar(row < ends ? 1 : -1);
        p.addScaledVector(d, Math.min(r.x, r.z) * (over === 1 ? 0.6 : 0.85));
      }
      const t = i / (rings.length - 1);
      if (s.bump && small === 1) p.add(new THREE.Vector3().addScaledVector(f.x, sx).addScaledVector(f.z, cz).normalize().multiplyScalar(s.bump(p, a, t)));
      return { p, w: s.weigh?.(p, r.w, a) ?? r.w, c: s.tint?.(p, a, t) ?? r.c ?? s.c, kind: s.kind, uv: [(u * (a1 - a0) * (r.x + r.z)) / 2 / (s.uv ?? 1), ways[i] / (s.uv ?? 1)] };
    });
  }

  ball(r: V3, at: V3, w: Weights, c: string, kind: number, detail = 10) {
    return this.sheet(detail + 1, Math.ceil(detail * 0.7) + 1, true, (u, v) => {
      const [a, e] = [u * Math.PI * 2, v * Math.PI];
      return { p: new THREE.Vector3(at[0] + Math.sin(a) * Math.sin(e) * r[0], at[1] + Math.cos(e) * r[1], at[2] + Math.cos(a) * Math.sin(e) * r[2]), w, c, kind, uv: [u, v] };
    });
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("weave", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("kind", new THREE.Float32BufferAttribute(this.kind, 1));
    g.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(this.bone, 4));
    g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.weight, 4));
    g.setIndex(this.index);
    return g;
  }
}

/** Puts softly curved rings between the given ones. */
function weave(r: Ring[], n: number): Ring[] {
  const out: Ring[] = [];
  const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < r.length - 1; i++) {
    const [a, b, c, d] = [r[Math.max(0, i - 1)], r[i], r[i + 1], r[Math.min(r.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const f = (g: (q: Ring) => number) => cr(g(a), g(b), g(c), g(d), t);
      out.push({
        at: [f((q) => q.at[0]), f((q) => q.at[1]), f((q) => q.at[2])], x: Math.max(0.0005, f((q) => q.x)), z: Math.max(0.0005, f((q) => q.z)), sq: lerp(b.sq ?? 2, c.sq ?? 2, t),
        n: b.n && c.n ? [0, 1, 2].map((j) => lerp(b.n![j], c.n![j], t)) as V3 : undefined, w: blend(b.w, c.w, smooth(t)), c: b.c && c.c ? `#${new THREE.Color(b.c).lerp(new THREE.Color(c.c), t).getHexString()}` : b.c,
      });
    }
  }
  return [...out, r[r.length - 1]];
}

/** Cheap, even noise from -1 to 1. */
export const noise = (x: number, y: number, z: number) => Math.sin(x * 1.7 + Math.sin(y * 2.3 + z)) * 0.5 + Math.sin(y * 1.9 + Math.sin(z * 1.3 + x * 2.1)) * 0.3 + Math.sin(z * 2.7 + x * 0.9 + y * 1.1) * 0.2;

/** A place on a garment already cut: its rings, the direction (0 is the front), the height, and how far off the cloth. Also which way is off it. */
export function onCloth(rings: Ring[], a: number, y: number, out = 0): { p: V3; n: V3; w: Weights } {
  const all = weave(rings, 6);
  let i = 0;
  while (i < all.length - 2 && all[i + 1].at[1] > y) i++;
  const [q, r] = [all[i], all[i + 1]];
  const t = clamp((q.at[1] - y) / (q.at[1] - r.at[1] || 1));
  const [rx, rz, e] = [lerp(q.x, r.x, t), lerp(q.z, r.z, t), 2 / lerp(q.sq ?? 2, r.sq ?? 2, t)];
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const v = new THREE.Vector3(s / rx, 0, c / rz).normalize();
  v.y = Math.max(-0.6, Math.min(0.9, (Math.hypot(r.x * s, r.z * c) - Math.hypot(q.x * s, q.z * c)) / (q.at[1] - r.at[1] || 1)));
  v.normalize();
  return { p: [lerp(q.at[0], r.at[0], t) + Math.sign(s) * Math.abs(s) ** e * rx + v.x * out, y + v.y * out, lerp(q.at[2], r.at[2], t) + Math.sign(c) * Math.abs(c) ** e * rz + v.z * out], n: [v.x, v.y, v.z], w: blend(q.w, r.w, t) };
}
