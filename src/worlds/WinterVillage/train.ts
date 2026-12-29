import * as THREE from "three";
import { C, COAT, FIX, GLASS, Kit } from "./kit";
import { blocks, type Put } from "./look";
import { Dust, Shadows } from "./moving";
import { RAIL, nearest, seeded } from "./plan";
import { OPENING } from "./timeline";

const V = new THREE.Vector3();
const M = new THREE.Matrix4();
const L = new THREE.Matrix4();
const R = new THREE.Matrix4();

function engine() {
  const k = new Kit();
  k.box(1.5, 0.35, 5.2, 0, 0.75, 0, C.dark, FIX, 0.05).tube(0.68, 0.68, 3.1, 0, 1.6, 0.75, "#ffffff", COAT, 20, [Math.PI / 2, 0, 0]).tube(0.72, 0.72, 0.16, 0, 1.6, 2.3, C.gold, FIX, 20, [Math.PI / 2, 0, 0]).tube(0.55, 0.55, 0.12, 0, 1.6, 2.42, C.dark, FIX, 20, [Math.PI / 2, 0, 0]);
  for (const z of [0.1, 1.2]) k.tube(0.7, 0.7, 0.09, 0, 1.6, z, C.gold, FIX, 20, [Math.PI / 2, 0, 0]);
  k.tube(0.26, 0.17, 0.75, 0, 2.55, 1.75, C.dark, FIX, 14).tube(0.3, 0.3, 0.1, 0, 2.95, 1.75, C.gold, FIX, 14).ball(0.28, 0, 2.3, 0.7, C.gold, FIX, [1, 1, 1], 12);
  k.box(1.9, 1.7, 1.7, 0, 1.75, -1.65, "#ffffff", COAT, 0.07).box(1.94, 0.6, 0.9, 0, 2.05, -1.65, "#ffe2ae", GLASS, 0.02).box(1.3, 0.6, 1.74, 0, 2.05, -1.65, "#ffe2ae", GLASS, 0.02).box(2.2, 0.16, 2.1, 0, 2.68, -1.65, C.dark, FIX, 0.05).box(2.1, 0.22, 2, 0, 2.83, -1.65, C.snow, FIX, 0.1);
  for (const s of [-1, 1]) {
    k.box(0.12, 0.34, 0.6, s * 0.86, 0.62, 2.0, C.dark, FIX, 0.03);
  }
  k.box(1.7, 0.5, 0.35, 0, 0.45, 2.75, C.red, FIX, 0.08, [0.35, 0, 0]).ball(0.19, 0, 2.18, 2.45, "#fff3cf", GLASS, [1, 1, 0.7], 10).ring(0.34, 0.1, 0, 1.6, 2.52, C.green, FIX);
  return k.build();
}
function wagon() {
  const k = new Kit();
  k.box(1.9, 0.24, 4.9, 0, 0.72, 0, C.dark, FIX, 0.04).box(2, 1.75, 4.7, 0, 1.75, 0, "#ffffff", COAT, 0.08).box(2.06, 0.12, 4.76, 0, 1.12, 0, C.gold, FIX, 0.02);
  for (let i = 0; i < 4; i++) k.box(2.05, 0.72, 0.78, 0, 1.98, -1.65 + i * 1.1, "#ffe2ae", GLASS, 0.02);
  k.box(2.25, 0.18, 5, 0, 2.68, 0, C.white, FIX, 0.05).box(2.15, 0.3, 4.9, 0, 2.88, 0, C.snow, FIX, 0.13);
  return k.build();
}
function parcels() {
  const k = new Kit();
  k.box(1.9, 0.24, 4.9, 0, 0.72, 0, C.dark, FIX, 0.04);
  for (const s of [-1, 1]) {
    k.box(0.1, 0.55, 4.8, s * 0.92, 1.1, 0, "#ffffff", COAT, 0.02);
  }
  const r = seeded(8);
  for (let i = 0; i < 9; i++) {
    const [w, h] = [0.75 + r() * 0.25, 0.6 + r() * 0.35];
    const [x, y, z] = [(i % 2 ? 0.45 : -0.45), i > 5 ? 1.72 : 0.86, -1.7 + (i % 6 >> 1) * 1.65 + (i > 5 ? 0.6 : 0)];
    const c = [C.red, "#1f7f86", C.gold, "#5aa5d6", C.green][i % 5];
    k.box(w, h, w + 0.2, x, y + h / 2, z, c, FIX, 0.03).box(w + 0.03, h + 0.03, 0.16, x, y + h / 2, z, i % 5 === 2 ? C.red : C.white, FIX);
  }
  return k.build();
}

