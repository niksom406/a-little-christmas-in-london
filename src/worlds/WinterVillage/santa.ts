import * as THREE from "three";
import { C, COAT, FIX, GLASS, GLOW, Kit } from "./kit";
import { blocks, type Put } from "./look";
import { Dust, ONE, Shadows, angle, chance } from "./moving";
import { FLIGHT } from "./plan";
import { OPENING } from "./timeline";

const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const V = new THREE.Vector3();
const M = new THREE.Matrix4();
const R = new THREE.Matrix4();
const L = new THREE.Matrix4();
const H = new THREE.Matrix4();

function sleigh() {
  const k = new Kit();
  // a curved red body from side profiles, gold runners
  const s = new THREE.Shape();
  s.moveTo(-1.5, 0.55).quadraticCurveTo(-1.95, 1.4, -1.75, 2.0).quadraticCurveTo(-1.35, 1.95, -1.15, 1.5).lineTo(0.55, 1.25).quadraticCurveTo(1.2, 1.35, 1.55, 1.75).quadraticCurveTo(1.85, 1.2, 1.4, 0.75).quadraticCurveTo(1.0, 0.5, 0.4, 0.5).closePath();
  k.add(new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.65), C.red, GLOW, [0, 0, 0], [0, -Math.PI / 2, 0]);
  for (const x of [-0.62, 0.62]) {
    const c = new THREE.CatmullRomCurve3([[-1.9, 0.12], [-1, 0.07], [1.2, 0.07], [1.95, 0.25], [2.15, 0.75], [1.85, 0.95]].map(([z, y]) => new THREE.Vector3(x, y, z)));
    k.add(new THREE.TubeGeometry(c, 24, 0.055, 6), C.gold, GLOW);
    for (const z of [-1, 0, 0.95]) k.box(0.07, 0.55, 0.07, x, 0.34, z, C.gold, GLOW);
  }
  // gold trim on the high back, a lantern on each side
  k.box(1.1, 0.09, 0.05, 0, 1.72, -1.93, C.gold, GLOW, 0.02).box(1.1, 0.09, 0.05, 0, 0.98, -1.88, C.gold, GLOW, 0.02).ball(0.2, 0, 1.36, -1.98, C.gold, GLOW, [1, 1, 0.35], 12);
  for (const x of [-0.84, 0.84]) k.box(0.17, 0.24, 0.17, x, 1.5, -1.5, "#ffe2ae", GLASS, 0.03).box(0.21, 0.05, 0.21, x, 1.65, -1.5, C.gold, GLOW);
  for (const x of [-0.74, 0.74]) k.box(0.04, 0.1, 2.7, x, 0.95, -0.1, C.gold, GLOW, 0.015);
  // Santa, hands on the reins
  k.ball(0.4, 0, 1.55, 0.2, C.red, GLOW, [1, 1.15, 0.9], 16).ring(0.37, 0.05, 0, 1.38, 0.2, C.dark, GLOW, [Math.PI / 2, 0, 0]).box(0.14, 0.1, 0.05, 0, 1.38, 0.58, C.gold, GLOW, 0.01).ring(0.2, 0.09, 0, 1.9, 0.22, C.white, GLOW, [Math.PI / 2, 0, 0]);
  k.ball(0.19, 0, 2.1, 0.24, "#f0c0a4", GLOW, [1, 1.05, 1], 14).ball(0.2, 0, 1.98, 0.32, C.white, GLOW, [0.95, 1.05, 0.75], 12).ball(0.045, 0, 2.11, 0.44, "#e89c86", GLOW, [1, 1, 1], 7);
  for (const q of [-1, 1]) k.ball(0.02, q * 0.07, 2.16, 0.41, "#22242c", GLOW, [1, 1, 1], 6).tube(0.12, 0.1, 0.55, q * 0.4, 1.62, 0.42, C.red, GLOW, 9, [-1.0, 0, q * 0.25]).ball(0.11, q * 0.46, 1.5, 0.7, C.white, GLOW, [1, 1, 1], 8);
  k.ring(0.17, 0.06, 0, 2.24, 0.22, C.white, GLOW, [Math.PI / 2, 0, 0]).add(new THREE.ConeGeometry(0.17, 0.42, 12), C.red, GLOW, [0, 2.45, 0.15], [-0.45, 0, 0]).ball(0.07, 0, 2.6, -0.02, C.white, GLOW, [1, 1, 1], 8);
  // the sack
  k.ball(0.72, 0, 1.75, -0.95, "#7a4a2c", GLOW, [0.85, 1.05, 0.8], 16).ring(0.32, 0.07, 0, 2.38, -0.95, C.gold, GLOW, [Math.PI / 2, 0, 0]);
  [[0.2, 2.5, -0.85, "#1f7f86"], [-0.2, 2.5, -1.05, C.gold], [0.02, 2.62, -0.95, C.red]].forEach(([x, y, z, c], i) => k.box(0.34, 0.34, 0.34, x as number, y as number, z as number, c as string, GLOW, 0.03, [0.2, i, 0.2]));
  return k.build();
}
/* The reindeer, in the parts that move by themselves. */
const FUR = "#8a5d3c";
const HORN = "#d8bf98";
/** Where the head turns on the neck, and the tail and legs on the body. */
const NECK = [0, 1.42, 0.62] as const;
const TAIL = [0, 1.14, -0.5] as const;
const HIP = 0.86;
const KNEE = 0.38;

