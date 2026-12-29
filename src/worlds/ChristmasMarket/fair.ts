import * as THREE from "three";
import { Kit, move, solid, type V3 } from "../WinterVillage/kit";
import { bulbs, type Bulb } from "../WinterVillage/look";
import { Dust } from "../WinterVillage/moving";
import { rrect } from "../WinterVillage/plan";
import { glassMaterial, movingMaterial, pack } from "./material";
import { CAROUSEL, GATE, HALT, LANTERNS, RINK, SNOWMEN, TRACK } from "./plan";
import { BULB, drift, lantern, ringWreath, swag, type Build } from "./stalls";
import { LID, makeHat } from "./square";
import { HUE, S, bow, facetStar, holly, lathe, leaf, lit, rod, seg, some } from "./surface";

const TAU = Math.PI * 2;
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);

/** Somewhere a person can sit: where the seat is and which way it looks. */
export interface Seat { p: THREE.Vector3; turn: number }

/* ───────────── carousel ───────────── */

const DECK = 0.34;
const HORSES = [...Array.from({ length: 8 }, (_, i) => ({ r: 4.55, a: (i / 8) * TAU, ph: i * 2.2 })), ...Array.from({ length: 6 }, (_, i) => ({ r: 2.95, a: (i / 6) * TAU + 0.3, ph: i * 1.9 + 1 }))];

/** A carved and painted galloper, looking towards +z, its saddle at y = 0. */
function horse(i: number) {
  const k = new Kit();
  const coat = ["#f2ead9", "#5b3a26", "#d9d5cf", "#2f2723", "#c79a62", "#f2ead9", "#8a5a38"][i % 7];
  const mane = ["#c79a4a", "#1d1512", "#f3efe6", "#e8dcc4", "#f3efe6", "#7a3a22", "#241a16"][i % 7];
  const cloth = [HUE.red, HUE.blue, HUE.green, "#7a3a6a", "#a0522d"][i % 5];
  const c = [coat, S.gloss] as const;
  k.ball(0.25, 0, -0.22, -0.02, ...c, [0.82, 0.92, 1.75], 20).ball(0.24, 0, -0.17, 0.3, ...c, [0.8, 1.05, 0.9], 16).ball(0.25, 0, -0.17, -0.33, ...c, [0.86, 1.02, 0.95], 16);
  k.add(rod([[0, -0.1, 0.38], [0, 0.17, 0.55], [0, 0.44, 0.66]], 0.115, 12, 10), ...c).ball(0.125, 0, 0.45, 0.68, ...c, [0.78, 1, 1.05], 14).add(rod([[0, 0.46, 0.7], [0, 0.36, 0.9], [0, 0.29, 0.99]], 0.074, 8, 10), ...c).ball(0.078, 0, 0.28, 0.99, ...c, [0.9, 0.95, 0.95], 12);
  for (const s of [-1, 1]) {
    k.add(new THREE.ConeGeometry(0.035, 0.12, seg(8)), ...c, [s * 0.055, 0.6, 0.63], [-0.2, 0, s * -0.15]).ball(0.021, s * 0.082, 0.47, 0.76, "#171310", S.gloss, [0.6, 1, 1], 9).ball(0.012, s * 0.05, 0.29, 1.05, "#5a2a22", S.satin, [1, 1, 1], 6);
    // legs in full gallop
    const leg = (z: number, a: V3, b: V3) => {
      k.add(rod([[s * 0.12, -0.28, z], a, b], 0.052, 10, 8), ...c);
      k.tube(0.045, 0.062, 0.085, b[0], b[1] - 0.02, b[2], HUE.dark, S.gloss, 10).add(new THREE.TorusGeometry(0.052, 0.014, 5, 12).rotateX(Math.PI / 2), HUE.gold, S.foil, [b[0], b[1] + 0.05, b[2]]);
    };
    leg(0.36, [s * 0.13, -0.42, s > 0 ? 0.66 : 0.56], [s * 0.13, -0.68, s > 0 ? 0.6 : 0.42]);
    leg(-0.38, [s * 0.14, -0.52, s > 0 ? -0.42 : -0.52], [s * 0.14, -0.78, s > 0 ? -0.7 : -0.8]);
    // saddle cloth with a gold hem and jewels
    k.add(new THREE.SphereGeometry(0.262, seg(16), 8, 0, TAU, 0, 1.75).scale(0.84, 0.95, 1.08), cloth, S.satin, [0, -0.215, -0.04]);
    for (let j = 0; j < 6; j++) k.ball(0.019, s * 0.218, -0.27, -0.27 + j * 0.095, j % 2 ? HUE.gold : ["#58b0e0", "#e05a6a", "#66d08a"][i % 3], S.gloss, [0.6, 1, 1], 8);
    k.add(rod([[s * 0.2, -0.15, 0.1], [s * 0.22, -0.32, 0.12]], 0.009, 3, 5), HUE.dark, S.satin).add(new THREE.TorusGeometry(0.045, 0.01, 5, 14).rotateY(Math.PI / 2), HUE.gold, S.brass, [s * 0.225, -0.37, 0.12]);
    k.add(rod([[s * 0.075, 0.33, 0.95], [s * 0.1, 0.44, 0.78], [s * 0.09, 0.56, 0.66]], 0.011, 8, 5), cloth, S.satin).add(rod([[s * 0.07, 0.31, 0.97], [s * 0.13, 0.22, 0.66], [s * 0.07, 0.1, 0.3]], 0.0085, 12, 5), HUE.gold, S.foil);
  }
  k.ball(0.17, 0, -0.03, -0.05, "#6b3a22", S.gloss, [0.95, 0.35, 1.35], 14).ball(0.11, 0, 0.03, -0.25, "#6b3a22", S.gloss, [1.2, 0.75, 0.4], 12).ball(0.05, 0, 0.03, 0.15, HUE.gold, S.brass, [1, 1.2, 0.8], 9);
  k.add(new THREE.TorusGeometry(0.232, 0.028, 7, seg(22)).scale(0.8, 1.02, 1).rotateX(-0.25), cloth, S.satin, [0, -0.13, 0.37]);
  for (let j = -2; j <= 2; j++) k.add(facetStar(0.036, 0.014), HUE.gold, S.foil, [j * 0.075, -0.3 + Math.abs(j) * 0.035, 0.565 - Math.abs(j) * 0.05], [0, j * 0.5, 0]);
  // carved locks
  for (let j = 0; j < 9; j++) k.add(rod([[0.0, 0.6 - j * 0.066, 0.6 - j * 0.038], [j % 2 ? 0.1 : -0.1, 0.52 - j * 0.07, 0.5 - j * 0.036], [j % 2 ? 0.12 : -0.12, 0.42 - j * 0.066, 0.48 - j * 0.03]], 0.031, 7, 6), mane, S.satin);
  for (let j = 0; j < 4; j++) k.add(rod([[0, -0.03, -0.5], [(j - 1.5) * 0.04, -0.01, -0.7], [(j - 1.5) * 0.07, -0.22, -0.84], [(j - 1.5) * 0.09, -0.45, -0.78 - (j % 2) * 0.09]], 0.037, 12, 7), mane, S.satin);
  k.add(rod([[0, 0.6, 0.66], [0.02, 0.6, 0.78], [0, 0.52, 0.83]], 0.03, 6, 6), mane, S.satin);
  if (i % 2) holly(k, 0.115, 0.55, 0.62, 0.15);
  else for (let j = 0; j < 3; j++) k.ball(0.04, 0.09 + j * 0.012, 0.54 - j * 0.06, 0.6 + j * 0.05, ["#e58aa0", HUE.cream, "#e0ac4e"][j], S.satin, [1, 1, 1], 9);
  return k.build();
}

