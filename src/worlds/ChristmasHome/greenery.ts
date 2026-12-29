import * as THREE from "three";
import { glow, radialTexture, rng } from "@/lib/materials";
import type { V3 } from "./plan";
import { smooth } from "./surfaces";

/**
 * Everything small that comes in hundreds: fir twigs, ivy leaves, berries, cones, fairy lights and candle flames.
 * Each kind is one instanced draw for the whole room, and its twinkling happens on the graphics card.
 */
const UP = new THREE.Vector3(0, 1, 0);

/** A twig of fir: a stem with needles down both sides. It points along +y. */
function twig(fine: boolean) {
  const r = rng(61);
  const [pos, col]: [number[], number[]] = [[], []];
  const rows = fine ? 22 : 11;
  for (let i = 0; i < rows; i++) {
    const y = 0.01 + (i / rows) * 0.17;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + i * 1.1 + r() * 0.5;
      const len = 0.052 * (1 - (i / rows) * 0.45) * (0.8 + r() * 0.4);
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      const w = fine ? 0.0036 : 0.0058;
      pos.push(-dz * w, y, dx * w, dz * w, y, -dx * w, dx * len, y + len * 0.75, dz * len);
      const v = 0.7 + r() * 0.5;
      col.push(0.35 * v, 0.35 * v, 0.35 * v, 0.35 * v, 0.35 * v, 0.35 * v, 1.25 * v, 1.25 * v, 1.25 * v);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  // needles are lit as part of a round twig, not one by one
  const n = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) new THREE.Vector3(pos[i], 0.02, pos[i + 2]).normalize().toArray(n, i);
  g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
  return g;
}
/** An ivy leaf with its five points, a little folded. It hangs along -y. */
function ivyLeaf() {
  const pts = [[0, 0.02], [0.028, 0.034], [0.062, 0.012], [0.04, -0.018], [0.05, -0.05], [0.022, -0.045], [0, -0.088], [-0.022, -0.045], [-0.05, -0.05], [-0.04, -0.018], [-0.062, 0.012], [-0.028, 0.034]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -Math.abs(p.getX(i)) * 0.42 + p.getY(i) ** 2 * 1.5);
  g.computeVertexNormals();
  return g;
}
const cone = () => {
  const g = new THREE.SphereGeometry(0.042, 12, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.24 * Math.sin(y * 330 + Math.atan2(z, x) * 5);
    p.setXYZ(i, x * k * (1 - y * 5), y * 1.5, z * k * (1 - y * 5));
  }
  return smooth(g);
};
const flameShape = () => new THREE.LatheGeometry([[0, 0], [0.017, 0.016], [0.02, 0.034], [0.011, 0.076], [0, 0.112]].map(([x, y]) => new THREE.Vector2(x, y)), 10);

interface Bit { m: THREE.Matrix4; c?: THREE.Color; seed?: number }
interface Light { p: V3; c: string; size: number }

export class Greenery {
  private r = rng(2024);
  private twigs: Bit[] = [];
  private leaves: Bit[] = [];
  private berries: Bit[] = [];
  private cones: Bit[] = [];
  private lights: Light[] = [];
  private flames: { p: V3; s: number }[] = [];
  constructor(private high: boolean) {}

