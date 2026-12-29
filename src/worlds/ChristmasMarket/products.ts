import * as THREE from "three";
import { Kit, move, solid, type V3 } from "../WinterVillage/kit";
import { HUE, S, beads, bow, facetStar, holly, lathe, leaf, lit, plate, rod, seg, some, starShape } from "./surface";

/** Every product in the market, each a small object of its own: base at y = 0, front towards +z, about 40 cm across. `glass` is drawn see-through. */
export interface Model { solid: THREE.BufferGeometry; glass?: THREE.BufferGeometry }
const made = (k: Kit, glass?: Kit): Model => {
  const g = k.build();
  // fir needles point every way: none may poke through the shelf
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);
  return { solid: g, glass: glass?.build() };
};
const at = (k: Kit, x: number, y: number, z: number, turn: number, f: () => void, tilt = 0, scale = 1) => {
  const before = k.frame;
  k.frame = before.clone().multiply(move(x, y, z, turn)).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
  f();
  k.frame = before;
};
const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2);
const TAU = Math.PI * 2;
const ring = (n: number, f: (a: number, i: number) => void) => { for (let i = 0; i < n; i++) f((i / n) * TAU, i); };
const JOLLY = ["#c4202f", "#e0ac4e", "#2f7d4f", "#f4f7fc", "#3a7fc0", "#e07a9a"];

/* ───────────── bakery ───────────── */

function pudding() {
  const k = new Kit();
  plate(k, 0.25);
  k.ball(0.19, 0, 0.18, 0, "#3a1d12", S.crumb, [1, 0.9, 1], 26);
  // fruit showing through the sides
  for (let i = 0; i < 34; i++) {
    const [a, h] = [i * 2.4, -0.55 + ((i * 0.37) % 1) * 0.75];
    const q = Math.sqrt(1 - h * h) * 0.188;
    k.ball(0.013, Math.cos(a) * q, 0.18 + h * 0.169, Math.sin(a) * q, ["#1c0c08", "#7a2a1a", "#a4611f"][i % 3], S.satin, [1.3, 0.8, 1], 6);
  }
  // brandy butter running down in uneven drips
  k.add(new THREE.SphereGeometry(0.199, seg(28), seg(8), 0, TAU, 0, 1.02).scale(1, 0.92, 1), HUE.icing, S.gloss, [0, 0.18, 0]);
  ring(11, (a, i) => {
    const drop = 0.03 + ((i * 7) % 5) * 0.014;
    for (let j = 0; j < 3; j++) {
      const t = 1.0 + (drop / 0.19) * (j / 2) * 1.4;
      k.ball(0.026 - j * 0.002, Math.cos(a) * Math.sin(t) * 0.19, 0.18 + Math.cos(t) * 0.176, Math.sin(a) * Math.sin(t) * 0.19, HUE.icing, S.gloss, [1, 1.15, 1], 9);
    }
  });
  holly(k, 0, 0.365, 0, 0.13);
  return made(k);
}
function cake() {
  const k = new Kit();
  k.add(lathe([[0, 0], [0.27, 0], [0.275, 0.006], [0.27, 0.014], [0, 0.014]], 36), HUE.gold, S.foil);
  k.add(lathe([[0, 0.014], [0.22, 0.014], [0.222, 0.03], [0.222, 0.19], [0.212, 0.206], [0, 0.21]], 40), HUE.icing, S.sugar);
  k.add(lathe([[0.223, 0.07], [0.2255, 0.072], [0.2255, 0.128], [0.223, 0.13]], 40), HUE.red, S.satin);
  for (const y of [0.074, 0.126]) k.add(flat(new THREE.TorusGeometry(0.226, 0.003, 5, seg(40))), HUE.gold, S.foil, [0, y, 0]);
  bow(k, 0, 0.085, 0.235, 0.11, HUE.red);
  beads(k, 26, 0.212, 0.022, 0.018, HUE.icing, S.sugar);
  beads(k, 22, 0.196, 0.208, 0.017, HUE.icing, S.sugar);
  // a little forest on top, and a robin
  [[-0.06, -0.04, 1], [0.05, -0.07, 0.8], [0.0, 0.0, 1.25], [0.1, 0.02, 0.65], [-0.12, 0.04, 0.6]].forEach(([x, z, s]) => {
    for (let i = 0; i < 4; i++) k.add(new THREE.ConeGeometry((0.042 - i * 0.009) * s, 0.045 * s, seg(9)), i % 2 ? "#2a6e47" : HUE.pine, S.leaf, [x, 0.228 + i * 0.026 * s, z]);
    k.ball(0.007 * s, x, 0.232 + 0.126 * s, z, HUE.gold, S.brass, [1, 1, 1], 6);
  });
  k.ball(0.02, 0.05, 0.23, 0.11, "#6b4a2f", S.matt, [1, 1, 1.2], 10).ball(0.015, 0.05, 0.226, 0.122, "#c8442a", S.matt, [1, 1, 1], 8).ball(0.012, 0.05, 0.25, 0.117, "#6b4a2f", S.matt, [1, 1, 1], 8);
  return made(k);
}
function yuleLog() {
  const k = new Kit();
  k.box(0.56, 0.018, 0.24, 0, 0.009, 0, HUE.pale, S.wood, 0.008);
  const bark = (r: number, len: number) => {
    const g = new THREE.CylinderGeometry(r, r, len, seg(34), seg(14), true).rotateZ(Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getY(i));
      const f = 1 + 0.045 * Math.sin(a * 13 + Math.sin(p.getX(i) * 22) * 1.2) + 0.02 * Math.sin(a * 29 + p.getX(i) * 9);
      p.setXYZ(i, p.getX(i), p.getY(i) * f, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    return g;
  };
  const end = (x: number, y: number, z: number, r: number, s: number) => {
    const face: V3 = [0, 0, (s * Math.PI) / 2];
    k.tube(r * 0.98, r * 0.98, 0.012, x, y, z, HUE.choc, S.satin, 22, face).tube(r * 0.86, r * 0.86, 0.014, x, y, z, HUE.sponge, S.crumb, 22, face);
    const swirl = Array.from({ length: 26 }, (_, i): V3 => [x + s * 0.008, y + Math.cos(i * 0.62) * r * 0.8 * (1 - i / 27), z + Math.sin(i * 0.62) * r * 0.8 * (1 - i / 27)]);
    k.add(rod(swirl, r * 0.055, 60, 5), HUE.choc, S.satin);
  };
  k.add(bark(0.092, 0.44), HUE.milk, S.crumb, [0, 0.108, 0]);
  end(-0.22, 0.108, 0, 0.092, -1);
  end(0.22, 0.108, 0, 0.092, 1);
  at(k, 0.07, 0.16, 0.06, -0.9, () => {
    k.add(bark(0.048, 0.11), HUE.milk, S.crumb, [0.03, 0.01, 0], [0, 0, 0.4]);
    k.tube(0.043, 0.043, 0.012, 0.082, 0.034, 0, HUE.sponge, S.crumb, 16, [0, 0, Math.PI / 2 + 0.4]);
  });
  for (let i = 0; i < 26; i++) k.ball(0.022, -0.19 + ((i * 0.61) % 1) * 0.38, 0.193 + ((i * 0.37) % 1) * 0.008, ((i * 0.83) % 1) * 0.1 - 0.05, HUE.snow, S.sugar, [1.6, 0.28, 1.2], 8);
  holly(k, -0.1, 0.212, 0.01, 0.12);
  for (const [x, z, s] of [[0.2, 0.085, 1], [0.235, 0.1, 0.7]]) k.tube(0.008 * s, 0.011 * s, 0.035 * s, x, 0.018 + 0.017 * s, z, HUE.cream, S.sugar, 8).add(new THREE.SphereGeometry(0.021 * s, seg(12), 6, 0, TAU, 0, 1.6), HUE.red, S.sugar, [x, 0.018 + 0.03 * s, z]);
  return made(k);
}
function gingerbreadHouse() {
  const k = new Kit();
  k.box(0.5, 0.02, 0.44, 0, 0.01, 0, HUE.icing, S.sugar, 0.01);
  k.add(solid([[-0.15, 0], [0.15, 0], [0.15, 0.18], [0, 0.335], [-0.15, 0.18]], 0.26, 0.006), HUE.ginger, S.crumb, [0, 0.02, 0]);
  const icing = (pts: V3[], r = 0.007) => k.add(rod(pts, r, 14, 6), HUE.icing, S.sugar);
  for (const s of [-1, 1]) {
    // roof slabs, with rows of piped scallops and a sweet in every other one
    at(k, s * 0.092, 0.28, 0, 0, () => {
      k.box(0.25, 0.02, 0.33, 0, 0, 0, "#8f5322", S.crumb, 0.008, [0, 0, s * -0.803]);
      for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
        const u = -0.095 + row * 0.062;
        k.ball(0.024, s * u * 0.695 + s * 0.008, -u * 0.72 + 0.011, -0.135 + i * 0.054, HUE.icing, S.sugar, [1, 0.5, 1.1], 9);
        if ((row + i) % 2 === 0) k.ball(0.011, s * u * 0.695 + s * 0.017, -u * 0.72 + 0.022, -0.135 + i * 0.054, JOLLY[(row * 2 + i) % 6], S.gloss, [1, 0.8, 1], 8);
      }
    });
    icing([[s * 0.153, 0.02, 0.132], [s * 0.153, 0.1, 0.134], [s * 0.153, 0.19, 0.132]]);
    for (const z of [-0.06, 0.06]) k.box(0.008, 0.07, 0.06, s * 0.151, 0.12, z, "#ffd58a", lit(1.1)).box(0.01, 0.076, 0.007, s * 0.153, 0.12, z, HUE.icing, S.sugar);
  }
  k.box(0.03, 0.02, 0.34, 0, 0.362, 0, HUE.icing, S.sugar, 0.009);
  for (let i = 0; i < 7; i++) k.ball(0.014, 0, 0.375, -0.15 + i * 0.05, JOLLY[i % 6], S.gloss, [1, 1, 1], 8);
  k.box(0.075, 0.125, 0.012, 0, 0.082, 0.133, HUE.milk, S.crumb, 0.004);
  icing([[-0.043, 0.022, 0.138], [-0.043, 0.13, 0.138], [0, 0.165, 0.138], [0.043, 0.13, 0.138], [0.043, 0.022, 0.138]], 0.006);
  k.ball(0.007, 0.024, 0.08, 0.142, HUE.gold, S.brass, [1, 1, 1], 7).tube(0.03, 0.03, 0.012, 0, 0.222, 0.13, "#ffd58a", lit(1.1), 18, [Math.PI / 2, 0, 0]);
  k.add(new THREE.TorusGeometry(0.032, 0.006, 6, seg(18)), HUE.icing, S.sugar, [0, 0.222, 0.136]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.ball(0.011, s * (0.1 - (i % 2) * 0.03), 0.05 + i * 0.045, 0.133, JOLLY[(i + (s > 0 ? 2 : 0)) % 6], S.gloss, [1, 1, 0.7], 8);
  k.box(0.05, 0.12, 0.05, 0.09, 0.355, -0.06, HUE.ginger, S.crumb, 0.006).ball(0.034, 0.09, 0.415, -0.06, HUE.icing, S.sugar, [1, 0.5, 1], 10);
  // candy canes for a gate, a sugar path
  for (const s of [-1, 1]) at(k, s * 0.075, 0.02, 0.185, 0, () => cane(k, 0.085, 0.007, s));
  for (let i = 0; i < 4; i++) k.ball(0.022, (i % 2) * 0.014 - 0.007, 0.021, 0.155 + i * 0.018, "#c9b08a", S.crumb, [1.1, 0.25, 0.6], 9);
  return made(k);
}
/** A striped stick with a crook, `h` high. */
function cane(k: Kit, h: number, r: number, way = 1) {
  const n = 12;
  const q = h * 0.17;
  const pt = (f: number): V3 => {
    const straight = 0.68;
    if (f < straight) return [0, (f / straight) * (h - q), 0];
    const a = ((f - straight) / (1 - straight)) * Math.PI;
    return [way * (q - Math.cos(a) * q), h - q + Math.sin(a) * q, 0];
  };
  for (let i = 0; i < n; i++) k.add(rod([pt(i / n), pt((i + 0.5) / n), pt((i + 1) / n)], r, 4, 8), i % 2 ? "#c4202f" : HUE.icing, S.gloss);
}
function man(k: Kit, tie: string) {
  const c = [HUE.ginger, S.crumb] as const;
  k.tube(0.062, 0.062, 0.022, 0, 0.27, 0, ...c, 22, [Math.PI / 2, 0, 0]).box(0.105, 0.15, 0.022, 0, 0.155, 0, ...c, 0.01);
  for (const s of [-1, 1]) {
    k.box(0.1, 0.05, 0.022, s * 0.082, 0.195, 0, ...c, 0.01, [0, 0, s * -0.28]).ball(0.027, s * 0.13, 0.18, 0, ...c, [1, 1, 0.42], 10);
    k.box(0.052, 0.11, 0.022, s * 0.036, 0.062, 0, ...c, 0.01, [0, 0, s * 0.16]).ball(0.029, s * 0.045, 0.024, 0, ...c, [1, 0.8, 0.4], 10);
    k.ball(0.007, s * 0.02, 0.283, 0.012, HUE.choc, S.gloss, [1, 1, 0.6], 7);
    k.add(rod([[s * 0.118, 0.215, 0.012], [s * 0.112, 0.195, 0.013], [s * 0.118, 0.172, 0.012]], 0.0035, 6, 5), HUE.icing, S.sugar);
    k.add(rod([[s * 0.022, 0.042, 0.012], [s * 0.045, 0.05, 0.013], [s * 0.068, 0.042, 0.012]], 0.0035, 6, 5), HUE.icing, S.sugar);
  }
  k.add(rod([[-0.025, 0.258, 0.012], [0, 0.245, 0.013], [0.025, 0.258, 0.012]], 0.0035, 8, 5), HUE.icing, S.sugar);
  for (let i = 0; i < 3; i++) k.ball(0.009, 0, 0.185 - i * 0.036, 0.012, JOLLY[i], S.gloss, [1, 1, 0.6], 8);
  bow(k, 0, 0.212, 0.012, 0.05, tie);
}
function gingerbreadMen() {
  const k = new Kit();
  plate(k, 0.24);
  // a little rack holds them up
  k.box(0.4, 0.014, 0.02, 0, 0.06, -0.05, HUE.pale, S.wood).box(0.4, 0.014, 0.02, 0, 0.19, -0.095, HUE.pale, S.wood);
  for (const s of [-1, 1]) k.box(0.014, 0.21, 0.016, s * 0.18, 0.12, -0.08, HUE.pale, S.wood, 0, [-0.33, 0, 0]);
  [[-0.13, -0.03, 0.12, HUE.green], [0.13, -0.03, -0.12, HUE.red], [0, 0.03, 0, HUE.gold]].forEach(([x, z, turn, c]) => at(k, x as number, 0.03, z as number, turn as number, () => man(k, c as string), -0.3, 0.92));
  return made(k);
}
function mincePies() {
  const k = new Kit();
  plate(k, 0.25, "#24548a");
  [[-0.105, 0.03, 0.05], [0.105, 0.03, 0.05], [0, 0.03, -0.1], [0.0, 0.098, 0.005]].forEach(([x, y, z], n) => {
    k.add(lathe([[0, y], [0.066, y], [0.09, y + 0.05], [0.09, y + 0.058], [0, y + 0.06]], 24), HUE.crust, S.crumb, [x, 0, z]);
    beads(k, 16, 0.086, y + 0.057, 0.0135, "#dca85e", S.crumb, x, z, 0.75);
    k.add(lathe([[0, y + 0.066], [0.068, y + 0.062], [0.07, y + 0.058]], 18), "#2e130b", S.gloss, [x, 0, z]);
    k.add(flat(solid(starShape(0.066, 0.5), 0.012, 0.003)), "#e2b26a", S.crumb, [x, y + 0.07, z], [0, n, 0]);
    for (let i = 0; i < 7; i++) k.ball(0.009, x + Math.cos(i * 2.4) * 0.012 * i * 0.6, y + 0.077, z + Math.sin(i * 2.4) * 0.012 * i * 0.6, HUE.snow, S.sugar, [1.4, 0.3, 1.2], 6);
  });
  return made(k);
}
/** A pointed swirl of piped cream or icing. */
function swirl(k: Kit, x: number, y: number, z: number, r: number, h: number, c: string, mask = S.satin as readonly [number, number, number]) {
  const turns = 3.4;
  const pts = Array.from({ length: 40 }, (_, i): V3 => {
    const f = i / 39;
    const q = r * (1 - f) ** 0.8 * 0.72;
    return [x + Math.cos(f * turns * TAU) * q, y + f * h, z + Math.sin(f * turns * TAU) * q];
  });
  k.add(rod(pts, r * 0.34, 70, 8), c, mask).add(new THREE.ConeGeometry(r * 0.9, h, seg(16)), c, mask, [x, y + h * 0.42, z]).ball(r * 0.22, x, y + h + r * 0.1, z, c, mask, [0.8, 1.5, 0.8], 8);
}
function cupcakes() {
  const k = new Kit();
  // a two-tier stand
  k.add(lathe([[0, 0], [0.09, 0], [0.03, 0.02], [0.022, 0.05], [0, 0.05]], 20), HUE.icing, S.gloss).add(lathe([[0, 0.05], [0.24, 0.05], [0.245, 0.064], [0, 0.062]], 32), HUE.icing, S.gloss);
  k.add(flat(new THREE.TorusGeometry(0.243, 0.006, 6, seg(32))), HUE.gold, S.brass, [0, 0.058, 0]);
  [[-0.13, 0.055, HUE.red, "#f7c6d2"], [0.13, 0.055, HUE.green, "#fbf6ee"], [0, -0.12, HUE.gold, "#6b3c22"], [0, 0.13, HUE.blue, "#fbf6ee"]].forEach(([x, z, cup, ice], n) => {
    const [X, Z] = [x as number, z as number];
    ring(18, (a, i) => k.box(0.019, 0.075, 0.012, X + Math.cos(a) * 0.058, 0.1, Z + Math.sin(a) * 0.058, i % 2 ? (cup as string) : HUE.icing, S.matt, 0, [Math.sin(a) * 0.22, -a + Math.PI / 2, -Math.cos(a) * 0.22]));
    k.add(lathe([[0, 0.064], [0.048, 0.064], [0.066, 0.135], [0, 0.15]], 18), HUE.sponge, S.crumb, [X, 0, Z]);
    swirl(k, X, 0.145, Z, 0.068, 0.085, ice as string);
    if (n === 0) k.ball(0.017, X, 0.25, Z, "#c4202f", S.gloss, [1, 1, 1], 10);
    else if (n === 1) k.add(facetStar(0.03, 0.009), HUE.gold, S.foil, [X, 0.262, Z]);
    else if (n === 2) k.add(rod([[X, 0.2, Z], [X + 0.01, 0.29, Z]], 0.006, 4, 6), "#a5652c", S.wood);
    else holly(k, X, 0.247, Z, 0.055);
    for (let i = 0; i < 12; i++) k.ball(0.005, X + Math.cos(i * 2.2) * (0.066 - i * 0.0036), 0.158 + i * 0.0062, Z + Math.sin(i * 2.2) * (0.066 - i * 0.0036), JOLLY[i % 6], S.gloss, [1, 1, 1], 5);
  });
  return made(k);
}
function cookies() {
  const k = new Kit();
  plate(k, 0.25, "#f3efe6", HUE.red);
  const iced = (shape: [number, number][], x: number, y: number, z: number, turn: number, c: string, lean = 0) => at(k, x, y, z, turn, () => {
    k.add(flat(solid(shape, 0.018, 0.004)), HUE.crust, S.crumb).add(flat(solid(shape.map(([a, b]) => [a * 0.84, b * 0.84]), 0.007, 0.002)), c, S.gloss, [0, 0.011, 0]);
    shape.forEach(([a, b], i) => i % 2 === 0 && k.ball(0.006, a * 0.6, 0.017, -b * 0.6, i % 4 ? HUE.gold : HUE.snow, S.gloss, [1, 1, 1], 6));
  }, lean);
  const star = starShape(0.09, 0.5);
  const flake = starShape(0.09, 0.62, 6);
  const round: [number, number][] = Array.from({ length: 18 }, (_, i) => [Math.cos((i / 18) * TAU) * 0.075, Math.sin((i / 18) * TAU) * 0.075]);
  iced(star, -0.1, 0.045, 0.04, 0.2, HUE.red);
  iced(flake, 0.1, 0.045, 0.05, 0.5, "#cfe4f5");
  iced(round, 0.01, 0.045, -0.1, 0, HUE.green);
  iced(round, -0.05, 0.066, -0.03, 1, HUE.icing);
  iced(star, 0.08, 0.07, -0.04, 0.9, HUE.gold);
  iced(flake, 0.0, 0.088, 0.04, 0.1, HUE.icing);
  iced(star, 0.0, 0.125, -0.02, 0.4, HUE.red, 0.5);
  // the sheep
  at(k, 0.03, 0.115, 0.115, 0, () => {
    ring(8, (a) => k.ball(0.021, Math.cos(a) * 0.034, 0, Math.sin(a) * 0.026, HUE.icing, S.sugar, [1, 0.55, 1], 8));
    k.ball(0.03, 0, 0.002, 0, HUE.icing, S.sugar, [1.1, 0.5, 0.9], 9).ball(0.018, 0.055, 0.004, 0, HUE.choc, S.gloss, [1.1, 0.7, 0.8], 9);
  }, 0.6);
  return made(k);
}
function donuts() {
  const k = new Kit();
  plate(k, 0.25);
  const one = (x: number, y: number, z: number, c: string, n: number, tilt: V3 = [0, 0, 0]) => {
    const before = k.frame;
    k.frame = before.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(x, y, z));
    k.add(flat(new THREE.TorusGeometry(0.066, 0.036, seg(12), seg(24))), "#c98a45", S.crumb);
    const ice = flat(new THREE.TorusGeometry(0.066, 0.0385, seg(12), seg(28), TAU));
    const p = ice.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const edge = -0.002 + 0.007 * Math.sin(a * 7 + n);
      if (p.getY(i) < edge) p.setXYZ(i, Math.cos(a) * 0.066 + (p.getX(i) - Math.cos(a) * 0.066) * 0.86, Math.max(p.getY(i), edge - 0.01), Math.sin(a) * 0.066 + (p.getZ(i) - Math.sin(a) * 0.066) * 0.86);
    }
    ice.computeVertexNormals();
    k.add(ice, c, S.gloss);
    for (let i = 0; i < 26; i++) {
      const [a, b] = [i * 2.399, 0.5 + ((i * 0.618) % 1) * 2.1];
      const q = 0.066 + Math.cos(b) * 0.039;
      k.box(0.014, 0.0045, 0.0045, Math.cos(a) * q, Math.sin(b) * 0.039, Math.sin(a) * q, JOLLY[i % 6], S.gloss, 0, [0, i * 1.3, 0]);
    }
    k.frame = before;
  };
  one(-0.1, 0.066, 0.045, "#e58aa4", 0);
  one(0.105, 0.066, 0.04, HUE.choc, 2);
  one(0, 0.066, -0.105, HUE.icing, 4);
  one(0.0, 0.142, -0.005, "#a92332", 1, [0.12, 0, 0.06]);
  return made(k);
}
function truffles() {
  const k = new Kit();
  k.box(0.42, 0.055, 0.29, 0, 0.0275, 0, HUE.deep, S.satin, 0.008).box(0.39, 0.012, 0.26, 0, 0.056, 0, HUE.gold, S.foil);
  // the open lid leans behind, its ribbon still on
  k.box(0.42, 0.29, 0.03, 0, 0.165, -0.17, HUE.deep, S.satin, 0.008, [-0.22, 0, 0]).box(0.44, 0.032, 0.036, 0, 0.165, -0.17, HUE.gold, S.foil, 0, [-0.22, 0, 0]);
  bow(k, 0, 0.16, -0.14, 0.13, HUE.gold, 0, S.foil);
  for (let i = 0; i < 6; i++) {
    const [x, z] = [-0.125 + (i % 3) * 0.125, i < 3 ? -0.06 : 0.065];
    ring(14, (a, j) => k.box(0.02, 0.034, 0.004, x + Math.cos(a) * 0.045, 0.076, z + Math.sin(a) * 0.045, j % 2 ? "#5a2a1a" : "#7a4028", S.matt, 0, [Math.sin(a) * 0.3, -a + Math.PI / 2, -Math.cos(a) * 0.3]));
    const c = [HUE.choc, HUE.icing, HUE.milk][i % 3];
    k.ball(0.044, x, 0.104, z, c, i === 2 || i === 3 ? S.crumb : S.gloss, [1, 0.92, 1], 18);
    if (i % 3 === 1) for (let j = -2; j <= 2; j++) k.add(rod([[x - 0.036, 0.122 - Math.abs(j) * 0.006, z + j * 0.014], [x, 0.147 - Math.abs(j) * 0.007, z + j * 0.012], [x + 0.036, 0.122 - Math.abs(j) * 0.006, z + j * 0.014]], 0.003, 8, 5), HUE.choc, S.gloss);
    else if (i % 3 === 0) k.ball(0.011, x, 0.149, z, "#c98a45", S.crumb, [1.2, 0.7, 0.8], 8);
    else for (let j = 0; j < 12; j++) k.ball(0.005, x + Math.cos(j * 2.4) * 0.003 * j, 0.146 - j * 0.0011, z + Math.sin(j * 2.4) * 0.003 * j, "#e9d3b0", S.sugar, [1, 1, 1], 5);
  }
  return made(k);
}
function fruitCake() {
  const k = new Kit();
  k.box(0.52, 0.022, 0.25, 0, 0.011, 0, HUE.wood, S.varnish, 0.01);
  const loaf: [number, number][] = [[-0.075, 0], [0.075, 0], [0.085, 0.09], [0.07, 0.125], [0.03, 0.143], [-0.03, 0.143], [-0.07, 0.125], [-0.085, 0.09]];
  const crumb = (x: number, thick: number, lean: number, y = 0.022) => at(k, x, y, 0, 0, () => {
    k.add(solid(loaf, thick, 0.004).rotateY(Math.PI / 2), "#6e3517", S.crumb, [0, 0, 0], [0, 0, lean]);
    const inner = solid(loaf.map(([a, b]) => [a * 0.9, b * 0.92 + 0.004]), thick + 0.004).rotateY(Math.PI / 2);
    k.add(inner, "#a4642c", S.crumb, [0, 0, 0], [0, 0, lean]);
    for (let i = 0; i < 13; i++) {
      const [z, h] = [-0.06 + ((i * 0.37) % 1) * 0.12, 0.018 + ((i * 0.61) % 1) * 0.105];
      const X = thick / 2 + 0.002;
      k.ball(0.0095, X * Math.cos(lean) - h * Math.sin(lean), h * Math.cos(lean) + X * Math.sin(lean), z, ["#c4202f", "#2a120a", "#e0a13a", "#2f7d4f"][i % 4], S.gloss, [0.5, 1, 1], 7);
    }
  });
  crumb(-0.075, 0.27, 0);
  crumb(0.125, 0.032, -0.35);
  crumb(0.19, 0.032, -1.2, 0.034);
  for (let i = 0; i < 9; i++) {
    const [x, z] = [-0.185 + i * 0.027, i % 2 ? 0.026 : -0.026];
    if (i % 3) k.ball(0.017, x, 0.17, z, i % 2 ? "#c4202f" : "#2f8a55", S.gloss, [1, 0.85, 1], 10);
    else k.ball(0.018, x, 0.167, z, "#e2bd8a", S.satin, [1.3, 0.4, 0.75], 9);
  }
  return made(k);
}