const trunk = () =>
  new Kit()
    .ball(0.3, 0, 1.0, 0, FUR, GLOW, [0.82, 0.95, 1.75], 14).ball(0.25, 0, 0.93, 0.06, "#b08a62", GLOW, [0.72, 0.9, 1.5], 12).ball(0.17, 0, 1.24, 0.5, FUR, GLOW, [0.82, 1.75, 0.95], 10)
    // a red harness with a bell
    .ring(0.25, 0.045, 0, 1.12, 0.36, C.red, GLOW, [0.35, 0, 0]).ring(0.27, 0.03, 0, 1.0, -0.1, C.red, GLOW).ball(0.05, 0, 0.86, 0.5, C.gold, GLOW, [1, 1, 1], 8).box(0.36, 0.05, 0.5, 0, 1.29, -0.08, C.red, GLOW, 0.02).box(0.38, 0.04, 0.06, 0, 1.3, 0.14, C.gold, GLOW, 0.01)
    .build();
/** The nose is white here: each deer brings its own colour. */
function head() {
  const k = new Kit();
  k.ball(0.14, 0, 0.17, 0.08, FUR, GLOW, [0.85, 0.95, 1.2], 12).ball(0.09, 0, 0.11, 0.25, "#a37a55", GLOW, [0.9, 0.85, 1.15], 10).ball(0.045, 0, 0.14, 0.35, "#ffffff", COAT, [1.1, 0.9, 1], 8);
  for (const s of [-1, 1])
    k.tube(0.014, 0.026, 0.42, s * 0.14, 0.46, -0.02, HORN, GLOW, 6, [-0.2, 0, s * -0.42]).tube(0.01, 0.018, 0.28, s * 0.27, 0.74, -0.02, HORN, GLOW, 6, [0.35, 0, s * -0.12]).tube(0.01, 0.016, 0.2, s * 0.16, 0.53, 0.07, HORN, GLOW, 6, [0.8, 0, 0]).tube(0.01, 0.016, 0.2, s * 0.25, 0.66, -0.12, HORN, GLOW, 6, [-0.8, 0, s * -0.2]);
  return k.build();
}
const ear = () => new Kit().ball(0.075, 0.07, 0.02, 0, FUR, GLOW, [1.35, 0.5, 0.75], 8).ball(0.05, 0.08, 0.02, 0.02, "#d9a98a", GLOW, [1.2, 0.4, 0.6], 7).build();
const tail = () => new Kit().ball(0.085, 0, 0.03, -0.05, FUR, GLOW, [0.75, 1.1, 1], 8).ball(0.07, 0, -0.02, -0.08, C.white, GLOW, [0.8, 1.1, 0.8], 8).build();
const eye = () => new Kit().ball(0.028, 0, 0, 0, "#17130f", FIX, [0.6, 1, 0.9], 8).ball(0.009, 0.013, 0.01, 0.01, "#ffffff", FIX, [1, 1, 1], 5).build();
const thigh = () => new Kit().ball(0.1, 0, -0.06, 0, FUR, GLOW, [0.8, 1.35, 1.1], 8).tube(0.065, 0.042, KNEE, 0, -KNEE / 2, 0, "#7a5033", GLOW, 7).build();
const shin = () => new Kit().tube(0.04, 0.03, 0.4, 0, -0.2, 0, "#7a5033", GLOW, 7).box(0.08, 0.09, 0.11, 0, -0.42, 0.01, C.dark, FIX, 0.02).build();

