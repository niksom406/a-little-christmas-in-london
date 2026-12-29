import * as THREE from "three";
import { Kit } from "../WinterVillage/kit";
import { STALLS } from "./goods";
import { glassMaterial, movingMaterial, pack } from "./material";
import { STALL_SPOTS } from "./plan";
import { PRODUCTS } from "./products";
import { TOPPER, seat, shelf, topperAt } from "./stalls";
import { setDetail } from "./surface";

/** Every product on every counter, in two draws: one for solid things, one for glass. */

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const HOT = new THREE.Color();
interface Item {
  id: string;
  stall: number;
  /** its place, in the world */
  p: THREE.Vector3;
  turn: number;
  size: number;
  spare: boolean;
  solid: number;
  glass: number | null;
  /** 0 on the shelf .. 1 in your hand */
  held: number;
  spin: number;
  warm: number;
}
interface Shape { near: number; far: number; glass: number | null; box: THREE.Box3 }

/** Closer than this, products are drawn in full. */
const NEAR = 8.5;

export class Shop {
  readonly group = new THREE.Group();
  private solid: THREE.BatchedMesh;
  private glass: THREE.BatchedMesh;
  private shapes = new Map<string, Shape>();
  private items: Item[] = [];
  private close: boolean[] = STALLS.map(() => false);
  private toy: Item;
  held: string | null = null;
  hot: string | null = null;
  private ray = new THREE.Ray();

  constructor(low: boolean) {
    const build = (detail: number, light: boolean) => {
      setDetail(detail);
      Kit.light = light;
      return Object.entries(PRODUCTS).map(([id, make]) => {
        const m = make();
        m.solid.computeBoundingBox();
        pack(m.solid);
        if (m.glass) pack(m.glass);
        return { id, ...m };
      });
    };
    const near = build(1, low);
    const far = build(low ? 0.4 : 0.5, true);
    setDetail(1);
    Kit.light = low;
    const size = (l: { solid: THREE.BufferGeometry }[]) => l.reduce((n, m) => n + m.solid.attributes.position.count, 0);
    const spots = STALLS.flatMap((_, i) => shelf(i).map((s) => ({ ...s, stall: i })));
    const glasses = near.filter((m) => m.glass);
    this.solid = new THREE.BatchedMesh(spots.length + STALLS.length + 1, size(near) + size(far), 0, movingMaterial);
    this.glass = new THREE.BatchedMesh(spots.length + STALLS.length + 1, glasses.reduce((n, m) => n + m.glass!.attributes.position.count, 0), 0, glassMaterial);
    near.forEach((m, i) => this.shapes.set(m.id, { near: this.solid.addGeometry(m.solid), far: this.solid.addGeometry(far[i].solid), glass: m.glass ? this.glass.addGeometry(m.glass) : null, box: m.solid.boundingBox!.clone() }));
    for (const m of [...near, ...far]) m.solid.dispose(), m.glass?.dispose();
    const add = (id: string, stall: number, p: THREE.Vector3, turn: number, scale: number, spare: boolean): Item => {
      const s = this.shapes.get(id)!;
      const it: Item = { id, stall, p, turn, size: scale, spare, solid: this.solid.addInstance(s.far), glass: s.glass === null ? null : this.glass.addInstance(s.glass), held: 0, spin: 0, warm: 0 };
      this.solid.setColorAt(it.solid, HOT.setRGB(1, 1, 1));
      this.items.push(it);
      this.put(it);
      return it;
    };
    for (const s of spots) {
      const at = STALL_SPOTS[s.stall];
      add(s.id, s.stall, new THREE.Vector3(...s.p).applyMatrix4(seat(at)), (at.turn * Math.PI) / 2 + (s.spare ? 0.3 : 0), s.spare ? 0.85 : 1, s.spare);
    }
    TOPPER.forEach((id, i) => {
      const it = add(id, i, new THREE.Vector3(...topperAt(i)).applyMatrix4(seat(STALL_SPOTS[i])), (STALL_SPOTS[i].turn * Math.PI) / 2, 2.7, true);
      this.solid.setGeometryIdAt(it.solid, this.shapes.get(id)!.near);
    });
    // the toy that jumps out of the big present
    this.toy = add("jack-in-box", -1, new THREE.Vector3(0, -50, 0), 1.2, 1.3, true);
    this.solid.setGeometryIdAt(this.toy.solid, this.shapes.get("jack-in-box")!.near);
    this.group.add(this.solid, this.glass);
    this.solid.frustumCulled = this.glass.frustumCulled = false;
  }
  private put(it: Item) {
    const h = it.held;
    const f = it.stall < 0 ? 0 : STALL_SPOTS[it.stall].turn === 1 ? 1 : -1;
    V.copy(it.p);
    // lifted off the counter, towards you, turning slowly so every side can be seen
    V.y += h * 0.3 + (h ? Math.sin(it.spin * 2.2) * 0.012 * h : 0);
    V.x += f * h * 0.42;
    M.compose(V, Q.setFromEuler(E.set(0, it.turn + h * it.spin, 0)), W.setScalar(it.size * (1 + h * 0.42)));
    this.solid.setMatrixAt(it.solid, M);
    if (it.glass !== null) this.glass.setMatrixAt(it.glass, M);
  }
  /** Shows or hides the toy, `out` of 1 above `p`. */
  peek(p: THREE.Vector3, out: number, t: number) {
    this.toy.p.set(p.x, out > 0.01 ? p.y - 0.72 + out * 0.78 : -50, p.z);
    this.toy.turn = 1.2 + Math.sin(t * 2.4) * 0.35 * out;
    this.put(this.toy);
  }
  /** Where a product is right now. */
  where(id: string, out = new THREE.Vector3()) {
    const it = this.items.find((q) => q.id === id && !q.spare);
    return it ? out.copy(it.p) : null;
  }
  tick(dt: number, eye: THREE.Vector3) {
    STALLS.forEach((_, i) => {
      const { x, z } = STALL_SPOTS[i];
      const d = Math.hypot(eye.x - x, eye.y - 1, eye.z - z);
      const close = d < NEAR * (this.close[i] ? 1.1 : 1);
      if (close === this.close[i]) return;
      this.close[i] = close;
      for (const it of this.items) if (it.stall === i && it.size < 2) this.solid.setGeometryIdAt(it.solid, this.shapes.get(it.id)![close ? "near" : "far"]);
    });
    for (const it of this.items) {
      if (it.spare) continue;
      const want = this.held === it.id ? 1 : 0;
      const warm = this.hot === it.id || want ? 1 : 0;
      if (Math.abs(warm - it.warm) > 0.002) {
        it.warm += (warm - it.warm) * (1 - Math.exp(-dt * 10));
        const k = it.warm * 0.45;
        this.solid.setColorAt(it.solid, HOT.setRGB(1 + k, 1 + k * 0.85, 1 + k * 0.6));
      }
      if (!want && !it.held) continue;
      it.held += (want - it.held) * (1 - Math.exp(-dt * 7));
      // turns while it is held, and goes back the short way round
      it.spin = want ? it.spin + dt * 0.7 : Math.atan2(Math.sin(it.spin), Math.cos(it.spin));
      if (!want && it.held < 0.001) it.held = it.spin = 0;
      this.put(it);
    }
  }
  /** The product under a ray, and how far off it is. */
  pick(ray: THREE.Ray, reach: number): { id: string; stall: number; d: number } | null {
    let best: { id: string; stall: number; d: number } | null = null;
    for (const it of this.items) {
      if (it.spare) continue;
      const s = this.shapes.get(it.id)!;
      M.compose(V.set(it.p.x + (STALL_SPOTS[it.stall].turn === 1 ? 1 : -1) * it.held * 0.42, it.p.y + it.held * 0.3, it.p.z), Q.setFromEuler(E.set(0, it.turn, 0)), W.setScalar(it.size * (1 + it.held * 0.42))).invert();
      this.ray.copy(ray).applyMatrix4(M);
      const hit = this.ray.intersectBox(s.box, V);
      if (!hit) continue;
      const d = hit.applyMatrix4(M.invert()).distanceTo(ray.origin);
      if (d < reach && (!best || d < best.d)) best = { id: it.id, stall: it.stall, d };
    }
    return best;
  }

