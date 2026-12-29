import * as THREE from "three";
import { U } from "./look";
import { FLAT, groundAt, seeded, slide, type Loop } from "./plan";

/** What everything that moves is made of: soft shadows, bodies you can pick up, puffs. */

const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const V = new THREE.Vector3();
const M = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);
export const ONE = new THREE.Vector3(1, 1, 1);
export const angle = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const GRAVITY = 15;

/** The village's own dice, so every replay is the same show. */
let dice = seeded(3);
export const chance = () => dice();
export const reroll = () => void (dice = seeded(3));

/* ───────────── soft shadows under everything that moves ───────────── */

export class Shadows {
  readonly mesh: THREE.InstancedMesh;
  private n = 0;
  /** `tint`: as blue as the snow it lies on, or darker for paving. */
  constructor(max: number, private ground = groundAt, tint = "0.10, 0.16, 0.30") {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...U },
      vertexShader: `varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uNight; varying vec2 vP; void main() { float a = max(0.0, 1.0 - length(vP)); gl_FragColor = vec4(${tint}, a * mix(0.75, 0.5, uNight)); }`,
    });
    this.mesh = new THREE.InstancedMesh(g, m, max);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }
  start() {
    this.n = 0;
  }
  put(x: number, z: number, rx: number, rz: number, turn: number, high = 0, over = 0.035) {
    if (high > 8 || this.n >= this.mesh.instanceMatrix.count) return;
    const k = 1 - high / 10;
    this.mesh.setMatrixAt(this.n++, M.makeRotationY(turn).scale(V.set(rx * k, 1, rz * k)).setPosition(x, this.ground(x, z) + over, z));
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ───────────── anything you can pick up ───────────── */

type Mode = "path" | "held" | "flying" | "lying" | "rising" | "back";
export interface Body {
  loop: Loop | null;
  s: number;
  /** where on its path it began */
  from: number;
  dir: 1 | -1;
  off: number;
  speed: number;
  mode: Mode;
  /** where it really is while it is off its path */
  p: THREE.Vector3;
  v: THREE.Vector3;
  q: THREE.Quaternion;
  spin: THREE.Vector3;
  turn: number;
  clock: number;
  arrive: number;
  size: number;
}
const spot = { x: 0, z: 0, turn: 0 };
function onPath(b: Body) {
  if (!b.loop) return Object.assign(spot, { x: b.p.x, z: b.p.z, turn: b.turn });
  const q = b.loop.at(b.s);
  spot.x = q.x - q.dz * b.off * b.dir;
  spot.z = q.z + q.dx * b.off * b.dir;
  spot.turn = Math.atan2(q.dx * b.dir, q.dz * b.dir);
  return spot;
}
export const body = (o: Partial<Body>): Body => ({ loop: null, s: 0, from: o.s ?? 0, dir: 1, off: 0, speed: 0, mode: "path", p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), spin: new THREE.Vector3(), turn: 0, clock: 0, arrive: 0, size: 1, ...o });