export class Carousel {
  readonly group = new THREE.Group();
  /** What turns: deck, roof, horses, riders. */
  private round = new THREE.Group();
  private pinion: THREE.Mesh;
  private horses: THREE.BatchedMesh;
  private ids: number[];
  angle = 0;
  speed = 0.2;
  readonly seats: Seat[] = HORSES.map(() => ({ p: new THREE.Vector3(), turn: 0 }));

  constructor() {
    this.group.position.set(CAROUSEL.x, 0, CAROUSEL.z);
    const k = new Kit();
    const R = CAROUSEL.r;
    // the deck: planks in rings, a painted rim
    k.tube(R - 0.05, R - 0.05, 0.1, 0, DECK - 0.05, 0, "#8a5a35", S.wood, seg(56));
    for (const [r, c] of [[R - 0.08, HUE.gold], [3.75, "#5d3a24"], [2.1, HUE.gold]] as const) k.add(new THREE.TorusGeometry(r, 0.035, 5, seg(56)).rotateX(Math.PI / 2), c, S.satin, [0, DECK, 0]);
    // the middle: mirrors and painted panels round the column
    const n = 10;
    k.tube(0.95, 1.1, 3.9, 0, DECK + 1.95, 0, HUE.deep, S.satin, n);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      k.frame = move(Math.sin(a) * 0.985, 0, Math.cos(a) * 0.985, a);
      k.box(0.5, 1.5, 0.02, 0, 1.75, 0.035, i % 2 ? "#cfdcf0" : "#24548a", i % 2 ? S.mirror : S.satin, 0);
      if (!(i % 2)) {
        for (let j = 0; j < 3; j++) k.add(new THREE.ConeGeometry(0.17 - j * 0.035, 0.24, seg(9)).scale(1, 1, 0.3), HUE.green, S.leaf, [0, 1.35 + j * 0.15, 0.06]);
        k.add(facetStar(0.07, 0.02), HUE.gold, S.foil, [0, 1.88, 0.07]).ball(0.09, 0.14, 2.2, 0.05, HUE.cream, S.satin, [1, 1, 0.2], 10);
      }
      for (const s of [-1, 1]) k.box(0.035, 1.6, 0.05, s * 0.27, 1.75, 0.05, HUE.gold, S.foil, 0.01);
      for (const y of [0.97, 2.53]) k.box(0.6, 0.06, 0.06, 0, y, 0.05, HUE.gold, S.foil, 0.01);
      k.add(solid([[-0.27, 0], [0.27, 0], [0.18, 0.2], [0, 0.32], [-0.18, 0.2]], 0.03, 0.005), HUE.gold, S.foil, [0, 2.58, 0.05]);
    }
    k.frame = new THREE.Matrix4();
    // poles, one through every horse, twisted like barley sugar
    for (const h of HORSES) {
      const [x, z] = [Math.cos(h.a) * h.r, Math.sin(h.a) * h.r];
      k.tube(0.032, 0.032, 3.75, x, DECK + 1.9, z, HUE.brass, S.brass, 9);
      k.add(rod(Array.from({ length: 38 }, (_, i): V3 => [x + Math.cos(i * 0.9) * 0.034, DECK + 0.05 + i * 0.099, z + Math.sin(i * 0.9) * 0.034]), 0.011, 100, 4), "#f0c468", S.brass);
      // the crank above it that would lift it
      const [cx, cz] = [Math.cos(h.a), Math.sin(h.a)];
      k.add(rod([[cx * 0.9, 4.28, cz * 0.9], [cx * (h.r - 0.25), 4.28, cz * (h.r - 0.25)], [cx * (h.r - 0.12), 4.14, cz * (h.r - 0.12)], [x, 4.14, z]], 0.028, 14, 6), HUE.steel, S.brass);
    }
    // the roof: striped cloth in panels, painted rounding boards with a mirror in each
    const p = 16;
    for (let i = 0; i < p; i++) {
      const [a0, a1] = [(i / p) * TAU, ((i + 1) / p) * TAU];
      const at = (a: number, r: number, y: number) => [Math.sin(a) * r, y, Math.cos(a) * r];
      const rings: [number, number][] = [[R + 0.15, 4.62], [R * 0.66, 5.2], [R * 0.33, 5.9], [0.32, 6.65]];
      const pos: number[] = [];
      for (let j = 0; j < 3; j++) {
        const [[r0, y0], [r1, y1]] = [rings[j], rings[j + 1]];
        const [A, B, C, D] = [at(a0, r0, y0), at(a1, r0, y0), at(a1, r1, y1), at(a0, r1, y1)];
        pos.push(...A, ...B, ...C, ...A, ...C, ...D, ...A, ...C, ...B, ...A, ...D, ...C);
      }
      const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      k.add(g, i % 2 ? HUE.cream : "#b3202f", S.cloth);
      const a = (a0 + a1) / 2;
      const w = 2 * Math.tan(Math.PI / p) * (R + 0.08);
      k.frame = move(Math.sin(a) * (R + 0.08), 0, Math.cos(a) * (R + 0.08), a);
      k.box(w, 0.62, 0.07, 0, 4.5, 0, i % 2 ? HUE.green : "#24548a", S.satin, 0.01).box(w + 0.03, 0.07, 0.13, 0, 4.83, 0, HUE.gold, S.foil, 0.02).box(w + 0.03, 0.06, 0.12, 0, 4.18, 0, HUE.gold, S.foil, 0.02);
      k.tube(0.2, 0.2, 0.03, 0, 4.5, 0.045, i % 2 ? "#dfe8f6" : HUE.cream, i % 2 ? S.mirror : S.satin, seg(20), [Math.PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.21, 0.028, 6, seg(22)), HUE.gold, S.foil, [0, 4.5, 0.055]);
      if (!(i % 2)) k.add(facetStar(0.14, 0.04), HUE.red, S.gloss, [0, 4.5, 0.07]);
      for (const s of [-1, 1]) for (const y of [-1, 1]) leaf(k, s * 0.3, 4.5 + y * 0.06, 0.05, 0.26, s * 1.57, HUE.gold, 0.2);
      k.add(solid([[-w / 2, 0], [w / 2, 0], [w * 0.36, -0.14], [w * 0.17, -0.09], [0, -0.24], [-w * 0.17, -0.09], [-w * 0.36, -0.14]], 0.04), i % 2 ? HUE.red : HUE.cream, S.satin, [0, 4.17, 0.02]);
      k.add(facetStar(0.17, 0.05), HUE.gold, S.brass, [w / 2, 5.0, 0]);
      k.frame = new THREE.Matrix4();
    }
    k.add(lathe([[0, 6.55], [0.36, 6.55], [0.42, 6.68], [0.2, 6.85], [0.14, 7.05], [0, 7.05]], 18), HUE.gold, S.brass).add(facetStar(0.4, 0.14), "#ffd98a", lit(1.3), [0, 7.42, 0]).add(facetStar(0.4, 0.14), "#ffd98a", lit(1.3), [0, 7.42, 0], [0, Math.PI / 2, 0]);
    k.ball(1.9, 0, 5.62, 0, HUE.snow, S.sugar, [1.1, 0.27, 1.1], 26);
    // the big gear that everything hangs from
    k.tube(1.15, 1.15, 0.09, 0, 4.36, 0, HUE.brass, S.brass, 28);
    for (let i = 0; i < 28; i++) k.box(0.1, 0.09, 0.12, Math.sin((i / 28) * TAU) * 1.19, 4.36, Math.cos((i / 28) * TAU) * 1.19, HUE.brass, S.brass, 0, [0, (i / 28) * TAU, 0]);
    this.round.add(new THREE.Mesh(pack(k.build()), movingMaterial));

