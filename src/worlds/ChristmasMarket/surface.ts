import * as THREE from "three";
import { Kit, solid, type Mask, type V3 } from "../WinterVillage/kit";

/**
 * How a market surface answers light, per vertex, in the kit's `mask`: [roughness, metalness, more].
 * more > 0 glows that strongly; below 0 it is a grain: -1 wood, -2 crumb, -3 cloth, -4 sugar and frost.
 */
export const S = {
  matt: [0.88, 0, 0], satin: [0.5, 0, 0], gloss: [0.16, 0, 0], leaf: [0.55, 0, 0], brass: [0.24, 1, 0], foil: [0.32, 1, 0], iron: [0.5, 0.75, 0], mirror: [0.06, 1, 0],
  wood: [0.72, 0, -1], varnish: [0.32, 0, -1], crumb: [0.92, 0, -2], cloth: [0.95, 0, -3], sugar: [0.55, 0, -4], glass: [0.05, 0, 0],
} satisfies Record<string, Mask>;
export const lit = (k: number): Mask => [0.6, 0, k];

export const HUE = {
  snow: "#f4f7fc", cream: "#f3e6cd", icing: "#fbf6ee", red: "#a92332", deep: "#7d1523", green: "#1f5a3a", pine: "#174630", gold: "#e0ac4e", brass: "#d9a441", steel: "#c9ced6", choc: "#3e2115", milk: "#6b3c22", ginger: "#a5652c", crust: "#d29a52",
  sponge: "#e3b872", wood: "#8a5a35", pale: "#c4935c", dark: "#2a211d", blue: "#24548a", navy: "#1b2c52", pink: "#e08aa0", paper: "#e9dcc0", flame: "#ffb14d", kraft: "#b98a58",
} as const;

/** How round things are: 1 up close, less for the copy that is drawn from across the square. */
let detail = 1;
export const setDetail = (d: number) => void (detail = d);
export const seg = (n: number) => Math.max(5, Math.round(n * detail * (Kit.light ? 0.6 : 1)));
export const some = (n: number) => Math.max(1, Math.round(n * detail * (Kit.light ? 0.55 : 1)));
/** A turned shape from its outline: [radius, height] from the bottom up. */
export const lathe = (pts: [number, number][], n = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0004), y)), seg(n));
/** A bent rod through some points. */
export const rod = (pts: V3[], r: number, n = 20, sides = 7, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg(n), r, seg(sides), closed);
/** A star outline. */
export const starShape = (r: number, inner = 0.45, n = 5): [number, number][] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const [a, q] = [(i / (n * 2)) * Math.PI * 2 + Math.PI / 2, i % 2 ? r * inner : r];
    return [Math.cos(a) * q, Math.sin(a) * q];
  });
/** A star with raised facets, facing +z. */
export function facetStar(r: number, depth: number, inner = 0.42) {
  const o = starShape(r, inner);
  const pos: number[] = [];
  for (let i = 0; i < o.length; i++) {
    const [a, b] = [o[i], o[(i + 1) % o.length]];
    pos.push(0, 0, depth, ...a, 0, ...b, 0, 0, 0, -depth, ...b, 0, ...a, 0);
  }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const LEAF: [number, number][] = [[0, -0.5], [0.13, -0.36], [0.1, -0.24], [0.21, -0.1], [0.13, 0.04], [0.19, 0.2], [0.08, 0.3], [0, 0.5], [-0.08, 0.3], [-0.19, 0.2], [-0.13, 0.04], [-0.21, -0.1], [-0.1, -0.24], [-0.13, -0.36]];
/** A leaf lying nearly flat, its stem at the point, reaching out along the turn. */
export function leaf(k: Kit, x: number, y: number, z: number, size: number, turn: number, c: string = HUE.green, tilt = 0.25, shape = LEAF) {
  const g = solid(shape.map(([a, b]) => [a * size, (b + 0.5) * size]), size * 0.05);
  g.rotateX(Math.PI / 2 - tilt).rotateY(turn);
  k.add(g, c, S.leaf, [x, y, z]);
}
export function holly(k: Kit, x: number, y: number, z: number, size = 0.1) {
  leaf(k, x, y, z, size, 0.9);
  leaf(k, x, y, z, size, -1.1, "#2a6e47");
  leaf(k, x, y, z, size * 0.85, 2.9, "#1b5236");
  for (let i = 0; i < 3; i++) k.ball(size * 0.14, x + Math.cos(i * 2.1) * size * 0.13, y + size * 0.12, z + Math.sin(i * 2.1) * size * 0.13, "#c4202f", S.gloss, [1, 1, 1], 8);
}
/** A tied bow facing up and forward. */
export function bow(k: Kit, x: number, y: number, z: number, size: number, c: string, turn = 0, mask: Mask = S.satin) {
  const before = k.frame;
  k.frame = before.clone().multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
  for (const s of [-1, 1]) {
    k.add(new THREE.TorusGeometry(size * 0.3, size * 0.1, seg(8), seg(14)).scale(1.25, 0.72, 1).rotateZ(s * 0.35), c, mask, [s * size * 0.36, size * 0.2, 0]);
    k.box(size * 0.17, size * 0.55, size * 0.035, s * size * 0.2, -size * 0.12, size * 0.1, c, mask, 0, [0.35, 0, s * 0.45]);
  }
  k.ball(size * 0.15, 0, size * 0.14, size * 0.04, c, mask, [1, 0.9, 0.9], 9);
  k.frame = before;
}
/** Rounded beads in a ring: piped icing, trim, berries. */
export function beads(k: Kit, n: number, r: number, y: number, size: number, c: string | ((i: number) => string), mask: Mask, x = 0, z = 0, squash = 1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    k.ball(size, x + Math.cos(a) * r, y, z + Math.sin(a) * r, typeof c === "string" ? c : c(i), mask, [1, squash, 1], 8);
  }
}
export const plate = (k: Kit, r: number, c: string = "#f3efe6", rim: string = HUE.gold) => {
  k.add(lathe([[0, 0], [r * 0.6, 0], [r * 0.68, 0.012], [r, 0.034], [r, 0.042], [r * 0.66, 0.024], [0, 0.02]], 28), c, S.gloss);
  k.add(new THREE.TorusGeometry(r, 0.005, seg(6), seg(30)).rotateX(Math.PI / 2), rim, S.brass, [0, 0.039, 0]);
};
