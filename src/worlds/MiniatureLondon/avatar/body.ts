import * as THREE from "three";
import { K, Skin, clamp, lerp, noise, smooth, type Bone, type Ring, type V3, type Weights } from "./tailor";
import type { Frame } from "./builds";

/** What both have: a head with a face, hands, legs and boots. Sides: +1 is their own left, which is +x; they look along +z. */

export const L = (s: number) => (s > 0 ? "L" : "R");
export const one = (b: Bone): Weights => ({ [b]: 1 });
export const pair = (a: Bone, b: Bone, t: number): Weights => ({ [a]: 1 - t, [b]: t });

/* ───────────── the head ───────────── */

/** A face. Lengths are for a head 23.3 cm high; `size` scales it to the person. */
export interface Face {
  size: number;
  skin: string;
  lips: string;
  brow: string;
  /** How wide the jaw is, and how strong the chin. */
  jaw: number;
  chin: number;
  nose: number;
  lipFull: number;
  cheek: number;
  eye: { x: number; y: number; r: number; up: number; low: number; tilt: number };
  browAt: { y: number; thick: number; arch: number; inner: number };
  /** Shadow of a beard, 0 to 1. */
  beard: number;
  lashes: boolean;
  /** Ears that show; long hair covers them. */
  ears: boolean;
}
// height, half width, front, back
const HEAD: [number, number, number, number][] = [
  [-0.03, 0.044, 0.026, -0.058], [-0.012, 0.042, 0.05, -0.06], [0, 0.036, 0.074, -0.064], [0.01, 0.0425, 0.085, -0.068], [0.026, 0.051, 0.0895, -0.073], [0.046, 0.0595, 0.091, -0.079], [0.07, 0.067, 0.0915, -0.087], [0.092, 0.0725, 0.0915, -0.094],
  [0.112, 0.0745, 0.0905, -0.099], [0.132, 0.0762, 0.0925, -0.102], [0.152, 0.0765, 0.0925, -0.102], [0.172, 0.0745, 0.0875, -0.099], [0.19, 0.0695, 0.0775, -0.091], [0.206, 0.06, 0.0625, -0.077], [0.22, 0.045, 0.043, -0.057], [0.229, 0.026, 0.02, -0.034], [0.2335, 0.0004, -0.0066, -0.0074],
];
const row = (y: number) => {
  let i = 0;
  while (i < HEAD.length - 2 && HEAD[i + 1][0] < y) i++;
  const [p, a, b, q] = [HEAD[Math.max(0, i - 1)], HEAD[i], HEAD[i + 1], HEAD[Math.min(HEAD.length - 1, i + 2)]];
  const t = clamp((y - a[0]) / (b[0] - a[0]));
  const cr = (k: number) => {
    const m0 = ((b[k] - p[k]) / (b[0] - p[0] || 1)) * (b[0] - a[0]);
    const m1 = ((q[k] - a[k]) / (q[0] - a[0] || 1)) * (b[0] - a[0]);
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1;
  };
  return [cr(1), cr(2), cr(3)];
};
const g = (x: number, s: number) => Math.exp(-(x * x) / (2 * s * s));