const HERD = 8;
const SPAN = 2.5; // metres between pairs of reindeer

export class Santa {
  readonly group = new THREE.Group();
  readonly sparkle: Dust;
  readonly at = new THREE.Vector3();
  readonly q = new THREE.Quaternion();
  readonly arrive = OPENING.santa;
  private curve = new THREE.CatmullRomCurve3(FLIGHT.map((p) => new THREE.Vector3(...p)), true, "centripetal");
  private len: number;
  private s = 0;
  private wait = 0;
  /** Metres left of a guided ride, or nothing. */
  private guided: number | null = null;
  private part: Record<"sled" | "trunk" | "head" | "ear" | "tail" | "eye" | "thigh" | "shin" | "gift", THREE.InstancedMesh>;
  private reins: THREE.LineSegments;
  private drop: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null;
  private rest = 4;
  private spill = 0;
  onGift?: () => void;
  onLand?: () => void;
  /** The guided round is over. */
  onBack?: () => void;

  constructor(private chimneys: THREE.Vector3[], private low: boolean) {
    this.sparkle = new Dust(low ? 240 : 520, "#ffc861", { size: 0.2, grow: 0.2, life: 3, rise: -1.8, glow: 3.4, add: true, alpha: 1 });
    this.curve.arcLengthDivisions = 900;
    this.len = this.curve.getLength();
    const make = (g: THREE.BufferGeometry, n: number, tint = (_: number) => new THREE.Color("#ffffff")) =>
      blocks(g, Array.from({ length: n }, (_, i): Put => ({ m: new THREE.Matrix4(), t: [this.arrive, 0, 0], tint: tint(i) })), false);
    this.part = {
      sled: make(sleigh(), 1),
      trunk: make(trunk(), HERD),
      // one of the leaders has a very shiny nose
      head: make(head(), HERD, (i) => (i === 6 ? new THREE.Color(3.2, 0.16, 0.12) : new THREE.Color("#2b2a30"))),
      ear: make(ear(), HERD * 2),
      tail: make(tail(), HERD),
      eye: make(eye(), HERD * 2),
      thigh: make(thigh(), HERD * 4),
      shin: make(shin(), HERD * 4),
      gift: make(new Kit().box(0.55, 0.5, 0.55, 0, 0, 0, C.red, FIX, 0.03).box(0.58, 0.53, 0.13, 0, 0, 0, C.gold, FIX).box(0.13, 0.55, 0.58, 0, 0, 0, C.gold, FIX).ball(0.1, -0.09, 0.31, 0, C.gold, FIX, [1.3, 0.7, 0.8], 8).ball(0.1, 0.09, 0.31, 0, C.gold, FIX, [1.3, 0.7, 0.8], 8).build(), 1),
    };
    this.reins = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(16 * 3), 3)), new THREE.LineBasicMaterial({ color: "#8f1f2c" }));
    this.reins.frustumCulled = false;
    this.group.add(...Object.values(this.part), this.reins, this.sparkle.points);
    this.reset();
  }
  /** Comes in high from the east, so he is already flying when he first appears and crosses the whole village as the opening ends. */
  reset() {
    this.s = this.len * 0.215;
    this.wait = this.spill = 0;
    this.rest = 4;
    this.drop = this.guided = null;
    this.sparkle.clear();
  }
  /** Exactly one round with a passenger, from wherever he is now. */
  guide() {
    this.guided = this.len;
  }
  release() {
    this.guided = null;
  }
  private frame(s: number, out: THREE.Matrix4) {
    const u = (((s % this.len) + this.len) % this.len) / this.len;
    const p = this.curve.getPointAt(u);
    const a = this.curve.getTangentAt(u);
    const b = this.curve.getTangentAt((u + 0.012) % 1);
    const bank = THREE.MathUtils.clamp(angle(Math.atan2(a.x, a.z), Math.atan2(b.x, b.z)) * 1.5, -0.5, 0.5) * Math.min(1, p.y / 8);
    E.set(-Math.asin(a.y), Math.atan2(a.x, a.z), -bank, "YXZ");
    out.compose(p, Q.setFromEuler(E), ONE);
    E.order = "XYZ";
    return p;
  }

  private deer(i: number, t: number, v: number) {
    const go = Math.min(1, v / 5);
    const gait = t * (3 + v * 0.34) * 1.15 + (i >> 1) * 0.9 + (i % 2) * 0.5;
    const seed = i * 2.7;
    const { trunk, head, ear, tail, eye, thigh, shin } = this.part;
    trunk.setMatrixAt(i, R);
    for (let l = 0; l < 4; l++) {
      const fore = l < 2 ? 1 : -1;
      const beat = gait * 2 + (fore > 0 ? 0 : 2.4) + (l % 2) * 0.5;
      // the leg reaches forward straight and folds as it comes back
      M.multiplyMatrices(R, L.makeRotationX(-Math.sin(beat) * 0.7 * go).setPosition((l % 2 ? 1 : -1) * 0.14, HIP, fore * 0.36));
      thigh.setMatrixAt(i * 4 + l, M);
      const fold = (0.12 + 0.95 * Math.max(0, Math.cos(beat))) * go;
      shin.setMatrixAt(i * 4 + l, M.multiply(L.makeRotationX(fore > 0 ? fold : fold * 0.8).setPosition(0, -KNEE, 0)));
    }
    // the head nods against the stride; standing still, it looks about
    const nod = Math.sin(gait * 2 + 1.1) * 0.13 * go + Math.sin(t * 0.7 + seed) * 0.08 * (1 - go);
    const turn = Math.sin(t * 0.45 + seed * 2) * (0.1 + 0.35 * (1 - go));
    H.multiplyMatrices(R, L.makeRotationFromEuler(E.set(nod, turn, 0)).setPosition(...NECK));
    head.setMatrixAt(i, H);
    // a quick blink every few seconds, each in its own time
    const lid = (t + seed * 1.3) % (3.1 + (i % 3) * 0.7);
    const open = lid < 0.16 ? Math.max(0.08, Math.abs(lid / 0.08 - 1)) : 1;
    // ears lie back in the wind and flick now and then
    const flick = Math.max(0, Math.sin(t * 1.3 + seed * 3) - 0.9) * 10 * Math.sin(t * 34);
    for (const s of [0, 1]) {
      const side = s ? 1 : -1;
      ear.setMatrixAt(i * 2 + s, M.multiplyMatrices(H, L.makeRotationFromEuler(E.set(0, side * (0.5 * go) + (side < 0 ? Math.PI : 0), 0.35 + flick * 0.35 * (s === i % 2 ? 1 : 0.2))).setPosition(side * 0.09, 0.25, 0.0)));
      eye.setMatrixAt(i * 2 + s, M.multiplyMatrices(H, L.makeScale(1, open, 1).setPosition(side * 0.112, 0.2, 0.17)));
    }
    tail.setMatrixAt(i, M.multiplyMatrices(R, L.makeRotationFromEuler(E.set(-0.3 * go + Math.sin(gait * 2) * 0.16 * go, Math.sin(t * 6 + seed) * (0.18 + 0.3 * Math.max(0, Math.sin(t * 0.8 + seed))), 0)).setPosition(...TAIL)));
  }

  tick(dt: number, t: number, clock: number, shade: Shadows) {
    this.reins.visible = clock > this.arrive;
    if (clock < this.arrive) return;
    const ahead = Math.min(this.s, this.len - this.s);
    let v = Math.min(21, Math.sqrt(2 * 4.6 * ahead) + 0.35);
    if (ahead < 0.35 && this.wait < (this.guided === null ? 8 : 2.5)) {
      if (!this.wait) this.onLand?.();
      v = 0;
      this.wait += dt;
    } else if (ahead > 20) this.wait = 0;
    this.s = (this.s + v * dt) % this.len;
    if (this.guided !== null && (this.guided -= v * dt) <= 0) {
      this.guided = null;
      this.onBack?.();
    }

    const p = this.frame(this.s, R);
    this.at.copy(p);
    this.q.setFromRotationMatrix(R);
    this.part.sled.setMatrixAt(0, R);
    shade.put(p.x, p.z, 1.3, 2.4, Math.atan2(2 * this.q.y * this.q.w, 1 - 2 * this.q.y ** 2), p.y);
    const line = this.reins.geometry.attributes.position as THREE.BufferAttribute;
    let n = 0;
    const last = [-0.46, 0.46].map((x) => new THREE.Vector3(x, 1.5, 0.75).applyMatrix4(R));
    const pair = new THREE.Matrix4();
    for (let row = 0; row < HERD / 2; row++) {
      this.frame(this.s + 4 + row * SPAN, pair);
      for (let k = 0; k < 2; k++) {
        const go = Math.min(1, v / 5);
        const gait = t * (3 + v * 0.34) * 1.15 + row * 0.9 + k * 0.5;
        R.multiplyMatrices(pair, L.makeRotationX(Math.sin(gait * 2) * 0.05 * go).setPosition((k ? 1 : -1) * 0.62, 0.03 + Math.abs(Math.sin(gait)) * 0.1 * go, 0));
        this.deer(row * 2 + k, t, v);
        const neck = new THREE.Vector3(0, 1.2, 0.4).applyMatrix4(R);
        line.setXYZ(n++, last[k].x, last[k].y, last[k].z);
        line.setXYZ(n++, neck.x, neck.y, neck.z);
        last[k] = neck;
      }
    }
    line.needsUpdate = true;

    // a fine trail of gold, more of it the faster he goes
    this.spill += v * dt * (this.low ? 1.3 : 2.6);
    while (this.spill > 1) {
      this.spill--;
      V.set((chance() - 0.5) * 1.5, 0.15 + chance() * 0.4, -1.8 - chance() * 1.2).applyQuaternion(this.q).add(this.at);
      if (V.y > 1.5) this.sparkle.emit(V.x, V.y, V.z);
    }

    // now and then, a present straight down the nearest chimney
    this.rest -= dt;
    if (!this.drop && this.rest < 0 && p.y > 25) {
      const lead = V.set(0, 0, 1).applyQuaternion(this.q).multiplyScalar(7).add(p);
      const c = this.chimneys.find((q) => (q.x - lead.x) ** 2 + (q.z - lead.z) ** 2 < 36);
      if (c) this.drop = { from: this.at.clone().add(new THREE.Vector3(0, 0.5, 0)), to: c, t: 0 };
    }
    if (this.drop) {
      const d = this.drop;
      d.t += dt;
      const f = Math.min(1, d.t / 1.9);
      const y = d.from.y + (d.to.y - 0.3 - d.from.y) * f * f;
      this.part.gift.setMatrixAt(0, L.makeRotationFromEuler(E.set(f * 3, f * 5, 0)).setPosition(d.from.x + (d.to.x - d.from.x) * f, y, d.from.z + (d.to.z - d.from.z) * f));
      if (f >= 1) {
        for (let i = 0; i < (this.low ? 10 : 20); i++) this.sparkle.emit(d.to.x + (chance() - 0.5) * 1.3, d.to.y + 0.3 + chance() * 1.6, d.to.z + (chance() - 0.5) * 1.3);
        this.drop = null;
        this.rest = 4;
        this.onGift?.();
      }
    } else this.part.gift.setMatrixAt(0, L.makeTranslation(0, -50, 0));
    for (const m of Object.values(this.part)) m.instanceMatrix.needsUpdate = true;
  }
}