  private bit(at: THREE.Vector3, dir: THREE.Vector3, spin: number, s: number): THREE.Matrix4 {
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
    return new THREE.Matrix4().compose(at, q, new THREE.Vector3(s, s, s));
  }
  private rand(k = 1) {
    return new THREE.Vector3(this.r() - 0.5, this.r() - 0.5, this.r() - 0.5).multiplyScalar(2 * k);
  }
  /** A garland of fir along a line, thick as `r`, with berries, cones and fairy lights in it. */
  fir(path: V3[], r = 0.13, o: { lights?: number; closed?: boolean; fruit?: number } = {}) {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), o.closed);
    const len = curve.getLength();
    const n = Math.round((len / r) * (this.high ? 15 : 8));
    for (let i = 0; i < n; i++) {
      const u = (i + this.r() * 0.6) / n;
      const at = curve.getPointAt(Math.min(1, u));
      const t = curve.getTangentAt(Math.min(1, u));
      const out = this.rand().cross(t).normalize();
      this.twigs.push({ m: this.bit(at.addScaledVector(out, this.r() * r * 0.35), out.multiplyScalar(0.9).addScaledVector(t, (this.r() - 0.3) * 1.1), this.r() * 6, (r / 0.17) * (0.8 + this.r() * 0.45)), c: new THREE.Color().setHSL(0.37 + this.r() * 0.05, 0.42 + this.r() * 0.14, 0.13 + this.r() * 0.09) });
    }
    const along = (every: number, f: (at: THREE.Vector3, i: number) => void) => {
      const k = Math.round(len / every);
      for (let i = 0; i < k; i++) f(curve.getPointAt((i + 0.5) / k).add(this.rand().normalize().multiplyScalar(r * 0.72)), i);
    };
    along(0.17 / (o.fruit ?? 1), (at, i) => {
      if (i % 4 === 3) this.cones.push({ m: this.bit(at, this.rand(), 0, r / 0.13) });
      else for (let k = 0; k < 3; k++) this.berries.push({ m: this.bit(at.clone().add(this.rand(0.028)), UP, 0, 0.8 + this.r() * 0.5) });
    });
    along(o.lights ?? 0.13, (at) => this.lights.push({ p: at.toArray() as V3, c: "#ffd08a", size: 0.017 }));
    return this;
  }
  /** Trailing ivy with fairy lights: `spread` is how far its leaves reach. */
  ivy(path: V3[], spread = 0.2, thick = 1) {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
    const len = curve.getLength();
    const n = Math.round(len * (this.high ? 190 : 80) * thick);
    for (let i = 0; i < n; i++) {
      const at = curve.getPointAt((i + this.r()) / n).add(this.rand(spread / 2).multiply(new THREE.Vector3(1, 1.2, 1)));
      const m = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(new THREE.Euler((this.r() - 0.5) * 1.3, this.r() * 6.28, (this.r() - 0.5) * 1.5)), new THREE.Vector3().setScalar((this.high ? 0.55 : 0.85) + this.r() * 0.5));
      this.leaves.push({ m, c: new THREE.Color().setHSL(0.27 + this.r() * 0.08, 0.3 + this.r() * 0.16, 0.06 + this.r() * 0.09) });
    }
    const k = Math.round(len / 0.13);
    for (let i = 0; i < k; i++) this.lights.push({ p: curve.getPointAt((i + 0.5) / k).add(this.rand(spread * 0.42)).toArray() as V3, c: "#ffcb80", size: 0.018 });
    return this;
  }
  /** Fairy lights by themselves. */
  string(path: V3[], every = 0.16, size = 0.016) {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
    const k = Math.round(curve.getLength() / every);
    for (let i = 0; i <= k; i++) this.lights.push({ p: curve.getPointAt(i / k).toArray() as V3, c: "#ffd595", size });
    return this;
  }
  /** A wreath seen from along `facing` (radians round y). */
  wreath(at: V3, r: number, facing: number, thick = r * 0.34) {
    const f = new THREE.Matrix4().makeRotationY(facing).setPosition(...at);
    const ring = Array.from({ length: 14 }, (_, i) => new THREE.Vector3(Math.cos((i / 14) * 6.2832) * r, Math.sin((i / 14) * 6.2832) * r, 0).applyMatrix4(f).toArray() as V3);
    return this.fir(ring, thick, { closed: true, lights: 0.15, fruit: 1.3 });
  }
  flame(p: V3, s = 1) {
    this.flames.push({ p, s });
    return this;
  }
  /** How many of each, for the notes. */
  get size() {
    return { twigs: this.twigs.length, leaves: this.leaves.length, lights: this.lights.length, flames: this.flames.length };
  }

  build() {
    const out = new THREE.Group();
    const time = { value: 0 };
    const many = (g: THREE.BufferGeometry, m: THREE.Material, list: Bit[], shadow = false) => {
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(g, m, list.length);
      list.forEach((b, i) => {
        mesh.setMatrixAt(i, b.m);
        if (b.c) mesh.setColorAt(i, b.c);
      });
      mesh.castShadow = shadow && this.high;
      mesh.raycast = () => {};
      out.add(mesh);
      return mesh;
    };
    many(twig(this.high), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), this.twigs, true);
    many(ivyLeaf(), new THREE.MeshStandardMaterial({ roughness: 0.42, side: THREE.DoubleSide }), this.leaves);
    many(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshStandardMaterial({ color: "#a30f1c", roughness: 0.22 }), this.berries);
    many(cone(), new THREE.MeshStandardMaterial({ color: "#5d3a20", roughness: 0.9 }), this.cones);

    /* lights: each bulb breathes at its own pace */
    const bulb = new THREE.MeshBasicMaterial({ toneMapped: false });
    bulb.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace(
        "#include <color_vertex>",
        /* glsl */ `#include <color_vertex>
        float own = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vColor.rgb *= 0.72 + 0.42 * sin(uTime * (0.8 + own * 1.6) + own * 40.0);`
      );
    };
    many(new THREE.SphereGeometry(1, 7, 5), bulb, this.lights.map((l) => ({ m: new THREE.Matrix4().makeScale(l.size, l.size, l.size).setPosition(...l.p), c: glow(l.c, 5.2) })));

    /* flames, and the soft round light about them */
    const fire = new THREE.MeshBasicMaterial({ toneMapped: false, color: glow("#ffae4a", 5) });
    fire.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        float own = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453) * 40.0;
        float up = position.y * 9.0;
        transformed.y *= 1.0 + 0.1 * sin(uTime * 12.0 + own) + 0.07 * sin(uTime * 7.1 + own * 2.0);
        transformed.x += up * up * 0.005 * sin(uTime * 3.1 + own);
        transformed.z += up * up * 0.005 * sin(uTime * 2.3 + own * 1.7);`
      );
    };
    many(flameShape(), fire, this.flames.map(({ p, s }) => ({ m: new THREE.Matrix4().makeScale(s, s, s).setPosition(...p) })));
    const spots = [...this.flames.map((f) => ({ p: [f.p[0], f.p[1] + 0.05 * f.s, f.p[2]] as V3, s: 0.5 * f.s }))];
    if (spots.length) {
      const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(spots.flatMap((q) => q.p), 3));
      const halo = new THREE.Points(g, new THREE.PointsMaterial({ map: radialTexture(), size: 0.62, color: "#ff9a42", transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.raycast = () => {};
      out.add(halo);
    }
    return { group: out, tick: (t: number) => void (time.value = t) };
  }
}
/** Frees what `build()` made. The room's shared surfaces stay for the next visit. */
export function discard(o: THREE.Object3D, materials = true) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    if (materials && m.material) for (const q of [m.material].flat()) q.dispose();
    if (x instanceof THREE.InstancedMesh) x.dispose();
  });
}
