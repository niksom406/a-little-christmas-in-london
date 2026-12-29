import * as THREE from "three";
import { K, Skin, blend, lerp, noise, onCloth, smooth, type Bone, type Ring, type V3, type Weights } from "./tailor";
import { BUILDS, type AvatarId, type Frame } from "./builds";
import { Head, L, lock, makeBoot, makeHand, makeHead, makeTrousers, one, pair, type Face } from "./body";
import { seeded } from "../../WinterVillage/plan";

/** Her and him: what each of them wears, and their hair. Nothing here carries a name or a brand. */

const TAU = Math.PI * 2;

/** Which bones carry the trunk at a height. */
const trunk = (F: Frame) => (y: number): Weights => {
  const hip = F.ankle + F.shin + F.thigh;
  if (y > F.chest) return pair("chest", "neck", smooth(y, F.neck - 0.01, F.neck + 0.07) * 0.7);
  if (y > F.waist + 0.02) return pair("spine", "chest", smooth(y, F.waist, F.chest - 0.02));
  return pair("pelvis", "spine", smooth(y, hip, F.waist + 0.03));
};
/** The skirt of a coat: below the waist it is carried by four corners that can swing. */
const skirt = (F: Frame, drop: number) => (p: THREE.Vector3, w: Weights): Weights => {
  const t = smooth((F.waist - 0.03 - p.y) / drop);
  if (!t) return w;
  const [f, l] = [smooth(p.z, -0.1, 0.1), smooth(p.x, -0.12, 0.12)];
  return blend(w, { coatFL: f * l, coatFR: f * (1 - l), coatBL: (1 - f) * l, coatBR: (1 - f) * (1 - l) }, t);
};

interface Sleeve { c: string; kind: number; top: number; arm: number; cuff: number; bump: number; low: boolean }
/** From inside the shoulder down to the wrist. */
function sleeve(k: Skin, F: Frame, s: 1 | -1, o: Sleeve) {
  const [arm, fore] = [`arm${L(s)}`, `fore${L(s)}`] as Bone[];
  const [S, R] = [F.shoulder, F.reach];
  const elbow = S - F.upper;
  const wrist = elbow - F.fore;
  const x = (v: number) => s * v;
  const out = R + 0.02;
  k.loft([
    { at: [x(R - 0.085), S - 0.026, -0.012], x: o.top * 0.8, z: o.top * 1.0, w: one("chest") },
    { at: [x(R - 0.035), S - 0.031, -0.012], x: o.top * 0.9, z: o.top * 1.1, w: pair("chest", arm, 0.3) },
    { at: [x(R + 0.002), S - 0.062, -0.01], x: o.top * 0.98, z: o.top * 1.14, w: pair("chest", arm, 0.72) },
    { at: [x(out - 0.002), S - 0.11, -0.008], x: o.top * 0.96, z: o.top * 1.06, w: one(arm) },
    { at: [x(out), S - 0.16, -0.006], x: o.arm * 1.07, z: o.arm * 1.13, w: one(arm) },
    { at: [x(out + 0.002), elbow + 0.055, -0.006], x: o.arm, z: o.arm * 1.08, w: pair(arm, fore, 0.06) },
    { at: [x(out + 0.003), elbow, -0.006], x: o.arm * 0.98, z: o.arm * 1.06, w: pair(arm, fore, 0.5) },
    { at: [x(out + 0.003), elbow - 0.055, -0.003], x: o.arm * 0.96, z: o.arm * 1.04, w: pair(arm, fore, 0.94) },
    { at: [x(out + 0.003), elbow - 0.13, 0.002], x: lerp(o.arm, o.cuff, 0.5), z: lerp(o.arm, o.cuff, 0.5) * 1.06, w: one(fore) },
    { at: [x(out + 0.003), wrist + 0.02, 0.006], x: o.cuff, z: o.cuff * 1.1, w: one(fore) },
    { at: [x(out + 0.003), wrist + 0.015, 0.006], x: o.cuff * 0.7, z: o.cuff * 0.8, w: one(fore) },
  ], {
    c: o.c, kind: o.kind, round: o.low ? 10 : 24, fine: o.low ? 1 : 4, along: true, side: [s, 0, 0],
    bump: (p, a) => {
      const bend = Math.exp(-(((p.y - elbow) / 0.05) ** 2));
      return bend * 0.0042 * Math.sin(p.y * 120 + a * 1.3) + 0.0035 * Math.exp(-(((p.y - S + 0.1) / 0.05) ** 2)) * Math.sin(p.y * 75 + a * 2) + 0.003 * Math.exp(-(((p.y - wrist - 0.05) / 0.03) ** 2)) * Math.sin(p.y * 150 + a) + noise(p.x * 60, p.y * 60, p.z * 60) * o.bump;
    },
  });
  return { hand: [x(out + 0.003), wrist, 0.008] as V3, wrist, elbow };
}

