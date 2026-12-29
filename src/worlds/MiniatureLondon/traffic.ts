import * as THREE from "three";
import { HUE, S, lit } from "../ChristmasMarket/surface";
import { Kit, solid } from "../WinterVillage/kit";
import { ONE, Shadows } from "../WinterVillage/moving";
import { pack } from "../ChristmasMarket/material";
import { bakeZones, copies, pane } from "./city";
import { RING, ZONE, beside, deck } from "./plan";

/** Red buses and black cabs, going round over both bridges, on the left. */

const UP = new THREE.Vector3(0, 1, 0);
const LANE = 1.7;
/** A double-decker, its nose towards +z. Its lights inside come on last of all. */
function bus(k: Kit) {
  const [R, L, W] = ["#c4161f", 7.4, 2.04];
  k.box(W, 1.62, L, 0, 1.14, 0, R, S.gloss, 0.12).box(W, 1.72, L - 0.1, 0, 3.02, -0.02, R, S.gloss, 0.16).box(W + 0.02, 0.1, L, 0, 2.05, 0, HUE.cream, S.satin).box(W + 0.02, 0.07, L - 0.06, 0, 0.62, 0, HUE.cream, S.satin);
  k.box(W - 0.2, 0.12, L - 0.4, 0, 3.92, -0.02, HUE.snow, S.sugar, 0.05).box(W - 0.3, 0.3, L - 0.2, 0, 0.32, 0, "#15161a", S.matt);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) k.box(0.03, 0.66, 0.98, s * (W / 2 + 0.004), 3.14, -2.9 + i * 1.13, "#fff0d2", pane(i * 3 + 4, 0.9)), i < 5 && k.box(0.03, 0.7, 0.98, s * (W / 2 + 0.004), 1.42, -2.35 + i * 1.13, "#fff0d2", pane(i * 5 + 2, 0.9));
    k.box(0.02, 0.36, 3.6, s * (W / 2 + 0.012), 2.42, 0, "#f3e6cd", S.satin).box(0.025, 0.16, 2.9, s * (W / 2 + 0.014), 2.42, 0, "#1f5a3a", S.satin);
    // a garland under the upper windows
    for (let i = 0; i < 26; i++) k.add(new THREE.ConeGeometry(0.07, 0.2, 4), i % 2 ? HUE.green : HUE.pine, S.leaf, [s * (W / 2 + 0.04), 2.74 + 0.05 * Math.sin(i * 1.2), -3.3 + i * 0.265], [1.5, 0, i]);
    for (let i = 0; i < 13; i++) k.ball(0.035, s * (W / 2 + 0.09), 2.71 + 0.05 * Math.sin(i * 2.4), -3.2 + i * 0.53, ["#ffcf85", "#ff5a4d", "#66d08a"][i % 3], lit(1.7), [1, 1, 1], 6);
    for (const z of [-2.35, 2.35]) k.add(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 16).rotateZ(Math.PI / 2), "#111216", S.matt, [s * (W / 2 - 0.1), 0.46, z]).add(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 12).rotateZ(Math.PI / 2), "#b9bec8", S.brass, [s * (W / 2 - 0.09), 0.46, z]);
  }
  // front: windscreens, the destination in lights, a wreath on the radiator
  k.box(W - 0.3, 0.78, 0.03, 0, 1.52, L / 2 + 0.004, "#fff0d2", pane(4, 0.65)).box(0.05, 0.8, 0.06, 0, 1.52, L / 2, R, S.gloss).box(W - 0.3, 0.72, 0.03, 0, 3.16, L / 2 - 0.052, "#fff0d2", pane(9, 0.8)).box(0.05, 0.74, 0.06, 0, 3.16, L / 2 - 0.06, R, S.gloss);
  k.box(1.3, 0.3, 0.04, 0, 2.42, L / 2 - 0.03, "#101114", S.matt).box(0.95, 0.13, 0.02, 0.05, 2.42, L / 2 - 0.004, "#ffc04d", lit(1.4)).box(0.9, 0.5, 0.05, 0, 0.82, L / 2 + 0.01, "#191a1f", S.iron);
  k.add(new THREE.TorusGeometry(0.2, 0.065, 5, 14), HUE.green, S.leaf, [0, 0.9, L / 2 + 0.07]).box(0.22, 0.12, 0.06, 0, 0.7, L / 2 + 0.1, HUE.gold, S.satin);
  k.box(1.0, 0.8, 0.03, 0.3, 1.5, -L / 2 - 0.004, "#fff0d2", pane(7, 0.8)).box(W - 0.4, 0.66, 0.03, 0, 3.14, -L / 2 + 0.035, "#fff0d2", pane(1, 0.8));
}
/** A black cab with its orange light, and a present tied on top. */
function cab(k: Kit) {
  const B = "#0d0e12";
  k.box(1.6, 0.62, 3.9, 0, 0.66, 0, B, S.gloss, 0.14).add(solid([[-1.55, 0], [-1.35, 0.62], [-0.9, 0.78], [0.55, 0.78], [1.02, 0.06], [1.02, 0]], 1.5, 0.05).rotateY(-Math.PI / 2), B, S.gloss, [0, 0.94, 0]);
  for (const s of [-1, 1]) {
    k.box(0.02, 0.44, 0.86, s * 0.76, 1.32, -0.72, "#aab8d4", pane(3, 0.3)).box(0.02, 0.44, 0.7, s * 0.76, 1.32, 0.16, "#aab8d4", pane(6, 0.3));
    k.ball(0.13, s * 0.56, 0.78, 1.94, "#fff4d6", S.glass, [1, 1, 0.4], 10).box(0.2, 0.12, 0.04, s * 0.58, 0.8, -1.94, "#7a1016", S.gloss);
    for (const z of [-1.2, 1.25]) k.add(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14).rotateZ(Math.PI / 2), "#111216", S.matt, [s * 0.72, 0.34, z]).add(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10).rotateZ(Math.PI / 2), "#c9ced6", S.brass, [s * 0.72, 0.34, z]);
  }
  k.add(new THREE.BoxGeometry(1.34, 0.56, 0.02), "#aab8d4", pane(3, 0.3), [0, 1.35, 0.85], [-0.6, 0, 0]).box(1.2, 0.4, 0.02, 0, 1.36, -1.45, "#aab8d4", pane(3, 0.3), 0, [0.3, 0, 0]);
  k.box(0.5, 0.36, 0.06, 0, 0.72, 1.95, "#c9ced6", S.brass, 0.02).box(1.62, 0.1, 0.12, 0, 0.42, 1.94, "#c9ced6", S.brass).box(1.62, 0.1, 0.12, 0, 0.42, -1.94, "#c9ced6", S.brass);
  k.box(0.72, 0.5, 0.62, 0, 2.0, -0.55, HUE.red, S.satin, 0.03).box(0.74, 0.51, 0.1, 0, 2.0, -0.55, HUE.gold, S.foil).box(0.1, 0.51, 0.64, 0, 2.0, -0.55, HUE.gold, S.foil).box(1.1, 0.06, 1.1, 0, 1.75, -0.2, HUE.snow, S.sugar, 0.02);
}
/** What always shines, dark city or not: headlamps, tail lamps, the cab's sign. */
const lampsOf = (kind: "bus" | "cab") => {
  const k = new Kit();
  if (kind === "bus") for (const s of [-1, 1]) k.ball(0.12, s * 0.74, 0.86, 3.72, "#fff0c4", lit(1.9), [1, 1, 0.4], 9).box(0.12, 0.2, 0.04, s * 0.84, 0.98, -3.72, "#ff2a1e", lit(1.3));
  else {
    for (const s of [-1, 1]) k.ball(0.1, s * 0.56, 0.78, 1.985, "#fff0c4", lit(1.9), [1, 1, 0.3], 8).box(0.16, 0.08, 0.03, s * 0.58, 0.8, -1.965, "#ff2a1e", lit(1.3));
    k.box(0.44, 0.15, 0.16, 0, 1.83, 0.5, "#ff9d2e", lit(1.5), 0.03);
  }
  return k.build();
};

