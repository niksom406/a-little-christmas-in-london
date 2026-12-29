import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { C, COAT, FIX, GLASS, Kit, move, solid } from "./kit";
import { seeded } from "./plan";

/** The village's small things. Each is one shape, drawn many times (see `blocks` in look.ts). COAT parts take each copy's own colour. */

export function pine() {
  const k = new Kit();
  k.tube(0.16, 0.22, 0.9, 0, 0.4, 0, "#5b4334", FIX, 6);
  const r = seeded(3);
  [[1.75, 2.1, 1.5], [1.4, 1.9, 2.55], [1.05, 1.7, 3.5], [0.66, 1.5, 4.45]].forEach(([w, h, y], i) => {
    k.add(new THREE.ConeGeometry(w, h, 9).rotateY(i), i % 2 ? "#e6efe6" : "#ffffff", COAT, [0, y, 0]);
    k.add(new THREE.ConeGeometry(w * 0.74, h * 0.62, 9).rotateY(i + 0.35 + r() * 0.2), C.snow, FIX, [0, y + h * 0.24, 0]);
  });
  return k.build();
}
export function lamp() {
  const k = new Kit();
  const iron = "#2c3a44";
  k.tube(0.16, 0.22, 0.3, 0, 0.15, 0, iron, FIX, 8).tube(0.055, 0.08, 2.9, 0, 1.7, 0, iron, FIX, 8);
  k.box(0.34, 0.46, 0.34, 0, 3.4, 0, "#ffe2ae", GLASS, 0.04).box(0.42, 0.07, 0.42, 0, 3.14, 0, iron, FIX).tube(0.05, 0.34, 0.24, 0, 3.74, 0, iron, FIX, 4, [0, Math.PI / 4, 0]);
  k.tube(0.03, 0.25, 0.16, 0, 3.83, 0, C.snow, FIX, 8);
  for (const s of [-1, 1]) k.box(0.2, 0.12, 0.05, s * 0.12, 2.74, 0.09, C.red, FIX, 0.02, [0, 0, s * 0.45]);
  return k.build();
}
export function snowman() {
  const k = new Kit();
  k.ball(0.58, 0, 0.5, 0, C.snow, FIX, [1, 0.92, 1], 14).ball(0.42, 0, 1.22, 0, C.snow, FIX, [1, 0.95, 1], 14).ball(0.3, 0, 1.78, 0, C.snow, FIX, [1, 1, 1], 14);
  k.ring(0.27, 0.075, 0, 1.55, 0, "#ffffff", COAT, [Math.PI / 2, 0, 0]).box(0.14, 0.4, 0.07, 0.16, 1.32, 0.36, "#ffffff", COAT, 0.02);
  k.tube(0.012, 0.05, 0.32, 0, 1.78, 0.42, "#e8782a", FIX, 7, [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) k.ball(0.036, s * 0.11, 1.87, 0.27, C.dark, FIX, [1, 1, 1], 6).tube(0.02, 0.03, 0.8, s * 0.7, 1.4, 0, "#5b4334", FIX, 5, [0, 0, s * -1.05]);
  for (const y of [1.08, 1.25, 1.4]) k.ball(0.036, 0, y, 0.4 - Math.abs(y - 1.22) * 0.25, C.dark, FIX, [1, 1, 1], 6);
  k.tube(0.33, 0.33, 0.05, 0, 2.02, 0, C.dark, FIX, 14).tube(0.2, 0.22, 0.36, 0, 2.21, 0, C.dark, FIX, 14).tube(0.224, 0.228, 0.08, 0, 2.1, 0, "#ffffff", COAT, 14);
  return k.build();
}
export function bench() {
  const k = new Kit();
  for (const s of [-1, 1]) k.box(0.08, 0.44, 0.5, s * 0.72, 0.22, 0, "#2c3a44", FIX).box(0.07, 0.52, 0.08, s * 0.72, 0.68, -0.23, "#2c3a44", FIX);
  for (let i = 0; i < 3; i++) k.box(1.7, 0.05, 0.13, 0, 0.475, -0.16 + i * 0.16, "#ffffff", COAT, 0.012);
  for (let i = 0; i < 2; i++) k.box(1.7, 0.13, 0.05, 0, 0.68 + i * 0.18, -0.175, "#ffffff", COAT, 0.012);
  k.box(1.5, 0.12, 0.42, 0.04, 0.54, 0, C.snow, FIX, 0.055);
  return k.build();
}
export function sledge() {
  const k = new Kit();
  for (const s of [-1, 1]) {
    k.box(1.25, 0.06, 0.06, 0, 0.05, s * 0.24, "#3a4654", FIX);
    k.add(new THREE.TorusGeometry(0.17, 0.03, 6, 8, Math.PI / 2 + 0.4).rotateZ(-Math.PI / 2), "#3a4654", FIX, [0.625, 0.22, s * 0.24]);
    for (const x of [-0.4, 0.4]) k.box(0.05, 0.22, 0.05, x, 0.18, s * 0.24, C.wood, FIX);
  }
  for (let i = 0; i < 4; i++) k.box(1.2, 0.045, 0.13, 0, 0.31, -0.225 + i * 0.15, "#ffffff", COAT, 0.01);
  return k.build();
}
export function fence() {
  const k = new Kit();
  for (const y of [0.3, 0.66]) k.box(2, 0.07, 0.05, 0, y, 0, C.white, FIX);
  for (let i = 0; i < 7; i++) k.box(0.13, 0.86, 0.045, -0.87 + i * 0.29, 0.45, 0.06, C.white, FIX, 0.015);
  k.box(1.98, 0.09, 0.14, 0, 0.75, -0.004, C.snow, FIX, 0.04);
  return k.build();
}
export function drift() {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 2).deleteAttribute("uv").deleteAttribute("normal"), 0.001);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + 0.12 * Math.sin(p.getZ(i) * 4)), Math.max(-0.1, p.getY(i)) * 0.42, p.getZ(i) * (0.8 + 0.12 * Math.cos(p.getX(i) * 5)));
  g.computeVertexNormals();
  return new Kit().add(g, C.snow, FIX).build();
}
export function rock() {
  const g = new THREE.DodecahedronGeometry(0.7, 0).scale(1.2, 0.75, 0.95);
  return new Kit().add(g, "#8c97a8", FIX, [0, 0.3, 0], [0.2, 0.5, 0.1]).ball(0.56, 0.02, 0.62, 0, C.snow, FIX, [1.15, 0.45, 0.9], 9).build();
}
export function mailbox() {
  const k = new Kit();
  k.box(0.09, 1, 0.09, 0, 0.5, 0, C.white, FIX).box(0.26, 0.24, 0.46, 0, 1.12, 0, "#ffffff", COAT, 0.05).box(0.03, 0.2, 0.05, 0.15, 1.26, 0.05, C.gold, FIX).box(0.3, 0.1, 0.48, 0, 1.27, 0, C.snow, FIX, 0.045);
  return k.build();
}
/** Stockings hung out along a short line between two posts. */
export function stockings() {
  const k = new Kit();
  for (const s of [-1, 1]) k.box(0.09, 1.6, 0.09, s * 1.1, 0.8, 0, C.wood, FIX, 0.02);
  k.box(2.2, 0.03, 0.03, 0, 1.5, 0, "#d9c9ae", FIX);
  [C.red, C.green, "#5aa5d6", C.gold].forEach((c, i) => {
    const x = -0.72 + i * 0.48;
    k.box(0.17, 0.4, 0.1, x, 1.22, 0, c, FIX, 0.035).box(0.3, 0.15, 0.104, x + 0.065, 1.0, 0, c, FIX, 0.05).box(0.21, 0.11, 0.13, x, 1.43, 0, C.snow, FIX, 0.035);
  });
  return k.build();
}
export function postOf(h: number) {
  const k = new Kit();
  k.tube(0.07, 0.1, h, 0, h / 2, 0, "#2c3a44", FIX, 8).ball(0.14, 0, h + 0.08, 0, C.gold, FIX, [1, 1, 1], 10);
  return k.build();
}