    const dots: Bulb[] = [];
    const ringOf = (count: number, r: number, y: number, c: (i: number) => string, size: number) => { for (let i = 0; i < count; i++) dots.push({ p: [Math.sin((i / count) * TAU) * r, y, Math.cos((i / count) * TAU) * r], c: c(i), t: 0, size }); };
    ringOf(some(96), R + 0.2, 4.86, (i) => BULB[i % 2 ? 0 : 1], 0.055);
    ringOf(some(80), R + 0.18, 4.18, () => BULB[0], 0.045);
    ringOf(some(48), R - 0.05, DECK + 0.02, () => BULB[0], 0.04);
    ringOf(20, 1.05, 2.98, (i) => BULB[i % 6], 0.04);
    for (let i = 0; i < p; i++) for (let j = 1; j < 9; j++) dots.push({ p: [Math.sin((i / p) * TAU) * (R + 0.2) * (1 - j / 9.6), 4.72 + (j / 9) ** 1.25 * 1.95, Math.cos((i / p) * TAU) * (R + 0.2) * (1 - j / 9.6)], c: BULB[0], t: 0, size: 0.045 });
    dots.push({ p: [0, 7.42, 0], c: "#ffd98a", t: 0, size: 0.42 });
    const glow = bulbs(dots);
    this.round.add(glow);
    this.lights = glow;

    const shapes = HORSES.map((_, i) => pack(horse(i)));
    const v = shapes.reduce((s, g) => s + g.attributes.position.count, 0);
    this.horses = new THREE.BatchedMesh(HORSES.length, v, 0, movingMaterial);
    this.ids = shapes.map((g) => this.horses.addInstance(this.horses.addGeometry(g)));
    this.horses.frustumCulled = this.horses.perObjectFrustumCulled = false;
    this.round.add(this.horses);
    // a small wheel on a still axle that the big one drives
    const gear = new Kit().tube(0.24, 0.24, 0.1, 0, 0, 0, HUE.steel, S.brass, 14);
    for (let i = 0; i < 9; i++) gear.box(0.07, 0.1, 0.1, Math.sin((i / 9) * TAU) * 0.27, 0, Math.cos((i / 9) * TAU) * 0.27, HUE.steel, S.brass, 0, [0, (i / 9) * TAU, 0]);
    gear.box(0.3, 0.02, 0.05, 0, 0.055, 0, HUE.red, S.satin);
    this.pinion = new THREE.Mesh(pack(gear.build()), movingMaterial);
    this.pinion.position.set(1.52, 4.36, 0);
    this.group.add(this.round, this.pinion);
    this.tick(0, 0);
  }
  readonly lights: THREE.Points;
  /** The part that stays put: steps, a skirt, the sign. */
  static base(k: Kit, b: Build) {
    const { x, z, r } = CAROUSEL;
    k.frame = move(x, 0, z);
    k.tube(r, r + 0.1, 0.22, 0, 0.11, 0, HUE.green, S.satin, seg(56)).tube(r + 0.06, r + 0.06, 0.04, 0, 0.225, 0, HUE.gold, S.foil, seg(56));
    for (let i = 0; i < 32; i++) k.frame = move(x + Math.sin((i / 32) * TAU) * (r + 0.075), 0.11, z + Math.cos((i / 32) * TAU) * (r + 0.075), (i / 32) * TAU), k.add(solid([[0, -0.07], [0.1, 0], [0, 0.07], [-0.1, 0]], 0.02), HUE.gold, S.foil);
    k.frame = new THREE.Matrix4();
    for (let i = 0; i < 26; i++) k.ball(0.3, x + Math.sin((i / 26) * TAU + 0.1) * (r + 0.28), 0.02, z + Math.cos((i / 26) * TAU + 0.1) * (r + 0.28), HUE.snow, S.sugar, [1.7, 0.42, 1], 9);
    // a board by the steps
    const at = move(-6.0, 0, -25.6, 0.42);
    k.frame = at;
    for (const s of [-1, 1]) k.box(0.09, 2.5, 0.09, s * 1.02, 1.25, 0, HUE.red, S.satin, 0.02).ball(0.08, s * 1.02, 2.56, 0, HUE.gold, S.brass, [1, 1, 1], 10);
    k.box(2.2, 0.62, 0.06, 0, 2.05, 0, HUE.gold, S.foil, 0.02);
    swag(k, b, [[-1.05, 2.45, 0.05], [0, 2.28, 0.07], [1.05, 2.45, 0.05]], 0.13, 0.2);
    for (const f of [1, -1]) b.boards.push({ text: "Carousel", tint: "#a92332", m: at.clone().multiply(move(0, 2.05, f * 0.036, f > 0 ? 0 : Math.PI)), w: 2.08, h: 0.5 });
    drift(k, 2.6, 0.1, 0.5, 0, 0, 0);
    k.frame = new THREE.Matrix4();
    b.lamps.push({ x, y: 4, z, k: 1.5, reach: 13 });
    for (let i = 0; i < 6; i++) b.lamps.push({ x: x + Math.sin(i * 1.047) * 5.6, y: 3.6, z: z + Math.cos(i * 1.047) * 5.6, k: 0.7, reach: 6 });
  }
  tick(dt: number, t: number) {
    this.angle += this.speed * dt;
    this.round.rotation.y = this.angle;
    this.round.updateMatrix();
    this.pinion.rotation.y = -this.angle * (1.19 / 0.27);
    HORSES.forEach((h, i) => {
      const y = DECK + 1.12 + Math.sin(this.angle * 5.2 + h.ph) * 0.24;
      const turn = Math.atan2(Math.sin(h.a), -Math.cos(h.a));
      this.horses.setMatrixAt(this.ids[i], M.compose(V.set(Math.cos(h.a) * h.r, y, Math.sin(h.a) * h.r), Q.setFromAxisAngle(UP, turn), ONE));
      const s = this.seats[i];
      s.p.set(Math.cos(h.a) * h.r, y, Math.sin(h.a) * h.r).applyMatrix4(this.round.matrix).add(this.group.position);
      s.turn = turn + this.angle;
    });
    void t;
  }
}