/** The shape of a particular head, in its own measures: y 0 is the chin, z 0 lies between the ears. */
export class Head {
  constructor(readonly f: Face) {}
  /** The skull at a height, looking in direction a (0 is the front, +90° their left). */
  at(a: number, y: number, out = 0): V3 {
    const [w0, zf, zb] = row(y);
    const jaw = 1 + (this.f.jaw - 1) * g(y - 0.03, 0.03);
    const w = w0 * jaw;
    const e = 2 / 2.25;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const mid = (zf + zb) / 2;
    const x = Math.sign(s) * Math.abs(s) ** e * w;
    // the widest place is behind the middle, by the ears
    const z = mid * 0.55 + (c > 0 ? (zf - mid * 0.55) * c ** e : -(mid * 0.55 - zb) * Math.abs(c) ** e);
    if (!out) return [x, y, z];
    const [y2, w2] = [clamp((y - 0.12) / 0.114), Math.hypot(x, z) || 1];
    const flat = Math.sqrt(Math.max(0, 1 - y2 ** 4));
    return [x + (x / w2) * out * flat, y + out * (1 - flat), z + (z / w2) * out * flat];
  }
  /** What the face adds in front, at a place on it. */
  relief(x: number, y: number) {
    const { f } = this;
    const ax = Math.abs(x);
    const { eye } = f;
    let z = 0;
    // the hollow of the eye, the brow over it, the cheek under it
    z -= 0.0135 * Math.exp(-(((ax - eye.x) / 0.0185) ** 2) - ((y - eye.y) / 0.0125) ** 2);
    z += 0.0042 * g(ax - 0.026, 0.02) * g(y - (eye.y + 0.021), 0.0075);
    z += f.cheek * 0.0062 * g(ax - 0.043, 0.0155) * g(y - 0.083, 0.0135);
    z -= 0.0035 * g(ax - 0.05, 0.012) * g(y - 0.052, 0.014);
    // the nose: bridge, tip, wings
    const t = clamp((eye.y + 0.012 - y) / (eye.y + 0.012 - 0.079));
    if (y > 0.06 && y < eye.y + 0.026) {
      const high = y >= 0.079 ? lerp(0.0055, 0.0215, t ** 1.2) : 0.0215 * smooth(y, 0.066 + ax * 0.12, 0.0795);
      const thick = lerp(0.0054, 0.0078, t) * f.nose;
      z += high * f.nose * Math.exp(-((ax / thick) ** 2) * 0.62) * smooth(eye.y + 0.026 - y, 0, 0.014);
    }
    z += 0.0045 * f.nose * g(ax, 0.0085) * g(y - 0.0805, 0.0062);
    z += 0.0085 * f.nose * g(ax - 0.0118 * f.nose, 0.0038) * g(y - 0.0772, 0.0048);
    // the mouth: a smile lifts its corners
    const line = this.mouth(x);
    const wide = 0.029;
    const in_ = smooth(wide - ax, -0.002, 0.012);
    const bow = 0.0052 * f.lipFull * (1 - 0.25 * g(ax, 0.0035));
    z += in_ * (0.0052 * g(y - (line + bow), 0.0038) + 0.0064 * g(y - (line - 0.0068 * f.lipFull), 0.0046));
    z -= in_ * 0.0052 * g(y - line, 0.0013);
    z -= 0.0026 * g(ax - 0.0295, 0.0035) * g(y - (this.mouth(0.028) + 0.0005), 0.004);
    // from the nose to the corner of the mouth, and the philtrum
    const fold = 0.019 + (0.078 - y) * 0.42;
    z -= 0.0016 * g(ax - fold, 0.0032) * smooth(y, 0.046, 0.056) * smooth(0.083 - y, 0, 0.01);
    z -= 0.001 * g(ax, 0.0028) * g(y - 0.0625, 0.004);
    // under the lip, and the chin
    z -= 0.0034 * g(ax, 0.017) * g(y - 0.029, 0.0052);
    z += 0.0062 * f.chin * g(ax, 0.0165) * g(y - 0.0125, 0.0105);
    return z;
  }
  mouth(x: number) {
    return 0.0455 + (Math.abs(x) / 0.029) ** 2 * 0.0088;
  }
  /** The front of the face at x and y. */
  front(x: number, y: number, out = 0): V3 {
    const [w0, zf, zb] = row(y);
    const w = w0 * (1 + (this.f.jaw - 1) * g(y - 0.03, 0.03));
    const mid = ((zf + zb) / 2) * 0.55;
    const z = mid + (zf - mid) * Math.max(0, 1 - Math.min(1, Math.abs(x) / w) ** 2.25) ** (1 / 2.25);
    return [x, y, z + this.relief(x, y) + out];
  }
}

const mixc = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, clamp(t));

