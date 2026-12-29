import * as THREE from "three";
import { Cars } from "./cars";
import { U } from "./look";
import { Shadows, chance, reroll, type Body } from "./moving";
import { People } from "./people";
import { FACING, FLAT, LOTS, slide } from "./plan";
import { Santa } from "./santa";
import { OPENING } from "./timeline";
import { Train } from "./train";

/** Everyone and everything that moves, ticked together. */

const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const V = new THREE.Vector3();

/** Smoke that curls out of the chimneys, and thinner steam (k below 1) over the food stalls, all in one draw. */
function smoke(at: { p: THREE.Vector3; k: number }[]) {
  const per = 9;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at.flatMap(({ p }) => Array.from({ length: per }, () => [p.x, p.y, p.z]).flat()), 3));
  g.setAttribute("seed", new THREE.Float32BufferAttribute(at.flatMap(({ k }, i) => Array.from({ length: per }, (_, j) => [j / per + (i * 0.37) % 1, (i * 0.61) % 1, k]).flat()), 3));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...U, uScale: { value: 900 }, uOn: { value: 0 } },
    vertexShader: `attribute vec3 seed; uniform float uTime, uScale; varying float vA;
      void main() { float a = fract(uTime * mix(0.3, 0.12, seed.z) + seed.x); vA = smoothstep(0.0, 0.12, a) * (1.0 - a);
        vec3 p = position + seed.z * vec3(a * a * 1.8 + sin(a * 6.0 + seed.y * 30.0) * 0.25 * a, a * 4.2, sin(a * 5.0 + seed.y * 17.0) * 0.3 * a);
        vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = seed.z * (0.45 + a * 1.5) * uScale * projectionMatrix[1][1] / -v.z; }`,
    fragmentShader: `uniform float uNight, uOn; varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d) * vA * 0.34 * uOn; if (a < 0.004) discard; gl_FragColor = vec4(mix(vec3(0.86, 0.9, 0.97), vec3(0.2, 0.26, 0.44), uNight), a); }`,
  }));
  p.frustumCulled = false;
  p.renderOrder = 4;
  return p;
}

/* ───────────── all of it ───────────── */

export type Grab = { kind: "person" | "car"; body: Body };

export class Life {
  readonly group = new THREE.Group();
  readonly people: People;
  readonly santa: Santa;
  readonly train = new Train();
  private cars: Cars;
  private shade = new Shadows(300);
  private smoke: ReturnType<typeof smoke>;
  constructor(low: boolean, chimneys: THREE.Vector3[], solids: { x: number; z: number; r: number }[]) {
    this.people = new People(low, solids);
    this.cars = new Cars(low);
    this.santa = new Santa(chimneys, low);
    const pots = LOTS.filter((l, i) => l.kind === "stall" && i % 3 !== 2).map((l) => {
      const [fx, fz] = FACING[l.turn];
      return { p: new THREE.Vector3(l.x + fx * 0.9 + fz * 0.7, 1.5, l.z + fz * 0.9 + fx * 0.7), k: 0.34 };
    });
    this.smoke = smoke([...chimneys.filter((_, i) => i % 3 === 0).map((p) => ({ p, k: 1 })), ...pots]);
    this.group.add(this.people.group, this.cars.group, this.train.group, this.santa.group, this.shade.mesh, this.smoke);
  }
  /** Point sprites are sized in pixels, so they need the picture's height. */
  set scale(px: number) {
    for (const p of [this.train.steam.points, this.santa.sparkle.points, this.people.dust, this.smoke]) (p.material as THREE.ShaderMaterial).uniforms.uScale.value = px;
  }
  /** Everything back to where it was at the first second. */
  reset() {
    reroll();
    this.people.reset();
    this.cars.reset();
    this.train.reset();
    this.santa.reset();
  }
  tick(dt: number, t: number, clock: number, walking: boolean, eye: THREE.Vector3) {
    this.shade.start();
    this.people.tick(dt, t, clock, this.shade, walking, eye);
    this.cars.tick(dt, t, clock, this.shade);
    this.train.tick(dt, clock, this.shade);
    this.santa.tick(dt, t, clock, this.shade);
    this.shade.end();
    this.smoke.material.uniforms.uOn.value = THREE.MathUtils.smoothstep(clock, OPENING.dress + 3, OPENING.dress + 6);
  }
  /** The person or car under a ray, with a little generosity so small people can be caught from far away. */
  pick(ray: THREE.Ray, slack: number): Grab | null {
    let best: Grab | null = null;
    let near = Infinity;
    const tryOne = (kind: Grab["kind"], b: Body, y: number, r: number) => {
      const c = V.copy(b.p).setY(b.p.y + y);
      const along = c.clone().sub(ray.origin).dot(ray.direction);
      if (along < 0 || along > near) return;
      if (ray.distanceSqToPoint(c) < (r + slack * along) ** 2) [best, near] = [{ kind, body: b }, along];
    };
    for (const p of this.people.list) if (p !== this.people.me || p.mode !== "path") tryOne("person", p, 0.9, 0.75);
    for (const c of this.cars.list) tryOne("car", c, 0.8, 1.5);
    return best;
  }
  hold(g: Grab, at: THREE.Vector3, dt: number) {
    const b = g.body;
    b.mode = "held";
    const k = 1 - Math.exp(-dt * 16);
    const was = b.p.clone();
    b.p.lerp(at, k);
    if (dt > 0) b.v.lerp(V.copy(b.p).sub(was).divideScalar(dt), 0.35);
    E.set(THREE.MathUtils.clamp(b.v.z * 0.05, -0.8, 0.8), b.turn, THREE.MathUtils.clamp(-b.v.x * 0.05, -0.8, 0.8));
    b.q.slerp(Q.setFromEuler(E), k);
  }
  letGo(g: Grab) {
    const b = g.body;
    b.mode = "flying";
    b.v.clampLength(0, 26);
    b.v.y = Math.max(b.v.y, 0) + 2;
    b.spin.set(b.v.z * 0.45, (chance() - 0.5) * 4, -b.v.x * 0.45);
  }
}

/** Where you may stand on your walk. */
export function stepTo(p: { x: number; z: number }, solids: { x: number; z: number; r: number }[]) {
  p.x = THREE.MathUtils.clamp(p.x, FLAT.x0 + 3, FLAT.x1 - 3);
  p.z = THREE.MathUtils.clamp(p.z, -FLAT.z + 3, FLAT.z - 3);
  // trees, benches, lamps and the carousel; houses last, so nothing can push you indoors
  for (const o of solids) {
    const [dx, dz] = [p.x - o.x, p.z - o.z];
    const d = Math.hypot(dx, dz);
    if (d < o.r + 0.3) [p.x, p.z] = [o.x + (dx / (d || 1)) * (o.r + 0.3), o.z + (dz / (d || 1)) * (o.r + 0.3)];
  }
  slide(p, 0.45);
}