/** Something flat that follows the cloth: a pocket, its flap, a lapel. Corners as direction and height. */
function patch(k: Skin, cloth: Ring[], o: { a: [number, number]; y: [number, number]; out: number; c: string; kind: number; n: [number, number]; bump?: number; shape?: (u: number, v: number) => [number, number]; weigh?: (p: THREE.Vector3, w: Weights) => Weights }) {
  k.sheet(o.n[0], o.n[1], false, (u, v) => {
    const [u2, v2] = o.shape?.(u, v) ?? [u, v];
    const edge = Math.min(1, Math.min(u, 1 - u) * 9, Math.min(v, 1 - v) * 9);
    const q = onCloth(cloth, lerp(o.a[0], o.a[1], u2), lerp(o.y[1], o.y[0], v2), o.out * edge ** 0.5 - (edge ? 0 : 0.004));
    const p = new THREE.Vector3(...q.p);
    if (o.bump) p.addScaledVector(new THREE.Vector3(...q.n), noise(p.x * 60, p.y * 60, p.z * 60) * o.bump);
    return { p, w: o.weigh?.(p, q.w) ?? q.w, c: o.c, kind: o.kind, uv: [u * 0.1, v * 0.1] };
  });
}
function button(k: Skin, cloth: Ring[], a: number, y: number, r: number, out: number, c: string, kind: number, weigh?: (p: THREE.Vector3, w: Weights) => Weights) {
  const q = onCloth(cloth, a, y, out);
  const p = new THREE.Vector3(...q.p);
  k.loft([-0.003, 0, 0.004].map((d, i) => ({ at: q.p.map((v, j) => v + q.n[j] * d) as V3, x: r * [1, 1, 0.8][i], z: r * [1, 1, 0.8][i], w: weigh?.(p, q.w) ?? q.w })), { c, kind, round: 9, fine: 1, along: true, side: [0, 1, 0], closed: true });
}

/** A scarf: once or twice round the neck, and its ends. */
function scarf(k: Skin, F: Frame, o: { c: string; kind: number; y: number; x: number; z: number; thick: number; high: number; loops: number; ends: { x: number; long: number; lean: number; wide: number; z: number }[]; fringe: string; low: boolean }) {
  const n = o.low ? 14 : 26;
  for (let l = 0; l < o.loops; l++) {
    const rings: Ring[] = Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * TAU + Math.PI;
      const front = Math.cos(a) * 0.5 + 0.5;
      const w = 1 + 0.1 * Math.sin(a * 3 + l * 2);
      const [x, z] = [Math.sin(a) * (o.x + l * 0.013) * (1 + 0.02 * Math.sin(a * 5)), Math.cos(a) * (o.z + l * 0.012)];
      return { at: [x, o.y - l * 0.03 - front * (0.034 + l * 0.018) + 0.006 * Math.sin(a * 2 + 1 + l * 2.4), z + 0.002], x: o.high * w, z: o.thick * (1 + 0.16 * Math.sin(a * 4 + l)), sq: 2.4, w: pair("chest", "neck", 0.45 - l * 0.2), n: [Math.sin(a), 0.42, Math.cos(a)] };
    });
    // folds run along it
    k.loft(rings, { c: o.c, kind: o.kind, round: o.low ? 8 : 20, fine: o.low ? 1 : 3, along: true, bump: (_p, a, t) => 0.0038 * Math.sin(a * 4 + t * 9 + l) + 0.0015 * Math.sin(a * 7 - t * 30) });
  }
  for (const [i, e] of o.ends.entries()) {
    const top = o.y - 0.055;
    const at = (t: number): V3 => [e.x + e.lean * t, top - e.long * t, e.z + 0.016 * Math.sin(t * 2.2) + i * 0.012];
    const w = (t: number): Weights => (t < 0.12 ? pair("chest", "scarf", smooth(t, 0, 0.12)) : pair("scarf", "scarfEnd", smooth(t, 0.38, 0.62)));
    k.loft([-0.04, 0.06, 0.25, 0.5, 0.75, 1].map((t) => ({ at: at(t), x: e.wide * lerp(0.7, 1, smooth(t, 0, 0.3)), z: 0.0085 * (1.5 - 0.5 * smooth(t, 0, 0.3)), sq: 3, w: w(t), n: [0, 0.05, 1] as V3 })), {
      c: o.c, kind: o.kind, round: o.low ? 10 : 24, fine: o.low ? 1 : 3, along: true, closed: true, bump: (p, a) => 0.0028 * Math.sin(p.x * 130 + p.y * 9) * Math.abs(Math.cos(a)),
    });
    const m = o.low ? 6 : 11;
    for (let j = 0; j < m; j++) {
      const [x0, y0, z0] = at(1);
      const x = x0 + (j / (m - 1) - 0.5) * 2 * e.wide * 0.92;
      k.loft([0, 0.5, 1].map((t) => ({ at: [x + Math.sin(j * 2.3) * 0.004 * t, y0 - 0.004 - t * (0.038 + 0.006 * Math.sin(j * 5)), z0], x: 0.0036 * (1 - t * 0.35), z: 0.0036 * (1 - t * 0.35), w: one("scarfEnd") })), { c: j % 2 ? o.c : o.fringe, kind: K.wool, round: 5, fine: 1, along: true });
    }
  }
}