/* ───────────── decorations ───────────── */

function bauble(k: Kit, x: number, y: number, z: number, r: number, c: string, trim = 0) {
  k.ball(r, x, y, z, c, [0.14, 0.72, 0], [1, 1, 1], 24).tube(r * 0.24, r * 0.26, r * 0.24, x, y + r * 1.04, z, HUE.gold, S.brass, 12);
  k.add(new THREE.TorusGeometry(r * 0.16, r * 0.035, 6, seg(14)), HUE.gold, S.brass, [x, y + r * 1.28, z]);
  if (trim === 1) for (const h of [-0.22, 0.22]) k.add(flat(new THREE.TorusGeometry(r * Math.sqrt(1 - h * h) * 1.005, r * 0.045, 6, seg(28))), HUE.gold, S.foil, [x, y + h * r, z]);
  if (trim === 2) ring(8, (a) => k.add(facetStar(r * 0.19, r * 0.05), HUE.snow, S.foil, [x + Math.sin(a) * r * 1.0, y, z + Math.cos(a) * r * 1.0], [0, a, 0]));
  if (trim === 3) ring(9, (a) => k.add(rod(Array.from({ length: 5 }, (_, i): V3 => [x + Math.sin(a + i * 0.12) * Math.sin(0.5 + i * 0.54) * r * 1.01, y + Math.cos(0.5 + i * 0.54) * r * 1.01, z + Math.cos(a + i * 0.12) * Math.sin(0.5 + i * 0.54) * r * 1.01]), r * 0.03, 10, 5), HUE.snow, S.sugar));
}
function baubles() {
  const k = new Kit();
  k.box(0.42, 0.06, 0.3, 0, 0.03, 0, HUE.pine, S.satin, 0.01).box(0.39, 0.01, 0.27, 0, 0.061, 0, "#d9c39a", S.cloth);
  k.box(0.425, 0.014, 0.305, 0, 0.05, 0, HUE.gold, S.foil);
  [[-0.1, 0.062, HUE.red, 1], [0.1, 0.062, HUE.gold, 0], [-0.1, -0.068, "#3a6fb0", 2], [0.1, -0.068, "#2f7d4f", 3]].forEach(([x, z, c, t]) => bauble(k, x as number, 0.128, z as number, 0.074, c as string, t as number));
  bauble(k, 0, 0.215, -0.005, 0.062, "#d8dee8", 1);
  return made(k);
}
function fairyLights() {
  const k = new Kit();
  // wound on a wooden reel
  for (const s of [-1, 1]) k.tube(0.15, 0.15, 0.022, s * 0.12, 0.15, 0, HUE.pale, S.varnish, 28, [0, 0, Math.PI / 2]).tube(0.045, 0.045, 0.026, s * 0.12, 0.15, 0, HUE.wood, S.varnish, 16, [0, 0, Math.PI / 2]);
  k.tube(0.06, 0.06, 0.23, 0, 0.15, 0, HUE.wood, S.wood, 16, [0, 0, Math.PI / 2]);
  const wire: V3[] = [];
  for (let i = 0; i <= 150; i++) {
    const [a, x] = [i * 0.42, -0.095 + 0.19 * Math.abs(((i / 50) % 2) - 1)];
    const r = 0.078 + (i / 150) * 0.034;
    wire.push([x, 0.15 + Math.cos(a) * r, Math.sin(a) * r]);
  }
  wire.push([0.05, 0.06, 0.13], [0.09, 0.012, 0.17], [-0.02, 0.01, 0.2], [-0.13, 0.012, 0.17], [-0.2, 0.01, 0.21]);
  k.add(rod(wire, 0.0055, 330, 5), "#1f4a33", S.satin);
  const warm = ["#ffcf7a", "#ff5a4d", "#66d08a", "#6bb8ff", "#ffcf7a"];
  for (let i = 60; i < wire.length; i += 4) {
    const [x, y, z] = wire[i];
    const [dy, dz] = i > 150 ? [1, 0.2] : [(y - 0.15) / 0.11, z / 0.11];
    k.ball(0.0125, x, y + dy * 0.018, z + dz * 0.018, warm[(i / 4) % 5 | 0], lit(2.6), [1, 1, 1], 7);
  }
  return made(k);
}
function ribbons() {
  const k = new Kit();
  [[-0.14, HUE.red, 0.02], [0.14, HUE.green, 0.02], [0, HUE.gold, -0.06]].forEach(([x, c, z], n) => {
    const [X, Z] = [x as number, z as number];
    const col = c as string;
    for (const y of [0.012, 0.108]) k.tube(0.105, 0.105, 0.014, X, y, Z, HUE.pale, S.varnish, 26);
    k.tube(0.086, 0.086, 0.084, X, 0.06, Z, col, n === 1 ? S.cloth : S.satin, 26).tube(0.028, 0.028, 0.125, X, 0.061, Z, HUE.dark, S.matt, 12);
    // the loose end, curling away over the counter
    const g = new THREE.PlaneGeometry(0.2, 0.07, seg(24), 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const f = p.getX(i) / 0.2 + 0.5;
      const a = f * 5.4;
      p.setXYZ(i, X + 0.084 * Math.cos(0.6) + f * 0.05 - Math.sin(a) * 0.016, 0.06 + p.getY(i) * (1 - f * 0.12) - f * 0.014, Z + 0.086 * Math.sin(0.6) + f * 0.12 + Math.cos(a) * 0.02);
    }
    const back = g.clone();
    back.index!.array.reverse();
    back.computeVertexNormals();
    g.computeVertexNormals();
    k.add(g, col, S.satin).add(back, col, S.satin);
  });
  bow(k, 0, 0.125, -0.06, 0.14, HUE.gold, 0, S.foil);
  return made(k);
}
function treeStar() {
  const k = new Kit();
  k.add(lathe([[0, 0], [0.075, 0], [0.08, 0.012], [0.045, 0.03], [0.03, 0.1], [0.036, 0.13], [0, 0.135]], 22), HUE.brass, S.brass);
  k.add(facetStar(0.2, 0.055), HUE.gold, S.brass, [0, 0.31, 0]).add(facetStar(0.12, 0.075, 0.5), "#f3d9a0", [0.18, 1, 0], [0, 0.31, 0], [0, 0, Math.PI / 5]);
  k.ball(0.026, 0, 0.31, 0.062, "#fff0c8", lit(1.8), [1, 1, 0.8], 12).ball(0.026, 0, 0.31, -0.062, "#fff0c8", lit(1.8), [1, 1, 0.8], 12);
  starShape(0.2).forEach(([x, y], i) => i % 2 === 0 && k.ball(0.011, x * 1.02, 0.31 + y * 1.02, 0, HUE.gold, S.brass, [1, 1, 1], 8));
  return made(k);
}
/** Fir needles: short blades standing out all round a path. */
export function fir(k: Kit, path: (f: number) => V3, n: number, size: number, r = 0.02) {
  const greens = [HUE.pine, HUE.green, "#2a6e47", "#134030"];
  for (let i = 0; i < n; i++) {
    const [x, y, z] = path(i / n);
    const [a, b] = [i * 2.399, i * 1.7];
    k.add(new THREE.ConeGeometry(size * 0.13, size, 3).translate(0, size * 0.5, 0), greens[i % 4], S.leaf, [x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, z + Math.sin(b) * r * 0.4], [Math.sin(b) * 1.5, 0, a]);
  }
}
function wreath() {
  const k = new Kit();
  // on a little easel
  for (const s of [-1, 1]) k.box(0.018, 0.4, 0.018, s * 0.12, 0.195, -0.045, HUE.wood, S.wood, 0, [-0.12, 0, s * 0.18]);
  k.box(0.3, 0.018, 0.05, 0, 0.055, -0.01, HUE.wood, S.wood);
  const c = 0.235;
  k.add(new THREE.TorusGeometry(0.135, 0.026, 8, seg(30)), "#23402c", S.leaf, [0, c, 0]);
  fir(k, (f) => [Math.cos(f * TAU) * 0.135, c + Math.sin(f * TAU) * 0.135, 0.004], some(250), 0.062, 0.05);
  ring(7, (a, i) => {
    const [x, y] = [Math.cos(a + 0.3) * 0.137, c + Math.sin(a + 0.3) * 0.137];
    for (let j = 0; j < 3; j++) k.ball(0.0125, x + Math.cos(j * 2.1) * 0.014, y + Math.sin(j * 2.1) * 0.014, 0.042, "#c4202f", S.gloss, [1, 1, 1], 8);
    if (i % 2) k.ball(0.021, x + 0.03, y - 0.02, 0.036, HUE.gold, S.foil, [1, 1, 1], 12);
  });
  bow(k, 0, c - 0.155, 0.05, 0.16, HUE.red);
  return made(k);
}
function garland() {
  const k = new Kit();
  // looped over a brass rail
  for (const s of [-1, 1]) k.tube(0.009, 0.009, 0.3, s * 0.22, 0.15, 0, HUE.brass, S.brass, 10).tube(0.045, 0.05, 0.014, s * 0.22, 0.007, 0, HUE.brass, S.brass, 16).ball(0.017, s * 0.22, 0.31, 0, HUE.brass, S.brass, [1, 1, 1], 10);
  k.tube(0.008, 0.008, 0.44, 0, 0.29, 0, HUE.brass, S.brass, 10, [0, 0, Math.PI / 2]);
  const path = (f: number): V3 => {
    const x = -0.22 + f * 0.44;
    return [x, 0.285 - 0.17 * Math.sin(((f * 2) % 1) * Math.PI) ** 0.9, 0.022];
  };
  fir(k, path, some(300), 0.06, 0.05);
  for (let i = 0; i < 14; i++) {
    const [x, y, z] = path((i + 0.5) / 14);
    if (i % 3 === 0) k.ball(0.022, x, y - 0.012, z + 0.036, HUE.red, [0.14, 0.72, 0], [1, 1, 1], 12);
    else if (i % 3 === 1) k.ball(0.011, x, y, z + 0.044, "#ffcf7a", lit(2.4), [1, 1, 1], 7);
    else cone(k, x, y - 0.02, z + 0.034, 0.03);
  }
  for (const x of [-0.22, 0, 0.22]) bow(k, x, 0.28, 0.05, 0.085, HUE.gold, 0, S.foil);
  return made(k);
}
export function cone(k: Kit, x: number, y: number, z: number, h: number, c = "#6b4426") {
  k.ball(h * 0.42, x, y + h * 0.5, z, "#4a2d18", S.wood, [1, 1.3, 1], 8);
  for (let row = 0; row < 5; row++) {
    const q = h * (0.5 - Math.abs(row - 1.3) * 0.1);
    ring(7, (a, i) => k.add(new THREE.ConeGeometry(h * 0.14, h * 0.24, 4), i % 2 ? c : "#7d5230", S.wood, [x + Math.cos(a + row * 0.45) * q, y + h * (0.12 + row * 0.2), z + Math.sin(a + row * 0.45) * q], [Math.sin(a + row * 0.45) * 1.1, 0, -Math.cos(a + row * 0.45) * 1.1]));
  }
}
function candles() {
  const k = new Kit();
  k.add(lathe([[0, 0], [0.2, 0], [0.215, 0.016], [0.2, 0.022], [0, 0.016]], 30), HUE.brass, S.brass);
  fir(k, (f) => [Math.cos(f * TAU) * 0.15, 0.03, Math.sin(f * TAU) * 0.15], some(150), 0.055, 0.04);
  [[-0.07, 0.03, 0.2, 0.046], [0.075, 0.035, 0.14, 0.046], [0.005, -0.065, 0.27, 0.05]].forEach(([x, z, h, r], n) => {
    k.add(lathe([[0, 0.016], [r, 0.016], [r, h], [r * 0.8, h + 0.006], [r * 0.45, h - 0.008], [0, h - 0.01]], 20), n === 1 ? HUE.red : HUE.cream, S.satin, [x, 0, z]);
    k.add(lathe([[0, h - 0.004], [r * 0.7, h - 0.001]], 16), "#ffd9a0", lit(0.9), [x, 0.003, z]);
    ring(5, (a, i) => k.ball(0.008, x + Math.cos(a + n) * r, h - 0.02 - (i % 3) * 0.018, z + Math.sin(a + n) * r, n === 1 ? HUE.red : HUE.cream, S.satin, [1, 2.4, 1], 7));
    k.tube(0.0025, 0.0025, 0.022, x, h + 0.004, z, HUE.dark, S.matt, 5).ball(0.0115, x, h + 0.034, z, "#ffb04a", lit(4.2), [1, 2.1, 1], 10);
  });
  for (let i = 0; i < 6; i++) k.ball(0.012, Math.cos(i * 1.05) * 0.15, 0.05, Math.sin(i * 1.05) * 0.15, "#c4202f", S.gloss, [1, 1, 1], 8);
  return made(k);
}
/** A turned wooden soldier; the nutcracker has a jaw and a beard. */
function nutcracker() {
  const k = new Kit();
  const [red, blue] = ["#b32030", "#22407a"];
  k.box(0.17, 0.03, 0.13, 0, 0.015, 0, HUE.green, S.varnish, 0.008).box(0.174, 0.006, 0.134, 0, 0.026, 0, HUE.gold, S.foil);
  for (const s of [-1, 1]) {
    k.box(0.05, 0.022, 0.08, s * 0.036, 0.041, 0.01, HUE.dark, S.gloss, 0.008).tube(0.026, 0.024, 0.075, s * 0.036, 0.082, 0, HUE.dark, S.gloss, 14).tube(0.027, 0.027, 0.008, s * 0.036, 0.119, 0, HUE.gold, S.foil, 14).tube(0.024, 0.023, 0.07, s * 0.036, 0.156, 0, HUE.cream, S.satin, 14);
    k.ball(0.029, s * 0.088, 0.313, 0, HUE.gold, S.foil, [1.15, 0.6, 1], 12).tube(0.021, 0.019, 0.125, s * 0.095, 0.25, 0.003, red, S.satin, 12, [0, 0, s * 0.08]).tube(0.021, 0.021, 0.018, s * 0.101, 0.193, 0.004, HUE.gold, S.foil, 12).ball(0.017, s * 0.102, 0.176, 0.005, "#f0c8a4", S.satin, [1, 1, 1], 10);
    k.ball(0.009, s * 0.021, 0.398, 0.047, HUE.icing, S.gloss, [1, 1, 0.6], 9).ball(0.0055, s * 0.021, 0.398, 0.0525, "#1b1b22", S.gloss, [1, 1, 0.5], 7).box(0.022, 0.006, 0.006, s * 0.021, 0.413, 0.048, HUE.dark, S.matt, 0, [0, 0, s * -0.2]);
    k.add(rod([[s * 0.004, 0.376, 0.052], [s * 0.022, 0.372, 0.054], [s * 0.036, 0.382, 0.046]], 0.0045, 8, 5), HUE.dark, S.gloss);
  }
  k.add(lathe([[0, 0.185], [0.066, 0.185], [0.07, 0.2], [0.064, 0.24], [0.074, 0.3], [0.066, 0.325], [0, 0.332]], 22), red, S.satin).add(lathe([[0.067, 0.212], [0.0705, 0.214], [0.0695, 0.232], [0.066, 0.234]], 22), HUE.dark, S.gloss).box(0.03, 0.026, 0.008, 0, 0.223, 0.07, HUE.gold, S.brass, 0.003);
  for (let i = 0; i < 3; i++) {
    k.ball(0.0065, 0, 0.25 + i * 0.025, 0.069 + i * 0.002, HUE.gold, S.brass, [1, 1, 0.7], 8);
    k.box(0.07 - i * 0.008, 0.005, 0.005, 0, 0.25 + i * 0.025, 0.066 + i * 0.002, HUE.gold, S.foil);
  }
  k.tube(0.05, 0.05, 0.092, 0, 0.38, 0, "#f0c8a4", S.satin, 22).ball(0.0095, 0, 0.387, 0.053, "#e8a88a", S.satin, [1, 1, 1], 8);
  k.box(0.04, 0.018, 0.012, 0, 0.36, 0.047, HUE.icing, S.gloss, 0.003).box(0.044, 0.022, 0.014, 0, 0.342, 0.046, "#e3b48c", S.satin, 0.004);
  for (let i = -2; i <= 2; i++) k.ball(0.016, i * 0.014, 0.326 - (2 - Math.abs(i)) * 0.006, 0.046, HUE.snow, S.cloth, [0.8, 1.6, 0.8], 8);
  ring(9, (a) => a > 1.4 * 0 && Math.sin(a) < 0.35 && k.ball(0.017, Math.cos(a) * 0.05, 0.372, Math.sin(a) * 0.05, HUE.snow, S.cloth, [1, 1.9, 1], 8));
  k.tube(0.058, 0.052, 0.085, 0, 0.466, 0, blue, S.satin, 22).tube(0.0535, 0.0525, 0.014, 0, 0.431, 0, HUE.gold, S.foil, 22).tube(0.0595, 0.0595, 0.01, 0, 0.504, 0, HUE.gold, S.foil, 22).box(0.075, 0.005, 0.035, 0, 0.424, 0.058, HUE.dark, S.gloss, 0, [0.25, 0, 0]);
  k.add(facetStar(0.02, 0.007), HUE.gold, S.brass, [0, 0.468, 0.057]).ball(0.017, 0, 0.53, 0, HUE.red, S.cloth, [0.8, 1.8, 0.8], 9);
  return made(k);
}
function miniHouses() {
  const k = new Kit();
  k.box(0.54, 0.02, 0.24, 0, 0.01, 0, HUE.snow, S.sugar, 0.01);
  [[-0.17, "#7d2f2a", 0.21], [0, "#d8c7a4", 0.26], [0.17, "#2f4a6a", 0.19]].forEach(([x, c, h], n) => {
    const [X, H] = [x as number, h as number];
    k.box(0.155, H, 0.13, X, 0.02 + H / 2, -0.03, c as string, S.matt, 0.004);
    k.add(solid([[-0.088, 0], [0.088, 0], [0, 0.085]], 0.15, 0.003), "#3b3a44", S.matt, [X, 0.02 + H, -0.03]);
    for (const s of [-1, 1]) k.box(0.13, 0.014, 0.156, X + s * 0.048, 0.071 + H, -0.03, HUE.snow, S.sugar, 0.006, [0, 0, s * -0.768]);
    k.box(0.026, 0.06, 0.03, X + 0.045, 0.085 + H, -0.055, "#6d4034", S.matt).box(0.03, 0.012, 0.034, X + 0.045, 0.12 + H, -0.055, HUE.snow, S.sugar, 0.005);
    k.box(0.036, 0.07, 0.008, X - 0.035, 0.056, 0.037, [HUE.green, HUE.red, HUE.gold][n], S.gloss, 0.003).ball(0.003, X - 0.024, 0.055, 0.043, HUE.gold, S.brass, [1, 1, 1], 5).box(0.046, 0.01, 0.022, X - 0.035, 0.1, 0.042, HUE.icing, S.matt);
    k.box(0.05, 0.042, 0.006, X + 0.033, 0.062, 0.036, "#ffcf7a", lit(1.7));
    for (let f = 0; f < 2; f++) for (const s of [-1, 1]) {
      const y = 0.135 + f * 0.06;
      if (y > H - 0.0) continue;
      k.box(0.034, 0.04, 0.006, X + s * 0.036, y, 0.036, "#ffc27a", lit(1.5)).box(0.004, 0.04, 0.008, X + s * 0.036, y, 0.037, HUE.icing, S.matt).box(0.046, 0.007, 0.014, X + s * 0.036, y - 0.024, 0.038, HUE.icing, S.sugar);
    }
  });
  k.add(new THREE.ConeGeometry(0.03, 0.075, seg(9)), HUE.green, S.leaf, [-0.088, 0.06, 0.075]).add(new THREE.ConeGeometry(0.022, 0.055, seg(9)), "#2a6e47", S.leaf, [-0.088, 0.095, 0.075]);
  k.tube(0.0035, 0.0045, 0.09, 0.085, 0.065, 0.08, HUE.dark, S.iron, 7).ball(0.012, 0.085, 0.118, 0.08, "#ffd28a", lit(3), [1, 1.2, 1], 8);
  return made(k);
}
function snowGlobe() {
  const [k, g] = [new Kit(), new Kit()];
  k.add(lathe([[0, 0], [0.16, 0], [0.165, 0.014], [0.148, 0.03], [0.142, 0.07], [0.12, 0.092], [0, 0.094]], 32), "#5a2f1c", S.varnish);
  for (const [r, y] of [[0.158, 0.02], [0.128, 0.085]]) k.add(flat(new THREE.TorusGeometry(r, 0.006, 6, seg(32))), HUE.gold, S.brass, [0, y, 0]);
  beads(k, 12, 0.146, 0.05, 0.009, HUE.gold, S.brass);
  k.ball(0.125, 0, 0.115, 0, HUE.snow, S.sugar, [1, 0.35, 1], 20);
  k.box(0.07, 0.055, 0.055, -0.022, 0.182, -0.01, "#8a2d2a", S.matt).add(solid([[-0.044, 0], [0.044, 0], [0, 0.04]], 0.066), HUE.snow, S.sugar, [-0.022, 0.208, -0.01]);
  for (const x of [-0.038, -0.006]) k.box(0.014, 0.018, 0.004, x, 0.186, 0.019, "#ffcf7a", lit(2.2));
  [[0.052, 0.01, 1], [0.078, -0.03, 0.7], [-0.082, 0.02, 0.75]].forEach(([x, z, s]) => { for (let i = 0; i < 3; i++) k.add(new THREE.ConeGeometry((0.03 - i * 0.007) * s, 0.04 * s, seg(9)), i % 2 ? HUE.snow : HUE.green, S.leaf, [x, 0.17 + i * 0.024 * s, z]); });
  k.ball(0.013, 0.02, 0.166, 0.062, HUE.snow, S.sugar, [1, 1, 1], 9).ball(0.0095, 0.02, 0.185, 0.062, HUE.snow, S.sugar, [1, 1, 1], 8);
  for (let i = 0; i < 40; i++) {
    const [a, h] = [i * 2.4, -0.2 + ((i * 0.618) % 1) * 1.0];
    const q = Math.sqrt(1 - Math.min(0.98, h * h)) * 0.12 * ((i * 0.37) % 1) ** 0.5;
    k.ball(0.0032, Math.cos(a) * q, 0.22 + h * 0.115, Math.sin(a) * q, HUE.snow, S.matt, [1, 1, 1], 5);
  }
  g.ball(0.145, 0, 0.22, 0, "#dcecff", S.glass, [1, 1, 1], 34);
  return made(k, g);
}
function figurines() {
  const k = new Kit();
  // an angel
  k.add(lathe([[0, 0], [0.085, 0], [0.09, 0.012], [0.055, 0.1], [0.035, 0.165], [0.04, 0.19], [0, 0.2]], 24), HUE.icing, S.gloss, [-0.12, 0, 0]);
  for (let i = 0; i < 3; i++) k.add(flat(new THREE.TorusGeometry(0.083 - i * 0.012, 0.0035, 5, seg(26))), HUE.gold, S.foil, [-0.12, 0.02 + i * 0.026, 0]);
  k.ball(0.036, -0.12, 0.228, 0, "#f3cdb4", S.gloss, [1, 1.05, 1], 16).ball(0.039, -0.12, 0.237, -0.008, "#c98f3d", S.satin, [1, 0.95, 1], 14).add(flat(new THREE.TorusGeometry(0.032, 0.004, 6, seg(22))), HUE.gold, S.brass, [-0.12, 0.292, 0], [0.2, 0, 0]);
  for (const s of [-1, 1]) {
    k.add(solid([[0, 0], [0.05, 0.075], [0.095, 0.085], [0.09, 0.045], [0.075, 0.03], [0.07, 0.0], [0.05, -0.012], [0.04, -0.035], [0, -0.03]].map(([a, b]) => [a * s, b]), 0.012, 0.003), "#f3e2b8", S.foil, [-0.12, 0.15, -0.035]);
    k.add(rod([[-0.12 + s * 0.036, 0.172, 0], [-0.12 + s * 0.046, 0.14, 0.025], [-0.12 + s * 0.008, 0.143, 0.05]], 0.0095, 8, 7), HUE.icing, S.gloss).ball(0.0035, -0.12 + s * 0.013, 0.232, 0.035, HUE.dark, S.gloss, [1, 1, 1], 5);
  }
  // and a reindeer
  k.ball(0.052, 0.12, 0.135, 0, "#8a5a35", S.gloss, [0.85, 0.85, 1.35], 16).tube(0.021, 0.028, 0.09, 0.12, 0.185, 0.06, "#8a5a35", S.gloss, 12, [0.45, 0, 0]).ball(0.032, 0.12, 0.235, 0.09, "#8a5a35", S.gloss, [0.85, 0.85, 1.25], 14).ball(0.0095, 0.12, 0.232, 0.131, "#c4202f", S.gloss, [1, 1, 1], 9).ball(0.02, 0.12, 0.16, -0.07, HUE.icing, S.gloss, [0.8, 1, 0.8], 9);
  k.add(flat(new THREE.TorusGeometry(0.027, 0.007, 6, seg(16))), HUE.red, S.satin, [0.12, 0.18, 0.056], [0.45, 0, 0]).ball(0.0085, 0.12, 0.165, 0.085, HUE.gold, S.brass, [1, 1, 1], 8);
  for (const s of [-1, 1]) {
    for (const z of [-0.042, 0.042]) k.tube(0.0115, 0.009, 0.105, 0.12 + s * 0.026, 0.055, z, "#7a4c2c", S.gloss, 9).tube(0.0105, 0.0115, 0.016, 0.12 + s * 0.026, 0.008, z, HUE.dark, S.gloss, 9);
    k.add(rod([[0.12 + s * 0.014, 0.255, 0.08], [0.12 + s * 0.042, 0.29, 0.07], [0.12 + s * 0.046, 0.335, 0.078]], 0.005, 9, 6), HUE.gold, S.brass).add(rod([[0.12 + s * 0.04, 0.287, 0.071], [0.12 + s * 0.068, 0.31, 0.085]], 0.004, 4, 5), HUE.gold, S.brass);
    k.ball(0.011, 0.12 + s * 0.033, 0.25, 0.07, "#8a5a35", S.gloss, [1.5, 0.7, 0.6], 8).ball(0.004, 0.12 + s * 0.02, 0.245, 0.116, HUE.dark, S.gloss, [1, 1, 1], 6);
  }
  return made(k);
}