/** Head, neck, ears, eyes with lids that close, brows, lips. `o` is where the chin is over the ground. */
export function makeHead(k: Skin, F: Frame, face: Face, low: boolean) {
  const head = new Head(face);
  const s = face.size;
  const put = (p: V3): V3 => [p[0] * s, F.chin + p[1] * s, p[2] * s + 0.012];
  const [skin, lips, dark, red] = [new THREE.Color(face.skin), new THREE.Color(face.lips), new THREE.Color(face.skin).multiplyScalar(0.42), new THREE.Color(face.skin).lerp(new THREE.Color("#b0402c"), 0.35)];
  const { eye } = face;

  /* the skull: most of its columns are spent on the face, and its rows are closest at the mouth and nose */
  const [cols, rows] = low ? [57, 52] : [97, 104];
  k.sheet(cols, rows, true, (u, v) => {
    const q = (u - 0.5) * 2;
    const a = Math.PI * (0.36 * q + 0.64 * q ** 3);
    const y = v < 0.12 ? lerp(-0.03, 0.012, v / 0.12) : v < 0.78 ? lerp(0.012, 0.145, (v - 0.12) / 0.66) : 0.145 + (0.2335 - 0.145) * Math.sin(((v - 0.78) / 0.22) * Math.PI * 0.5);
    const p = head.at(a, Math.min(y, 0.2335));
    const facing = smooth(Math.cos(a), 0.12, 0.5);
    p[2] += head.relief(p[0], p[1]) * facing;
    const [x, ax] = [p[0], Math.abs(p[0])];
    // colour: lips, a blush, warm nose and ears, darker round the eyes and in the folds
    const line = head.mouth(x);
    const lip = facing * smooth(0.029 - ax, 0, 0.003) * (y > line ? smooth(0.0098 * face.lipFull * (1 - (ax / 0.03) ** 2) * (1 - 0.18 * g(ax, 0.003)) - (y - line), -0.0008, 0.0012) : smooth(0.0112 * face.lipFull * (1 - (ax / 0.0285) ** 2) - (line - y), -0.001, 0.0016));
    let c = mixc(skin, red, facing * (0.42 * face.cheek * g(ax - 0.043, 0.014) * g(y - 0.079, 0.012) + 0.3 * g(ax, 0.011) * g(y - 0.079, 0.007)));
    c = mixc(c, dark, facing * (0.34 * Math.exp(-(((ax - eye.x) / 0.019) ** 2) - ((y - eye.y + 0.001) / 0.0125) ** 2) + 1.0 * g(ax - 0.0066 * face.nose, 0.0026) * g(y - 0.0708, 0.0017) + 0.2 * g(y - 0.029, 0.004) * g(ax, 0.015)) + 0.45 * smooth(0.008 - y, 0, 0.03));
    c = mixc(c, lips, lip);
    c = mixc(c, dark, 0.85 * facing * smooth(0.0292 - ax, 0, 0.004) * g(y - line, 0.0011));
    // the beard: along the jaw, over the lip and round the chin
    const jaw = smooth(0.05 + 0.055 * smooth(ax, 0.045, 0.066) - y, -0.006, 0.014) * smooth(Math.cos(a), -0.3, 0.1);
    const lipHair = g(y - 0.0605, 0.0052) * smooth(0.031 - ax, 0, 0.006) * (1 - 0.4 * g(ax, 0.0025));
    const beard = face.beard * clamp(Math.max(jaw * (1 - 0.45 * g(ax - 0.03, 0.01) * g(y - 0.048, 0.01)), lipHair * 1.05, 0.95 * g(ax, 0.013) * smooth(0.036 - y, 0, 0.012))) * (1 - lip) * facing ** 0.4;
    return { p: new THREE.Vector3(...put([p[0], p[1], p[2]])), w: y < 0 ? pair("head", "neck", smooth(-y, 0, 0.03) * 0.7) : one("head"), c, kind: 1 + 0.9 * beard };
  });

  /* the neck goes down inside collar and scarf */
  const n0 = F.neck - 0.05;
  const thick = 0.052 * (face.beard ? 1.1 : 0.94);
  k.loft([
    { at: [0, F.chin + 0.045 * s, -0.012], x: thick, z: thick * 1.05, w: one("head") },
    { at: [0, F.chin - 0.03, -0.016], x: thick, z: thick * 1.02, w: pair("neck", "head", 0.4) },
    { at: [0, F.neck + 0.01, -0.022], x: thick * 1.08, z: thick * 1.08, w: one("neck") },
    { at: [0, n0, -0.026], x: thick * 1.5, z: thick * 1.3, w: one("chest") },
  ], { c: `#${skin.clone().multiplyScalar(0.72).getHexString()}`, kind: K.skin, round: low ? 10 : 18, fine: 2 });

  for (const e of [1, -1]) {
    /* ears */
    const ear = (fx: number, fy: number, out: number): V3 => {
      const base = head.at((e * Math.PI) / 2 + e * 0.12, 0.093 + fy);
      return put([base[0] + e * (out - 0.004), base[1], base[2] - 0.012 + fx]);
    };
    const rim: Ring[] = [[0.006, -0.026, 0.003], [-0.003, -0.022, 0.007], [-0.011, -0.004, 0.0125], [-0.014, 0.014, 0.016], [-0.008, 0.027, 0.0165], [0.003, 0.029, 0.012], [0.009, 0.02, 0.006], [0.009, 0.008, 0.003]].map(([x, y, o], i) => ({ at: ear(x, y, o), x: i === 0 ? 0.0062 : 0.0036, z: i === 0 ? 0.0055 : 0.0036, w: one("head") }));
    if (face.ears) k.loft(rim, { c: `#${red.getHexString()}`, kind: K.skin, round: low ? 5 : 8, fine: low ? 1 : 3, along: true, side: [e, 0, 0], closed: true });
    if (face.ears) k.sheet(low ? 5 : 9, low ? 5 : 9, false, (u, v) => {
      const [x, y] = [(u - 0.5) * 0.023, (v - 0.5) * 0.054];
      const r = Math.min(1, Math.hypot(x / 0.0115, y / 0.027));
      return { p: new THREE.Vector3(...ear(x * 0.9 - 0.003, y * 0.92 + 0.002, 0.0055 + 0.004 * r + (0.5 - u) * 0.009)), w: one("head"), c: mixc(dark, red, 0.35 + 0.65 * r), kind: K.skin };
    });

    /* the eye, its two lids and its lashes */
    const [cx, cy] = [e * eye.x, eye.y];
    const cz = head.front(e * eye.x, eye.y)[2] - eye.r * 0.52;
    const ball = (az: number, el: number, r: number): V3 => put([cx + Math.sin(az) * Math.cos(el) * r, cy + Math.sin(el) * r, cz + Math.cos(az) * Math.cos(el) * r]);
    const n = low ? 10 : 18;
    k.sheet(n + 1, n + 1, false, (u, v) => {
      const [az, el] = [(u - 0.5) * 2.9, (v - 0.5) * 2.4];
      return { p: new THREE.Vector3(...ball(az, el, eye.r)), w: one("head"), c: "#ffffff", kind: K.eye, uv: [Math.sin(az - e * 0.2) * Math.cos(el), Math.sin(el - 0.01)] };
    });
    // az runs to their left; `out` is towards the ear
    const almond = (az: number) => Math.max(0, Math.cos(clamp(az, -1.16, 1.16) * 1.3)) ** 0.72;
    const tilt = (az: number) => az * e * eye.tilt;
    const upper = (az: number) => tilt(az) + eye.up * almond(az) * (1 + 0.1 * az * e) - 0.03;
    const lower = (az: number) => tilt(az) - eye.low * almond(az) - 0.03;
    const lid = `#${skin.clone().lerp(dark, 0.2).getHexString()}`;
    const lash = new THREE.Color("#0d0908");
    k.sheet(n + 1, low ? 5 : 8, false, (u, v) => {
      const az = (0.5 - u) * 3.0;
      const el = lerp(upper(az), 1.35, v ** 1.2);
      return { p: new THREE.Vector3(...ball(az, el, eye.r * (1.075 + 0.05 * Math.sin(v * 3)))), w: v > 0.75 ? pair("lid", "head", smooth(v, 0.75, 1)) : one("lid"), c: v < 0.1 ? lash : lid, kind: K.skin };
    });
    k.sheet(n + 1, low ? 4 : 6, false, (u, v) => {
      const az = (u - 0.5) * 3.0;
      const el = lerp(lower(az), -1.3, v);
      return { p: new THREE.Vector3(...ball(az, el, eye.r * (1.05 + 0.05 * v))), w: one("head"), c: v < 0.1 ? mixc(skin, dark, face.lashes ? 0.8 : 0.5) : lid, kind: K.skin };
    });
    k.sheet(n + 1, 3, false, (u, v) => {
      const az = (0.5 - u) * 2.55;
      const long = (face.lashes ? 0.3 : 0.12) * almond(az) ** 0.5 * (1 + 0.5 * clamp(az * e));
      return { p: new THREE.Vector3(...ball(az * (1 + v * 0.06), upper(az) + v * long * 0.62, eye.r * (1.08 + v * long))), w: one("lid"), c: lash, kind: K.hair, uv: [u, v] };
    });

    /* the brow: a flat lock of short hair, thin at its end */
    const { browAt: b } = face;
    const brow: Ring[] = [0, 0.18, 0.4, 0.65, 0.85, 1].map((t) => {
      const x = e * lerp(b.inner, 0.054, t);
      const y = b.y + b.arch * Math.sin((0.22 + 0.7 * t) * Math.PI * 0.8) - 0.0062 * smooth(t, 0.6, 1);
      return { at: put(head.front(x, y, 0.0004)), x: b.thick * [0.55, 0.95, 1.05, 0.86, 0.52, 0.14][Math.round(t * 5.4)] * s, z: 0.0017, w: one("head") };
    });
    k.loft(brow, { c: face.brow, kind: K.hair, round: 7, fine: 3, along: true, side: [0, 1, 0], closed: true, uv: 0.12 });
  }
  return { head, put };
}