/** One wheel, a metre across its radius, turning about x. Its colour comes from whoever wears it. */
function wheel() {
  const k = new Kit();
  k.ring(0.9, 0.1, 0, 0, 0, "#ffffff", COAT, [0, Math.PI / 2, 0]).tube(0.26, 0.26, 0.3, 0, 0, 0, C.gold, FIX, 10, [0, 0, Math.PI / 2]);
  for (let i = 0; i < 3; i++) k.box(0.14, 1.75, 0.16, 0, 0, 0, "#ffffff", COAT, 0, [(i * Math.PI) / 3, 0, 0]);
  return k.build();
}

const GAP = 5.6; // from one carriage to the next
const DRIVEN = [0.75, -0.3]; // the engine's coupled wheels
/** Every wheel: which carriage, where along it, how big. */
const WHEELS = [
  ...[[1.7, 0.36], [DRIVEN[0], 0.48], [DRIVEN[1], 0.48], [-1.7, 0.36]].map(([z, r]) => ({ car: 0, z, r })),
  ...[1, 2, 3, 4].flatMap((car) => [-1.6, 1.6].map((z) => ({ car, z, r: 0.36 }))),
].flatMap((w) => [-1, 1].map((side) => ({ ...w, side })));

/** Goes round and round the railway, stops at the station, and takes you along if you ask. */
export class Train {
  readonly group = new THREE.Group();
  readonly steam = new Dust(70, "#ffffff", { size: 0.42, grow: 3.2, life: 3.4, rise: 3.6, glow: 1, alpha: 0.5 });
  /** Where the engine is and which way it faces, for the camera. */
  readonly at = new THREE.Vector3();
  turn = 0;
  /** "called" while a passenger waits on the platform, "aboard" for exactly one lap. */
  passenger: "none" | "called" | "aboard" = "none";
  onBoard?: () => void;
  onBack?: () => void;
  private cars: THREE.InstancedMesh[];
  private wheels: THREE.InstancedMesh;
  private rods: THREE.InstancedMesh;
  /** where the engine halts */
  private stop = nearest(RAIL, 0, 92) + 8;
  private s = this.stop - 158;
  private wait = 0;
  private puff = 0;
  private lap = 0;
  readonly arrive = OPENING.dress + 4;

  constructor() {
    const put = (c: string): Put => ({ m: new THREE.Matrix4(), t: [this.arrive, 0, 0], tint: new THREE.Color(c) });
    this.cars = [blocks(engine(), [put("#1f5a4a")], false), blocks(wagon(), [put("#a3262f"), put("#1f5a4a"), put("#a3262f")], false), blocks(parcels(), [put("#c98a1f")], false)];
    this.wheels = blocks(wheel(), WHEELS.map((w) => put(w.car ? "#3a4654" : "#a32434")), false);
    this.rods = blocks(new Kit().box(0.07, 0.1, 1.3, 0, 0, 0, "#d3dbe6", FIX, 0.02).build(), [put("#ffffff"), put("#ffffff")], false);
    this.group.add(...this.cars, this.wheels, this.rods, this.steam.points);
  }
  reset() {
    this.s = this.stop - 158;
    this.wait = this.puff = this.lap = 0;
    this.passenger = "none";
    this.steam.clear();
    this.appear(this.arrive);
  }
  /** The second at which the train fades in. */
  private appear(at: number) {
    for (const m of [...this.cars, this.wheels, this.rods]) {
      const t = m.geometry.attributes.aTime as THREE.BufferAttribute;
      for (let i = 0; i < t.count; i++) t.setX(i, at);
      t.needsUpdate = true;
    }
  }
  /** Metres left to the platform. */
  private get left() {
    return (((this.stop - this.s) % RAIL.length) + RAIL.length) % RAIL.length;
  }
  /** Someone wants to get on. If the train is a long way off, the next one is already coming round the bend. */
  call(clock: number) {
    if (this.passenger !== "none") return;
    this.passenger = "called";
    this.wait = Math.min(this.wait, 3);
    if (this.left > 60 && this.left < RAIL.length - 0.5) {
      this.s = this.stop - 60;
      this.wait = 0;
      this.appear(clock);
    }
  }
  leave() {
    this.passenger = "none";
  }