/* ───────────── ice rink ───────────── */

const EDGE = rrect(RINK.x - RINK.hx, RINK.z - RINK.hz, RINK.x + RINK.hx, RINK.z + RINK.hz, RINK.r);
/** Everything round the ice, and what is frozen into it. */
export function makeRink(k: Kit, b: Build) {
  const n = Math.round(EDGE.length / 1.5);
  const step = EDGE.length / n;
  const gate = (x: number, z: number) => Math.abs(x - GATE.x) < GATE.half + 0.1 && z > GATE.z - 0.6;
  for (let i = 0; i < n; i++) {
    const [p, m, q] = [EDGE.at(i * step), EDGE.at((i + 0.5) * step), EDGE.at((i + 1) * step)];
    // under the ice: a pale wall going down into the blue
    k.box(Math.hypot(q.x - p.x, q.z - p.z) + 0.06, 1.3, 0.1, m.x, -0.62, m.z, "#5f86b5", S.matt, 0, [0, Math.atan2(-(q.z - p.z), q.x - p.x), 0]);
    if (!gate(p.x, p.z)) {
      k.box(0.13, 1.08, 0.13, p.x, 0.54, p.z, HUE.wood, S.wood, 0.015).ball(0.085, p.x, 1.13, p.z, HUE.gold, S.brass, [1, 1, 1], 10);
      b.bulbs.push({ p: [p.x, 1.24, p.z], c: BULB[(i * 2) % 6], t: 0, size: 0.075 });
      if (i % 3 === 0) b.lamps.push({ x: p.x, y: 1.5, z: p.z, k: 0.5, reach: 5 });
    }
    if (gate(m.x, m.z)) continue;
    const turn = Math.atan2(-(q.z - p.z), q.x - p.x);
    const w = Math.hypot(q.x - p.x, q.z - p.z);
    k.frame = move(m.x, 0, m.z, turn);
    k.box(w, 0.13, 0.09, 0, 1.0, 0, HUE.wood, S.varnish, 0.02).box(w, 0.09, 0.06, 0, 0.16, 0, HUE.wood, S.wood);
    for (let j = 0; j < 6; j++) k.box(w / 6 - 0.02, 0.76, 0.035, -w / 2 + (j + 0.5) * (w / 6), 0.56, 0, j % 2 ? HUE.cream : [HUE.red, HUE.green][i % 2], S.satin);
    for (const s of [-1, 1]) k.add(facetStar(0.1, 0.02), HUE.gold, S.foil, [0, 0.58, s * 0.025]);
    drift(k, w * 0.9, 0.05, 0.09, 0, 1.062, 0);
    k.frame = new THREE.Matrix4();
    // bulbs along the rail, and the same bulbs again as their reflection, deep in the ice
    for (let j = 0; j < 4; j++) {
      const e = EDGE.at((i + (j + 0.5) / 4) * step);
      b.bulbs.push({ p: [e.x, 1.09, e.z], c: BULB[(i * 4 + j) % 6], t: 0, size: 0.034 }, { p: [e.x + (RINK.x - e.x) * 0.02, -0.92, e.z + (RINK.z - e.z) * 0.02], c: BULB[(i * 4 + j) % 6], t: 0, size: 0.03 });
    }
    // snow swept off the ice lies along both sides
    for (const [o, s] of [[0.24, 1], [-0.2, 0.6]] as const) {
      const out = Math.atan2(m.x - RINK.x, m.z - RINK.z);
      const [nx, nz] = [m.dz, -m.dx];
      const way = Math.sign(nx * Math.sin(out) + nz * Math.cos(out)) || 1;
      k.ball(0.34, m.x + nx * way * o, 0.03, m.z + nz * way * o, HUE.snow, S.sugar, [Math.abs(m.dx) * 1.6 + 0.8, 0.5 * s, Math.abs(m.dz) * 1.6 + 0.8], 10);
    }
  }
  // the bed: deep blue, with great snowflakes laid into it and lights frozen in between
  k.box(RINK.hx * 2 + 0.2, 0.1, RINK.hz * 2 + 0.2, RINK.x, -1.2, RINK.z, "#1d4f86", [0.4, 0, 0.35]);
  for (const [x, z, s] of [[0, 0, 3], [-6.4, -4, 1.7], [6.4, 4, 1.7], [6.2, -4.2, 1.9], [-6.2, 4.2, 1.9]]) for (let i = 0; i < 6; i++) {
    k.frame = move(RINK.x + x, -1.13, RINK.z + z, (i / 6) * TAU);
    k.box(0.13 * s ** 0.5, 0.03, s, 0, 0, s / 2, "#cfe8ff", lit(0.5));
    for (const f of [0.45, 0.72]) for (const e of [-1, 1]) k.box(0.1 * s ** 0.5, 0.03, s * 0.32, e * s * 0.1, 0, s * f + s * 0.09, "#cfe8ff", lit(0.5), 0, [0, e * 0.85, 0]);
  }
  k.frame = new THREE.Matrix4();
  for (let i = 0; i < 46; i++) {
    const [a, r] = [i * 2.4, Math.sqrt((i + 0.5) / 46)];
    b.bulbs.push({ p: [RINK.x + Math.cos(a) * r * 9.4, -0.7, RINK.z + Math.sin(a) * r * 7.6], c: i % 3 ? "#7ab8ff" : "#d8ecff", t: 0, size: 0.05 });
  }
  // masts at the four corners, strings of light between them
  const masts: V3[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [RINK.x + sx * (RINK.hx - 1.0), 5.2, RINK.z + sz * (RINK.hz - 1.0)]);
  for (const [x, y, z] of masts) {
    k.tube(0.06, 0.1, y, x, y / 2, z, HUE.dark, S.iron, 10).add(facetStar(0.26, 0.09), "#ffd98a", lit(1.4), [x, y + 0.24, z]);
    fir(k, x, y, z);
    b.bulbs.push({ p: [x, y + 0.24, z], c: "#ffd98a", t: 0, size: 0.24 });
    b.lamps.push({ x, y: y - 0.6, z, k: 0.9, reach: 9 });
  }
  const strung = (p: V3, q: V3, sag: number) => {
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...p), new THREE.Vector3((p[0] + q[0]) / 2, p[1] - sag * 2, (p[2] + q[2]) / 2), new THREE.Vector3(...q));
    k.add(new THREE.TubeGeometry(c, 18, 0.008, 4), "#16181f", S.matt);
    const count = Math.round(c.getLength() / 0.55);
    for (let i = 1; i < count; i++) {
      const v = c.getPoint(i / count);
      b.bulbs.push({ p: [v.x, v.y - 0.06, v.z], c: BULB[i % 5 ? 0 : 1], t: 0, size: 0.055 });
    }
  };
  masts.forEach((m, i) => strung(m, masts[(i + 1) % 4], 0.8));
  strung(masts[0], masts[2], 0.7);
  strung(masts[1], masts[3], 0.9);
  // the way in: an arch with the sign
  for (const s of [-1, 1]) {
    const x = GATE.x + s * (GATE.half + 0.12);
    k.box(0.2, 2.9, 0.2, x, 1.45, GATE.z, "#2d5f8f", S.satin, 0.03).ball(0.13, x, 3.0, GATE.z, HUE.gold, S.brass, [1, 1, 1], 12);
    lantern(k, b, x, 1.6, GATE.z + 0.22, 0.9, 0, 0.5);
  }
  k.box(3.0, 0.6, 0.08, GATE.x, 2.62, GATE.z, HUE.gold, S.foil, 0.03);
  for (const f of [1, -1]) b.boards.push({ text: "Ice Rink", tint: "#24548a", m: move(GATE.x, 2.62, GATE.z + f * 0.05, f > 0 ? 0 : Math.PI), w: 2.8, h: 0.46 });
  swag(k, b, [[GATE.x - 1.45, 2.98, GATE.z + 0.04], [GATE.x, 2.84, GATE.z + 0.06], [GATE.x + 1.45, 2.98, GATE.z + 0.04]], 0.16, 0.2);
  k.box(2.5, 0.05, 0.5, GATE.x, 0.04, GATE.z + 0.25, "#2a2f36", S.cloth);
}
/** Greenery wound up a mast, with a wreath. */
function fir(k: Kit, x: number, y: number, z: number) {
  for (let i = 0; i < some(120); i++) k.add(new THREE.ConeGeometry(0.018, 0.13, 3), i % 2 ? HUE.green : HUE.pine, S.leaf, [x + Math.cos(i * 0.5) * 0.1, 0.6 + (i / some(120)) * (y - 1), z + Math.sin(i * 0.5) * 0.1], [Math.sin(i) * 1.3, i, Math.cos(i * 1.7) * 1.3]);
  ringWreath(k, x, 3.2, z + 0.12, 0.3);
}
/** The ice: clear enough to see what is frozen in it, scratched by skates, frosted at the edge. */
export function makeIce() {
  const s = new THREE.Shape();
  const n = 72;
  for (let i = 0; i < n; i++) {
    const q = EDGE.at((i / n) * EDGE.length);
    if (i) s.lineTo(q.x, -q.z);
    else s.moveTo(q.x, -q.z);
  }
  const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: "#a9d0ee", roughness: 0.16, metalness: 0, transparent: true, depthWrite: false, envMap: glassMaterial.envMap, envMapIntensity: 0.8 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      // long shallow arcs, as skates leave them
      float arcs(vec2 p, float r, vec2 c, float w) { float d = length(p - c); float k = abs(fract(d / r) - 0.5) * r; float on = step(0.55, h2(vec2(floor(d / r), floor(atan(p.y - c.y, p.x - c.x) * 5.0)))); return on * smoothstep(w + fwidth(d) * 1.2, 0.0, k) * min(1.0, 0.03 / fwidth(d)); }`)
      .replace("#include <opaque_fragment>", `
        vec2 p = vAt.xz - vec2(${RINK.x.toFixed(2)}, ${RINK.z.toFixed(2)});
        vec2 q = abs(p) - vec2(${(RINK.hx - RINK.r).toFixed(2)}, ${(RINK.hz - RINK.r).toFixed(2)});
        float inside = ${RINK.r.toFixed(2)} - (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));
        float cut = arcs(p, 0.9, vec2(14.0, 3.0), 0.012) + arcs(p, 1.3, vec2(-9.0, 12.0), 0.012) + arcs(p, 1.1, vec2(2.0, -17.0), 0.01) + arcs(p, 0.7, vec2(-3.0, 1.0), 0.01);
        float frost = smoothstep(1.7, 0.0, inside + n2(p * 1.6) * 0.8) + 0.16 * smoothstep(0.45, 0.8, n2(p * 0.7) * 0.7 + n2(p * 5.0) * 0.3);
        float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
        // reflections shine, but never burn a hole in the picture
        outgoingLight = 0.62 * (1.0 - exp(-outgoingLight * 0.6)) + vec3(0.30, 0.42, 0.58) * (0.16 + rim * 0.5) + vec3(0.8, 0.88, 0.98) * (min(cut, 1.0) * 0.4 + frost * 0.55);
        diffuseColor.a = clamp(0.3 + rim * 0.45 + min(cut, 1.0) * 0.3 + frost * 0.6, 0.0, 0.96);
        #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.position.y = 0.06;
  mesh.renderOrder = 0;
  return mesh;
}