/* ───────────── toys ───────────── */

function teddy() {
  const k = new Kit();
  const fur = ["#a8703a", S.cloth] as const;
  k.ball(0.105, 0, 0.125, 0, ...fur, [1, 1.08, 0.92], 20).ball(0.07, 0, 0.12, 0.048, "#d6a86a", S.cloth, [1, 1.1, 0.72], 16).ball(0.088, 0, 0.285, 0.012, ...fur, [1.05, 0.95, 0.95], 20).ball(0.04, 0, 0.268, 0.085, "#d6a86a", S.cloth, [1.1, 0.85, 0.85], 14).ball(0.0135, 0, 0.284, 0.118, HUE.dark, S.gloss, [1.3, 0.9, 0.7], 9);
  k.add(rod([[-0.018, 0.256, 0.112], [0, 0.262, 0.119], [0.018, 0.256, 0.112]], 0.0028, 8, 5), HUE.dark, S.matt);
  for (const s of [-1, 1]) {
    k.ball(0.034, s * 0.073, 0.355, 0.004, ...fur, [1, 1, 0.6], 14).ball(0.02, s * 0.073, 0.354, 0.018, "#d6a86a", S.cloth, [1, 1, 0.5], 10).ball(0.0095, s * 0.033, 0.302, 0.091, HUE.dark, S.gloss, [1, 1, 0.8], 9);
    k.ball(0.04, s * 0.115, 0.17, 0.03, ...fur, [0.85, 1.6, 0.85], 14).ball(0.046, s * 0.075, 0.046, 0.085, ...fur, [0.95, 0.95, 1.6], 14).ball(0.028, s * 0.075, 0.048, 0.153, "#d6a86a", S.cloth, [1, 1, 0.35], 11);
  }
  bow(k, 0, 0.195, 0.092, 0.12, HUE.red);
  return made(k);
}
function toyTrain() {
  const k = new Kit();
  k.box(0.56, 0.012, 0.018, 0, 0.006, 0.055, HUE.pale, S.wood).box(0.56, 0.012, 0.018, 0, 0.006, -0.055, HUE.pale, S.wood);
  for (let i = 0; i < 9; i++) k.box(0.022, 0.008, 0.17, -0.25 + i * 0.0625, 0.004, 0, HUE.wood, S.wood);
  const wheel = (x: number, r: number, c: string) => { for (const s of [-1, 1]) k.tube(r, r, 0.016, x, 0.012 + r, s * 0.062, c, S.varnish, 18, [Math.PI / 2, 0, 0]).tube(r * 0.3, r * 0.3, 0.02, x, 0.012 + r, s * 0.063, HUE.gold, S.brass, 10, [Math.PI / 2, 0, 0]); };
  k.box(0.23, 0.024, 0.095, 0.13, 0.062, 0, HUE.dark, S.varnish, 0.006).tube(0.043, 0.043, 0.135, 0.162, 0.118, 0, HUE.red, S.varnish, 22, [0, 0, Math.PI / 2]).tube(0.046, 0.046, 0.012, 0.23, 0.118, 0, HUE.gold, S.brass, 22, [0, 0, Math.PI / 2]).tube(0.045, 0.045, 0.008, 0.125, 0.118, 0, HUE.gold, S.brass, 22, [0, 0, Math.PI / 2]);
  k.box(0.08, 0.11, 0.098, 0.062, 0.128, 0, HUE.green, S.varnish, 0.006).box(0.1, 0.014, 0.116, 0.062, 0.19, 0, HUE.red, S.varnish, 0.006).box(0.04, 0.036, 0.102, 0.062, 0.148, 0, "#ffd58a", lit(0.8));
  k.add(lathe([[0, 0.155], [0.015, 0.155], [0.013, 0.195], [0.024, 0.212], [0.018, 0.214], [0, 0.206]], 14), HUE.dark, S.varnish, [0.2, 0, 0]).ball(0.016, 0.155, 0.163, 0, HUE.gold, S.brass, [1, 0.9, 1], 12);
  wheel(0.2, 0.028, HUE.green); wheel(0.135, 0.028, HUE.green); wheel(0.06, 0.034, HUE.green);
  [[-0.075, HUE.blue], [-0.215, HUE.gold]].forEach(([x, c], n) => {
    const X = x as number;
    k.box(0.12, 0.014, 0.1, X, 0.055, 0, HUE.pale, S.wood, 0.004).box(0.022, 0.008, 0.02, X + 0.07, 0.055, 0, HUE.dark, S.iron);
    for (const s of [-1, 1]) k.box(0.12, 0.05, 0.01, X, 0.084, s * 0.046, c as string, S.varnish, 0.003).box(0.01, 0.05, 0.09, X + s * 0.055, 0.084, 0, c as string, S.varnish, 0.003);
    wheel(X - 0.038, 0.022, HUE.red); wheel(X + 0.038, 0.022, HUE.red);
    if (n === 0) for (let i = 0; i < 5; i++) k.box(0.036, 0.04, 0.036, X - 0.036 + (i % 3) * 0.036, 0.1 + (i > 2 ? 0.034 : 0), i % 2 ? 0.018 : -0.018, JOLLY[i], S.gloss, 0.004, [0, i, 0]);
    else for (let i = 0; i < 9; i++) k.ball(0.019, X - 0.036 + (i % 3) * 0.036, 0.096 + (i > 5 ? 0.02 : 0), -0.026 + Math.floor(i / 3) * 0.026, i % 2 ? HUE.dark : "#4a3a30", S.crumb, [1, 0.9, 1], 7);
  });
  return made(k);
}
function drum() {
  const k = new Kit();
  k.tube(0.16, 0.16, 0.17, 0, 0.105, 0, HUE.red, S.gloss, 34).tube(0.156, 0.156, 0.012, 0, 0.2, 0, HUE.cream, S.matt, 34);
  for (const y of [0.026, 0.186]) k.tube(0.169, 0.169, 0.028, 0, y, 0, HUE.gold, S.brass, 34);
  const n = 10;
  ring(n, (a) => {
    const p = (b: number, y: number): V3 => [Math.cos(b) * 0.1665, y, Math.sin(b) * 0.1665];
    const step = TAU / n;
    for (const s of [0, 1]) k.add(rod([p(a + s * step * 0.5, s ? 0.04 : 0.172), p(a + step * (s ? 0.75 : 0.25), 0.106), p(a + step * (s ? 1 : 0.5), s ? 0.172 : 0.04)], 0.0042, 5, 5), HUE.icing, S.cloth);
    k.add(facetStar(0.022, 0.006), HUE.icing, S.gloss, p(a + step * 0.5, 0.135), [0, -a - step * 0.5 + Math.PI / 2, 0]);
  });
  for (const s of [-1, 1]) at(k, s * 0.03, 0.222, 0, s * 0.5, () => k.tube(0.0065, 0.0085, 0.27, 0, 0, 0, HUE.pale, S.varnish, 9, [Math.PI / 2, 0, 0]).ball(0.015, 0, 0, 0.138, HUE.wood, S.varnish, [1, 1, 1.3], 10));
  return made(k);
}
function rockingHorse() {
  const k = new Kit();
  const coat = ["#e9dcc6", S.varnish] as const;
  for (const s of [-1, 1]) {
    k.add(rod([[-0.24, 0.085, s * 0.075], [-0.13, 0.022, s * 0.075], [0, 0.009, s * 0.075], [0.13, 0.022, s * 0.075], [0.24, 0.085, s * 0.075]], 0.0105, 22, 8), HUE.red, S.varnish);
    for (const x of [-0.105, 0.105]) k.tube(0.022, 0.013, 0.15, x, 0.115, s * 0.058, ...coat, 11, [s * -0.18, 0, (x < 0 ? -1 : 1) * -0.24 * -1]).tube(0.014, 0.016, 0.022, x * 1.17, 0.037, s * 0.071, HUE.dark, S.varnish, 10);
    k.ball(0.0065, 0.192, 0.368, s * 0.026, HUE.dark, S.gloss, [1, 1, 1], 7).add(new THREE.ConeGeometry(0.0125, 0.042, seg(8)), ...coat, [0.158, 0.408, s * 0.02], [s * 0.25, 0, 0]);
    k.tube(0.0055, 0.0055, 0.06, 0.168, 0.33, s * 0.052, HUE.wood, S.varnish, 8, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) k.ball(0.012, -0.06 + ((i * 0.41) % 1) * 0.13, 0.19 + ((i * 0.67) % 1) * 0.045, s * 0.06, "#b7a689", S.varnish, [1.1, 0.9, 0.25], 7);
  }
  for (const x of [-0.13, 0.13]) k.box(0.026, 0.012, 0.17, x, 0.032, 0, HUE.gold, S.varnish, 0.004);
  k.ball(0.066, 0, 0.21, 0, ...coat, [2.1, 1, 0.98], 20).tube(0.034, 0.055, 0.16, 0.125, 0.29, 0, ...coat, 16, [0, 0, -0.42]).ball(0.036, 0.178, 0.372, 0, ...coat, [1.15, 1, 0.82], 14).ball(0.026, 0.222, 0.35, 0, ...coat, [1.4, 0.95, 0.85], 12);
  for (let i = 0; i < 8; i++) k.ball(0.021, 0.143 - i * 0.0135, 0.402 - i * 0.021, 0, "#7a4a28", S.cloth, [0.9, 1.3, 0.75], 9);
  k.add(rod([[-0.135, 0.235, 0], [-0.185, 0.245, 0], [-0.21, 0.18, 0], [-0.2, 0.12, 0]], 0.0165, 12, 8), "#7a4a28", S.cloth);
  k.ball(0.056, -0.005, 0.258, 0, HUE.blue, S.satin, [1.1, 0.42, 1.12], 14).box(0.028, 0.018, 0.1, -0.055, 0.284, 0, HUE.blue, S.satin, 0.007).add(new THREE.TorusGeometry(0.0675, 0.006, 6, seg(24)).rotateY(Math.PI / 2), HUE.red, S.satin, [0.01, 0.21, 0]);
  for (const x of [0.2, 0.232]) k.add(new THREE.TorusGeometry(0.0265, 0.0045, 6, seg(18)).rotateY(Math.PI / 2 + 0.2), HUE.red, S.satin, [x, 0.356, 0]);
  return made(k);
}
function jackInBox() {
  const k = new Kit();
  k.box(0.22, 0.2, 0.22, 0, 0.1, 0, HUE.blue, S.gloss, 0.008);
  ring(4, (a, i) => at(k, 0, 0.1, 0, a, () => {
    k.add(i % 2 ? facetStar(0.062, 0.01) : solid(starShape(0.058, 0.7, 8), 0.012, 0.003), i % 2 ? HUE.gold : HUE.red, i % 2 ? S.foil : S.gloss, [0, 0, 0.111]);
    for (const s of [-1, 1]) k.box(0.225, 0.014, 0.006, 0, s * 0.092, 0.111, HUE.gold, S.foil).box(0.014, 0.198, 0.006, s * 0.104, 0, 0.111, HUE.gold, S.foil);
  }));
  k.box(0.22, 0.014, 0.22, 0, 0.3, -0.13, HUE.blue, S.gloss, 0.005, [-1.25, 0, 0]);
  k.add(rod([[0.11, 0.09, 0], [0.145, 0.09, 0], [0.145, 0.135, 0], [0.17, 0.135, 0]], 0.0055, 12, 6), HUE.brass, S.brass).ball(0.0125, 0.18, 0.135, 0, HUE.red, S.gloss, [1.3, 1, 1], 9);
  const spring = Array.from({ length: 60 }, (_, i): V3 => [Math.cos(i * 0.55) * 0.047 + i * 0.0002, 0.195 + i * 0.0021, Math.sin(i * 0.55) * 0.047]);
  k.add(rod(spring, 0.0052, 150, 6), HUE.steel, S.brass);
  const x = 0.012;
  ring(10, (a, i) => k.ball(0.022, x + Math.cos(a) * 0.05, 0.328, Math.sin(a) * 0.05, i % 2 ? HUE.gold : HUE.red, S.cloth, [1, 0.7, 1], 9));
  k.ball(0.056, x, 0.385, 0, "#f3cdb4", S.satin, [1, 1.05, 1], 18).ball(0.0125, x, 0.383, 0.057, "#c4202f", S.gloss, [1, 1, 1], 10).add(rod([[x - 0.026, 0.363, 0.047], [x, 0.352, 0.054], [x + 0.026, 0.363, 0.047]], 0.0045, 9, 6), "#c4202f", S.satin);
  for (const s of [-1, 1]) {
    k.ball(0.0075, x + s * 0.021, 0.4, 0.05, HUE.dark, S.gloss, [1, 1.3, 0.6], 8).ball(0.011, x + s * 0.034, 0.374, 0.043, "#ef9d92", S.satin, [1, 1, 0.5], 8);
    k.add(rod([[x + s * 0.012, 0.43, 0], [x + s * 0.052, 0.478, 0], [x + s * 0.092, 0.448, 0.005]], 0.022, 12, 9), s > 0 ? HUE.green : HUE.red, S.cloth).ball(0.0135, x + s * 0.099, 0.428, 0.006, HUE.gold, S.brass, [1, 1, 1], 9);
  }
  return made(k);
}
/** Letters as little bars on a 3 by 5 grid. */
const GLYPH: Record<string, string> = { N: "101111111101101", O: "111101101101111", E: "111100110100111", L: "100100100100111", X: "101101010101101", A: "010101111101101", S: "111100111001111" };
function letter(k: Kit, ch: string, x: number, y: number, z: number, cell: number, c: string) {
  [...GLYPH[ch]].forEach((on, i) => on === "1" && k.box(cell * 1.04, cell * 1.04, 0.006, x + ((i % 3) - 1) * cell, y + (2 - Math.floor(i / 3)) * cell, z, c, S.gloss));
}
function blocks() {
  const k = new Kit();
  const one = (ch: string, x: number, y: number, z: number, turn: number, c: string) => at(k, x, y + 0.055, z, turn, () => {
    k.box(0.106, 0.106, 0.106, 0, 0, 0, HUE.pale, S.wood, 0.008);
    ring(4, (a) => at(k, 0, 0, 0, a, () => {
      for (const s of [-1, 1]) k.box(0.1, 0.008, 0.005, 0, s * 0.045, 0.053, c, S.varnish).box(0.008, 0.1, 0.005, s * 0.045, 0, 0.053, c, S.varnish);
      letter(k, ch, 0, 0, 0.0535, 0.0135, c);
    }));
    k.add(flat(solid(starShape(0.034), 0.006)), c, S.varnish, [0, 0.054, 0]);
  });
  one("N", -0.18, 0, 0.02, 0.12, HUE.red);
  one("O", -0.06, 0, 0.0, -0.08, HUE.green);
  one("E", 0.06, 0, 0.015, 0.05, HUE.blue);
  one("L", 0.18, 0, 0.0, -0.15, HUE.gold);
  one("X", -0.065, 0.109, 0.0, 0.3, HUE.blue);
  one("A", 0.065, 0.109, 0.01, -0.25, HUE.red);
  one("S", 0.0, 0.218, 0.005, 0.1, HUE.green);
  return made(k);
}
function spinningTop() {
  const k = new Kit();
  k.add(lathe([[0, 0], [0.09, 0], [0.095, 0.01], [0.05, 0.022], [0.03, 0.02], [0, 0.016]], 22), HUE.pale, S.varnish);
  const before = k.frame;
  k.frame = before.clone().multiply(new THREE.Matrix4().makeRotationZ(0.1).setPosition(0.0, 0.02, 0));
  const out: [number, number][] = [[0.004, 0], [0.02, 0.03], [0.085, 0.085], [0.15, 0.125], [0.165, 0.15], [0.15, 0.175], [0.09, 0.205], [0.035, 0.225], [0.018, 0.24]];
  const band = [HUE.steel, HUE.red, HUE.gold, HUE.icing, HUE.icing, HUE.blue, HUE.gold, HUE.red];
  for (let i = 0; i < out.length - 1; i++) k.add(lathe([out[i], out[i + 1]], 36), band[i], i === 0 ? S.brass : [0.14, 0.35, 0]);
  ring(12, (a, i) => k.ball(0.0115, Math.cos(a) * 0.16, 0.15, Math.sin(a) * 0.16, JOLLY[i % 6], S.gloss, [1, 1, 1], 8));
  k.tube(0.0085, 0.0085, 0.12, 0, 0.29, 0, HUE.steel, S.brass, 10).ball(0.023, 0, 0.355, 0, HUE.red, S.varnish, [1, 0.8, 1], 14);
  for (let i = 0; i < 6; i++) k.add(flat(new THREE.TorusGeometry(0.0095, 0.0022, 5, seg(12))), HUE.steel, S.brass, [0, 0.25 + i * 0.014, 0], [0.3, 0, 0]);
  k.frame = before;
  return made(k);
}
function sailingBoat() {
  const k = new Kit();
  for (const s of [-1, 1]) k.box(0.02, 0.07, 0.13, s * 0.09, 0.035, 0, HUE.pale, S.wood, 0.005);
  const deck: [number, number][] = [[-0.19, -0.05], [-0.08, -0.068], [0.06, -0.06], [0.16, -0.028], [0.23, 0], [0.16, 0.028], [0.06, 0.06], [-0.08, 0.068], [-0.19, 0.05]];
  const hull = (scale0: number, y0: number, scale1: number, y1: number, c: string, mask = S.varnish as readonly [number, number, number]) => {
    const pos: number[] = [];
    deck.forEach((p, i) => {
      const q = deck[(i + 1) % deck.length];
      const v = ([x, z]: [number, number], f: number, y: number) => [x * (0.25 + 0.75 * f), y, z * f];
      const [a, b, c1, d] = [v(p, scale0, y0), v(q, scale0, y0), v(q, scale1, y1), v(p, scale1, y1)];
      pos.push(...a, ...c1, ...b, ...a, ...d, ...c1);
    });
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    k.add(g, c, mask);
  };
  hull(0.3, 0.035, 0.72, 0.07, HUE.red);
  hull(0.72, 0.07, 0.78, 0.078, HUE.icing);
  hull(0.78, 0.078, 1, 0.125, HUE.navy);
  k.add(flat(solid(deck.map(([x, z]) => [x * 0.97, z * 0.97]), 0.012)), HUE.pale, S.wood, [0, 0.119, 0]);
  k.box(0.09, 0.03, 0.06, -0.075, 0.138, 0, HUE.wood, S.varnish, 0.006).tube(0.0065, 0.0085, 0.36, 0.02, 0.3, 0, HUE.pale, S.varnish, 10).tube(0.005, 0.005, 0.2, -0.075, 0.16, 0, HUE.pale, S.varnish, 8, [0, 0, Math.PI / 2]);
  const sail = (pts: V3[], c: string) => {
    const [a, b, d] = pts.map((p) => new THREE.Vector3(...p));
    const n = 8;
    const pos: number[] = [];
    const v = (i: number, j: number) => {
      const [u, w] = [i / n, j / n];
      const p = a.clone().multiplyScalar(1 - u - w).addScaledVector(b, u).addScaledVector(d, w);
      p.z += 0.13 * Math.max(0, (1 - u - w) * u + u * w + w * (1 - u - w));
      return p.toArray();
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      pos.push(...v(i, j), ...v(i + 1, j), ...v(i, j + 1));
      if (i + j < n - 1) pos.push(...v(i + 1, j), ...v(i + 1, j + 1), ...v(i, j + 1));
    }
    const back: number[] = [];
    for (let i = 0; i < pos.length; i += 9) back.push(...pos.slice(i, i + 3), ...pos.slice(i + 6, i + 9), ...pos.slice(i + 3, i + 6));
    for (const q of [pos, back]) {
      const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(q, 3));
      g.computeVertexNormals();
      k.add(g, c, S.cloth);
    }
  };
  sail([[0.012, 0.175, 0], [0.012, 0.465, 0], [-0.17, 0.175, 0]], HUE.icing);
  sail([[0.03, 0.44, 0], [0.03, 0.165, 0], [0.205, 0.14, 0]], "#c4202f");
  k.box(0.05, 0.022, 0.004, -0.004, 0.488, 0, HUE.gold, S.satin);
  return made(k);
}