  tick(dt: number, clock: number, shade: Shadows) {
    // slows into the station, waits, pulls away
    const d = this.left;
    const from = RAIL.length - d;
    let v = Math.min(7.5, Math.sqrt(2 * 1.1 * d) + 0.15, Math.sqrt(2 * 0.8 * from) + 0.25);
    if ((d < 0.25 || from < 0.25) && this.wait < 6) {
      v = 0;
      if (this.passenger === "aboard" && this.lap > 50) {
        this.passenger = "none";
        this.onBack?.();
      }
      this.wait += dt;
      if (this.passenger === "called" && this.wait > 4) {
        this.passenger = "aboard";
        this.lap = 0;
        this.onBoard?.();
      }
    } else if (d > 5 && from > 5) this.wait = 0;
    this.s += v * dt;
    this.lap += v * dt;
    const seen = clock > this.arrive;
    const frames: THREE.Matrix4[] = [];
    for (let i = 0; i < 5; i++) {
      const s = this.s - i * GAP;
      // both bogies sit on the rails
      const [a, b] = [RAIL.at(s + 1.7), RAIL.at(s - 1.7)];
      const [x, z] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
      const turn = Math.atan2(a.x - b.x, a.z - b.z);
      const m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0.32, z);
      frames.push(m);
      if (i === 0) this.cars[0].setMatrixAt(0, m);
      else if (i === 4) this.cars[2].setMatrixAt(0, m);
      else this.cars[1].setMatrixAt(i - 1, m);
      if (seen) shade.put(x, z, 1.8, 3.6, turn);
      if (i) continue;
      this.at.set(x, 0.32, z);
      this.turn = turn;
      if (seen && (this.puff -= dt * (0.35 + v * 0.1)) < 0) {
        this.puff = 0.12;
        V.set(0, 2.85, 1.75).applyMatrix4(m);
        this.steam.emit(V.x, V.y, V.z);
      }
    }
    // wheels roll exactly as far as the train does; the rods go round with the big ones
    WHEELS.forEach((w, i) => {
      M.multiplyMatrices(frames[w.car], L.makeTranslation(w.side * 0.82, w.r + 0.03, w.z)).multiply(L.makeRotationX(this.s / w.r + (w.side > 0 ? Math.PI / 2 : 0)));
      this.wheels.setMatrixAt(i, M.multiply(L.makeScale(w.r * 0.6, w.r, w.r)));
    });
    [-1, 1].forEach((side, i) => {
      const a = this.s / 0.48 + (side > 0 ? Math.PI / 2 : 0);
      this.rods.setMatrixAt(i, R.multiplyMatrices(frames[0], L.makeTranslation(side * 0.95, 0.51 + Math.cos(a) * 0.24, (DRIVEN[0] + DRIVEN[1]) / 2 + Math.sin(a) * 0.24)));
    });
    for (const m of [...this.cars, this.wheels, this.rods]) m.instanceMatrix.needsUpdate = true;
  }
}