/* ───────────── the little train ───────────── */

const GAP = [0, 2.55, 5.0, 7.45];
const WHEEL = 0.2;
/** Where the engine stands when the first carriage is at the platform. */
const STOP = (() => {
  let [best, d] = [0, Infinity];
  for (let s = 0; s < TRACK.length; s += 0.1) {
    const q = TRACK.at(s);
    const e = Math.hypot(q.x - HALT.x, q.z + 15.6);
    if (e < d) [best, d] = [s, e];
  }
  return (best + 4) % TRACK.length;
})();

function engineShape() {
  const k = new Kit();
  const [c, g] = [HUE.green, HUE.gold];
  k.box(0.98, 0.12, 2.2, 0, 0.38, 0, HUE.dark, S.iron, 0.02).box(1.04, 0.05, 2.24, 0, 0.47, 0, HUE.red, S.gloss, 0.01);
  k.tube(0.3, 0.3, 1.25, 0, 0.84, 0.36, c, S.gloss, seg(24), [Math.PI / 2, 0, 0]).tube(0.31, 0.31, 0.12, 0, 0.84, 1.02, HUE.dark, S.satin, seg(24), [Math.PI / 2, 0, 0]).tube(0.21, 0.21, 0.03, 0, 0.84, 1.09, g, S.brass, seg(20), [Math.PI / 2, 0, 0]);
  for (const z of [-0.1, 0.35, 0.8]) k.add(new THREE.TorusGeometry(0.304, 0.015, 6, seg(24)), g, S.brass, [0, 0.84, z]);
  k.add(lathe([[0, 0], [0.12, 0], [0.09, 0.05], [0.085, 0.34], [0.16, 0.46], [0.13, 0.48], [0, 0.44]], 18), HUE.dark, S.satin, [0, 1.1, 0.78]).add(new THREE.TorusGeometry(0.155, 0.018, 6, 18).rotateX(Math.PI / 2), g, S.brass, [0, 1.555, 0.78]);
  k.ball(0.14, 0, 1.13, 0.35, g, S.brass, [1, 0.95, 1], 16).tube(0.03, 0.045, 0.16, 0, 1.2, 0.05, g, S.brass, 9).ball(0.05, 0, 1.31, 0.05, g, S.brass, [1, 1, 1], 9);
  // the cab: open sides, a curved roof with snow on it
  k.box(0.98, 0.62, 0.06, 0, 0.8, -0.34, c, S.gloss, 0.01).box(0.98, 0.5, 0.06, 0, 0.74, -1.05, c, S.gloss, 0.01);
  for (const s of [-1, 1]) {
    k.box(0.05, 0.5, 0.72, s * 0.47, 0.74, -0.7, c, S.gloss, 0.01).box(0.055, 0.03, 0.74, s * 0.47, 1.0, -0.7, g, S.brass).box(0.055, 0.3, 0.02, s * 0.475, 0.74, -0.45, g, S.foil).box(0.055, 0.3, 0.02, s * 0.475, 0.74, -0.95, g, S.foil);
    for (const z of [-0.36, -1.04]) k.box(0.05, 0.78, 0.05, s * 0.46, 1.4, z, g, S.brass);
    k.ball(0.09, s * 0.3, 0.6, 1.12, "#ffe2a8", lit(2.4), [1, 1, 0.5], 12).add(new THREE.TorusGeometry(0.095, 0.02, 6, 16), g, S.brass, [s * 0.3, 0.6, 1.13]);
    // rods along the wheels
    k.box(0.03, 0.05, 1.0, s * 0.56, 0.24, 0.35, HUE.steel, S.brass).box(0.06, 0.03, 1.2, s * 0.53, 0.56, 0.35, g, S.foil);
    k.box(0.12, 0.14, 0.1, s * 0.33, 0.4, 1.16, HUE.red, S.gloss, 0.02).tube(0.07, 0.07, 0.05, s * 0.33, 0.4, 1.23, HUE.dark, S.iron, 12, [Math.PI / 2, 0, 0]);
  }
const arch = (r: number, thick: number, half: number) => {
    const at = (q: number, i: number): [number, number] => [Math.sin(-half + (i / 10) * half * 2) * q, Math.cos(-half + (i / 10) * half * 2) * q];
    return solid([...Array.from({ length: 11 }, (_, i) => at(r, i)), ...Array.from({ length: 11 }, (_, i) => at(r - thick, 10 - i))], 0.95);
  };
  k.add(arch(0.74, 0.04, 0.8), HUE.red, S.gloss, [0, 1.24, -0.7]).add(arch(0.79, 0.045, 0.66).scale(1, 1, 0.94), HUE.snow, S.sugar, [0, 1.24, -0.7]);
  k.add(solid([[-0.42, 0], [0.42, 0], [0.3, -0.24], [-0.3, -0.24]], 0.1), HUE.red, S.gloss, [0, 0.36, 1.2], [-0.35, 0, 0]);
  ringWreath(k, 0, 0.84, 1.13, 0.2);
  for (let i = 0; i < 9; i++) k.ball(0.06, -0.24 + (i % 3) * 0.24, 0.98 + (i > 5 ? 0.04 : 0), -0.98 + Math.floor(i / 3) * 0.05, HUE.dark, S.crumb, [1, 0.8, 1], 6);
  return k.build();
}
function carriageShape(i: number) {
  const k = new Kit();
  const c = [HUE.red, HUE.blue, HUE.green][i];
  k.box(0.94, 0.1, 2.0, 0, 0.36, 0, HUE.dark, S.iron, 0.02).box(1.04, 0.06, 2.06, 0, 0.44, 0, "#6d4a30", S.wood, 0.01);
  for (const s of [-1, 1]) {
    k.box(0.05, 0.4, 2.0, s * 0.5, 0.66, 0, c, S.gloss, 0.02).box(0.075, 0.04, 2.06, s * 0.5, 0.88, 0, HUE.gold, S.brass, 0.01).box(0.055, 0.02, 1.8, s * 0.503, 0.55, 0, HUE.gold, S.foil);
    for (const z of [-0.5, 0.5]) k.add(facetStar(0.1, 0.02).rotateY(Math.PI / 2), HUE.gold, S.foil, [s * 0.53, 0.72, z]);
    k.box(1.02, 0.52, 0.05, 0, 0.7, s * 1.0, c, S.gloss, 0.02).box(1.06, 0.04, 0.075, 0, 0.97, s * 1.0, HUE.gold, S.brass, 0.01);
    // benches with cushions
    k.box(0.9, 0.07, 0.36, 0, 0.68, s * 0.5 - 0.14, HUE.wood, S.wood, 0.01).box(0.88, 0.06, 0.34, 0, 0.73, s * 0.5 - 0.14, "#7d2735", S.cloth, 0.02).box(0.9, 0.36, 0.05, 0, 0.88, s * 0.5 - 0.35, HUE.wood, S.wood, 0.01, [-0.14, 0, 0]);
    k.tube(0.03, 0.03, 0.4, 0, 0.36, s * 1.13, HUE.dark, S.iron, 7, [Math.PI / 2, 0, 0]);
    for (const z of [-0.94, 0.94]) k.tube(0.02, 0.02, 1.35, s * 0.46, 1.5, z, HUE.brass, S.brass, 7);
  }
  // a fringed awning on brass poles
  k.box(1.16, 0.05, 2.12, 0, 2.18, 0, c, S.cloth, 0.02);
  drift(k, 1.08, 0.12, 2.0, 0, 2.2, 0);
  for (let j = 0; j < 14; j++) for (const s of [-1, 1]) k.add(solid([[-0.076, 0], [0.076, 0], [0.06, -0.09], [0, -0.13], [-0.06, -0.09]], 0.012), j % 2 ? HUE.cream : c, S.cloth, [s * 0.58, 2.18, -0.99 + j * 0.152], [0, Math.PI / 2, 0]);
  for (const s of [-1, 1]) bow(k, 0, 2.12, s * 1.09, 0.24, HUE.gold, s > 0 ? 0 : Math.PI, S.foil);
  return k.build();
}
const TRAIN_DOTS: Bulb[][] = GAP.map((_, i) => (i ? Array.from({ length: 28 }, (_, j) => ({ p: [(j % 2 ? 1 : -1) * 0.6, 2.05, -1 + Math.floor(j / 2) * 0.154] as V3, c: BULB[j % 6], t: 0, size: 0.034 })) : [{ p: [-0.3, 0.6, 1.2] as V3, c: "#ffe2a8", t: 0, size: 0.16 }, { p: [0.3, 0.6, 1.2] as V3, c: "#ffe2a8", t: 0, size: 0.16 }]));