/* ───────────── hands, legs and boots ───────────── */

/** A relaxed hand hanging from the wrist, its palm to the thigh. */
export function makeHand(k: Skin, F: Frame, s: 1 | -1, at: V3, size: number, skin: string, low: boolean) {
  const hand = one(`hand${L(s)}` as Bone);
  const fore = one(`fore${L(s)}` as Bone);
  const q = (x: number, y: number, z: number): V3 => [at[0] - s * x * size, at[1] - y * size, at[2] + z * size];
  const n = low ? 7 : 12;
  k.loft([
    { at: q(0, -0.07, 0), x: 0.021 * size, z: 0.027 * size, w: fore }, { at: q(0, -0.012, 0), x: 0.0185 * size, z: 0.0255 * size, w: { ...pairOf(fore, hand, 0.4) } }, { at: q(0.001, 0.02, 0.002), x: 0.018 * size, z: 0.032 * size, w: hand },
    { at: q(0.003, 0.05, 0.002), x: 0.0165 * size, z: 0.0405 * size, sq: 2.6, w: hand }, { at: q(0.006, 0.08, 0), x: 0.0145 * size, z: 0.0415 * size, sq: 2.8, w: hand }, { at: q(0.009, 0.094, -0.001), x: 0.0095 * size, z: 0.037 * size, sq: 2.6, w: hand },
  ], { c: skin, kind: K.skin, round: n + 4, fine: low ? 1 : 2, closed: true });
  const finger = (z: number, y: number, long: number, thick: number, curl: number, spread: number) => {
    const pts: Ring[] = [];
    let [px, py, a] = [0.007, y, 0.12];
    for (let i = 0; i < 5; i++) {
      pts.push({ at: q(px, py, z + spread * (i / 4)), x: thick * [1, 1.04, 0.95, 0.9, 0.72][i] * size, z: thick * [1, 1.04, 0.95, 0.88, 0.68][i] * size, w: hand });
      const step = (long / 4) * [1.1, 1.05, 1, 0.85, 0][i];
      (px += Math.sin(a) * step), (py += Math.cos(a) * step), (a += curl);
    }
    k.loft(pts, { c: skin, kind: K.skin, round: low ? 5 : 8, fine: low ? 1 : 2, along: true, side: [0, 0, 1], closed: true, tint: (_p, _a, t) => (t > 0.93 ? new THREE.Color(skin).lerp(new THREE.Color("#c98a72"), 0.4) : null) });
  };
  [[0.0295, 0.086, 0.07, 0.0087, 0.2, 0.004], [0.0102, 0.092, 0.078, 0.009, 0.24, 0.001], [-0.0095, 0.09, 0.072, 0.0086, 0.29, -0.002], [-0.0285, 0.082, 0.057, 0.0076, 0.32, -0.006]].forEach(([z, y, l, t, c, d]) => finger(z, y, l, t, c, d));
  k.loft([[0.002, 0.022, 0.02, 0.0125], [0.008, 0.044, 0.037, 0.0122], [0.013, 0.066, 0.046, 0.0105], [0.017, 0.086, 0.05, 0.0095], [0.02, 0.1, 0.0505, 0.0072]].map(([x, y, z, r]) => ({ at: q(x, y, z), x: r * size, z: r * size, w: hand })), { c: skin, kind: K.skin, round: low ? 5 : 8, fine: low ? 1 : 2, along: true, side: [0, 0, 1], closed: true });
}
const pairOf = (a: Weights, b: Weights, t: number): Weights => ({ [Object.keys(a)[0]]: 1 - t, [Object.keys(b)[0]]: t });