/** Hair close to the head. `line(a)` is where it begins, seen in direction a. */
function cap(k: Skin, put: (p: V3) => V3, head: Head, line: (a: number) => number, out: (a: number, v: number) => number, c: string, low: boolean, across = false) {
  const [cols, rows] = low ? [33, 12] : [65, 22];
  k.sheet(cols, rows, true, (u, v) => {
    const a = (u - 0.5) * TAU;
    const y0 = line(a);
    const y = y0 + (0.2335 - y0) * Math.sin(v * Math.PI * 0.5);
    return { p: new THREE.Vector3(...put(head.at(a, Math.min(0.2334, y), out(a, v)))), w: one("head"), c, kind: K.hair, uv: across ? [v * 0.16, u * 0.5] : [u * 0.5, v * 0.2] };
  });
}
/** Values between given ones: pairs of place and value. */
const table = (t: [number, number][]) => (x: number) => {
  const i = Math.max(0, t.findIndex(([p]) => p > x) - 1);
  if (x >= t[t.length - 1][0]) return t[t.length - 1][1];
  return lerp(t[i][1], t[i + 1][1], smooth(x, t[i][0], t[i + 1][0]));
};

/* ───────────── him ───────────── */

function him(k: Skin, low: boolean) {
  const F = BUILDS.him;
  const face: Face = {
    size: 1.0, skin: "#b67c57", lips: "#a05a4c", brow: "#0b0807", jaw: 1.07, chin: 1, nose: 1.06, lipFull: 0.8, cheek: 0.9, beard: 0.7, lashes: false, ears: true,
    eye: { x: 0.0312, y: 0.1125, r: 0.0146, up: 0.44, low: 0.33, tilt: 0.05 }, browAt: { y: 0.1285, thick: 0.0046, arch: 0.0058, inner: 0.0125 },
  };
  const { head, put } = makeHead(k, F, face, low);
  const r = seeded(11);
  const T = trunk(F);

  /* thick dark hair, short at the sides, a soft fringe falling forward */
  const DARK = "#0f0c0b";
  const hairline = table([[0, 0.176], [0.55, 0.174], [0.92, 0.158], [1.12, 0.122], [1.26, 0.098], [1.38, 0.112], [1.52, 0.13], [1.85, 0.122], [2.15, 0.075], [2.6, 0.04], [3.15, 0.032]]);
  const line = (a: number) => hairline(Math.abs(a));
  cap(k, put, head, line, (a, v) => smooth(v, 0, 0.3) * (0.005 + 0.013 * smooth(v, 0.25, 0.8)) * (1 + 0.25 * noise(a * 5, v * 8, 1)), DARK, low);
  const n = low ? 46 : 128;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU - Math.PI + (r() - 0.5) * 0.12;
    const fringe = Math.abs(a0) < 0.98;
    const layer = r();
    const [tuft, drop, curl] = [r() ** 3 * 0.016 * (Math.abs(a0) < 1 ? 1 : 0.35), r(), r() - 0.5];
    const swirl = fringe ? 0.3 * Math.sin(a0 * 1.3 + 0.9) * (0.3 + r() * 0.7) + 0.22 * (r() - 0.5) : 0.2 * Math.sign(a0) * r();
    const start = fringe ? 0.42 + layer * 0.55 : 0.3 + layer * 0.62;
    const steps = low ? 5 : 7;
    const [c, back] = [new THREE.Color(DARK).lerp(new THREE.Color("#241a15"), r() * 0.6), Math.abs(a0) > 2];
    lock(k, Array.from({ length: steps }, (_, j) => {
      const t = j / (steps - 1);
      const a = a0 + swirl * t ** 1.4 + curl * 0.1 * Math.sin(t * 5);
      const y0 = line(a);
      const v = start * (1 - t);
      let y = y0 + (0.2335 - y0) * Math.sin(v * Math.PI * 0.5);
      const side = smooth(Math.abs(a0), 0.95, 1.35);
      let out = lerp(0.01, 0.0045, side) + 0.016 * smooth(v, 0.1 + 0.25 * side, 0.8) + (0.003 + layer * 0.011) * Math.sin(t * Math.PI) * (1 - 0.6 * side) + tuft * smooth(t, 0.25, 0.7) * (1 - smooth(t, 0.8, 1) * 0.5);
      if (fringe) {
        // over the edge of the forehead, not into the eyes
        const fall = smooth(t, 0.45, 1) * (0.01 + drop * 0.017 + 0.007 * Math.cos(a0 * 2.1 + 0.5));
        y -= fall;
        out += 0.0045 * smooth(t, 0.4, 0.8);
      } else if (t > 0.8) out = back ? 0.006 : 0.0045;
      const p = head.at(a, Math.min(0.2333, y), out);
      return { p: put(p), w: one("head") };
    }), (fringe ? 0.0096 : 0.0105) * (low ? 1.5 : 1) * (0.8 + r() * 0.5), 0.0036, `#${c.getHexString()}`, { low, side: [Math.cos(a0), 0, -Math.sin(a0)], root: 0.5, tip: fringe ? 0.1 : 0.25, seed: i });
  }

  /* a deep green jumper, seen where the coat is open */
  const GREEN = "#1d4a42";
  const jumper: Ring[] = [[1.525, 0.068, 0.066, -0.014], [1.505, 0.092, 0.08, -0.012], [1.48, 0.14, 0.092, -0.008], [1.43, 0.172, 0.108, -0.004], [1.33, 0.176, 0.12, 0], [1.2, 0.168, 0.116, 0], [1.08, 0.158, 0.106, 0], [0.98, 0.166, 0.112, 0], [0.915, 0.172, 0.114, -0.004]].map(([y, x, z, d]) => ({ at: [0, y, d], x, z, sq: 2.2, w: T(y) }));
  k.loft(jumper, { c: GREEN, kind: K.knit, round: low ? 16 : 34, fine: low ? 1 : 3, bump: (p) => 0.003 * Math.sin(p.y * 60 + p.x * 14) * smooth(1.2 - p.y, 0, 0.15) });
  k.loft([{ at: [0, 1.535, -0.014], x: 0.066, z: 0.064, w: T(1.53) }, { at: [0, 1.522, -0.013], x: 0.075, z: 0.073, w: T(1.52) }, { at: [0, 1.505, -0.012], x: 0.088, z: 0.079, w: T(1.5) }], { c: "#17403a", kind: K.knit, round: low ? 14 : 30, fine: 2 });
  k.loft([{ at: [0, 0.945, -0.003], x: 0.174, z: 0.117, sq: 2.2, w: T(0.94) }, { at: [0, 0.905, -0.004], x: 0.17, z: 0.114, sq: 2.2, w: T(0.9) }], { c: "#17403a", kind: K.knit, round: low ? 14 : 34, fine: 2 });

  /* a charcoal wool overcoat, worn open */
  const COAT = "#33353b";
  const flaps = skirt(F, 0.16);
  const coat: Ring[] = [[1.532, 0.078, 0.078, -0.016], [1.512, 0.105, 0.088, -0.014], [1.486, 0.154, 0.102, -0.01], [1.44, 0.194, 0.122, -0.006], [1.36, 0.2, 0.136, -0.002], [1.24, 0.194, 0.138, 0], [1.1, 0.184, 0.13, 0], [0.98, 0.194, 0.138, -0.002], [0.84, 0.206, 0.152, -0.002], [0.7, 0.214, 0.163, -0.002], [0.575, 0.221, 0.172, -0.002], [0.57, 0.214, 0.165, -0.002]].map(([y, x, z, d]) => ({ at: [0, y, d], x, z, sq: 2.3, w: T(y) }));
  const gap = (y: number) => 0.3 + 0.18 * smooth(1.3 - y, 0, 0.3) - 0.12 * smooth(1.05 - y, 0, 0.45);
  const seam = (p: THREE.Vector3, a: number) => {
    const low1 = smooth(1.08 - p.y, 0, 0.3);
    return low1 * 0.006 * Math.sin(a * 7 + 0.6) + 0.0035 * Math.sin(p.y * 48 + a * 2) * Math.exp(-(((p.y - 1.1) / 0.09) ** 2)) - (Math.abs(a - Math.PI) < 0.09 && p.y < 0.86 ? 0.006 : 0) + noise(p.x * 26, p.y * 18, p.z * 26) * 0.0015;
  };
  // cut open in front: the opening is wider at the chest, so its columns are spread between the two edges at each height
  const cols = low ? 27 : 61;
  const rows = low ? 20 : 54;
  k.sheet(cols, rows, false, (u, v) => {
    const y = lerp(1.531, 0.571, v);
    const e = gap(y);
    const a = lerp(e, TAU - e, u);
    const q = onCloth(coat, a, y);
    const p = new THREE.Vector3(...q.p);
    const hem = Math.min(u, 1 - u);
    p.addScaledVector(new THREE.Vector3(...q.n), seam(p, a) - 0.004 * (1 - smooth(hem, 0, 0.012)));
    return { p, w: flaps(p, q.w), c: COAT, kind: K.wool, uv: [u, v] };
  });
  // the thickness of the cloth at its edges and hem
  for (const s of [1, -1]) k.loft(Array.from({ length: 13 }, (_, i) => {
    const y = lerp(1.5, 0.574, i / 12);
    const q = onCloth(coat, s * gap(y), y, 0.001);
    return { at: q.p, x: 0.0052, z: 0.0052, w: flaps(new THREE.Vector3(...q.p), q.w) };
  }), { c: "#2d2f35", kind: K.wool, round: 6, fine: low ? 1 : 2, along: true, side: [0, 0, 1] });
  // lapels with a notch, buttons, pockets, the belt at the back
  for (const s of [1, -1]) {
    patch(k, coat, {
      a: [s * 0.3, s * 1.1], y: [1.2, 1.5], out: 0.011, c: "#2c2e34", kind: K.wool, n: low ? [6, 9] : [12, 22],
      shape: (u, v) => {
        const y = lerp(1.5, 1.2, v);
        const wide = v < 0.3 ? lerp(0.52, 0.7, v / 0.3) : v < 0.36 ? 0.48 : lerp(0.74, 0.04, (v - 0.36) / 0.64);
        const a = gap(y) - 0.02 + u * wide * 0.62;
        return [(a - 0.3) / 0.8, v];
      },
    });
    patch(k, coat, { a: [s * 0.62, s * 1.28], y: [0.93, 0.985], out: 0.009, c: "#2f3137", kind: K.wool, n: [10, 6], weigh: flaps });
    for (const y of [1.17, 1.06, 0.95]) if (s > 0 || y > 1.1) button(k, coat, s * (gap(y) + 0.17), y, 0.0115, 0.004, "#191512", K.leather, flaps);
  }
  patch(k, coat, { a: [Math.PI - 0.62, Math.PI + 0.62], y: [1.045, 1.085], out: 0.009, c: "#2c2e34", kind: K.wool, n: low ? [8, 4] : [16, 6] });
  for (const d of [-0.5, 0.5]) button(k, coat, Math.PI + d, 1.065, 0.0105, 0.011, "#191512", K.leather);
  // the collar, up at the back and folded over
  k.loft([{ at: [0, 1.51, -0.014], x: 0.09, z: 0.084, w: T(1.5) }, { at: [0, 1.528, -0.016], x: 0.088, z: 0.084, w: T(1.52) }, { at: [0, 1.53, -0.018], x: 0.096, z: 0.092, w: T(1.52) }, { at: [0, 1.515, -0.018], x: 0.114, z: 0.104, w: T(1.51) }, { at: [0, 1.482, -0.016], x: 0.15, z: 0.12, w: T(1.49) }], { c: "#2c2e34", kind: K.wool, round: low ? 14 : 30, fine: low ? 1 : 3, open: [0.85, TAU - 0.85] });

  for (const s of [1, -1] as const) {
    const { hand, wrist } = sleeve(k, F, s, { c: COAT, kind: K.wool, top: 0.064, arm: 0.0535, cuff: 0.045, bump: 0.0012, low });
    makeHand(k, F, s, hand, 1, face.skin, low);
    // the cuff of the jumper
    k.loft([{ at: [hand[0], wrist + 0.03, 0.006], x: 0.034, z: 0.041, w: one(`fore${L(s)}` as Bone) }, { at: [hand[0], wrist + 0.004, 0.007], x: 0.031, z: 0.0375, w: one(`fore${L(s)}` as Bone) }], { c: GREEN, kind: K.knit, round: low ? 8 : 16, fine: 2 });
    if (s > 0) {
      const w = pair("foreL", "handL", 0.25);
      k.loft([-0.006, 0.006].map((d) => ({ at: [hand[0], wrist - 0.006 - d, 0.008], x: 0.0235, z: 0.0305, w })), { c: "#d9a441", kind: K.metal, round: low ? 8 : 18, fine: 1, bump: (_p, a) => 0.0008 * Math.sin(a * 30) });
      k.loft([0, 0.005].map((d) => ({ at: [hand[0] + 0.0225 + d, wrist - 0.006, 0.008], x: 0.0135, z: 0.0135, w })), { c: "#e2b04c", kind: K.metal, round: low ? 8 : 16, fine: 1, along: true, side: [0, 1, 0], closed: true });
    }
    makeBoot(k, F, s, { c: "#4a2c1b", sole: "#17120f", long: 0.212, wide: 1.06, heel: 0.012, laces: true }, low);
  }
  makeTrousers(k, F, "#23252c", 1.03, low, 1.0);
  scarf(k, F, { c: "#6d1522", kind: K.festive, y: 1.553, x: 0.1, z: 0.1, thick: 0.02, high: 0.034, loops: 2, fringe: "#d9c7a4", low, ends: [{ x: -0.03, long: 0.36, lean: -0.012, wide: 0.046, z: 0.142 }, { x: 0.042, long: 0.25, lean: 0.014, wide: 0.044, z: 0.13 }] });
}