/* ───────────── hot chocolate ───────────── */

/** A mug on a saucer; hands back how high the drink stands. */
function mug(k: Kit, c: string, drink: string, x = 0, z = 0) {
  k.add(lathe([[0, 0], [0.075, 0], [0.15, 0.022], [0.15, 0.028], [0.07, 0.012], [0, 0.012]], 28), HUE.icing, S.gloss, [x, 0, z]);
  k.add(lathe([[0, 0.013], [0.07, 0.013], [0.086, 0.03], [0.095, 0.1], [0.097, 0.185], [0.093, 0.19], [0.088, 0.185], [0.086, 0.165], [0, 0.165]], 30), c, S.gloss, [x, 0, z]);
  k.add(new THREE.TorusGeometry(0.047, 0.0125, seg(9), seg(18), Math.PI * 1.12).rotateZ(-Math.PI / 2 - 0.19), c, S.gloss, [x + 0.093, 0.102, z]);
  k.add(lathe([[0, 0.167], [0.0865, 0.1665]], 26), drink, S.gloss, [x, 0, z]);
  return 0.168;
}
function knitBand(k: Kit, c: string) {
  for (let i = 0; i < 3; i++) k.add(flat(new THREE.TorusGeometry(0.094 + i * 0.0006, 0.0105, seg(7), seg(30))), i === 1 ? HUE.icing : c, S.cloth, [0, 0.062 + i * 0.018, 0]);
}
function classicCocoa() {
  const k = new Kit();
  const y = mug(k, HUE.red, "#4a2413");
  ring(8, (a, i) => k.add(solid(starShape(0.014, 0.35, 6), 0.004), HUE.icing, S.gloss, [Math.cos(a) * 0.0975, 0.09 + (i % 2) * 0.045, Math.sin(a) * 0.0975], [0, -a + Math.PI / 2, 0]));
  const heart: [number, number][] = [[0, -0.03], [0.03, 0.002], [0.028, 0.022], [0.013, 0.026], [0, 0.014], [-0.013, 0.026], [-0.028, 0.022], [-0.03, 0.002]];
  k.add(flat(solid(heart.map(([a, b]) => [a * 1.5, b * 1.5]), 0.003)), "#e8c9a0", S.gloss, [0, y + 0.002, 0]);
  k.add(rod([[-0.115, 0.03, 0.075], [-0.06, 0.036, 0.1], [0.02, 0.034, 0.115]], 0.0045, 8, 6), HUE.steel, S.brass).ball(0.019, 0.045, 0.033, 0.112, HUE.steel, S.brass, [1.5, 0.35, 1], 12);
  return made(k);
}
function marshmallowCocoa() {
  const k = new Kit();
  const y = mug(k, HUE.green, "#4a2413");
  knitBand(k, HUE.gold);
  for (let i = 0; i < 19; i++) {
    const layer = i < 10 ? 0 : i < 16 ? 1 : 2;
    const r = [0.062, 0.04, 0.013][layer];
    const a = i * 2.05;
    k.tube(0.0185, 0.0185, 0.026, Math.cos(a) * r, y + 0.013 + layer * 0.026, Math.sin(a) * r, i % 4 === 1 ? "#f4bccb" : HUE.icing, S.sugar, 14, [i * 0.7, 0, i * 1.1]);
  }
  for (let i = 0; i < 14; i++) k.ball(0.004, Math.cos(i * 2.4) * 0.045, y + 0.055 - i * 0.0009, Math.sin(i * 2.4) * 0.045, HUE.choc, S.crumb, [1, 1, 1], 5);
  return made(k);
}
function peppermintCocoa() {
  const k = new Kit();
  const y = mug(k, HUE.icing, "#5a2c18");
  for (let i = 0; i < 6; i++) k.add(lathe([[0.0885 + i * 0.0015, 0.04 + i * 0.023], [0.0905 + i * 0.0014, 0.05 + i * 0.023]], 28), HUE.red, S.gloss, [0, 0, 0]);
  swirl(k, 0, y, 0, 0.062, 0.05, HUE.icing);
  at(k, 0.045, y - 0.05, -0.02, 0, () => cane(k, 0.21, 0.009), 0.15);
  for (let i = 0; i < 16; i++) k.box(0.009, 0.006, 0.007, Math.cos(i * 2.4) * (0.02 + i * 0.0026), y + 0.042 - i * 0.002, Math.sin(i * 2.4) * (0.02 + i * 0.0026), i % 2 ? "#c4202f" : HUE.icing, S.gloss, 0, [i, i, 0]);
  return made(k);
}
function creamCocoa() {
  const k = new Kit();
  const y = mug(k, HUE.navy, "#4a2413");
  k.add(facetStar(0.036, 0.01), HUE.gold, S.foil, [0, 0.1, 0.0965]);
  swirl(k, 0, y, 0, 0.09, 0.11, HUE.icing);
  for (let i = 0; i < 14; i++) {
    const [a, f] = [i * 2.4, i / 14];
    k.add(rod([[-0.012, 0, 0], [0, 0.006, 0.005], [0.012, 0, 0]], 0.0035, 6, 5), HUE.choc, S.satin, [Math.cos(a) * 0.07 * (1 - f * 0.7), y + 0.04 + f * 0.075, Math.sin(a) * 0.07 * (1 - f * 0.7)], [0, a, f]);
  }
  k.ball(0.0195, 0.0, y + 0.142, 0, "#b0121e", S.gloss, [1, 1, 1], 12).add(rod([[0, y + 0.155, 0], [0.008, y + 0.18, 0], [0.024, y + 0.198, 0]], 0.0022, 8, 5), HUE.green, S.leaf);
  return made(k);
}
function mulledApple() {
  const [k, g] = [new Kit(), new Kit()];
  k.add(lathe([[0, 0], [0.08, 0], [0.15, 0.018], [0.15, 0.024], [0, 0.012]], 28), HUE.wood, S.varnish);
  k.add(lathe([[0, 0.022], [0.075, 0.022], [0.082, 0.17], [0, 0.171]], 28), "#b5561c", [0.12, 0, 0.28]);
  g.add(lathe([[0, 0.012], [0.084, 0.012], [0.092, 0.03], [0.094, 0.205], [0.087, 0.205], [0.083, 0.03]], 30), "#fff3e2", S.glass).add(new THREE.TorusGeometry(0.05, 0.011, seg(9), seg(18), Math.PI * 1.1).rotateZ(-Math.PI / 2 - 0.16), "#fff3e2", S.glass, [0.09, 0.11, 0]);
  // orange, star anise, cinnamon
  k.tube(0.05, 0.05, 0.009, -0.02, 0.177, 0.02, "#e8862a", S.satin, 22).tube(0.043, 0.043, 0.0105, -0.02, 0.177, 0.02, "#f7b45a", S.gloss, 20);
  ring(8, (a) => k.box(0.036, 0.0118, 0.003, -0.02 + Math.cos(a) * 0.022, 0.177, 0.02 + Math.sin(a) * 0.022, "#fbe0b0", S.satin, 0, [0, -a, 0]));
  k.add(flat(solid(starShape(0.028, 0.4, 8), 0.007, 0.002)), "#4a2413", S.wood, [0.045, 0.178, 0.03]);
  for (const s of [-1, 1]) k.tube(0.009, 0.009, 0.22, 0.03 + s * 0.013, 0.2, -0.04, "#8a4a22", S.wood, 10, [-0.22, 0, -0.18]);
  for (let i = 0; i < 5; i++) k.ball(0.0085, 0.02 - i * 0.014, 0.176, -0.03 + (i % 2) * 0.012, "#c4202f", S.gloss, [1, 1, 1], 8);
  return made(k, g);
}
function tin(k: Kit, w: number, h: number, d: number, c: string) {
  k.box(w, h, d, 0, h / 2, 0, c, [0.3, 0.55, 0], 0.014).box(w * 1.03, h * 0.16, d * 1.05, 0, h * 1.02, 0, c, [0.3, 0.55, 0], 0.01);
  for (const y of [0.03, h * 0.93]) k.box(w * 1.012, 0.008, d * 1.018, 0, y, 0, HUE.gold, S.foil);
}
function cocoaTin() {
  const k = new Kit();
  tin(k, 0.24, 0.27, 0.16, "#5a2c18");
  k.tube(0.08, 0.08, 0.006, 0, 0.14, 0.081, HUE.cream, S.satin, 30, [Math.PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.08, 0.005, 6, seg(30)), HUE.gold, S.foil, [0, 0.14, 0.084]);
  // a cup on the label
  k.box(0.06, 0.045, 0.006, -0.004, 0.13, 0.086, HUE.red, S.satin, 0.002).add(new THREE.TorusGeometry(0.014, 0.0045, 5, seg(12)), HUE.red, S.satin, [0.032, 0.132, 0.086]);
  for (const s of [-1, 0, 1]) k.add(rod([[s * 0.017 - 0.004, 0.163, 0.086], [s * 0.017 + 0.003, 0.174, 0.086], [s * 0.017 - 0.004, 0.186, 0.086]], 0.0025, 8, 5), HUE.milk, S.satin);
  for (const s of [-1, 1]) k.add(facetStar(0.017, 0.005), HUE.gold, S.foil, [s * 0.092, 0.225, 0.082]).add(facetStar(0.013, 0.005), HUE.gold, S.foil, [s * 0.094, 0.06, 0.082]);
  k.add(rod([[0.14, 0.012, 0.06], [0.19, 0.016, 0.1], [0.23, 0.022, 0.13]], 0.006, 8, 6), HUE.pale, S.wood).ball(0.028, 0.135, 0.016, 0.055, HUE.pale, S.wood, [1.2, 0.5, 1], 11).ball(0.022, 0.135, 0.026, 0.055, HUE.milk, S.crumb, [1.1, 0.6, 1], 9);
  return made(k);
}