export class Train {
  readonly group = new THREE.Group();
  private cars: THREE.Group[] = [];
  private wheels: THREE.InstancedMesh;
  readonly smoke = new Dust(70, "#dfe6f2", { size: 0.4, grow: 3.2, life: 2.6, rise: 1.7, glow: 1.6, alpha: 0.34 });
  readonly lights: THREE.Points[] = [];
  s = (STOP + TRACK.length * 0.55) % TRACK.length;
  speed = 0;
  private waited = 0;
  private puff = 0;
  /** Two benches in every carriage, front one first. */
  readonly seats: Seat[] = Array.from({ length: 12 }, () => ({ p: new THREE.Vector3(), turn: 0 }));
  /** Somebody by the platform: come along quickly, and wait for them. */
  wanted = false;
  stopped = false;
  onWhistle?: () => void;
  onArrive?: () => void;

  constructor() {
    const shapes = [engineShape(), ...[0, 1, 2].map(carriageShape)];
    shapes.forEach((g, i) => {
      const car = new THREE.Group();
      const dots = bulbs(TRAIN_DOTS[i]);
      car.add(new THREE.Mesh(pack(g), movingMaterial), dots);
      this.lights.push(dots);
      this.cars.push(car);
      this.group.add(car);
    });
    const w = new Kit().add(new THREE.TorusGeometry(WHEEL - 0.03, 0.03, 6, seg(18)).rotateY(Math.PI / 2), HUE.red, S.gloss).tube(0.045, 0.045, 0.09, 0, 0, 0, HUE.gold, S.brass, 9, [0, 0, Math.PI / 2]);
    for (let i = 0; i < 3; i++) w.box(0.03, 0.34, 0.03, 0, 0, 0, HUE.red, S.gloss, 0, [(i / 3) * Math.PI, 0, 0]);
    this.wheels = new THREE.InstancedMesh(pack(w.build()), movingMaterial, GAP.length * 4 + 2);
    this.wheels.frustumCulled = false;
    this.group.add(this.wheels, this.smoke.points);
    this.place();
  }
  car(i: number) {
    return this.cars[i];
  }
  /** Metres still to go to the platform. */
  get toGo() {
    return (STOP - this.s + TRACK.length) % TRACK.length;
  }
  /** `block`: how far ahead of the engine somebody stands on the line, or Infinity. */
  tick(dt: number, block: number) {
    if (this.stopped) {
      this.waited += dt;
      if (this.waited > 5 && !this.wanted) {
        this.stopped = false;
        this.onWhistle?.();
        this.s = (this.s + 0.01) % TRACK.length;
      }
    } else {
      const go = this.toGo;
      const top = this.wanted && go > 14 ? 8.5 : 3.6;
      // slows for the platform, and for anyone on the line
      let want = Math.min(top, 0.25 + go * 0.75);
      if (go > TRACK.length - 0.5) want = top;
      want = Math.min(want, Math.max(0, (block - 2.4) * 1.1));
      this.speed += THREE.MathUtils.clamp(want - this.speed, -dt * 5.5, dt * 1.5);
      const step = Math.min(this.speed * dt, go > 0.02 ? go : Infinity);
      this.s = (this.s + step) % TRACK.length;
      if (go < 0.06 && go > 0) {
        this.speed = this.waited = 0;
        this.stopped = true;
        this.onArrive?.();
      }
      this.puff += step;
    }
    if (this.puff > 0.55) {
      this.puff = 0;
      this.smoke.emit(...V.set(0, 1.62, 0.78).applyMatrix4(this.cars[0].matrix).toArray());
    }
    this.place();
  }
  private place() {
    let w = 0;
    GAP.forEach((gap, i) => {
      // every car follows its own two axles, so it swings properly through the bends
      const [a, b] = [TRACK.at(this.s - gap + 0.75), TRACK.at(this.s - gap - 0.75)];
      const turn = Math.atan2(a.x - b.x, a.z - b.z);
      const car = this.cars[i];
      car.position.set((a.x + b.x) / 2, 0.02, (a.z + b.z) / 2);
      car.rotation.y = turn;
      car.updateMatrix();
      const roll = (this.s - gap) / WHEEL;
      for (const z of i ? [-0.65, 0.65] : [-0.65, 0.05, 0.65]) for (const s of [-1, 1]) {
        M.makeRotationX(roll).setPosition(s * 0.42, WHEEL + 0.05, z).premultiply(car.matrix);
        this.wheels.setMatrixAt(w++, M);
      }
      if (i) for (const [n, z] of [0.36, -0.64].entries()) for (const [m, x] of [-0.23, 0.23].entries()) {
        const q = this.seats[(i - 1) * 4 + n * 2 + m];
        q.p.set(x, 0.77, z + 0.02).applyMatrix4(car.matrix);
        q.turn = turn;
      }
    });
    this.wheels.instanceMatrix.needsUpdate = true;
  }
}

