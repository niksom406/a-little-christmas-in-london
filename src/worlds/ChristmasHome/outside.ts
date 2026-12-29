import * as THREE from "three";
import { glow, rng, skyMaterial } from "@/lib/materials";
import { ROOM } from "./plan";

/**
 * London through the window: real houses at real distances, so they slide past each other as you move your head. It is
 * night and far away, so it is drawn in its own colours and the lights of the room never touch it.
 */
const SKY = new THREE.Color("#141c3d");
export function outside(high: boolean) {
  const out = new THREE.Group();
  const r = rng(1843);
  const pos: number[] = [];
  const col: number[] = [];
  const C = new THREE.Color();
  /** Adds a shape in moonlight: snow on whatever faces up, dark below, paler with distance. */
  const add = (g: THREE.BufferGeometry, c: string, snow = true) => {
    const q = g.index ? g.toNonIndexed() : g;
    q.computeVertexNormals();
    const [p, n] = [q.attributes.position, q.attributes.normal];
    for (let i = 0; i < p.count; i++) {
      const up = n.getY(i);
      C.set(c).multiplyScalar(0.62 + 0.3 * n.getX(i) + 0.22 * n.getZ(i));
      if (snow && up > 0.35) C.set("#8fa3cf").multiplyScalar(0.62 + 0.3 * up);
      const away = Math.min(0.86, Math.max(0, (-p.getZ(i) - 20) / 150));
      C.lerp(SKY, away);
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      col.push(C.r, C.g, C.b);
    }
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, snow = true) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, snow);
  const lights: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const pane = (x: number, y: number, z: number, w: number, h: number, k: number, c = "#ffb45c") => lights.push({ m: new THREE.Matrix4().makeScale(w, h, 1).setPosition(x, y, z), c: new THREE.Color(c).multiplyScalar(k) });

  const G = -1.1; // the street lies lower than the floor
  const ground = new THREE.PlaneGeometry(260, 130, 1, 20).rotateX(-Math.PI / 2).translate(0, G, ROOM.z0 - 66);
  add(ground, "#6478ad", true);

  /* terraces: across the square, and further streets behind them */
  const house = (x: number, z: number, w: number, h: number, c: string, lit: number) => {
    const d = 7;
    box(w - 0.06, h, d, x, G + h / 2, z - d / 2, c);
    const roof = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.1, 0), new THREE.Vector2(w / 2 + 0.1, 0), new THREE.Vector2(w / 2 - 0.4, 2), new THREE.Vector2(-w / 2 + 0.4, 2)]);
    add(new THREE.ExtrudeGeometry(roof, { depth: d, bevelEnabled: false }).translate(x, G + h, z - d), "#2a2f45");
    box(w - 0.7, 0.35, 1.6, x, G + h + 0.7, z + 0.02 - 0.7, "#8fa3cf");
    box(w + 0.1, 0.22, 0.4, x, G + h, z + 0.08, "#a99c88");
    for (const s of [-0.3, 0.32]) box(0.8, 1.7, 0.7, x + s * w, G + h + 2.3, z - 3, "#4c3530");
    const cols = Math.max(2, Math.round(w / 1.75));
    for (let f = 0; f < Math.floor((h - 0.6) / 2.75); f++) for (let i = 0; i < cols; i++) {
      const wx = x + ((i + 0.5) / cols - 0.5) * w;
      const wy = G + 1.7 + f * 2.75;
      box(1.12, 0.12, 0.2, wx, wy - 0.95, z + 0.1, "#a99c88");
      if (r() > lit) pane(wx, wy, z + 0.03, 0.9, 1.6, 0.05, "#7d92c8");
      else pane(wx, wy, z + 0.03, 0.9, 1.6, 0.55 + r() * 0.62, ["#ffb45c", "#ffc67c", "#ff9f45"][Math.floor(r() * 3)]);
    }
  };
  const PAINT = ["#5b3327", "#6b4230", "#4a2c26", "#74604c", "#5f4a3c", "#3f3a48"];
  for (const [z, x0, x1, lo, hi, lit] of [[-44, -44, 52, 5.4, 7.2, 0.74], [-64, -60, 70, 7.6, 9.4, 0.6], [-92, -84, 96, 9.5, 12.6, 0.5]]) {
    for (let x = x0; x < x1; ) {
      const w = 4.6 + r() * 3;
      // a gap in the middle, where the street runs down to the river and the clock can be seen
      if (Math.abs(x + w / 2 - street(z)) > 3.6 + w / 2 - 1.6) house(x + w / 2, z - r() * 0.7, w, lo + r() * (hi - lo), PAINT[Math.floor(r() * 6)], lit);
      x += w;
    }
  }

  /* the clock tower, at the end of that street */
  const [bx, bz] = [street(-112), -112];
  const G0 = G;
  const ben = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, snow = true) => add(new THREE.BoxGeometry(w * WIDER, h, d * WIDER).translate((x - bx) * WIDER, y, (z - bz) * WIDER).scale(SMALL, SMALL, SMALL).translate(bx, G0, bz), c, snow);
  const S = "#8a7350";
  ben(5.6, 32, 5.6, bx, 16, bz, S, false);
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) ben(0.35, 29, 0.3, bx + i * 1.15, 15, bz + 2.9 * s, "#a88d62", false);
  ben(6.8, 7, 6.8, bx, 35, bz, "#9b8259", false), ben(7.4, 0.6, 7.4, bx, 31.6, bz, "#c0a26f"), ben(7.4, 0.6, 7.4, bx, 38.8, bz, "#c0a26f");
  const spire = (r0: number, h: number, y: number) => add(new THREE.ConeGeometry(r0 * WIDER, h, 4).rotateY(Math.PI / 4).translate(0, y, 0).scale(SMALL, SMALL, SMALL).translate(bx, G0, bz), "#2c3a4c");
  spire(5, 5, 41.6), ben(3.2, 2.4, 3.2, bx, 44, bz, "#9b8259", false), spire(2.5, 8, 49);
  for (let i = -2; i <= 2; i++) pane(bx + i * 0.6 * WIDER * SMALL, G0 + 44 * SMALL, bz + 1.65 * WIDER * SMALL, 0.34 * WIDER * SMALL, 1.7 * SMALL, 1.1, "#b8e07a");

  /* bare trees with snow along their branches */
  const tree = (x: number, z: number, s: number) => {
    const limb = (from: THREE.Vector3, dir: THREE.Vector3, len: number, thick: number, depth: number) => {
      const to = from.clone().addScaledVector(dir, len);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const mid = from.clone().lerp(to, 0.5);
      add(new THREE.CylinderGeometry(thick * 0.62, thick, len, depth > 2 ? 6 : 4).applyQuaternion(q).translate(mid.x, mid.y, mid.z), "#2b2430", false);
      if (depth < 4) add(new THREE.CylinderGeometry(thick * 0.5, thick * 0.72, len, 4).applyQuaternion(q).translate(mid.x, mid.y + thick * 0.55, mid.z), "#a9bbe4", false);
      if (!depth) return;
      const n = depth > 3 ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.28 + r() * 1.4;
        const spread = 0.42 + r() * 0.42;
        const d = dir.clone().addScaledVector(new THREE.Vector3(Math.cos(a), 0.25, Math.sin(a)), spread).normalize();
        limb(from.clone().lerp(to, 0.62 + r() * 0.38), d, len * (0.58 + r() * 0.18), thick * 0.56, depth - 1);
      }
    };
    limb(new THREE.Vector3(x, G, z), new THREE.Vector3(0.03, 1, 0).normalize(), 2.7 * s, 0.17 * s, high ? 4 : 3);
  };
  tree(-1.9, -14.5, 1.15);
  tree(8.4, -26, 1.2);
  tree(-8, -23, 1.2);
  tree(15, -30, 1.2);
  tree(-5.6, -11.5, 0.9);

  /* street lamps, railings, and small firs by the houses */
  const lamps: number[] = [];
  for (const [x, z] of [[-0.6, -16], [-5.6, -22], [9.6, -23], [2.6, -37], [-10, -38], [15, -38], [12.4, -60]]) {
    box(0.09, 2.9, 0.09, x, G + 1.45, z, "#14151d", false), box(0.34, 0.07, 0.34, x, G + 3.52, z, "#14151d");
    pane(x, G + 3.2, z + 0.02, 0.24, 0.42, 3.4, "#ffc878");
    lamps.push(x, G + 3.2, z);
  }
  for (let x = -16; x < 20; x += 0.34) if (Math.abs(x - DOORPATH) > 1.1) box(0.035, 0.95, 0.035, x, G + 0.47, -10.4, "#0d0e16", false);
  for (const [a, b] of [[-16, DOORPATH - 1.1], [DOORPATH + 1.1, 20]]) box(b - a, 0.06, 0.07, (a + b) / 2, G + 0.92, -10.4, "#0d0e16");
  for (let i = 0; i < 16; i++) add(new THREE.ConeGeometry(0.9 + r() * 0.5, 2.6 + r() * 1.6, 7).translate(-24 + i * 3.6 + r(), G + 1.4, -42 + r()), "#1b3a30");
  // steps outside the front door
  box(2.6, 1.02, 1.6, DOORPATH, G + 0.52, ROOM.z0 - 1.16, "#8f8a86"), box(2.6, 0.66, 0.5, DOORPATH, G + 0.33, ROOM.z0 - 2.2, "#8f8a86"), box(2.6, 0.33, 0.5, DOORPATH, G + 0.17, ROOM.z0 - 2.7, "#8f8a86");

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  out.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));

  const panes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), lights.length);
  lights.forEach((l, i) => (panes.setMatrixAt(i, l.m), panes.setColorAt(i, l.c)));
  out.add(panes);

  /* the clock's face */
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const q = c.getContext("2d")!;
  q.fillStyle = "#fff0c4";
  q.beginPath(), q.arc(128, 128, 126, 0, 7), q.fill();
  q.strokeStyle = "#3a2c1c";
  q.lineWidth = 8;
  q.beginPath(), q.arc(128, 128, 118, 0, 7), q.stroke();
  const now = new Date();
  const hand = (a: number, l: number, w: number) => (q.lineWidth = w, q.beginPath(), q.moveTo(128, 128), q.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l), q.stroke());
  for (let i = 0; i < 12; i++) q.lineWidth = 7, q.beginPath(), q.moveTo(128 + Math.sin(i * 0.5236) * 92, 128 - Math.cos(i * 0.5236) * 92), q.lineTo(128 + Math.sin(i * 0.5236) * 110, 128 - Math.cos(i * 0.5236) * 110), q.stroke();
  hand((((now.getHours() % 12) + now.getMinutes() / 60) / 12) * 6.2832, 60, 14), hand((now.getMinutes() / 60) * 6.2832, 92, 9);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.CircleGeometry(3.05 * WIDER * SMALL, 40), new THREE.MeshBasicMaterial({ map, color: glow("#fff0c4", 1.25), toneMapped: false, fog: false }));
  face.position.set(bx, G + 35.2 * SMALL, bz + 3.5 * WIDER * SMALL);
  out.add(face);

  /* sky */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 24, 12), skyMaterial("#060b20", "#1c2752", "#4a3850"));
  out.add(sky);
  out.traverse((o) => (o.raycast = () => {}));
  return { group: out, lamps };
}
const DOORPATH = -3.55;
/** The street that runs away from the window, as seen from the middle of the room, and the tower at the end of it. */
const street = (z: number) => 1.95 + 0.17 * (-z - 6.2);
const SMALL = 0.36;
const WIDER = 1.35;