/* ───────────── flowers ───────────── */

function pot(k: Kit, r: number, h: number, c: string, x = 0, z = 0) {
  k.add(lathe([[0, 0], [r * 0.72, 0], [r * 0.95, h * 0.78], [r * 1.06, h * 0.78], [r * 1.08, h], [r * 0.95, h], [r * 0.92, h * 0.9], [0, h * 0.9]], 24), c, S.satin, [x, 0, z]).add(lathe([[0, h * 0.905], [r * 0.92, h * 0.9]], 16), "#2b1c14", S.crumb, [x, 0, z]);
}
const PETAL: [number, number][] = [[0, -0.5], [0.12, -0.34], [0.23, -0.1], [0.19, 0.16], [0.08, 0.36], [0, 0.5], [-0.08, 0.36], [-0.19, 0.16], [-0.23, -0.1], [-0.12, -0.34]];
function poinsettia() {
  const k = new Kit();
  pot(k, 0.1, 0.13, HUE.gold);
  bow(k, 0, 0.085, 0.104, 0.1, HUE.red);
  const bloom = (x: number, y: number, z: number, s: number, tilt: number, turn: number) => at(k, x, y, z, turn, () => {
    for (let i = 0; i < 6; i++) leaf(k, 0, 0, 0, 0.135 * s, i * 1.047, i % 2 ? "#c4202f" : "#d32a3a", 0.12, PETAL);
    for (let i = 0; i < 6; i++) leaf(k, 0, 0.012, 0, 0.09 * s, i * 1.047 + 0.5, i % 2 ? "#e03a48" : "#c4202f", 0.42, PETAL);
    for (let i = 0; i < 5; i++) k.ball(0.0085 * s, Math.cos(i * 1.26) * 0.012, 0.024, Math.sin(i * 1.26) * 0.012, i % 2 ? HUE.gold : "#a8b44a", S.satin, [1, 1, 1], 7);
  }, tilt);
  for (let i = 0; i < 9; i++) leaf(k, Math.cos(i * 0.7) * 0.05, 0.15 + (i % 3) * 0.018, Math.sin(i * 0.7) * 0.05, 0.15, i * 0.7, i % 2 ? HUE.green : "#2a6e47", 0.05, PETAL);
  bloom(0, 0.29, 0, 1.1, 0.25, 0);
  bloom(-0.09, 0.235, 0.06, 0.85, 0.55, -0.9);
  bloom(0.1, 0.24, 0.04, 0.85, 0.55, 1);
  bloom(0, 0.235, -0.09, 0.8, 0.5, 3);
  for (const [x, z] of [[0, 0], [-0.05, 0.03], [0.055, 0.02], [0, -0.05]]) k.tube(0.006, 0.007, 0.16, x, 0.185, z, HUE.green, S.leaf, 6);
  return made(k);
}
/** Kraft paper folded round a bunch. */
function wrapBunch(k: Kit, c: string = HUE.kraft) {
  const g = new THREE.CylinderGeometry(0.135, 0.028, 0.24, seg(16), 1, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + 0.03 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 4));
  g.computeVertexNormals();
  const back = g.clone();
  if (back.index) back.index.array.reverse();
  back.computeVertexNormals();
  k.add(g, c, S.matt, [0, 0.12, 0]).add(back.scale(0.985, 1, 0.985), c, S.matt, [0, 0.12, 0]).tube(0.045, 0.04, 0.06, 0, 0.03, 0, c, S.matt, 12);
}
function hollyBunch() {
  const k = new Kit();
  wrapBunch(k);
  bow(k, 0, 0.075, 0.062, 0.12, HUE.red);
  for (let i = 0; i < 15; i++) {
    const [a, r] = [i * 2.4, 0.02 + (i / 15) * 0.1];
    const [x, z, y] = [Math.cos(a) * r, Math.sin(a) * r, 0.36 - r * 0.9];
    k.tube(0.004, 0.005, 0.18, x * 0.6, y - 0.08, z * 0.6, "#4a3524", S.wood, 5, [z * 1.6, 0, -x * 1.6]);
    holly(k, x, y, z, 0.105);
  }
  return made(k);
}
function mistletoe() {
  const k = new Kit();
  // hangs from a small stand
  k.box(0.2, 0.018, 0.13, 0, 0.009, 0, HUE.wood, S.varnish, 0.006).add(rod([[-0.07, 0.015, 0], [-0.075, 0.3, 0], [-0.045, 0.4, 0], [0.01, 0.41, 0], [0.03, 0.39, 0]], 0.0065, 22, 7), HUE.dark, S.iron);
  bow(k, 0.03, 0.352, 0.012, 0.13, HUE.red);
  const stems = 9;
  for (let i = 0; i < stems; i++) {
    const a = i * 2.4;
    const [x, z] = [Math.cos(a) * 0.1, Math.sin(a) * 0.08];
    const end: V3 = [0.03 + x, 0.2 - (i % 3) * 0.03, z];
    k.add(rod([[0.03, 0.35, 0], [0.03 + x * 0.6, 0.29, z * 0.6], end], 0.0036, 8, 5), "#8a9a4a", S.leaf);
    for (let j = 0; j < 3; j++) {
      const f = 0.45 + j * 0.27;
      const [px, py, pz] = [0.03 + x * f, 0.35 + (end[1] - 0.35) * f, z * f];
      for (const s of [-1, 1]) k.ball(0.03, px + s * 0.022 * Math.cos(a + 1.57), py - 0.014, pz + s * 0.022 * Math.sin(a + 1.57), j % 2 ? "#8fa657" : "#7a9448", S.leaf, [0.36, 1.05, 0.2], 8);
      if (j) for (let b = 0; b < 2; b++) k.ball(0.0105, px + (b - 0.5) * 0.018, py - 0.008, pz + 0.01, "#f4f1e2", S.gloss, [1, 1, 1], 9);
    }
  }
  return made(k);
}
function amaryllis() {
  const k = new Kit();
  pot(k, 0.085, 0.12, HUE.icing);
  k.ball(0.045, 0, 0.125, 0, "#a87a4a", S.wood, [1, 0.9, 1], 14).tube(0.0125, 0.0145, 0.28, 0, 0.285, 0, "#4f8a4a", S.leaf, 10);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.4;
    k.add(rod([[0, 0.13, 0], [Math.cos(a) * 0.05, 0.25, Math.sin(a) * 0.05], [Math.cos(a) * 0.13, 0.31, Math.sin(a) * 0.11], [Math.cos(a) * 0.18, 0.27, Math.sin(a) * 0.15]], 0.0125, 14, 5).scale(1, 1, 1), i % 2 ? HUE.green : "#2f7d4f", S.leaf);
  }
  ring(3, (a) => at(k, Math.sin(a + 0.4) * 0.03, 0.44, Math.cos(a + 0.4) * 0.03, a + 0.4, () => {
    // a trumpet opening forward: six petals round a throat
    for (let i = 0; i < 6; i++) {
      const before = k.frame;
      k.frame = before.clone().multiply(new THREE.Matrix4().makeRotationZ(i * 1.047));
      leaf(k, 0, 0.008, 0.012, 0.145, 0, i % 2 ? "#c4202f" : "#d93344", 0.62, PETAL);
      k.add(rod([[0, 0.004, 0.02], [0.004, 0.016, 0.075]], 0.0018, 4, 4), HUE.icing, S.satin).ball(0.005, 0.004, 0.018, 0.08, HUE.gold, S.matt, [1, 1, 1.4], 6);
      k.frame = before;
    }
    k.ball(0.022, 0, 0, 0.008, "#8fa657", S.leaf, [1, 1, 1.3], 10);
  }, -0.1));
  return made(k);
}
function rose(k: Kit, x: number, y: number, z: number, r: number, c: string) {
  k.ball(r * 0.5, x, y + r * 0.1, z, c, S.satin, [1, 1.1, 1], 10);
  for (let layer = 0; layer < 3; layer++) ring(4 + layer, (a, i) => {
    const q = r * (0.3 + layer * 0.22);
    k.add(new THREE.SphereGeometry(r * (0.5 + layer * 0.07), seg(9), seg(6), 0, TAU, 0, 1.5).scale(1, 1, 0.34), i % 2 ? c : HUE.icing, S.satin, [x + Math.cos(a + layer * 0.6) * q, y - r * 0.12 * layer - r * 0.12, z + Math.sin(a + layer * 0.6) * q], [0, -(a + layer * 0.6) + Math.PI / 2, 0]);
  });
}
function whiteRoses() {
  const k = new Kit();
  wrapBunch(k, HUE.navy);
  bow(k, 0, 0.075, 0.062, 0.12, HUE.gold, 0, S.foil);
  const spots = [[0, 0.33, 0], [-0.08, 0.3, 0.03], [0.08, 0.3, 0.035], [0, 0.29, 0.09], [-0.055, 0.3, -0.07], [0.06, 0.3, -0.07]];
  spots.forEach(([x, y, z], i) => rose(k, x, y, z, 0.05, i % 2 ? "#f6efe4" : "#fdf9f2"));
  for (let i = 0; i < 12; i++) leaf(k, Math.cos(i * 0.52) * 0.09, 0.255, Math.sin(i * 0.52) * 0.09, 0.09, Math.PI / 2 - i * 0.52, i % 2 ? HUE.green : "#2a6e47", 0.35, PETAL);
  for (let i = 0; i < 9; i++) k.tube(0.0018, 0.0018, 0.07, Math.cos(i * 0.7) * 0.075, 0.31, Math.sin(i * 0.7) * 0.075, HUE.green, S.leaf, 4).ball(0.0095, Math.cos(i * 0.7) * 0.075, 0.352, Math.sin(i * 0.7) * 0.075, i % 3 ? HUE.icing : "#c4202f", S.satin, [1, 1, 1], 7);
  return made(k);
}
function littleFir() {
  const k = new Kit();
  pot(k, 0.09, 0.11, "#a8553a");
  k.add(new THREE.TorusGeometry(0.09, 0.006, 5, seg(22)).rotateX(Math.PI / 2), HUE.icing, S.satin, [0, 0.07, 0]).tube(0.014, 0.018, 0.1, 0, 0.14, 0, "#5b4334", S.wood, 8);
  for (let i = 0; i < 6; i++) {
    const [r, y] = [0.145 - i * 0.023, 0.17 + i * 0.052];
    k.add(new THREE.ConeGeometry(r * 0.72, 0.085, seg(12)), HUE.pine, S.leaf, [0, y + 0.02, 0]);
    fir(k, (f) => [Math.cos(f * TAU) * r * 0.62, y - 0.006, Math.sin(f * TAU) * r * 0.62], some(46 - i * 5), 0.058, 0.03);
    if (i < 5) ring(5 - (i >> 1), (a, j) => k.ball(0.0125, Math.cos(a + i) * r * 0.92, y - 0.008, Math.sin(a + i) * r * 0.92, j % 2 ? HUE.gold : HUE.red, [0.14, 0.72, 0], [1, 1, 1], 9).ball(0.006, Math.cos(a + i + 0.6) * r * 0.9, y + 0.004, Math.sin(a + i + 0.6) * r * 0.9, "#ffd28a", lit(3), [1, 1, 1], 6));
  }
  k.add(facetStar(0.036, 0.012), HUE.gold, S.brass, [0, 0.51, 0]);
  return made(k);
}
function coneBasket() {
  const k = new Kit();
  // woven: rows of beads running opposite ways
  k.add(lathe([[0, 0], [0.13, 0], [0.165, 0.11], [0.155, 0.11], [0.12, 0.012], [0, 0.012]], 26), "#7a5230", S.wood);
  for (let row = 0; row < 5; row++) beads(k, 24, 0.137 + row * 0.0075, 0.012 + row * 0.022, 0.0135, (i) => ((i + row) % 2 ? "#a87a4a" : "#8a6038"), S.wood);
  k.add(rod([[-0.16, 0.1, 0], [-0.13, 0.25, 0], [0, 0.32, 0], [0.13, 0.25, 0], [0.16, 0.1, 0]], 0.0095, 26, 8), "#8a6038", S.wood);
  bow(k, 0, 0.318, 0.012, 0.11, HUE.red);
  for (let i = 0; i < 9; i++) {
    const [a, r] = [i * 2.4, i ? 0.045 + (i / 9) * 0.06 : 0];
    cone(k, Math.cos(a) * r, 0.095 + (0.1 - r) * 0.35, Math.sin(a) * r, 0.075);
  }
  fir(k, (f) => [Math.cos(f * TAU) * 0.15, 0.115, Math.sin(f * TAU) * 0.15], some(70), 0.06, 0.03);
  for (let i = 0; i < 7; i++) k.ball(0.013, Math.cos(i * 0.9 + 0.3) * 0.125, 0.14, Math.sin(i * 0.9 + 0.3) * 0.125, "#c4202f", S.gloss, [1, 1, 1], 8);
  return made(k);
}