interface Car { bus: boolean; i: number; s: number; dir: 1 | -1; v: number; p: THREE.Vector3; q: THREE.Quaternion; turn: number }
export class Traffic {
  readonly group = new THREE.Group();
  readonly list: Car[] = [];
  private meshes: Record<"bus" | "cab", THREE.InstancedMesh[]>;
  constructor(low: boolean) {
    const [buses, cabs] = low ? [2, 3] : [3, 6];
    const make = (kind: "bus" | "cab", n: number) => {
      const k = new Kit();
      (kind === "bus" ? bus : cab)(k);
      const zero = () => ({ m: new THREE.Matrix4(), zone: ZONE.all as number });
      const glow = [[0, 2.5, 3.2], [0, 2.5, -3.2], [2.2, 2.4, 0], [-2.2, 2.4, 0]].map(([x, y, z]) => ({ x, y, z, k: 0.5, reach: 4, zone: 0 }));
      const both = [copies(pack(bakeZones(k.build(), glow, 0, true)), Array.from({ length: n }, zero)), copies(pack(bakeZones(lampsOf(kind), [], 0, true)), Array.from({ length: n }, () => ({ ...zero(), zone: ZONE.always })))];
      for (const m of both) (m.frustumCulled = false), this.group.add(m);
      return both;
    };
    this.meshes = { bus: make("bus", buses), cab: make("cab", cabs) };
    const all = buses + cabs;
    const add = (isBus: boolean, i: number, n: number) => {
      const dir = n % 2 ? -1 : 1;
      this.list.push({ bus: isBus, i, dir, s: ((n + (dir < 0 ? 0.35 : 0)) / all) * RING.length + 40, v: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), turn: 0 });
    };
    // buses spread out among the cabs
    let [b, c] = [0, 0];
    for (let n = 0; n < all; n++) b < buses && n % Math.floor(all / buses) === 0 ? add(true, b++, n) : c < cabs ? add(false, c++, n) : add(true, b++, n);
  }
  tick(dt: number, me: THREE.Vector3 | null, shade: Shadows) {
    for (const c of this.list) {
      // room to the one in front, and to anybody standing in the road
      let gap = 60;
      for (const o of this.list) if (o !== c && o.dir === c.dir) gap = Math.min(gap, (((o.s - c.s) * c.dir) % RING.length + RING.length) % RING.length - (o.bus ? 3.7 : 2) - (c.bus ? 3.7 : 2));
      if (me) {
        const q = RING.near(me.x, me.z);
        const lane = q.d * c.dir;
        const ahead = (((q.s - c.s) * c.dir) % RING.length + RING.length) % RING.length;
        if (lane > -0.1 && lane < 3.3) gap = Math.min(gap, ahead - (c.bus ? 4.6 : 3));
        // a walker alongside: let them out before moving on
        if (lane > 0.2 && lane < 3.2 && ahead > RING.length - (c.bus ? 4 : 2.4)) gap = 0;
      }
      const want = Math.min(c.bus ? 4.6 : 5.6, Math.max(0, (gap - 1.2) * 0.8));
      c.v += (want - c.v) * (1 - Math.exp(-dt * (want < c.v ? 4 : 0.9)));
      c.s = (c.s + c.v * c.dir * dt + RING.length) % RING.length;
      const reach = c.bus ? 2.35 : 1.2;
      const at = (s: number) => ((q) => new THREE.Vector3(q.x, deck(((s % RING.length) + RING.length) % RING.length), q.z))(beside(RING, s, LANE * c.dir));
      const [front, back] = [at(c.s + reach * c.dir), at(c.s - reach * c.dir)];
      c.p.addVectors(front, back).multiplyScalar(0.5);
      const d = front.sub(back);
      c.turn = Math.atan2(d.x, d.z);
      c.q.setFromAxisAngle(UP, c.turn).multiply(TILT.setFromAxisAngle(X, -Math.atan2(d.y, Math.hypot(d.x, d.z))));
      M.compose(c.p, c.q, ONE);
      for (const m of this.meshes[c.bus ? "bus" : "cab"]) m.setMatrixAt(c.i, M), (m.instanceMatrix.needsUpdate = true);
      shade.put(c.p.x, c.p.z, c.bus ? 1.7 : 1.3, c.bus ? 4.6 : 2.6, c.turn);
    }
  }
  /** Nobody walks through a bus: puts somebody beside it. */
  keepOff(p: { x: number; z: number }, r = 0.3) {
    let moved = false;
    for (const c of this.list) {
      const [x, z, sin, cos] = [p.x - c.p.x, p.z - c.p.z, Math.sin(c.turn), Math.cos(c.turn)];
      let [a, b] = [x * cos - z * sin, x * sin + z * cos];
      const [w, l] = [(c.bus ? 1.06 : 0.84) + r, (c.bus ? 3.74 : 2) + r];
      if (Math.abs(a) >= w || Math.abs(b) >= l) continue;
      if (w - Math.abs(a) < l - Math.abs(b)) a = Math.sign(a || 1) * w;
      else b = Math.sign(b || 1) * l;
      [p.x, p.z] = [c.p.x + a * cos + b * sin, c.p.z - a * sin + b * cos];
      moved = true;
    }
    return moved;
  }
  /** Upstairs at the front. */
  seat(eye: THREE.Vector3) {
    const c = this.list.find((o) => o.bus)!;
    eye.set(0.1, 3.42, 3.74).applyQuaternion(c.q).add(c.p);
    return c;
  }
}
const [M, X, TILT] = [new THREE.Matrix4(), new THREE.Vector3(1, 0, 0), new THREE.Quaternion()];