  private shots = new Map<string, string>();
  /** A little portrait of a product for the bag, taken of the real model. */
  portrait(gl: THREE.WebGLRenderer, id: string) {
    const old = this.shots.get(id);
    if (old) return old;
    const size = 192;
    const model = PRODUCTS[id]();
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight("#cdd6ff", 1.1), new THREE.Mesh(model.solid, movingMaterial));
    if (model.glass) scene.add(new THREE.Mesh(model.glass, glassMaterial));
    const b = new THREE.Box3().setFromBufferAttribute(model.solid.attributes.position as THREE.BufferAttribute);
    const c = b.getCenter(new THREE.Vector3());
    const r = b.getBoundingSphere(new THREE.Sphere()).radius;
    const cam = new THREE.PerspectiveCamera(26, 1, 0.05, 20);
    cam.position.copy(c).add(new THREE.Vector3(0.34, 0.42, 1).normalize().multiplyScalar(r / Math.sin(0.27)));
    cam.lookAt(c);
    pack(model.solid);
    if (model.glass) pack(model.glass);
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
    const [was, alpha, shadows] = [gl.getRenderTarget(), gl.getClearAlpha(), gl.shadowMap.enabled];
    const colour = gl.getClearColor(new THREE.Color());
    gl.setRenderTarget(rt);
    gl.setClearColor("#000000", 0);
    gl.clear();
    gl.render(scene, cam);
    const px = new Uint8Array(size * size * 4);
    gl.readRenderTargetPixels(rt, 0, 0, size, size, px);
    gl.setRenderTarget(was);
    gl.setClearColor(colour, alpha);
    gl.shadowMap.enabled = shadows;
    rt.dispose();
    model.solid.dispose();
    model.glass?.dispose();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const g = canvas.getContext("2d")!;
    const img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [from, to] = [((size - 1 - y) * size + x) * 4, (y * size + x) * 4];
      for (let k = 0; k < 3; k++) img.data[to + k] = Math.round(255 * Math.min(1, px[from + k] / 255) ** (1 / 2.2));
      img.data[to + 3] = px[from + 3];
    }
    g.putImageData(img, 0, 0);
    const url = canvas.toDataURL();
    this.shots.set(id, url);
    return url;
  }
  dispose() {
    this.solid.dispose();
    this.glass.dispose();
  }
}