/* ───────────── street furniture and greenery ───────────── */

const IRON = "#2c3a44";

export function litterBin() {
  const k = new Kit();
  k.tube(0.24, 0.2, 0.72, 0, 0.4, 0, IRON, FIX, 10).tube(0.26, 0.26, 0.07, 0, 0.78, 0, C.gold, FIX, 10).tube(0.11, 0.15, 0.06, 0, 0.03, 0, IRON, FIX, 10);
  for (const y of [0.26, 0.54]) k.tube(0.245, 0.24, 0.035, 0, y, 0, C.gold, FIX, 10);
  return k.ball(0.23, 0, 0.8, 0, C.snow, FIX, [1, 0.42, 1], 10).build();
}
/** A round red pillar box. */
export function pillarBox() {
  const k = new Kit();
  k.tube(0.33, 0.35, 0.16, 0, 0.08, 0, C.dark, FIX, 16).tube(0.28, 0.28, 1.2, 0, 0.75, 0, C.red, FIX, 16).tube(0.34, 0.34, 0.09, 0, 1.38, 0, C.red, FIX, 16);
  k.box(0.27, 0.05, 0.05, 0, 1.17, 0.265, C.dark, FIX).box(0.2, 0.26, 0.04, 0, 0.88, 0.268, C.white, FIX, 0.01).box(0.3, 0.44, 0.03, 0, 0.42, 0.262, "#8c1f28", FIX);
  return k.ball(0.33, 0, 1.4, 0, C.snow, FIX, [1, 0.5, 1], 14).build();
}
/** A finger post: painted arrows pointing down the streets. */
export function signpost() {
  const k = new Kit();
  k.tube(0.06, 0.08, 2.9, 0, 1.45, 0, IRON, FIX, 8).ball(0.12, 0, 2.95, 0, C.gold, FIX, [1, 1, 1], 8).ball(0.12, 0, 3.02, 0, C.snow, FIX, [1, 0.6, 1], 8);
  [[2.6, 0.3, C.red], [2.28, 1.9, "#1f7f86"], [1.96, 3.5, C.green], [1.64, 5.0, "#d9a02b"]].forEach(([y, turn, c]) => {
    k.frame = move(0, y as number, 0, turn as number);
    k.add(solid([[0.04, -0.12], [0.98, -0.12], [1.16, 0], [0.98, 0.12], [0.04, 0.12]], 0.05), c as string, FIX);
    k.box(0.72, 0.03, 0.062, 0.52, 0, 0, C.white, FIX).box(0.92, 0.06, 0.09, 0.5, 0.145, 0, C.snow, FIX, 0.025);
  });
  return k.build();
}
/** A wooden tub with a clipped bush, berries and a dusting of snow. */
export function planter() {
  const k = new Kit();
  k.box(0.62, 0.46, 0.62, 0, 0.23, 0, "#ffffff", COAT, 0.03);
  for (const y of [0.1, 0.37]) k.box(0.66, 0.05, 0.66, 0, y, 0, IRON, FIX);
  k.box(0.54, 0.05, 0.54, 0, 0.465, 0, C.snow, FIX).tube(0.05, 0.05, 0.3, 0, 0.6, 0, "#5b4334", FIX, 6).ball(0.33, 0, 0.93, 0, C.green, FIX, [1, 1, 1], 11).ball(0.25, 0, 1.12, 0, C.snow, FIX, [1, 0.52, 1], 10);
  for (let i = 0; i < 9; i++) k.ball(0.04, Math.cos(i * 0.7) * 0.32, 0.86 + (i % 3) * 0.09, Math.sin(i * 0.7) * 0.32, C.red, FIX, [1, 1, 1], 5);
  return k.build();
}
/** Split logs stacked between two posts, under snow. */
export function woodPile() {
  const k = new Kit();
  const r = seeded(8);
  for (const s of [-1, 1]) k.box(0.08, 0.95, 0.5, s * 0.92, 0.47, 0, C.wood, FIX);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 7 - (row % 2); i++) {
      const [x, y, q] = [-0.72 + i * 0.24 + (row % 2) * 0.12, 0.12 + row * 0.205, 0.098 + r() * 0.018];
      const len = 0.56 + r() * 0.08;
      k.tube(q, q, len, x, y, 0, r() > 0.5 ? "#7a5236" : "#6a4630", FIX, 7, [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1]) k.tube(q * 0.84, q * 0.84, 0.012, x, y, s * (len / 2 + 0.003), "#dcb685", FIX, 7, [Math.PI / 2, 0, 0]);
    }
  return k.box(1.86, 0.17, 0.66, 0, 0.94, 0, C.snow, FIX, 0.075).build();
}
/** A winter tree without leaves: trunk, boughs and twigs, each with snow along its top. */
export function bareTree() {
  const k = new Kit();
  const r = seeded(17);
  const up = new THREE.Vector3(0, 1, 0);
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, thick: number, depth: number) => {
    const to = from.clone().addScaledVector(dir, len);
    const m = new THREE.Matrix4().compose(from.clone().lerp(to, 0.5), new THREE.Quaternion().setFromUnitVectors(up, dir), new THREE.Vector3(1, 1, 1));
    k.add(new THREE.CylinderGeometry(thick * 0.66, thick, len, depth > 1 ? 4 : 6).applyMatrix4(m), depth > 1 ? "#86695a" : "#75594a", FIX);
    if (depth && dir.y < 0.9) k.add(new THREE.CylinderGeometry(thick * 0.5, thick * 0.72, len * 0.86, 4).applyMatrix4(m).translate(0, thick * 1.05, 0), C.snow, FIX);
    if (depth === 3) return;
    const n = depth === 0 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.9 + depth;
      const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.62 + r() * 0.3).addScaledVector(dir, 0.75).setY(dir.y * 0.7 + 0.12 + r() * 0.2).normalize();
      grow(from.clone().lerp(to, i === 0 ? 0.98 : 0.62 + r() * 0.34), out, len * (0.56 + r() * 0.14), thick * 0.56, depth + 1);
    }
  };
  grow(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0.03, 1, 0.02).normalize(), 2.3, 0.2, 0);
  return k.build();
}
export function shrub() {
  const k = new Kit();
  [[0, 0.3, 0, 0.36], [0.32, 0.22, 0.05, 0.26], [-0.3, 0.24, -0.04, 0.28]].forEach(([x, y, z, q]) => k.ball(q, x, y, z, "#ffffff", COAT, [1, 0.95, 1], 9).ball(q * 0.82, x, y + q * 0.5, z, C.snow, FIX, [1, 0.55, 1], 8));
  for (let i = 0; i < 8; i++) k.ball(0.035, -0.4 + i * 0.115, 0.2 + (i % 3) * 0.08, 0.27 + (i % 2) * 0.05, C.red, FIX, [1, 1, 1], 5);
  return k.build();
}
/** A railway signal: arm raised, lamp lit. */
export function railSignal() {
  const k = new Kit();
  k.tube(0.07, 0.1, 4.2, 0, 2.1, 0, C.white, FIX, 8).box(0.3, 0.3, 0.3, 0, 0.12, 0, C.stoneDark, FIX, 0.04).tube(0.02, 0.12, 0.3, 0, 4.35, 0, C.red, FIX, 8);
  k.box(1.15, 0.24, 0.05, 0.6, 4.0, 0.1, C.red, FIX, 0.01, [0, 0, 0.5]).box(0.16, 0.25, 0.056, 0.95, 4.19, 0.1, C.white, FIX, 0, [0, 0, 0.5]);
  for (const s of [-1, 1]) k.ball(0.1, -0.16, 3.62 + s * 0.13, 0.08, s > 0 ? "#ff6a5a" : "#8dffb4", GLASS, [1, 1, 0.6], 9);
  k.box(0.27, 0.58, 0.1, -0.16, 3.62, 0.0, IRON, FIX, 0.02);
  for (let i = 0; i < 9; i++) k.box(0.3, 0.025, 0.025, 0, 0.5 + i * 0.36, -0.1, IRON, FIX);
  return k.build();
}
