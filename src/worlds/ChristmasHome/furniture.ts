import * as THREE from "three";
import { rng } from "@/lib/materials";
import { DARK, OAK, lantern } from "./architecture";
import type { Greenery } from "./greenery";
import { LAMP, RUG, ROOM, SOFA, TABLE, type V3 } from "./plan";
import { Joiner, cut, drape, pillow, soft } from "./surfaces";

/** The furniture. The things you can touch (globe, mug, presents, lamp light) are in LivingRoomScene's own parts. */
const place = (x: number, y: number, z: number, turn = 0) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
const RED = "#8d1420";
const BRASS = "#d9a441";
const PAPER = "#e9dbbd";

/** A closed book lying down. */
export function lyingBook(j: Joiner, x: number, y: number, z: number, w: number, d: number, h: number, turn: number, c: string) {
  const before = j.frame;
  j.frame = before.clone().multiply(place(x, y, z, turn));
  j.box("matt", w - 0.03, h - 0.024, d - 0.03, 0.008, h / 2, 0, PAPER);
  for (const s of [0, 1]) j.box("lacquer", w, 0.013, d, 0, 0.0065 + s * (h - 0.013), 0, c, 0.004);
  j.box("lacquer", 0.016, h, d, -w / 2 + 0.004, h / 2, 0, c, 0.006);
  for (const s of [-1, 1]) j.box("brass", 0.004, h * 0.8, 0.012, -w / 2 - 0.004, h / 2, s * d * 0.3, BRASS);
  j.box("brass", w * 0.5, 0.002, d * 0.5, 0.02, h + 0.001, 0, "#a67a34");
  j.frame = before;
}

/** Seen from its front, which looks along +z: rolled arms, three seats, turned feet. */
function sofa(j: Joiner) {
  const { w, d } = SOFA;
  const arm = 0.42;
  const inner = w - arm * 2;
  j.add("velvet", soft(w - 0.12, 0.34, d - 0.16, 0.05), RED, [0, 0.36, 0]);
  j.box("velvet", inner, 0.05, 0.05, 0, 0.53, d / 2 - 0.09, "#6f0f19", 0.02);
  // back: a frame with a rolled top, and three fat cushions
  j.add("velvet", soft(w - 0.3, 1.02, 0.34, 0.1), RED, [0, 0.98, -d / 2 + 0.24], [-0.1, 0, 0]);
  j.add("velvet", new THREE.CapsuleGeometry(0.16, w - 0.62, 6, 18).rotateZ(Math.PI / 2), RED, [0, 1.5, -d / 2 + 0.14]);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * (inner / 3);
    j.add("velvet", soft(inner / 3 - 0.015, 0.27, d - 0.5, 0.09, 0.055, 9), RED, [x, 0.66, 0.12]);
    j.add("velvet", soft(inner / 3 - 0.02, 0.84, 0.36, 0.12, 0.085, 9), RED, [x, 1.14, -d / 2 + 0.47], [-0.17, 0, 0]);
    // piping along the front of each seat
    j.box("velvet", inner / 3 - 0.14, 0.018, 0.018, x, 0.765, 0.12 + (d - 0.5) / 2 - 0.02, "#5f0c15", 0.008);
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - arm / 2);
    j.add("velvet", soft(arm - 0.08, 0.66, d - 0.1, 0.07), RED, [x, 0.68, 0]);
    j.add("velvet", new THREE.CylinderGeometry(0.215, 0.215, d - 0.06, 26).rotateX(Math.PI / 2), RED, [x + s * 0.035, 1.0, 0]);
    // the scroll on the front of the arm
    j.add("velvet", soft(arm - 0.1, 0.62, 0.05, 0.02), "#7e111c", [x, 0.66, d / 2 - 0.05]);
    for (const [r, t] of [[0.2, 0.02], [0.13, 0.014], [0.06, 0.014]]) j.add("velvet", new THREE.TorusGeometry(r, t, 8, 28), "#640d17", [x + s * 0.035, 1.0, d / 2 - 0.025]);
    j.ball("brass", 0.03, x + s * 0.035, 1.0, d / 2 - 0.02, BRASS, [1, 1, 0.6], 10);
    for (const z of [-d / 2 + 0.16, d / 2 - 0.16]) j.lathe("oak", [[0.045, 0], [0.06, 0.03], [0.04, 0.07], [0.075, 0.13], [0.06, 0.2], [0, 0.2]], s * (w / 2 - 0.24), 0, z, DARK, 14);
  }
  // cushions: tartan, cream, tartan, red
  const lay = (s: "tartan" | "wool" | "velvet", c: string, x: number, size: number, lean: number, roll: number, z = 0.02) => j.add(s, pillow(size, size, 0.32), c, [x, 0.77 + size * 0.45, z], [-0.32 + lean, 0, roll]);
  lay("tartan", "#ffffff", -1.35, 0.74, 0, 0.12);
  lay("wool", "#efe2c8", -0.86, 0.66, -0.06, -0.14, 0.16);
    lay("tartan", "#ffffff", 0.5, 0.7, 0, -0.2, 0.1);
  // a cream blanket thrown over the arm nearest you
  const x = w / 2 - arm / 2;
  const wave = (u: number, v: number) => 0.022 + Math.sin(v * 17 + u * 5) * 0.02 + Math.sin(v * 7 - u * 9) * 0.018;
  const over: V3[] = [[x - 0.95, 0.88, 0.3], [x - 0.55, 0.89, 0.3], [x - 0.29, 0.98, 0.3], [x - 0.22, 1.16, 0.3], [x + 0.035, 1.285, 0.3], [x + 0.29, 1.14, 0.3], [x + 0.325, 0.85, 0.3], [x + 0.32, 0.5, 0.3], [x + 0.33, 0.2, 0.3]];
  const cloth = drape(over, [0, 0, 1], 0.92, wave, [54, 26]);
  j.add("wool", cloth, "#f0e2c6");
  j.add("wool", drape(over, [0, 0, 1], 0.92, (u, v) => wave(u, v) - 0.03, [54, 26]), "#dccbaa");
  for (let i = 0; i < 34; i++) j.box("matt", 0.012, 0.13, 0.012, x + 0.335 + Math.sin(i * 2.1) * 0.012, 0.13, 0.3 + (i / 33 - 0.5) * 0.9, "#f0e2c6", 0, [Math.sin(i * 1.3) * 0.12, 0, 0]);
}