/* ───────────── her ───────────── */

function her(k: Skin, low: boolean) {
  const F = BUILDS.her;
  const face: Face = {
    size: 0.95, skin: "#c98f6b", lips: "#b9504a", brow: "#2a1a13", jaw: 0.96, chin: 0.85, nose: 0.88, lipFull: 0.98, cheek: 1.2, beard: 0, lashes: true, ears: false,
    eye: { x: 0.0316, y: 0.1125, r: 0.0156, up: 0.5, low: 0.35, tilt: 0.09 }, browAt: { y: 0.1315, thick: 0.0029, arch: 0.0062, inner: 0.0145 },
  };
  const { head, put } = makeHead(k, F, face, low);
  const r = seeded(7);
  const T = trunk(F);

  /* a soft cream teddy jacket */
  const [CREAM, TUFT] = ["#e9dcc4", 0.0034];
  const flaps = skirt(F, 0.1);
  const coat: Ring[] = [[1.42, 0.068, 0.066, -0.014], [1.402, 0.098, 0.08, -0.012], [1.378, 0.134, 0.094, -0.008], [1.335, 0.163, 0.112, -0.002], [1.26, 0.168, 0.13, 0.007], [1.18, 0.162, 0.131, 0.009], [1.08, 0.15, 0.119, 0.004], [1.0, 0.152, 0.118, 0], [0.92, 0.178, 0.139, -0.006], [0.86, 0.187, 0.146, -0.007], [0.843, 0.183, 0.142, -0.007], [0.84, 0.168, 0.128, -0.007]].map(([y, x, z, d]) => ({ at: [0, y, d], x, z, sq: 2.2, w: T(y) }));
  const tuft = (p: THREE.Vector3) => noise(p.x * 95, p.y * 95, p.z * 95) * TUFT * 0.55 + noise(p.x * 210, p.y * 210, p.z * 210) * TUFT * 0.45;
  k.loft(coat, { c: CREAM, kind: K.teddy, round: low ? 24 : 78, fine: low ? 2 : 9, weigh: flaps, bump: (p, a) => tuft(p) * (low ? 0.5 : 1) + 0.0045 * Math.sin(p.y * 44 + a * 1.6) * Math.exp(-(((p.y - 1.03) / 0.08) ** 2)) + 0.006 * Math.exp(-(((p.y - 0.868) / 0.018) ** 2)) });
  // where it closes, its buttons, and two pockets with flaps
  patch(k, coat, { a: [-0.16, 0.2], y: [0.852, 1.4], out: 0.011, c: CREAM, kind: K.teddy, n: low ? [6, 16] : [14, 80], bump: TUFT * 0.8, weigh: flaps });
  for (const y of [1.33, 1.215, 1.1, 0.98, 0.885]) button(k, coat, 0.02, y, 0.0115, 0.0125, "#d9b98a", K.metal, flaps);
  for (const s of [1, -1]) {
    patch(k, coat, { a: [s * 0.36, s * 0.98], y: [1.115, 1.235], out: 0.012, c: CREAM, kind: K.teddy, n: low ? [8, 8] : [24, 24], bump: TUFT * 0.8 });
    patch(k, coat, { a: [s * 0.32, s * 1.02], y: [1.205, 1.252], out: 0.021, c: "#efe4cf", kind: K.teddy, n: low ? [8, 5] : [26, 12], bump: TUFT * 0.8 });
  }
  // a dark knitted roll-neck, and the high collar standing open round it
  k.loft([{ at: [0, 1.462, -0.014], x: 0.054, z: 0.055, w: T(1.46) }, { at: [0, 1.466, -0.014], x: 0.061, z: 0.062, w: T(1.46) }, { at: [0, 1.44, -0.013], x: 0.065, z: 0.066, w: T(1.44) }, { at: [0, 1.405, -0.011], x: 0.074, z: 0.07, w: T(1.4) }], { c: "#1b2440", kind: K.knit, round: low ? 14 : 30, fine: 3 });
  k.loft([{ at: [0, 1.4, -0.012], x: 0.09, z: 0.082, w: T(1.4) }, { at: [0, 1.44, -0.016], x: 0.086, z: 0.084, w: T(1.43) }, { at: [0, 1.468, -0.02], x: 0.092, z: 0.09, w: T(1.45) }, { at: [0, 1.47, -0.021], x: 0.101, z: 0.099, w: T(1.45) }, { at: [0, 1.44, -0.019], x: 0.104, z: 0.1, w: T(1.43) }, { at: [0, 1.398, -0.014], x: 0.114, z: 0.095, w: T(1.4) }], { c: "#efe4cf", kind: K.teddy, round: low ? 14 : 44, fine: low ? 1 : 5, open: [0.5, TAU - 0.5], bump: tuft });

  for (const s of [1, -1] as const) {
    const { hand, wrist } = sleeve(k, F, s, { c: CREAM, kind: K.teddy, top: 0.057, arm: 0.046, cuff: 0.041, bump: low ? 0.0015 : TUFT * 0.9, low });
    makeHand(k, F, s, hand, 0.88, face.skin, low);
    const w = one(`fore${L(s)}` as Bone);
    k.loft([[0.068, 0.046], [0.064, 0.053], [0.03, 0.053], [0.022, 0.05], [0.02, 0.036]].map(([d, x]) => ({ at: [hand[0], wrist + d, 0.006], x, z: x * 1.08, w })), { c: "#efe4cf", kind: K.teddy, round: low ? 12 : 30, fine: low ? 1 : 4, bump: (p) => tuft(p) });
    makeBoot(k, F, s, { c: "#1d1716", sole: "#0f0c0b", long: 0.186, wide: 0.88, heel: 0.022, laces: false }, low);
  }
  makeTrousers(k, F, "#1e2740", 0.95, low, 0.98);

  /* a small navy bag on a strap across the body: over her left shoulder, on her right hip */
  const NAVY = "#18223c";
  const hip: V3 = [-0.186, 0.875, -0.075];
  const over: [number, number][] = [[-1.95, 0.93], [-1.55, 0.985], [-0.95, 1.05], [-0.35, 1.12], [0.12, 1.2], [0.5, 1.28], [0.86, 1.345], [1.3, 1.385], [Math.PI / 2, 1.393], [1.85, 1.385], [Math.PI - 0.8, 1.345], [Math.PI - 0.45, 1.28], [Math.PI - 0.1, 1.2], [Math.PI + 0.32, 1.12], [Math.PI + 0.8, 1.04], [Math.PI + 1.12, 0.985], [Math.PI + 1.25, 0.93]];
  k.loft(over.map(([a, y], i) => {
    const q = onCloth(coat, a, y, 0.0075 + 0.008 * smooth(1.27 - Math.abs(y - 1.18) * 8, 0.6, 1.2) * (Math.abs(a) < 1.2 ? 1 : 0));
    const end = Math.max(smooth(3 - i, 0, 3), smooth(i - (over.length - 4), 0, 3));
    return { at: q.p, x: 0.0125, z: 0.0026, sq: 4, w: blend(flaps(new THREE.Vector3(...q.p), q.w), one("bag"), end), n: q.n };
  }), { c: NAVY, kind: K.leather, round: 8, fine: low ? 2 : 4, along: true });
  const bag = (y: number, x: number, z: number, sq = 3.4): Ring => ({ at: [hip[0] - 0.012, hip[1] + y, hip[2]], x, z, sq, w: one("bag") });
  k.loft([bag(0.066, 0.02, 0.078), bag(0.05, 0.028, 0.092), bag(0, 0.037, 0.1), bag(-0.055, 0.041, 0.103), bag(-0.088, 0.037, 0.098), bag(-0.098, 0.022, 0.082)], { c: NAVY, kind: K.leather, round: low ? 14 : 32, fine: low ? 1 : 3, closed: true, bump: (p) => 0.002 * Math.sin(p.z * 70) * smooth(p.y, 0.83, 0.93) });
  k.sheet(low ? 7 : 17, low ? 6 : 14, false, (u, v) => {
    const z = (u - 0.5) * 2;
    const y = 0.068 - v * (0.1 - 0.028 * z ** 4);
    const x = 0.012 + 0.036 * Math.sin(Math.min(1, v * 1.5 + 0.12) * Math.PI * 0.5) * (1 - 0.28 * z ** 4);
    return { p: new THREE.Vector3(hip[0] - 0.012 - x, hip[1] + y, hip[2] + z * 0.094), w: one("bag"), c: "#1d2947", kind: K.leather };
  });
  k.loft([0, 0.006].map((d) => ({ at: [hip[0] - 0.059 - d, hip[1] - 0.026, hip[2]], x: 0.012, z: 0.009, sq: 5, w: one("bag") })), { c: "#d6a24a", kind: K.metal, round: 10, fine: 1, along: true, side: [0, 1, 0], closed: true });
  for (const z of [-0.082, 0.082]) k.ball([0.007, 0.011, 0.007], [hip[0] - 0.012, hip[1] + 0.066, hip[2] + z], one("bag"), "#d6a24a", K.metal, 8);

  scarf(k, F, { c: "#8d2230", kind: K.knit, y: 1.436, x: 0.108, z: 0.104, thick: 0.018, high: 0.027, loops: 1, fringe: "#a63a45", low, ends: [{ x: 0.028, long: 0.27, lean: 0.01, wide: 0.037, z: 0.14 }, { x: -0.03, long: 0.19, lean: -0.012, wide: 0.036, z: 0.132 }] });

  /* long, softly waved, very dark brown hair, parted a little to the side */
  const HAIR = "#211511";
  const PART = 0.014;
  const hairline = table([[0, 0.188], [0.7, 0.178], [1.05, 0.148], [1.3, 0.11], [1.6, 0.1], [3.15, 0.06]]);
  cap(k, put, head, (a) => hairline(Math.abs(a)), (a, v) => {
    const p = head.at(a, 0.22);
    const part = Math.cos(a) > 0 ? 1 - 0.6 * Math.exp(-(((p[0] * (1 - v) - PART) / 0.004) ** 2)) * smooth(v, 0.05, 0.3) : 1;
    return (0.0015 + smooth(v, 0, 0.35) * 0.0115) * part;
  }, HAIR, low, true);
  const c0 = F.chin;
  // down the back: over the skull, in at the neck, and lying on the coat
  // it does not follow the head in towards the neck: from its widest place it hangs, and then lies over collar, scarf and coat
  const hang = (b: number, y: number, t: number, out: number): V3 => {
    const p = head.at(Math.PI + b, Math.min(0.2334, Math.max(y, 0.125)), 0.02 + 0.012 * Math.min(1, t + 1) + out);
    const [px, py, pz] = put([p[0], Math.min(p[1], y + 0.02), p[2]]);
    // round the scarf first, then flat on the back
    const [round, flat] = [smooth(y, 0.205, 0.03), smooth(y, -0.035, -0.11)];
    const x = lerp(px, -Math.sin(b) * (0.146 - 0.012 * Math.max(0, t)), round);
    const z = lerp(pz, -0.016 - 0.146 * Math.cos(b) - out, round);
    return [x, py, lerp(z, -(0.128 + 0.034 * Math.cos(b) + 0.006 * smooth(t, 0.3, 0.6)) - out, flat)];
  };
  const back = (b: number, v: number, out: number): { p: V3; w: Weights } => {
    if (v < 0.4) {
      const t = v / 0.4;
      return { p: hang(b, 0.2335 - (0.2335 - 0.052) * (1 - Math.cos(t * Math.PI * 0.5)) ** 0.86, t - 1, out), w: one("head") };
    }
    const t = (v - 0.4) / 0.6;
    const p = hang(b, 0.052 - t * 0.335, t, out);
    return { p, w: t < 0.12 ? pair("head", "hairB", smooth(t, 0, 0.12) * 0.6) : t < 0.5 ? blend(pair("head", "hairB", 0.6 + 0.4 * smooth(t, 0.12, 0.35)), one("chest"), 0.25 * smooth(t, 0.2, 0.5)) : blend(pair("hairB", "hairEnd", smooth(t, 0.5, 0.95)), one("chest"), 0.25) };
  };
  const wave = (b: number, v: number) => Math.sin(v * 15 + b * 1.6) * smooth(v, 0.35, 0.7);
  const span = (v: number) => lerp(1.98, 1.5, smooth(v, 0.36, 0.64));
  const [cols, rows] = low ? [22, 18] : [66, 46];
  k.sheet(cols, rows, false, (u, v) => {
    const b = (0.5 - u) * 2 * span(v);
    const long = 1 - 0.075 * (b / 1.4) ** 2 + 0.03 * Math.sin(b * 11);
    const q = back(b + 0.09 * wave(b, v), v * (v > 0.4 ? lerp(1, long, (v - 0.4) / 0.6) : 1), 0.0055 * Math.abs(Math.sin(b * 8.5 + v * 5)) ** 0.7 + 0.01 * wave(b, v) * smooth(v, 0.4, 0.8));
    return { p: new THREE.Vector3(...q.p), w: q.w, c: new THREE.Color(HAIR).lerp(new THREE.Color("#4a2e1f"), 0.25 * smooth(v, 0.4, 1) + 0.1 * Math.sin(b * 23)), kind: K.hair, uv: [u * 0.7, v * 0.55] };
  });
  const tone = () => `#${new THREE.Color(HAIR).lerp(new THREE.Color("#5a3826"), r() * 0.5).getHexString()}`;
  // locks over that, for depth and loose ends
  const m = low ? 12 : 34;
  for (let i = 0; i < m; i++) {
    const b = ((i + 0.5) / m - 0.5) * 2 * 1.36 + (r() - 0.5) * 0.1;
    const [from, to, ph] = [0.1 + r() * 0.35, 0.93 + r() * 0.1, r() * 6];
    const steps = low ? 6 : 10;
    lock(k, Array.from({ length: steps }, (_, j) => {
      const t = j / (steps - 1);
      const v = lerp(from, to, t);
      return back(b + 0.11 * Math.sin(v * 14 + ph) * smooth(v, 0.35, 0.7), v, 0.007 + 0.006 * Math.sin(v * 13 + ph + 1) * smooth(v, 0.4, 0.8));
    }), (low ? 0.024 : 0.0155) * (0.75 + r() * 0.5), 0.0055, tone(), { low, side: [1, 0, 0], root: 0.3, tip: 0.1, seed: i });
  }
  // from the parting, past the cheeks, over the shoulders to the front
  const front = low ? 7 : 17;
  for (const s of [1, -1]) for (let i = 0; i < front; i++) {
    const q = i / (front - 1); // 0 next to the face, 1 over the ear
    const [ph, j1] = [r() * 6, r()];
    const h = (x: number, y: number, z: number): V3 => put([s * x, y, z]);
    const top = lerp(0.058, -0.035, q);
    const hair = `hair${L(s)}` as Bone;
    const lay = 0.004 + j1 * 0.007;
    const along = (a: number, y: number, o: number) => put(head.at(s * a, y, o));
    const e = 0.215 - (q - 0.5) * 0.02 + (r() - 0.5) * 0.05;
    const pts: { p: V3; w: Weights }[] = [
      { p: put(head.at(Math.atan2(PART, Math.max(0.004, top + 0.04)) * (top > -0.03 ? 1 : 1), lerp(0.2, 0.232, q ** 0.55), 0.007 + lay)), w: one("head") },
      { p: along(lerp(0.32, 1.25, q ** 0.8), lerp(0.1885, 0.221, q ** 0.7), 0.0085 + lay + 0.007 * q), w: one("head") },
      { p: along(lerp(0.66, 1.5, q ** 0.8), lerp(0.18, 0.19, q), 0.011 + lay + 0.008 * q), w: one("head") },
      { p: along(lerp(0.92, 1.6, q), 0.162, 0.015 + lay + 0.007 * q), w: one("head") },
      { p: along(lerp(1.06, 1.66, q), 0.134, 0.02 + lay + 0.004 * q), w: one("head") },
      { p: along(lerp(1.14, 1.7, q), 0.088, 0.021 + lay), w: one("head") },
      { p: h(lerp(0.083, 0.108, q), 0.036, lerp(0.032, -0.02, q)), w: pair("head", hair, 0.25) },
      { p: h(lerp(0.092, 0.138, q), -0.014, lerp(0.056, -0.012, q)), w: pair("head", hair, 0.65) },
      { p: [s * lerp(0.086, 0.152, q), c0 - 0.072, lerp(0.118, 0.055, q) + lay], w: blend(one(hair), one("chest"), 0.2) },
      { p: [s * lerp(0.076, 0.154, q), c0 - 0.128, lerp(0.142, 0.088, q) + lay], w: blend(one(hair), one("chest"), 0.3) },
      { p: [s * lerp(0.082, 0.15, q), c0 - 0.18, lerp(0.154, 0.11, q) + lay], w: blend(one(hair), one("chest"), 0.3) },
      { p: [s * lerp(0.07, 0.138, q), c0 - e - 0.012, lerp(0.16, 0.122, q) + lay], w: blend(one(hair), one("chest"), 0.25) },
    ];
    // soft waves from the cheek down
    pts.forEach((o, j) => {
      const t = smooth(j, 4.5, 8);
      o.p[0] += Math.sin(j * 1.5 + ph * 0.35) * 0.016 * t;
      o.p[2] += Math.max(-0.3, Math.cos(j * 1.5 + ph * 0.35)) * 0.009 * t;
    });
    lock(k, pts, (low ? 0.0225 : 0.0135) * (0.8 + r() * 0.45), 0.0062, tone(), { low, side: [0, 0, 1], root: 0.35, tip: 0.12, seed: i + 40 });
  }
}

export function dress(id: AvatarId, low: boolean) {
  const k = new Skin();
  (id === "her" ? her : him)(k, low);
  return k.build();
}