/** Moves one body on by dt. `low` is how high its middle sits when it lies on its side. */
export function advance(b: Body, dt: number, low: number, hurry: number, home?: { x: number; z: number; turn: number }, ground = groundAt) {
  if (b.loop) b.s += b.speed * b.dir * dt; // its place in the line keeps moving, so nobody ever bumps into it
  b.clock += dt;
  if (b.mode === "path") {
    const at = onPath(b);
    b.p.set(at.x, ground(at.x, at.z), at.z);
    b.turn = at.turn;
    b.q.setFromAxisAngle(UP, b.turn);
  } else if (b.mode === "flying") {
    b.v.y -= GRAVITY * dt;
    b.p.addScaledVector(b.v, dt);
    b.q.premultiply(Q.setFromEuler(E.set(b.spin.x * dt, b.spin.y * dt, b.spin.z * dt)));
    b.p.x = THREE.MathUtils.clamp(b.p.x, FLAT.x0 + 4, FLAT.x1 - 4);
    b.p.z = THREE.MathUtils.clamp(b.p.z, -FLAT.z + 4, FLAT.z - 4);
    if (b.p.y < 7) slide(b.p, b.size * 0.4);
    const floor = ground(b.p.x, b.p.z) + low;
    if (b.p.y < floor) {
      b.p.y = floor;
      if (Math.abs(b.v.y) > 2.4) {
        b.v.set(b.v.x * 0.55, -b.v.y * 0.34, b.v.z * 0.55);
        b.spin.multiplyScalar(0.5);
      } else {
        b.mode = "lying";
        b.clock = 0;
        b.turn = Math.atan2(b.v.x, b.v.z);
      }
    }
  } else if (b.mode === "lying") {
    if (b.clock > 0.8) {
      b.mode = "rising";
      b.clock = 0;
    }
  } else if (b.mode === "rising") {
    b.q.slerp(Q.setFromAxisAngle(UP, b.turn), 1 - Math.exp(-dt * 7));
    const floor = ground(b.p.x, b.p.z);
    b.p.y += (floor - b.p.y) * (1 - Math.exp(-dt * 7));
    if (b.clock > 0.9) b.mode = "back";
  } else if (b.mode === "back") {
    const at = home ?? onPath(b);
    const [dx, dz] = [at.x - b.p.x, at.z - b.p.z];
    const d = Math.hypot(dx, dz);
    const step = (hurry + (b.loop ? b.speed : 0)) * dt;
    if (d <= step + 0.02) {
      b.mode = "path";
      b.turn = at.turn;
      b.p.set(at.x, ground(at.x, at.z), at.z);
      return;
    }
    b.p.x += (dx / d) * step;
    b.p.z += (dz / d) * step;
    if (d > 6) slide(b.p, b.size * 0.4);
    b.p.y = ground(b.p.x, b.p.z);
    b.turn += angle(b.turn, d < 1.5 ? at.turn : Math.atan2(dx, dz)) * (1 - Math.exp(-dt * 6));
    b.q.setFromAxisAngle(UP, b.turn);
  }
}

/* ───────────── puffs and sparkles ───────────── */

export class Dust {
  readonly points: THREE.Points;
  private at = 0;
  private born: Float32Array;
  constructor(private max: number, colour: string, opts: { size: number; grow: number; life: number; rise: number; glow: number; add?: boolean; alpha: number }) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 3), 3));
    this.born = new Float32Array(max * 2).fill(-99);
    g.setAttribute("born", new THREE.BufferAttribute(this.born, 2));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: opts.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { ...U, uC: { value: new THREE.Color(colour).multiplyScalar(opts.glow) }, uScale: { value: 900 } },
      vertexShader: `attribute vec2 born; uniform float uTime, uScale; varying float vA, vS;
        void main() { float a = (uTime - born.x) / ${opts.life.toFixed(2)}; vS = born.y; vA = a < 0.0 || a > 1.0 ? 0.0 : smoothstep(0.0, 0.08, a) * (1.0 - a);
          vec3 p = position + vec3(sin(born.y * 40.0 + a * 3.0) * 0.4 * a, ${opts.rise.toFixed(2)} * a, cos(born.y * 27.0 + a * 2.0) * 0.4 * a);
          vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
          gl_PointSize = vA <= 0.0 ? 0.0 : max(${opts.add ? "3.0" : "1.6"}, ${opts.size.toFixed(3)} * (0.5 + born.y) * (1.0 + ${opts.grow.toFixed(2)} * a) * uScale * projectionMatrix[1][1] / -v.z); }`,
      fragmentShader: `uniform vec3 uC; uniform float uTime, uNight; varying float vA, vS; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d) * vA * ${opts.alpha.toFixed(2)}${opts.add ? " * (0.6 + 0.4 * sin(uTime * 14.0 + vS * 60.0))" : ""}; if (a < 0.004) discard; gl_FragColor = vec4(uC${opts.add ? "" : " * mix(1.0, 0.28, uNight)"}, a); }`,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
  }
  clear() {
    this.born.fill(-99);
    this.at = 0;
    this.points.geometry.attributes.born.needsUpdate = true;
  }
  emit(x: number, y: number, z: number) {
    const p = this.points.geometry.attributes.position as THREE.BufferAttribute;
    p.setXYZ(this.at, x, y, z);
    this.born[this.at * 2] = U.uTime.value;
    this.born[this.at * 2 + 1] = chance();
    this.at = (this.at + 1) % this.max;
    p.needsUpdate = true;
    this.points.geometry.attributes.born.needsUpdate = true;
  }
}