/** An armchair in green velvet, for reading by the lamp. */
function armchair(j: Joiner) {
  const G = "#1f4a39";
  j.add("velvet", soft(1.36, 0.34, 1.24, 0.06), G, [0, 0.38, 0]).add("velvet", soft(0.86, 0.24, 0.98, 0.09, 0.05), G, [0, 0.64, 0.1]).add("velvet", soft(1.16, 1.24, 0.3, 0.12, 0.05), G, [0, 1.12, -0.48], [-0.14, 0, 0]);
  for (const s of [-1, 1]) {
    j.add("velvet", soft(0.24, 0.5, 1.14, 0.09), G, [s * 0.56, 0.74, 0.04]);
    j.add("velvet", soft(0.2, 0.72, 0.44, 0.09), G, [s * 0.55, 1.34, -0.34], [-0.1, s * -0.12, 0]);
    for (const z of [-0.5, 0.52]) j.lathe("oak", [[0.03, 0], [0.05, 0.1], [0.055, 0.22], [0, 0.22]], s * 0.54, 0, z, DARK, 10);
  }
  j.add("tartan", pillow(0.58, 0.58, 0.26), "#ffffff", [0.04, 1.02, -0.16], [-0.3, 0, 0.12]);
}

function roundTable(j: Joiner, r: number, h: number, legs: number, thick = 0.075) {
  j.lathe("oak", [[0, 0], [r - 0.05, 0], [r, 0.018], [r, thick - 0.02], [r - 0.02, thick], [0, thick]], 0, h - thick, 0, "#6d4122", 48);
  j.lathe("oak", [[r - 0.16, 0], [r - 0.13, 0.01], [r - 0.13, 0.13], [0, 0.13]], 0, h - thick - 0.13, 0, OAK, 44);
  const foot = h - thick - 0.02;
  for (let i = 0; i < legs; i++) {
    const a = ((i + 0.5) / legs) * Math.PI * 2;
    const k = foot / 0.7;
    j.lathe("oak", [[0.03, 0], [0.055, 0.03], [0.035, 0.09], [0.05, 0.13], [0.075, 0.2], [0.06, 0.32], [0.045, 0.42], [0.085, 0.46], [0.05, 0.5], [0.085, 0.55], [0.085, 0.7]].map(([q, y]) => [q, y * k]), Math.cos(a) * (r - 0.22), 0, Math.sin(a) * (r - 0.22), OAK, 18);
  }
}

/** A brass lamp with a pleated shade. The shade is lit from inside, so it is made in LivingRoomScene's `Shade`. */
const stand = (j: Joiner, x: number, y: number, z: number, tall: number) =>
  j.lathe("brass", [[0.17, 0], [0.18, 0.02], [0.15, 0.05], [0.06, 0.09], [0.04, 0.14], [0.085, 0.2], [0.09, 0.26], [0.04, 0.34], [0.03, 0.42], [0.055, 0.46], [0.03, 0.5], [0.022, tall - 0.06], [0.04, tall - 0.03], [0.015, tall], [0.012, tall + 0.3], [0, tall + 0.3]], x, y, z, BRASS, 22);