/** Trousers: two legs and the seat. `fit` 1 is slim. */
export function makeTrousers(k: Skin, F: Frame, c: string, fit: number, low: boolean, seat: number) {
  const H = F.ankle + F.shin + F.thigh;
  const kn = F.ankle + F.shin;
  const round = low ? 12 : 26;
  const crease = (p: THREE.Vector3, a: number) => {
    // folds behind the knee, at the hem and where the leg begins
    const at = Math.exp(-(((p.y - kn) / 0.07) ** 2)) * 0.0035 + Math.exp(-(((p.y - 0.2) / 0.07) ** 2)) * 0.0045 + Math.exp(-(((p.y - H + 0.09) / 0.06) ** 2)) * 0.003;
    return at * Math.sin(p.y * 95 + Math.cos(a) * 2.2 + p.x * 20) + noise(p.x * 30, p.y * 14, p.z * 30) * 0.0016;
  };
  for (const s of [1, -1] as const) {
    const [th, sh] = [`thigh${L(s)}`, `shin${L(s)}`] as Bone[];
    const x = (v: number) => s * F.wide * v;
    k.loft([
      { at: [x(0.92), H + 0.05, -0.012], x: 0.078 * fit, z: 0.088 * seat, w: pair("pelvis", th, 0.25) },
      { at: [x(0.98), H - 0.03, -0.008], x: 0.0915 * fit, z: 0.102 * seat, w: pair("pelvis", th, 0.6) },
      { at: [x(1), H - 0.12, 0], x: 0.086 * fit, z: 0.091 * seat, w: pair("pelvis", th, 0.95) },
      { at: [x(1.0), H - 0.24, 0.004], x: 0.073 * fit, z: 0.077 * fit, w: one(th) },
      { at: [x(1.0), kn + 0.07, 0.006], x: 0.058 * fit, z: 0.062 * fit, w: pair(th, sh, 0.05) },
      { at: [x(1.0), kn, 0.008], x: 0.0545 * fit, z: 0.0585 * fit, w: pair(th, sh, 0.5) },
      { at: [x(1.0), kn - 0.07, 0], x: 0.0535 * fit, z: 0.058 * fit, w: pair(th, sh, 0.95) },
      { at: [x(1.0), kn - 0.15, -0.008], x: 0.053 * fit, z: 0.058 * fit, w: one(sh) },
      { at: [x(1.0), 0.23, -0.006], x: 0.0545 * fit, z: 0.0605 * fit, w: one(sh) },
      { at: [x(1.0), 0.15, -0.004], x: 0.058 * fit, z: 0.064 * fit, w: one(sh) },
      { at: [x(1.0), 0.147, -0.004], x: 0.05 * fit, z: 0.056 * fit, w: one(sh) },
    ], { c, kind: K.twill, round, fine: low ? 2 : 5, bump: crease });
  }
  const both = (t: number) => (p: THREE.Vector3): Weights => ({ pelvis: 1 - t, thighL: t * smooth(p.x, -0.05, 0.05), thighR: t * (1 - smooth(p.x, -0.05, 0.05)) });
  k.loft([
    { at: [0, F.waist + 0.03, 0], x: 0.128 * seat, z: 0.092 * seat, w: one("pelvis") }, { at: [0, H + 0.06, -0.006], x: 0.152 * seat, z: 0.102 * seat, sq: 2.3, w: one("pelvis") },
    { at: [0, H - 0.02, -0.012], x: 0.164 * seat, z: 0.107 * seat, sq: 2.4, w: one("pelvis") }, { at: [0, H - 0.05, -0.008], x: 0.14 * seat, z: 0.092 * seat, sq: 2.2, w: one("pelvis") }, { at: [0, H - 0.066, -0.004], x: 0.06, z: 0.05, w: one("pelvis") },
  ], { c, kind: K.twill, round: round + 6, fine: low ? 1 : 3, closed: true, weigh: (p) => both(clamp((H + 0.02 - p.y) / 0.13) * 0.55)(p) });
}