/* ───────────── wrapping ───────────── */

function paperRolls() {
  const k = new Kit();
  k.box(0.32, 0.09, 0.18, 0, 0.045, 0, HUE.pale, S.wood, 0.008).box(0.325, 0.012, 0.185, 0, 0.075, 0, HUE.wood, S.wood);
  [[-0.1, HUE.red, 0.09], [0, HUE.icing, -0.02], [0.1, HUE.green, -0.1]].forEach(([x, c, lean], n) => at(k, x as number, 0.05, 0, 0, () => {
    const before = k.frame;
    k.frame = before.clone().multiply(new THREE.Matrix4().makeRotationZ(lean as number));
    const col = c as string;
    k.tube(0.041, 0.041, 0.42, 0, 0.21, 0, col, S.satin, 24).tube(0.03, 0.03, 0.004, 0, 0.422, 0, HUE.dark, S.matt, 16).add(flat(new THREE.TorusGeometry(0.034, 0.007, 5, seg(22))), HUE.paper, S.matt, [0, 0.42, 0]);
    for (let i = 0; i < 24; i++) {
      const [a, y] = [i * 2.4, 0.06 + i * 0.0145];
      const p: V3 = [Math.sin(a) * 0.0415, y, Math.cos(a) * 0.0415];
      if (n === 0) k.add(facetStar(0.0115, 0.003), HUE.gold, S.foil, p, [0, a, 0]);
      else if (n === 1) k.add(flat(new THREE.TorusGeometry(0.0412, 0.0025, 4, seg(22))), i % 2 ? HUE.red : HUE.gold, S.satin, [0, y, 0]);
      else k.ball(0.0062, ...p, HUE.icing, S.satin, [1, 1, 1], 6);
    }
    k.frame = before;
  }));
  bow(k, 0, 0.04, 0.095, 0.1, HUE.gold, 0, S.foil);
  return made(k);
}
/** A wrapped box with ribbon both ways and a bow. */
function present(k: Kit, w: number, h: number, d: number, c: string, r: string, dots = true) {
  k.box(w, h, d, 0, h / 2, 0, c, S.satin, 0.006).box(w * 1.04, h * 0.2, d * 1.04, 0, h * 0.92, 0, c, S.satin, 0.006);
  k.box(w * 1.05, h * 1.03, w * 0.13, 0, h * 0.515, 0, r, S.foil).box(w * 0.13, h * 1.032, d * 1.05, 0, h * 0.516, 0, r, S.foil);
  if (dots) for (let i = 0; i < 10; i++) if (Math.abs(((i % 5) - 2) * w * 0.2) > w * 0.1) k.add(facetStar(w * 0.05, 0.004), HUE.icing, S.satin, [((i % 5) - 2) * w * 0.2, h * (0.25 + 0.4 * (i > 4 ? 1 : 0)), d / 2 + 0.002]);
  bow(k, 0, h * 1.05, 0, w * 0.62, r, 0, S.foil);
}
function giftBox() {
  const k = new Kit();
  present(k, 0.28, 0.2, 0.28, HUE.red, HUE.gold);
  return made(k);
}
function giftBag() {
  const k = new Kit();
  k.box(0.24, 0.28, 0.12, 0, 0.14, 0, HUE.green, S.satin, 0.004).box(0.22, 0.004, 0.1, 0, 0.2805, 0, "#0f3524", S.matt);
  for (const s of [-1, 1]) k.add(rod([[-0.055, 0.265, s * 0.062], [-0.05, 0.35, s * 0.05], [0, 0.385, s * 0.04], [0.05, 0.35, s * 0.05], [0.055, 0.265, s * 0.062]], 0.005, 18, 6), HUE.gold, S.satin);
  // tissue paper peeping out
  for (let i = 0; i < 9; i++) k.add(new THREE.ConeGeometry(0.036, 0.1, 4), i % 2 ? HUE.icing : "#e8c2c8", S.matt, [-0.085 + i * 0.021, 0.3, (i % 3) * 0.026 - 0.026], [((i % 3) - 1) * 0.3, i, (i - 4) * 0.09]);
  // a tree on the front
  for (let i = 0; i < 3; i++) k.add(solid([[-0.062 + i * 0.014, 0], [0.062 - i * 0.014, 0], [0, 0.07]], 0.005), HUE.gold, S.foil, [0, 0.07 + i * 0.043, 0.063]);
  k.box(0.018, 0.025, 0.005, 0, 0.058, 0.063, HUE.gold, S.foil).add(facetStar(0.02, 0.006), HUE.icing, S.foil, [0, 0.236, 0.064]);
  k.box(0.045, 0.07, 0.003, 0.085, 0.215, 0.066, HUE.cream, S.matt, 0, [0, 0, -0.2]);
  return made(k);
}
function bows() {
  const k = new Kit();
  k.box(0.42, 0.05, 0.28, 0, 0.025, 0, HUE.icing, S.satin, 0.006).box(0.395, 0.01, 0.255, 0, 0.051, 0, "#cdbfe0", S.matt);
  [HUE.red, HUE.gold, HUE.green, HUE.blue, "#8a4a9a", HUE.steel].forEach((c, n) => {
    const [x, z] = [-0.13 + (n % 3) * 0.13, n < 3 ? -0.062 : 0.062];
    // loops in three layers, as shop-made bows have
    for (let layer = 0; layer < 3; layer++) ring(7 - layer * 2, (a) => k.add(new THREE.TorusGeometry(0.02 - layer * 0.003, 0.0062, 5, seg(12)).scale(1.2, 0.75, 1.5), c, S.foil, [x + Math.cos(a + layer) * (0.036 - layer * 0.012), 0.072 + layer * 0.017, z + Math.sin(a + layer) * (0.036 - layer * 0.012)], [0, -a - layer, 0.4]));
    k.ball(0.0125, x, 0.113, z, c, S.foil, [1, 0.8, 1], 9);
  });
  return made(k);
}
function giftTags() {
  const k = new Kit();
  k.add(lathe([[0, 0], [0.06, 0], [0.065, 0.01], [0.012, 0.02], [0, 0.02]], 20), HUE.brass, S.brass).tube(0.0055, 0.0055, 0.31, 0, 0.165, 0, HUE.brass, S.brass, 9).tube(0.005, 0.005, 0.36, 0, 0.312, 0, HUE.brass, S.brass, 9, [0, 0, Math.PI / 2]).ball(0.012, 0, 0.33, 0, HUE.brass, S.brass, [1, 1, 1], 10);
  const shape: [number, number][] = [[-0.045, -0.13], [0.045, -0.13], [0.045, -0.02], [0.022, 0.006], [-0.022, 0.006], [-0.045, -0.02]];
  [[-0.15, HUE.red, 0.2], [-0.05, HUE.cream, -0.15], [0.05, HUE.green, 0.1], [0.15, HUE.kraft, -0.2]].forEach(([x, c, turn], n) => at(k, x as number, 0.27, 0, turn as number, () => {
    k.add(solid(shape, 0.006, 0.001), c as string, S.matt).add(new THREE.TorusGeometry(0.0085, 0.003, 5, seg(12)), HUE.gold, S.brass, [0, -0.013, 0.003]).add(rod([[0, -0.012, 0.004], [0.004, 0.02, 0.006], [0, 0.042, 0]], 0.0022, 8, 4), HUE.icing, S.cloth);
    if (n % 2 === 0) k.add(facetStar(0.026, 0.006), HUE.gold, S.foil, [0, -0.07, 0.003]);
    else for (let i = 0; i < 3; i++) k.box(0.055 - i * 0.01, 0.004, 0.002, 0, -0.05 - i * 0.02, 0.004, HUE.milk, S.matt);
  }));
  return made(k);
}
function parcel() {
  const k = new Kit();
  const one = (w: number, h: number, d: number) => {
    k.box(w, h, d, 0, h / 2, 0, HUE.kraft, S.matt, 0.006);
    for (const s of [-1, 1]) k.box(0.002, h * 0.96, d * 0.5, s * (w / 2 + 0.001), h / 2, 0, "#a57a4a", S.matt);
    for (const off of [-0.006, 0.006]) k.box(w + 0.008, h + 0.008, 0.0045, 0, h / 2, off, HUE.icing, S.cloth).box(0.0045, h + 0.009, d + 0.008, off, h / 2, 0, HUE.icing, S.cloth);
  };
  one(0.34, 0.13, 0.25);
  at(k, 0.02, 0.135, 0, 0.35, () => {
    one(0.23, 0.1, 0.17);
    bow(k, 0, 0.108, 0, 0.1, HUE.icing, 0, S.cloth);
    leaf(k, 0.03, 0.108, 0.03, 0.09, 0.8, HUE.green, 0.1);
    leaf(k, -0.03, 0.108, 0.03, 0.09, -0.8, "#2a6e47", 0.1);
    k.ball(0.009, 0.006, 0.12, 0.04, "#c4202f", S.gloss, [1, 1, 1], 7).ball(0.009, -0.01, 0.12, 0.044, "#c4202f", S.gloss, [1, 1, 1], 7);
  });
  k.tube(0.026, 0.026, 0.006, -0.11, 0.132, 0.075, HUE.red, S.gloss, 14).add(facetStar(0.013, 0.004).rotateX(-Math.PI / 2), HUE.deep, S.gloss, [-0.11, 0.136, 0.075]);
  return made(k);
}