export const SHADES: { at: V3; r: number }[] = [
  { at: [LAMP.x, 1.62, LAMP.z], r: 0.4 },
  { at: [-5.85, 2.62, 4.75], r: 0.42 },
];

export function furniture(j: Joiner, g: Greenery) {
  const r = rng(17);
  /* rug: its picture is a plane of its own (see LivingRoomScene); this is the fringe */
  for (const s of [-1, 1]) for (let i = 0; i < 120; i++) j.box("matt", 0.13 + r() * 0.05, 0.006, 0.012, RUG.x + s * (RUG.w / 2 + 0.06), 0.008, RUG.z + (i / 119 - 0.5) * (RUG.d - 0.06), "#e2cfa4", 0, [0, (r() - 0.5) * 0.5, 0]);

  j.frame = place(SOFA.x, 0, SOFA.z, SOFA.turn);
  sofa(j);

  /* the round table, and what lies on it */
  j.frame = place(TABLE.x, 0, TABLE.z, 0.35);
  roundTable(j, TABLE.r, TABLE.h, 4);
  j.frame = new THREE.Matrix4();
  const [tx, ty, tz] = [TABLE.x, TABLE.h, TABLE.z];
  lyingBook(j, tx - 0.5, ty, tz + 0.2, 0.52, 0.38, 0.095, 0.3, "#5f1a1d");
  lyingBook(j, tx - 0.5, ty + 0.095, tz + 0.19, 0.46, 0.34, 0.08, 0.08, "#7a5a30");
  lyingBook(j, tx + 0.05, ty, tz + 0.52, 0.5, 0.36, 0.075, -0.28, "#23392f");
  // a fat candle in a ring of berries (the candle can be lit, so it is a part of its own)
  g.fir(Array.from({ length: 10 }, (_, i): V3 => [tx - 0.2 + Math.cos(i * 0.6283) * 0.15, ty + 0.03, tz - 0.42 + Math.sin(i * 0.6283) * 0.15]), 0.075, { closed: true, lights: 9, fruit: 3 });
  // a plate of ginger biscuits
  j.lathe("lacquer", [[0, 0], [0.12, 0], [0.2, 0.025], [0.205, 0.035], [0.12, 0.014], [0, 0.012]], tx + 0.62, ty, tz + 0.34, "#efe6d3", 28);
  for (const [dx, dz, k] of [[-0.05, 0.03, 0], [0.06, 0.04, 0], [0, -0.06, 0], [0.02, 0.01, 1]]) {
    const star: [number, number][] = Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.6283) * (i % 2 ? 0.038 : 0.072), Math.sin(i * 0.6283) * (i % 2 ? 0.038 : 0.072)]);
    j.add("matt", cut(star, 0.018, [], 0.004).rotateX(-Math.PI / 2).rotateY(dx * 20), "#9c5a2c", [tx + 0.62 + dx, ty + 0.03 + k * 0.02, tz + 0.34 + dz]);
    j.add("matt", cut(star.map(([a, b]) => [a * 0.66, b * 0.66]), 0.004).rotateX(-Math.PI / 2).rotateY(dx * 20), "#fbf4e6", [tx + 0.62 + dx, ty + 0.041 + k * 0.02, tz + 0.34 + dz]);
  }

  /* beside the sofa: a side table with a lamp and books */
  j.frame = place(LAMP.x, 0, LAMP.z);
  roundTable(j, 0.62, 0.84, 3, 0.06);
  stand(j, 0, 0.84, 0, 0.62);
  j.frame = new THREE.Matrix4();
  lyingBook(j, LAMP.x - 0.34, 0.84, LAMP.z + 0.28, 0.42, 0.3, 0.085, 0.4, "#7c5a34");
  lyingBook(j, LAMP.x - 0.33, 0.925, LAMP.z + 0.27, 0.38, 0.27, 0.075, 0.18, "#54201f");

  /* a reading corner on the other side */
  j.frame = place(-5.0, 0, 5.75, 2.25);
  armchair(j);
  j.frame = new THREE.Matrix4();
  j.lathe("brass", [[0.24, 0], [0.24, 0.02], [0.05, 0.06], [0.02, 0.1], [0.018, 1.2], [0.035, 1.24], [0.018, 1.28], [0.016, 2.42], [0.012, 2.8], [0, 2.8]], -5.85, 0, 4.75, BRASS, 22);
  j.frame = place(-3.75, 0, 6.55);
  roundTable(j, 0.42, 0.7, 3, 0.05);
  lantern(j, g, 0.06, 0.7, -0.08, 1.15);
  j.frame = new THREE.Matrix4();
  lyingBook(j, -3.95, 0.7, 6.6, 0.3, 0.22, 0.06, 0.9, "#26314c");

  /* by the door: an umbrella stand, a bench with boots under it is left to the hall */
  j.lathe("brass", [[0.15, 0], [0.16, 0.02], [0.14, 0.06], [0.16, 0.56], [0.175, 0.58], [0.15, 0.58], [0.13, 0.08], [0, 0.08]], -2.2, 0, ROOM.z0 + 0.42, "#b98535", 22);
  for (const [dx, dz, c] of [[-0.05, 0.03, "#5f1a1d"], [0.05, -0.04, "#1b2c52"]] as const) j.add("matt", new THREE.ConeGeometry(0.045, 0.72, 10), c, [-2.2 + dx, 0.6, ROOM.z0 + 0.42 + dz], [dz * 3, 0, -dx * 2]).add("oak", new THREE.TorusGeometry(0.05, 0.012, 7, 14, Math.PI), OAK, [-2.2 + dx * 2, 1.06, ROOM.z0 + 0.42 + dz * 3]);

  /* curtain pole with its rings, and tie-backs */
  const [cx, py, cz] = [1.1, 5.02, ROOM.z0 + 0.36];
  j.tube("iron", 0.028, 0.028, 5.0, cx, py, cz, "#3a2a1c", 14, [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) j.ball("brass", 0.07, cx + s * 2.54, py, cz, BRASS, [1.3, 1, 1], 14).box("iron", 0.05, 0.05, 0.3, cx + s * 2.38, py, cz - 0.15, "#3a2a1c");
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) j.add("brass", new THREE.TorusGeometry(0.048, 0.007, 6, 16).rotateY(Math.PI / 2), BRASS, [cx + s * (1.5 + i * 0.105), py - 0.02, cz]);

  /* pictures on the plaster */
  const framed = (m: THREE.Matrix4, w: number, h: number) => {
    j.frame = m;
    j.add("oak", cut([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 0.06, [[[-w / 2 + 0.1, -h / 2 + 0.1], [w / 2 - 0.1, -h / 2 + 0.1], [w / 2 - 0.1, h / 2 - 0.1], [-w / 2 + 0.1, h / 2 - 0.1]]], 0.015), "#6a431f", [0, 0, 0.04]);
    for (const s of [-1, 1]) j.box("brass", w - 0.17, 0.014, 0.02, 0, s * (h / 2 - 0.09), 0.075, "#c58f3d").box("brass", 0.014, h - 0.17, 0.02, s * (w / 2 - 0.09), 0, 0.075, "#c58f3d");
    j.frame = new THREE.Matrix4();
  };
  for (const p of PICTURES) framed(place(...p.at, p.turn), p.w, p.h);
}
/** Where pictures hang; what is in them is painted in LivingRoomScene. */
export const PICTURES: { at: V3; turn: number; w: number; h: number; art: "village" | "flake" }[] = [
  { at: [0, 3.3, ROOM.z1], turn: Math.PI, w: 2.7, h: 1.8, art: "village" },
  { at: [-2.6, 3.2, ROOM.z1], turn: Math.PI, w: 1.0, h: 1.25, art: "flake" },
  { at: [2.6, 3.2, ROOM.z1], turn: Math.PI, w: 1.0, h: 1.25, art: "flake" },
  { at: [ROOM.x0, 3.2, 5.9], turn: Math.PI / 2, w: 1.7, h: 1.15, art: "village" },
];

/** One velvet curtain, gathered at a cord. `s` is the side of the window it hangs on. */
export function curtain(s: 1 | -1) {
  const [w, h] = [1.15, 4.82];
  const g = new THREE.PlaneGeometry(w, h, 84, 40);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) / w + 0.5, 0.5 - p.getY(i) / h]; // u from the wall inwards, v from the top down
    const cord = Math.exp(-(((v - 0.6) / 0.13) ** 2));
    const below = THREE.MathUtils.smoothstep(v, 0.6, 1);
    const width = w * (0.9 + 0.1 * v - 0.5 * cord - 0.12 * below * (1 - cord));
    const fold = Math.sin(u * Math.PI * 13) * 0.062 * (1 - cord * 0.45) + Math.sin(u * Math.PI * 5 + v * 4) * 0.03 * v;
    // it falls straight from the pole, then is drawn aside
    p.setXYZ(i, s * (w / 2 - u * width) , p.getY(i), fold + cord * 0.05);
  }
  g.computeVertexNormals();
  return g;
}