/** A boot on its sole. Lengths before and behind the ankle; `heel` lifts the heel of a lady's boot. */
export function makeBoot(k: Skin, F: Frame, s: 1 | -1, o: { c: string; sole: string; long: number; wide: number; heel: number; laces: boolean }, low: boolean) {
  const x = s * F.wide;
  const [ft, toe, sh] = [`foot${L(s)}`, `toe${L(s)}`, `shin${L(s)}`] as Bone[];
  const w = (z: number) => pair(ft, toe, smooth(z, F.ball - 0.018, F.ball + 0.018));
  const n = low ? 10 : 20;
  const [b, f] = [-F.heel - 0.016, o.long];
  const h = o.heel;
  const at = (t: number) => lerp(b, f, t);
  // the upper, from heel to toe: each ring stands across the foot
  const side = s * 0.006;
  const up: [number, number, number, number][] = [[0, 0.024, 0.085, 0], [0.09, 0.034, 0.1, 0], [0.26, 0.036, 0.108, 0], [0.42, 0.037, 0.092, 0.2], [0.58, 0.043, 0.072, 0.6], [0.74, 0.047, 0.059, 1], [0.88, 0.042, 0.05, 1], [0.97, 0.027, 0.04, 0.6], [1, 0.012, 0.03, 0.3]];
  k.loft(up.map(([t, wide, top, out]) => {
    const base = 0.018 + h * (1 - smooth(t, 0.22, 0.6));
    return { at: [x + side * out, (base + top + h * (1 - smooth(t, 0.3, 0.7)) * 0.4) / 2, at(t)], x: wide * o.wide, z: (top + h * 0.4 * (1 - smooth(t, 0.3, 0.7)) - base) / 2, sq: 2.5, w: w(at(t)) };
  }), { c: o.c, kind: K.leather, round: n, fine: low ? 1 : 3, along: true, side: [1, 0, 0], closed: true, uv: 1, bump: (p) => 0.0016 * Math.sin(p.z * 190) * g(p.z - F.ball + 0.03, 0.02) * smooth(p.y, 0.04, 0.06) });
  // the shaft
  k.loft([
    { at: [x, 0.215, -0.008], x: 0.047 * o.wide, z: 0.052, w: one(sh) }, { at: [x, 0.16, -0.008], x: 0.045 * o.wide, z: 0.051, w: one(sh) }, { at: [x, 0.115, -0.006], x: 0.041 * o.wide, z: 0.05, w: pair(ft, sh, 0.55) }, { at: [x, 0.075, 0.002], x: 0.037 * o.wide, z: 0.054, w: one(ft) }, { at: [x, 0.05, 0.004], x: 0.033 * o.wide, z: 0.05, w: one(ft) },
  ], { c: o.c, kind: K.leather, round: n, fine: low ? 1 : 3, bump: (p) => 0.0018 * Math.sin(p.y * 170 + p.z * 30) * g(p.y - 0.115, 0.022) });
  // the sole, bent up a little at the toe, and the heel
  const line: [number, number, number][] = [[-0.005, 0.02, 0], [0.1, 0.034, 0], [0.3, 0.031, 0], [0.5, 0.038, 0.35], [0.72, 0.048, 1], [0.88, 0.043, 1], [0.98, 0.027, 0.6], [1.015, 0.01, 0.3]];
  k.loft(line.map(([t, wide, out]) => ({ at: [x + side * out, 0.011 + h * (1 - smooth(t, 0.24, 0.58)) + 0.004 * smooth(t, 0.8, 1), at(t)], x: (wide + 0.004) * o.wide, z: 0.011, sq: 5, w: w(at(t)) })), { c: o.sole, kind: K.plain, round: low ? 8 : 14, fine: low ? 1 : 3, along: true, side: [1, 0, 0], closed: true });
  const hz = b + 0.036;
  k.loft([{ at: [x, 0.02 + h, hz], x: 0.034 * o.wide, z: 0.036, sq: 2.6, w: one(ft) }, { at: [x, 0.012, hz], x: 0.031 * o.wide, z: 0.031, sq: 2.6, w: one(ft) }, { at: [x, 0.0005, hz], x: 0.031 * o.wide, z: 0.031, sq: 2.6, w: one(ft) }, { at: [x, 0, hz], x: 0.001, z: 0.001, w: one(ft) }], { c: o.sole, kind: K.plain, round: low ? 8 : 14, fine: 1 });
  if (o.laces && !low) for (let i = 0; i < 5; i++) {
    const [y, z] = [0.092 + i * 0.022, 0.066 - i * 0.0085];
    const ww = i < 1 ? one(ft) : i < 3 ? pair(ft, sh, 0.4) : one(sh);
    for (const d of [-1, 1]) k.loft([-1, -0.3, 0.3, 1].map((t) => ({ at: [x + t * 0.018, y + d * t * 0.006, z - Math.abs(t) * 0.007], x: 0.0022, z: 0.0022, w: ww })), { c: "#c9a878", kind: K.plain, round: 5, fine: 1, along: true, side: [0, 1, 0] });
  } else if (!o.laces) {
    // a zip on the inside and a little strap round the ankle
    k.loft([{ at: [x, 0.128, -0.007], x: 0.0465 * o.wide, z: 0.0545, w: pair(ft, sh, 0.6) }, { at: [x, 0.112, -0.005], x: 0.0455 * o.wide, z: 0.0545, w: pair(ft, sh, 0.5) }], { c: o.c, kind: K.leather, round: n, fine: 2, bump: () => 0.0015 });
    k.ball([0.004, 0.009, 0.009], [x + s * 0.047 * o.wide, 0.12, -0.006], pair(ft, sh, 0.55), "#d6a24a", K.metal, 8);
  }
}

/* ───────────── a lock of hair ───────────── */

/** Flat, tapering, following the points it is given; the weights go with each point. */
export function lock(k: Skin, pts: { p: V3; w: Weights }[], wide: number, thick: number, c: string, o: { low: boolean; side?: V3; root?: number; tip?: number; seed?: number }) {
  const n = pts.length;
  k.loft(pts.map(({ p, w }, i) => {
    const t = i / (n - 1);
    const body = Math.min(1, (o.root ?? 0.55) + t * 1.6) * (1 - smooth(t, 0.55, 1) * (1 - (o.tip ?? 0.12)));
    return { at: p, x: wide * body, z: thick * body, w };
  }), { c, kind: K.hair, round: o.low ? 5 : 7, fine: o.low ? 1 : 2, along: true, side: o.side ?? [1, 0, 0], closed: true, uv: 0.4 + (o.seed ?? 0) * 0.01 });
}