/* ───────────── sweets ───────────── */

/** A glass jar with a lid; hands the inside to `fill`. */
function jar(fill: (k: Kit) => void, lid: string): Model {
  const [k, g] = [new Kit(), new Kit()];
  k.add(lathe([[0, 0], [0.118, 0], [0.122, 0.008], [0, 0.01]], 26), HUE.steel, [0.2, 0.2, 0]);
  fill(k);
  k.add(lathe([[0.085, 0.292], [0.1, 0.292], [0.104, 0.3], [0.1, 0.325], [0.06, 0.342], [0, 0.346]], 26), lid, S.satin).ball(0.021, 0, 0.36, 0, HUE.gold, S.brass, [1, 0.9, 1], 12);
  g.add(lathe([[0.115, 0.006], [0.132, 0.03], [0.134, 0.21], [0.118, 0.26], [0.092, 0.285], [0.095, 0.3]], 32), "#eaf4ff", S.glass);
  bow(k, 0, 0.262, 0.112, 0.09, lid);
  return made(k, g);
}
/** Sweets settled in a jar, in rings from the bottom up. */
const settled = (rows: number, r: number, size: number, f: (x: number, y: number, z: number, i: number) => void) => {
  let i = 0;
  for (let row = 0; row < rows; row++) for (const [n, q] of [[9, r], [4, r * 0.45]] as const) ring(some(n) + (n === 9 ? 2 : 0), (a) => f(Math.cos(a + row * 0.5) * q, 0.02 + size + row * size * 1.75, Math.sin(a + row * 0.5) * q, i++));
};
function candyCanes() {
  const [k, g] = [new Kit(), new Kit()];
  k.add(lathe([[0, 0], [0.095, 0], [0.1, 0.01], [0, 0.012]], 24), HUE.steel, [0.2, 0.2, 0]);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    const r = i === 8 ? 0 : 0.055;
    at(k, Math.cos(a) * r, 0.012, Math.sin(a) * r, -a, () => cane(k, 0.35 + (i % 3) * 0.02, 0.0125), 0);
  }
  g.add(lathe([[0.09, 0.006], [0.106, 0.02], [0.108, 0.19], [0.114, 0.2]], 30), "#eaf4ff", S.glass);
  bow(k, 0, 0.12, 0.112, 0.13, HUE.green);
  return made(k, g);
}
function lollipops() {
  const k = new Kit();
  k.add(lathe([[0, 0], [0.09, 0], [0.1, 0.08], [0.09, 0.085], [0, 0.085]], 22), HUE.icing, S.gloss);
  ring(10, (a, i) => k.box(0.03, 0.078, 0.004, Math.cos(a) * 0.0965, 0.041, Math.sin(a) * 0.0965, i % 2 ? HUE.red : HUE.pink, S.gloss, 0, [0, -a + Math.PI / 2, 0]));
  [[-0.1, 0.31, 0.0, 0.18, HUE.red, HUE.icing], [0.1, 0.3, 0.0, -0.18, "#2f7d4f", "#e0ac4e"], [0, 0.36, -0.03, 0, "#3a7fc0", "#f4bccb"]].forEach(([x, y, z, lean, a, b]) => {
    const before = k.frame;
    const [X, Y, Z] = [x as number, y as number, z as number];
    k.add(rod([[X * 0.35, 0.08, Z], [X, Y, Z]], 0.007, 3, 7), HUE.icing, S.satin);
    k.frame = before.clone().multiply(new THREE.Matrix4().makeRotationZ(lean as number).setPosition(X, Y, Z));
    k.tube(0.088, 0.088, 0.017, 0, 0, 0, a as string, S.gloss, 32, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) for (const o of [0, Math.PI]) k.add(rod(Array.from({ length: 22 }, (_, i): V3 => [Math.cos(i * 0.5 + o) * 0.08 * (1 - i / 23), Math.sin(i * 0.5 + o) * 0.08 * (1 - i / 23), s * 0.008]), 0.0062, 46, 5), b as string, S.gloss);
    bow(k, 0, -0.105, 0.012, 0.06, a as string);
    k.frame = before;
  });
  return made(k);
}
const humbugs = () => jar((k) => settled(5, 0.088, 0.024, (x, y, z, i) => {
  k.ball(0.026, x, y, z, "#1d1512", S.gloss, [1.15, 0.82, 0.9], 8);
  for (const s of [-0.5, 0.5]) k.add(new THREE.TorusGeometry(0.0205, 0.0042, 4, seg(8)).rotateY(Math.PI / 2), HUE.icing, S.gloss, [x + s * 0.024, y, z], [i, i * 0.6, 0]);
}), HUE.dark);
const gumdrops = () => jar((k) => settled(5, 0.088, 0.023, (x, y, z, i) => k.add(lathe([[0, -0.02], [0.024, -0.02], [0.023, -0.004], [0.015, 0.018], [0, 0.024]], 12), JOLLY[i % 6], S.sugar, [x, y, z], [Math.sin(i * 2) * 0.8, 0, Math.cos(i * 3) * 0.8])), HUE.pink);
function fudge() {
  const k = new Kit();
  k.box(0.38, 0.02, 0.27, 0, 0.01, 0, HUE.steel, [0.25, 0.85, 0], 0.006).box(0.35, 0.004, 0.24, 0, 0.022, 0, HUE.paper, S.matt);
  for (let i = 0; i < 17; i++) {
    const level = i < 12 ? 0 : i < 16 ? 1 : 2;
    const [col, row] = level === 0 ? [i % 4, Math.floor(i / 4)] : level === 1 ? [((i - 12) % 2) + 1, (i - 12) >> 1] : [1.5, 0.7];
    const [x, y, z] = [-0.12 + col * 0.08, 0.052 + level * 0.056, -0.075 + (row + (level ? 0.4 : 0)) * 0.075];
    k.box(0.066, 0.056, 0.062, x, y, z, ["#c98f55", "#b5773e", "#8a5228"][i % 3], S.crumb, 0.008, [0, Math.sin(i * 5) * 0.14, 0]);
    if (i % 3 === 0) k.ball(0.0095, x + 0.01, y + 0.03, z, "#e8cfa0", S.crumb, [1.3, 0.6, 0.8], 7);
    else if (i % 3 === 1) for (let j = 0; j < 4; j++) k.box(0.005, 0.004, 0.005, x + Math.cos(j * 2) * 0.017, y + 0.029, z + Math.sin(j * 2) * 0.017, HUE.icing, S.sugar);
  }
  return made(k);
}
function sugarMice() {
  const k = new Kit();
  k.box(0.46, 0.02, 0.26, 0, 0.01, 0, HUE.pale, S.varnish, 0.008);
  [[-0.13, 0.04, 0.2, "#f4bccb"], [0.02, -0.03, -0.1, HUE.icing], [0.15, 0.05, -0.35, "#f4bccb"]].forEach(([x, z, turn, c]) => at(k, x as number, 0.02, z as number, turn as number, () => {
    const col = c as string;
    k.ball(0.05, 0, 0.034, -0.01, col, S.sugar, [0.95, 0.82, 1.35], 18).ball(0.032, 0, 0.034, 0.052, col, S.sugar, [0.85, 0.8, 1.2], 14).ball(0.0065, 0, 0.034, 0.092, "#c4405a", S.gloss, [1, 1, 1], 7);
    for (const s of [-1, 1]) k.ball(0.0165, s * 0.024, 0.066, 0.03, col === HUE.icing ? "#f4bccb" : HUE.icing, S.sugar, [1, 1, 0.4], 10).ball(0.0052, s * 0.017, 0.048, 0.075, HUE.dark, S.gloss, [1, 1, 1], 6);
    k.add(rod([[0, 0.03, -0.072], [0.02, 0.012, -0.1], [-0.01, 0.008, -0.125], [0.02, 0.006, -0.15]], 0.0036, 14, 5), HUE.cream, S.cloth);
  }));
  return made(k);
}
function chocolateCoins() {
  const k = new Kit();
  const coin = (x: number, y: number, z: number, tilt: V3 = [0, 0, 0]) => {
    const before = k.frame;
    k.frame = before.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(x, y, z));
    k.tube(0.044, 0.044, 0.01, 0, 0, 0, HUE.gold, S.foil, 24);
    for (const s of [-1, 1]) k.add(flat(new THREE.TorusGeometry(0.039, 0.0036, 5, seg(24))), HUE.gold, S.foil, [0, s * 0.005, 0]).add(facetStar(0.021, 0.005).rotateX(-Math.PI / 2), "#f0c468", S.foil, [0, s * 0.005, 0]);
    k.frame = before;
  };
  // a net purse, tied, and the ones that got out
  k.ball(0.1, -0.05, 0.088, -0.02, "#8a1b2a", S.cloth, [1, 0.88, 0.9], 20).add(lathe([[0.03, 0.17], [0.021, 0.19], [0.045, 0.235], [0.04, 0.236], [0.012, 0.195]], 16), "#8a1b2a", S.cloth, [-0.05, 0, -0.02]);
  bow(k, -0.05, 0.178, 0.008, 0.09, HUE.gold, 0, S.foil);
  for (let i = 0; i < 6; i++) coin(0.11, 0.006 + i * 0.0125, -0.03 + Math.sin(i * 4) * 0.005);
  for (let i = 0; i < 3; i++) coin(0.045, 0.006 + i * 0.0125, 0.1);
  coin(0.155, 0.007, 0.075);
  coin(-0.05, 0.007, 0.13);
  coin(0.158, 0.043, -0.0, [0, 0, 1.25]);
  return made(k);
}
function turkishDelight() {
  const k = new Kit();
  k.box(0.32, 0.06, 0.32, 0, 0.03, 0, "#2b5a63", S.satin, 0.008).box(0.325, 0.01, 0.325, 0, 0.048, 0, HUE.gold, S.foil).box(0.295, 0.008, 0.295, 0, 0.06, 0, HUE.icing, S.matt);
  k.box(0.32, 0.32, 0.024, 0, 0.2, -0.205, "#2b5a63", S.satin, 0.008, [-0.2, 0, 0]);
  k.add(solid(starShape(0.1, 0.72, 8), 0.006, 0.002), HUE.gold, S.foil, [0, 0.2, -0.188], [-0.2, 0, 0]).add(solid(starShape(0.06, 0.6, 8), 0.006, 0.002), HUE.red, S.satin, [0, 0.2, -0.184], [-0.2, 0, 0]);
  for (let i = 0; i < 16; i++) {
    const [x, z] = [-0.102 + (i % 4) * 0.068, -0.102 + Math.floor(i / 4) * 0.068];
    k.box(0.053, 0.046, 0.053, x, 0.087, z, (i + (i >> 2)) % 2 ? "#e58aa4" : "#f2d27a", [0.3, 0, -4], 0.01, [0, Math.sin(i * 7) * 0.16, 0]);
    for (let j = 0; j < 4; j++) k.ball(0.009, x + Math.cos(j * 1.9 + i) * 0.014, 0.111, z + Math.sin(j * 1.9 + i) * 0.014, HUE.snow, S.sugar, [1.3, 0.3, 1.1], 6);
  }
  return made(k);
}

/* ───────────── collectibles ───────────── */