/* ───────────── small wonders ───────────── */

/** The present with a lid that opens, the snowmen's hats and the wishing lanterns. */
export class Wonders {
  readonly group = new THREE.Group();
  private lid: THREE.Mesh;
  private hats: THREE.Mesh[];
  private sky: THREE.InstancedMesh;
  private flying: { t: number; x: number; z: number; seed: number }[] = [];
  readonly gold = new Dust(140, "#ffcf7a", { size: 0.1, grow: 0.2, life: 1.7, rise: 1.1, glow: 2.4, add: true, alpha: 0.9 });
  readonly peek = new THREE.Vector3(LID.x, LID.y, LID.z);
  /** Seconds since the lid was opened, and since the hats were raised. */
  opened = 99;
  private bowed = 99;

  constructor(private still: boolean) {
    const k = new Kit();
    const [w, c, r] = [LID.w, HUE.blue, HUE.gold];
    // hinged along its back edge
    k.box(w, 0.15, w, 0, 0.0, w / 2, c, S.satin, 0.015).box(w * 1.01, 0.156, w * 0.15, 0, 0.0, w / 2, r, S.foil).box(w * 0.15, 0.158, w * 1.01, 0, 0.0, w / 2, r, S.foil);
    bow(k, 0, 0.1, w / 2, w * 0.62, r, 0.4, S.foil);
    this.lid = new THREE.Mesh(pack(k.build()), movingMaterial);
    this.lid.rotation.order = "YXZ";
    this.lid.rotation.y = LID.turn;
    this.lid.position.set(LID.x - Math.sin(LID.turn) * (w / 2), LID.y - 0.02, LID.z - Math.cos(LID.turn) * (w / 2));
    this.hats = SNOWMEN.map((s, i) => {
      const m = new THREE.Mesh(pack(makeHat(i)), movingMaterial);
      m.rotation.order = "YXZ";
      m.scale.setScalar(s.s);
      this.group.add(m);
      return m;
    });
    const paper = new THREE.LatheGeometry([[0.12, 0], [0.24, 0.16], [0.27, 0.36], [0.2, 0.58], [0.0, 0.62]].map(([a, b]) => new THREE.Vector2(a, b)), 14);
    const heat = new Float32Array(paper.attributes.position.count * 3);
    for (let i = 0; i < heat.length / 3; i++) {
      const f = 1 - paper.attributes.position.getY(i) / 0.62;
      heat.set([1.0 + f * 1.2, 0.42 + f * 0.62, 0.13 + f * 0.22], i * 3);
    }
    paper.setAttribute("color", new THREE.BufferAttribute(heat, 3));
    this.sky = new THREE.InstancedMesh(paper, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, fog: false }), 16);
    this.sky.frustumCulled = false;
    this.sky.count = 0;
    this.group.add(this.lid, this.sky, this.gold.points);
  }
  open() {
    this.opened = 0;
  }
  bow() {
    this.bowed = 0;
  }
  release(t: number) {
    if (this.flying.length >= 16) this.flying.shift();
    this.flying.push({ t: 0, x: LANTERNS.x + 1.6, z: LANTERNS.z + 0.1, seed: t % 10 });
  }
  /** How far out of its box the toy is, 0..1. */
  get out() {
    const t = this.opened;
    return THREE.MathUtils.smoothstep(t, 0.45, 1.25) * (1 - THREE.MathUtils.smoothstep(t, 4.6, 5.3));
  }
  tick(dt: number, time: number) {
    const before = this.opened;
    this.opened += dt;
    this.bowed += dt;
    const o = this.opened;
    // a shiver, then the lid swings back, overshoots a touch, and closes again later
    const shiver = o < 0.35 && !this.still ? Math.sin(o * 60) * 0.03 * (o / 0.35) : 0;
    const swing = THREE.MathUtils.smoothstep(o, 0.32, 0.72) * (1 + 0.1 * Math.sin((o - 0.72) * 9) * Math.exp(-(o - 0.72) * 4) * (o > 0.72 ? 1 : 0)) * (1 - THREE.MathUtils.smoothstep(o, 5.2, 5.8));
    this.lid.rotation.x = shiver - swing * 1.9;
    if (before < 0.5 && o >= 0.5) for (let i = 0; i < 46; i++) this.gold.emit(LID.x + Math.cos(i * 2.4) * 0.3, LID.y + 0.1 + (i % 9) * 0.09, LID.z + Math.sin(i * 2.4) * 0.3);
    this.hats.forEach((h, i) => {
      const { x, z, turn, s } = SNOWMEN[i];
      const u = this.bowed - i * 0.25;
      const up = THREE.MathUtils.smoothstep(u, 0, 0.35) * (1 - THREE.MathUtils.smoothstep(u, 1.3, 1.75));
      h.rotation.set(-0.12 - up * 0.75, turn, 0.07);
      h.position.set(x + Math.sin(turn) * up * 0.22, (1.79 + up * 0.34) * s, z + Math.cos(turn) * up * 0.22);
    });
    let n = 0;
    for (const f of this.flying) {
      f.t += dt;
      const y = 1.2 + 0.55 * f.t + 0.05 * f.t * f.t;
      const s = Math.min(1, f.t * 2);
      this.sky.setMatrixAt(n++, M.makeRotationZ(Math.sin(f.t * 0.9 + f.seed) * 0.12).scale(V.setScalar(s)).setPosition(f.x + Math.sin(f.t * 0.35 + f.seed) * f.t * 0.12 + f.t * 0.2, y, f.z + Math.cos(f.t * 0.3 + f.seed) * f.t * 0.1));
    }
    this.flying = this.flying.filter((f) => f.t < 60);
    this.sky.count = n;
    this.sky.instanceMatrix.needsUpdate = true;
    void time;
  }
}