function londonBus() {
  const k = new Kit();
  const red = ["#b81422", [0.2, 0.25, 0]] as const;
  k.box(0.46, 0.225, 0.14, 0, 0.16, 0, red[0], red[1], 0.016).box(0.44, 0.012, 0.132, 0, 0.277, 0, HUE.icing, S.gloss, 0.005).box(0.462, 0.016, 0.142, 0, 0.158, 0, HUE.gold, S.foil).box(0.44, 0.02, 0.13, 0, 0.046, 0, HUE.dark, S.satin);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) k.box(0.054, 0.05, 0.004, -0.178 + i * 0.069, 0.218, s * 0.0705, "#ffd9a0", lit(0.9)).box(0.058, 0.004, 0.006, -0.178 + i * 0.069, 0.19, s * 0.0708, HUE.steel, S.brass);
    for (let i = 0; i < 5; i++) k.box(0.054, 0.048, 0.004, -0.11 + i * 0.069, 0.117, s * 0.0705, "#ffd9a0", lit(0.9));
    for (const x of [-0.14, 0.145]) k.tube(0.034, 0.034, 0.024, x, 0.034, s * 0.06, "#15151a", S.matt, 20, [Math.PI / 2, 0, 0]).tube(0.017, 0.017, 0.027, x, 0.034, s * 0.06, HUE.steel, S.brass, 14, [Math.PI / 2, 0, 0]);
    k.ball(0.0115, 0.232, 0.076, s * 0.045, "#fff4d6", lit(2.6), [0.5, 1, 1], 9).ball(0.0085, -0.232, 0.08, s * 0.05, "#ff4a40", lit(1.6), [0.5, 1, 1], 8);
  }
  k.box(0.004, 0.055, 0.115, 0.231, 0.12, 0, "#ffd9a0", lit(0.7)).box(0.004, 0.05, 0.115, 0.231, 0.212, 0, "#ffd9a0", lit(0.7)).box(0.004, 0.02, 0.08, 0.232, 0.256, 0, HUE.dark, S.matt).box(0.005, 0.01, 0.056, 0.232, 0.256, 0, "#ffcf7a", lit(1.8)).box(0.006, 0.03, 0.06, 0.231, 0.066, 0, HUE.steel, S.brass);
  k.box(0.004, 0.1, 0.045, -0.231, 0.102, 0.035, HUE.dark, S.satin);
  // snow and a wreath, for the season
  k.box(0.4, 0.012, 0.11, 0, 0.287, 0, HUE.snow, S.sugar, 0.005).add(new THREE.TorusGeometry(0.021, 0.0075, 6, seg(16)).rotateY(Math.PI / 2), HUE.green, S.leaf, [0.236, 0.158, 0]).ball(0.0065, 0.243, 0.138, 0, HUE.red, S.gloss, [1, 1, 1], 7);
  return made(k);
}
function bigBen() {
  const k = new Kit();
  const stone = ["#c9a86a", S.satin] as const;
  k.box(0.18, 0.02, 0.18, 0, 0.01, 0, HUE.wood, S.varnish, 0.006).box(0.13, 0.03, 0.13, 0, 0.035, 0, ...stone, 0.004).box(0.098, 0.3, 0.098, 0, 0.195, 0, ...stone, 0.003);
  ring(4, (a) => at(k, 0, 0, 0, a, () => {
    for (const x of [-0.045, -0.015, 0.015, 0.045]) k.box(0.0065, 0.28, 0.008, x, 0.2, 0.05, "#dcbf85", S.satin);
    for (let y = 0; y < 5; y++) for (const x of [-0.03, 0, 0.03]) k.box(0.014, 0.03, 0.004, x, 0.09 + y * 0.052, 0.05, "#5a4526", S.gloss);
    k.box(0.118, 0.118, 0.01, 0, 0.402, 0.055, "#b08f52", S.satin, 0.002).tube(0.05, 0.05, 0.006, 0, 0.402, 0.061, "#fff0cc", lit(1.2), 30, [Math.PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.05, 0.0045, 6, seg(30)), HUE.gold, S.brass, [0, 0.402, 0.063]);
    for (let i = 0; i < 12; i++) k.box(0.003, i % 3 ? 0.006 : 0.011, 0.002, Math.sin(i * 0.5236) * 0.041, 0.402 + Math.cos(i * 0.5236) * 0.041, 0.0652, HUE.dark, S.matt, 0, [0, 0, -i * 0.5236]);
    k.box(0.0042, 0.036, 0.002, 0, 0.42, 0.0665, HUE.dark, S.matt).box(0.005, 0.026, 0.002, 0.0105, 0.4085, 0.0668, HUE.dark, S.matt, 0, [0, 0, -1.03]);
    k.add(new THREE.ConeGeometry(0.0085, 0.038, 4), HUE.gold, S.brass, [0.058, 0.487, 0.058]);
  }));
  k.box(0.112, 0.125, 0.112, 0, 0.402, 0, ...stone, 0.003).box(0.13, 0.012, 0.13, 0, 0.466, 0, HUE.gold, S.brass, 0.003).box(0.13, 0.01, 0.13, 0, 0.34, 0, HUE.gold, S.brass, 0.003).box(0.086, 0.034, 0.086, 0, 0.49, 0, "#ffcf7a", lit(0.7));
  k.add(new THREE.ConeGeometry(0.08, 0.062, 4).rotateY(Math.PI / 4), "#3c4a4a", [0.4, 0.4, 0], [0, 0.535, 0]).add(new THREE.ConeGeometry(0.036, 0.1, 4).rotateY(Math.PI / 4), "#3c4a4a", [0.4, 0.4, 0], [0, 0.6, 0]).ball(0.0085, 0, 0.655, 0, HUE.gold, S.brass, [1, 1, 1], 9).tube(0.002, 0.002, 0.035, 0, 0.675, 0, HUE.gold, S.brass, 5);
  return made(k);
}
function phoneBox() {
  const k = new Kit();
  const red = ["#b0121e", S.gloss] as const;
  k.box(0.19, 0.02, 0.19, 0, 0.01, 0, HUE.dark, S.satin, 0.004).box(0.15, 0.37, 0.15, 0, 0.21, 0, "#ffcf8a", lit(0.55));
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.022, 0.385, 0.022, x * 0.072, 0.21, z * 0.072, ...red, 0.004);
  ring(4, (a, i) => at(k, 0, 0, 0, a, () => {
    k.box(0.13, 0.055, 0.012, 0, 0.048, 0.075, ...red, 0.003).box(0.15, 0.05, 0.016, 0, 0.393, 0.074, ...red, 0.003).box(0.1, 0.022, 0.004, 0, 0.394, 0.0835, "#fff3d6", lit(1));
    if (i === 2) return void k.box(0.13, 0.3, 0.01, 0, 0.22, 0.074, ...red);
    for (const x of [-0.036, 0.036]) k.box(0.005, 0.3, 0.008, x, 0.222, 0.0755, ...red);
    for (let r = 0; r < 7; r++) k.box(0.13, 0.005, 0.008, 0, 0.09 + r * 0.044, 0.0758, ...red);
    k.add(solid([[-0.075, 0], [0.075, 0], [0.05, 0.024], [0, 0.034], [-0.05, 0.024]], 0.018, 0.003), ...red, [0, 0.418, 0.068]).ball(0.009, 0, 0.433, 0.079, HUE.gold, S.brass, [1, 1, 0.5], 9);
  }));
  k.add(new THREE.SphereGeometry(0.1, seg(20), seg(7), 0, TAU, 0, 1.2).scale(1, 0.55, 1), ...red, [0, 0.415, 0]).add(new THREE.SphereGeometry(0.083, seg(18), seg(6), 0, TAU, 0, 1.1).scale(1, 0.5, 1), HUE.snow, S.sugar, [0, 0.435, 0]).box(0.006, 0.05, 0.012, 0.055, 0.2, 0.084, HUE.brass, S.brass);
  return made(k);
}
function handbell() {
  const k = new Kit();
  k.add(lathe([[0.112, 0], [0.12, 0.006], [0.112, 0.022], [0.082, 0.07], [0.07, 0.125], [0.055, 0.155], [0.02, 0.17], [0, 0.171]], 36), HUE.brass, S.brass);
  for (const [r, y] of [[0.107, 0.031], [0.0735, 0.105], [0.0715, 0.115]]) k.add(flat(new THREE.TorusGeometry(r, 0.0028, 5, seg(36))), "#8a5f1e", S.brass, [0, y, 0]);
  k.add(lathe([[0, 0.17], [0.017, 0.172], [0.012, 0.19], [0.021, 0.22], [0.024, 0.27], [0.016, 0.315], [0.021, 0.33], [0.012, 0.35], [0, 0.352]], 20), "#4a2a1c", S.varnish).add(flat(new THREE.TorusGeometry(0.0145, 0.004, 6, seg(18))), HUE.brass, S.brass, [0, 0.188, 0]);
  bow(k, 0, 0.18, 0.024, 0.13, HUE.red);
  holly(k, 0, 0.2, 0.034, 0.055);
  return made(k);
}
function musicBox() {
  const k = new Kit();
  k.box(0.3, 0.1, 0.22, 0, 0.062, 0, "#5a2a22", S.varnish, 0.008).box(0.27, 0.006, 0.19, 0, 0.1135, 0, HUE.deep, S.cloth).box(0.304, 0.01, 0.224, 0, 0.104, 0, HUE.gold, S.brass);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.ball(0.014, x * 0.13, 0.012, z * 0.09, HUE.gold, S.brass, [1, 0.9, 1], 10);
  k.box(0.3, 0.2, 0.018, 0, 0.21, -0.138, "#5a2a22", S.varnish, 0.006, [-0.22, 0, 0]).box(0.25, 0.155, 0.006, 0, 0.212, -0.127, "#dfe8f4", S.mirror, 0, [-0.22, 0, 0]);
  // the dancer, and the cylinder that plays for her
  k.add(lathe([[0, 0.118], [0.03, 0.118], [0.032, 0.126], [0, 0.128]], 18), HUE.gold, S.brass, [-0.055, 0, 0.01]).tube(0.0045, 0.0035, 0.07, -0.055, 0.163, 0.01, "#f3cdb4", S.satin, 7);
  k.add(lathe([[0.004, 0.215], [0.052, 0.198], [0.054, 0.202], [0.03, 0.217], [0.013, 0.225]], 22), HUE.icing, S.sugar, [-0.055, 0, 0.01]).add(lathe([[0, 0.21], [0.0125, 0.215], [0.0155, 0.24], [0.008, 0.252], [0, 0.254]], 12), "#e58aa4", S.satin, [-0.055, 0, 0.01]).ball(0.0135, -0.055, 0.271, 0.01, "#f3cdb4", S.satin, [1, 1.1, 1], 11).ball(0.0125, -0.055, 0.277, 0.006, "#4a2f20", S.satin, [1.05, 1, 1.05], 10).ball(0.007, -0.055, 0.291, 0.002, "#4a2f20", S.satin, [1, 1, 1], 7);
  for (const s of [-1, 1]) k.add(rod([[-0.055 + s * 0.012, 0.243, 0.01], [-0.055 + s * 0.036, 0.268, 0.016], [-0.055 + s * 0.012, 0.305, 0.014]], 0.0034, 10, 5), "#f3cdb4", S.satin);
  k.add(rod([[-0.055, 0.2, 0.01], [-0.032, 0.177, 0.02], [-0.05, 0.158, 0.018]], 0.0042, 8, 5), "#f3cdb4", S.satin);
  k.tube(0.024, 0.024, 0.1, 0.07, 0.132, 0.02, HUE.brass, S.brass, 20, [0, 0, Math.PI / 2]);
  for (let i = 0; i < 26; i++) k.ball(0.0026, 0.026 + ((i * 0.37) % 1) * 0.088, 0.132 + Math.cos(i * 2.4) * 0.025, 0.02 + Math.sin(i * 2.4) * 0.025, HUE.steel, S.brass, [1, 1, 1], 5);
  k.add(rod([[0.15, 0.062, 0], [0.18, 0.062, 0], [0.18, 0.092, 0], [0.198, 0.092, 0]], 0.0042, 12, 6), HUE.brass, S.brass).ball(0.0095, 0.206, 0.092, 0, HUE.icing, S.gloss, [1.3, 1, 1], 8);
  k.add(facetStar(0.03, 0.007), HUE.gold, S.foil, [0, 0.055, 0.111]);
  return made(k);
}
function biscuitTin() {
  const k = new Kit();
  const side = [0.28, 0.6, 0] as const;
  k.add(lathe([[0, 0], [0.165, 0], [0.17, 0.008], [0.17, 0.12], [0, 0.12]], 36), HUE.navy, side).add(lathe([[0.17, 0.112], [0.176, 0.114], [0.176, 0.15], [0.165, 0.163], [0, 0.168]], 36), HUE.navy, side);
  for (const [r, y] of [[0.171, 0.012], [0.177, 0.118], [0.168, 0.16]]) k.add(flat(new THREE.TorusGeometry(r, 0.0036, 5, seg(40))), HUE.gold, S.foil, [0, y, 0]);
  // a snowy street all round the side, and a coach on the lid
  ring(14, (a, i) => at(k, 0, 0, 0, a, () => {
    const h = 0.035 + ((i * 7) % 4) * 0.009;
    k.box(0.05, h, 0.004, 0, 0.022 + h / 2, 0.17, ["#7d2f2a", "#c9a86a", "#4a3a5a", "#6d4034"][i % 4], S.satin).add(solid([[-0.03, 0], [0.03, 0], [0, 0.022]], 0.004), HUE.snow, S.satin, [0, 0.022 + h, 0.17]);
    for (const x of [-0.012, 0.012]) k.box(0.009, 0.012, 0.003, x, 0.022 + h * 0.55, 0.1725, "#ffcf7a", lit(1.2));
  }));
  k.add(lathe([[0, 0.169], [0.115, 0.1685]], 32), "#33507a", S.satin).add(flat(new THREE.TorusGeometry(0.115, 0.004, 5, seg(34))), HUE.gold, S.foil, [0, 0.169, 0]);
  k.add(flat(solid(starShape(0.08, 0.34, 8), 0.006, 0.001)), HUE.gold, S.foil, [0, 0.172, 0]).add(flat(solid(starShape(0.042, 0.5, 8), 0.006, 0.001)), HUE.icing, S.satin, [0, 0.176, 0], [0, 0.39, 0]);
  for (let i = 0; i < 20; i++) k.ball(0.0042, Math.cos(i * 2.4) * (0.075 + (i % 4) * 0.009), 0.171, Math.sin(i * 2.4) * (0.075 + (i % 4) * 0.009), HUE.snow, S.satin, [1, 0.6, 1], 6);
  return made(k);
}
function pocketWatch() {
  const k = new Kit();
  k.box(0.2, 0.02, 0.14, 0, 0.01, 0, HUE.wood, S.varnish, 0.006).add(rod([[-0.05, 0.02, -0.03], [-0.065, 0.2, -0.045], [0, 0.345, -0.02], [0.0, 0.335, 0.0]], 0.0065, 20, 7), HUE.brass, S.brass);
  const y = 0.185;
  k.tube(0.1, 0.1, 0.026, 0, y, 0, HUE.gold, S.brass, 40, [Math.PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.099, 0.0085, 8, seg(40)), HUE.gold, S.brass, [0, y, 0.01]).tube(0.09, 0.09, 0.004, 0, y, 0.013, "#fbf3e0", S.satin, 36, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) k.box(0.0042, i % 3 ? 0.011 : 0.02, 0.002, Math.sin(i * 0.5236) * 0.075, y + Math.cos(i * 0.5236) * 0.075, 0.0156, HUE.dark, S.satin, 0, [0, 0, -i * 0.5236]);
  k.box(0.0052, 0.06, 0.002, -0.013, y + 0.026, 0.0175, HUE.navy, S.gloss, 0, [0, 0, 0.46]).box(0.0062, 0.042, 0.002, 0.012, y + 0.015, 0.0185, HUE.navy, S.gloss, 0, [0, 0, -0.68]).ball(0.0062, 0, y, 0.019, HUE.gold, S.brass, [1, 1, 0.6], 9);
  k.tube(0.022, 0.022, 0.002, 0, y - 0.04, 0.0158, "#ead9b4", S.satin, 18, [Math.PI / 2, 0, 0]).box(0.002, 0.016, 0.002, 0.003, y - 0.035, 0.0175, HUE.dark, S.satin, 0, [0, 0, -0.4]);
  k.tube(0.0115, 0.0115, 0.024, 0, y + 0.116, 0, HUE.gold, S.brass, 14).add(new THREE.TorusGeometry(0.0195, 0.0042, 6, seg(20)), HUE.gold, S.brass, [0, y + 0.145, 0]);
  for (let i = 0; i < 17; i++) k.add(new THREE.TorusGeometry(0.0088, 0.0022, 5, seg(12)), HUE.gold, S.brass, [0.01 + Math.sin(i * 0.22) * 0.09 + i * 0.002, Math.max(0.026, 0.335 - i * 0.0205), 0.015 + i * 0.0025], [i % 2 ? 0 : Math.PI / 2, i % 2 ? 0.5 : 0, 0.3]);
  return made(k);
}

export const PRODUCTS: Record<string, () => Model> = {
  pudding, cake, "yule-log": yuleLog, "gingerbread-house": gingerbreadHouse, "gingerbread-men": gingerbreadMen, "mince-pies": mincePies, cupcakes, cookies, donuts, truffles, "fruit-cake": fruitCake,
  baubles, "fairy-lights": fairyLights, ribbons, "tree-star": treeStar, wreath, garland, candles, nutcracker, "mini-houses": miniHouses, "snow-globe": snowGlobe, figurines,
  teddy, "toy-train": toyTrain, drum, "rocking-horse": rockingHorse, "jack-in-box": jackInBox, blocks, "spinning-top": spinningTop, "sailing-boat": sailingBoat,
  "classic-cocoa": classicCocoa, "marshmallow-cocoa": marshmallowCocoa, "peppermint-cocoa": peppermintCocoa, "cream-cocoa": creamCocoa, "mulled-apple": mulledApple, "cocoa-tin": cocoaTin,
  poinsettia, holly: hollyBunch, mistletoe, amaryllis, "white-roses": whiteRoses, "little-fir": littleFir, "cone-basket": coneBasket,
  "paper-rolls": paperRolls, "gift-box": giftBox, "gift-bag": giftBag, bows, "gift-tags": giftTags, parcel,
  "candy-canes": candyCanes, lollipops, humbugs, fudge, "sugar-mice": sugarMice, gumdrops, "chocolate-coins": chocolateCoins, "turkish-delight": turkishDelight,
  "london-bus": londonBus, "big-ben": bigBen, "phone-box": phoneBox, handbell, "music-box": musicBox, "biscuit-tin": biscuitTin, "pocket-watch": pocketWatch,
};
