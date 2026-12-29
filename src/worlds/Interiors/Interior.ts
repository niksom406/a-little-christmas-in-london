import * as THREE from "three";
import type { Quality } from "@/lib/device";
import { lettering } from "../ChristmasMarket/lettering";
import { bake, nightfall, pack, reflections, stillMaterial, type Lamp } from "../ChristmasMarket/material";
import type { Build } from "../ChristmasMarket/stalls";
import { Kit, type V3 } from "../WinterVillage/kit";
import { U, bulbs } from "../WinterVillage/look";
import { seeded } from "../WinterVillage/plan";

/** A room you stand in: it is put together once, its lamplight is baked in, and the camera glides between views of it. */
export interface View { eye: V3; aim: V3 }
/** The part of the screen that no panel covers, as fractions from the left, right, top and bottom edge. */
export interface Free { left: number; right: number; top: number; bottom: number }
export interface InteriorOptions { quality: Quality; still: boolean }

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const [E, A, D, R, UP] = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
UP.set(0, 1, 0);

export abstract class Interior {
  readonly camera = new THREE.PerspectiveCamera(46, 1, 0.05, 90);
  readonly canvas: HTMLCanvasElement;
  protected readonly low: boolean;
  protected readonly root = new THREE.Group();
  protected readonly ray = new THREE.Raycaster();
  protected readonly off = new AbortController();
  protected time = 0;
  free: Free = { left: 0, right: 0, top: 0, bottom: 0 };
  private env: THREE.WebGLRenderTarget;
  private lights: THREE.Points | null = null;
  private lamps: Lamp[] = [];
  private from: View = { eye: [0, 1.6, 3], aim: [0, 1.6, 0] };
  private to: View = this.from;
  private at = { t: 1, secs: 1 };
  private look = { yaw: 0, pitch: 0 };
  private lean = { x: 0, y: 0, gx: 0, gy: 0 };
  private touch: string;
  private flakes: { points: THREE.Points; p: Float32Array; v: number[] } | null = null;

  constructor(protected readonly renderer: THREE.WebGLRenderer, private readonly scene: THREE.Scene, protected readonly o: InteriorOptions) {
    this.low = Kit.light = o.quality === "low";
    this.canvas = renderer.domElement;
    this.touch = this.canvas.style.touchAction;
    this.canvas.style.touchAction = "none";
    nightfall(o.still);
    this.env = reflections(renderer, [stillMaterial]);
    scene.add(this.root);
  }

  /** Builds everything that stands still. Each part becomes one shape. */
  protected furnish(parts: ((k: Kit, b: Build) => void)[], extra: THREE.BufferGeometry[] = []) {
    const b: Build = { bulbs: [], lamps: [], boards: [] };
    const shapes = parts.map((f) => {
      const k = new Kit();
      f(k, b);
      return k.build();
    });
    this.lamps = b.lamps;
    for (const g of [...shapes, ...extra]) this.still(g);
    this.root.add((this.lights = bulbs(b.bulbs)));
    if (b.boards.length) {
      const { geometry, map } = lettering(b.boards);
      this.root.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, color: "#e6dccb" })));
    }
  }
  /** One more still thing, lit by the same lamps. */
  protected still(g: THREE.BufferGeometry) {
    const mesh = new THREE.Mesh(pack(bake(g, this.lamps)), stillMaterial);
    g.computeBoundingSphere();
    this.root.add(mesh);
    return mesh;
  }
  protected isShared(m: THREE.Material) {
    return m === stillMaterial;
  }
  /** Soft darkness where things meet the floor or the wall, so nothing seems to float. */
  protected shade(list: { at: V3; w: number; h: number; wall?: number; k?: number }[]) {
    const pos: number[] = [], uv: number[] = [], k: number[] = [];
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    for (const s of list) {
      if (s.wall === undefined) m.makeRotationX(-Math.PI / 2);
      else m.makeRotationY(s.wall);
      m.setPosition(...s.at);
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        v.set((x * s.w) / 2, (y * s.h) / 2, 0).applyMatrix4(m);
        pos.push(v.x, v.y, v.z);
        uv.push(x, y);
        k.push(s.k ?? 0.5);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)).setAttribute("k", new THREE.Float32BufferAttribute(k, 1));
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: "attribute float k; varying vec2 vUv; varying float vK; void main() { vUv = uv; vK = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 vUv; varying float vK; void main() { vec2 q = max(vec2(0.0), abs(vUv) - 0.45) / 0.55; float a = 1.0 - smoothstep(0.0, 1.0, length(q)); gl_FragColor = vec4(0.02, 0.012, 0.02, a * vK); }",
    }));
    mesh.renderOrder = 1;
    this.root.add(mesh);
    return mesh;
  }
  /** Snow coming down outside a window, in the box given by its middle and size. */
  protected snowfall(boxes: { at: V3; size: V3 }[]) {
    const n = this.low ? 110 : 260;
    const r = seeded(5);
    const p = new Float32Array(n * 3);
    const v: number[] = [];
    const top: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const { at, size } = boxes[i % boxes.length];
      p.set([at[0] + (r() - 0.5) * size[0], at[1] + (r() - 0.5) * size[1], at[2] + (r() - 0.5) * size[2]], i * 3);
      v.push(0.35 + r() * 0.4);
      top.push([at[1] - size[1] / 2, size[1]]);
    }
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(p, 3));
    const points = new THREE.Points(g, new THREE.PointsMaterial({ color: "#dfe8ff", size: 0.045, transparent: true, opacity: 0.85, depthWrite: false }));
    points.frustumCulled = false;
    points.userData.top = top;
    this.flakes = { points, p, v };
    this.root.add(points);
  }

  /** Where to stand so that something w by h, facing `n`, fills the free part of the screen. */
  protected frame(at: V3, n: V3, w: number, h: number, room = 1.12): View {
    const tan = Math.tan((this.camera.fov * Math.PI) / 360) * 2;
    const [fw, fh] = [1 - this.free.left - this.free.right, 1 - this.free.top - this.free.bottom];
    const d = Math.max((h * room) / (fh * tan), (w * room) / (fw * tan * this.camera.aspect));
    const [cx, cy] = [(this.free.left - this.free.right) / 2, (this.free.bottom - this.free.top) / 2];
    D.set(...n).normalize();
    R.crossVectors(UP, D); // to the right, seen from in front
    A.set(...at).addScaledVector(R, -cx * d * tan * this.camera.aspect).addScaledVector(UP, -cy * d * tan);
    E.copy(A).addScaledVector(D, d);
    return { eye: E.toArray() as V3, aim: A.toArray() as V3 };
  }
  protected glide(to: View, secs: number) {
    this.from = this.pose();
    this.to = to;
    this.at = { t: this.o.still ? 1 : 0, secs };
    // what the visitor turned away to look at is carried into the glide and let go
    this.unturn = { ...this.look };
  }
  private unturn = { yaw: 0, pitch: 0 };
  private pose(): View {
    const k = ease(Math.min(1, this.at.t));
    const m = (a: V3, b: V3) => a.map((v, i) => v + (b[i] - v) * k) as V3;
    return { eye: m(this.from.eye, this.to.eye), aim: m(this.from.aim, this.to.aim) };
  }
  protected get gliding() {
    return this.at.t < 1;
  }

  /** What a click, a moving pointer or a drag means here. A drag that is not taken turns the visitor's head. */
  protected abstract tap(ray: THREE.Raycaster): void;
  protected abstract over(ray: THREE.Raycaster | null): void;
  protected grab(_ray: THREE.Raycaster): boolean {
    return false;
  }
  protected drag(_ray: THREE.Raycaster) {}
  protected swipe(_dir: 1 | -1) {}
  protected zoom(_k: number) {}
  protected abstract tick(dt: number): void;

  protected listen() {
    const c = this.canvas;
    const opt = { signal: this.off.signal };
    const pts = new Map<number, { x: number; y: number }>();
    let down: { x: number; y: number; t: number; moved: boolean; held: boolean } | null = null;
    let pinch = 0;
    const cast = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
      return this.ray;
    };
    const spread = () => {
      const [a, b] = [...pts.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    c.addEventListener("pointerdown", (e) => {
      c.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      down = pts.size > 1 ? null : { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, held: this.grab(cast(e)) };
      pinch = pts.size === 2 ? spread() : 0;
    }, opt);
    c.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId);
      if (e.pointerType === "mouse") {
        const r = c.getBoundingClientRect();
        [this.lean.gx, this.lean.gy] = [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1];
      }
      if (!p) return void (e.pointerType === "mouse" && this.over(cast(e)));
      const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
      [p.x, p.y] = [e.clientX, e.clientY];
      if (pts.size === 2) {
        const now = spread();
        if (pinch) this.zoom(now / pinch);
        pinch = now;
        return;
      }
      if (!down) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
      if (!down.moved) return;
      if (down.held) return this.drag(cast(e));
      const k = 1.1 / c.clientHeight;
      this.look.yaw = THREE.MathUtils.clamp(this.look.yaw + dx * k, -1.25, 1.25);
      this.look.pitch = THREE.MathUtils.clamp(this.look.pitch + dy * k, -0.6, 0.6);
    }, opt);
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      const d = down;
      down = null;
      if (e.type === "pointercancel" || !d) return;
      const [dx, quick] = [e.clientX - d.x, performance.now() - d.t < 450];
      if (!d.moved) return void (performance.now() - d.t < 600 && this.tap(cast(e)));
      if (!d.held && quick && e.pointerType !== "mouse" && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - d.y) * 1.5) this.swipe(dx < 0 ? 1 : -1);
    };
    c.addEventListener("pointerup", up, opt);
    c.addEventListener("pointercancel", up, opt);
    c.addEventListener("pointerleave", () => this.over(null), opt);
    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.zoom(Math.exp(-e.deltaY * 0.0012));
    }, { ...opt, passive: false });
  }

  resize(w: number, h: number, dpr: number) {
    this.camera.aspect = w / Math.max(1, h);
    this.camera.fov = this.camera.aspect < 0.8 ? 56 : 46;
    this.camera.updateProjectionMatrix();
    if (this.lights) (this.lights.material as THREE.ShaderMaterial).uniforms.uScale.value = (h * dpr) / 2;
  }

  step(dt: number) {
    this.time += dt;
    U.uTime.value += dt;
    if (this.at.t < 1) {
      this.at.t = Math.min(1, this.at.t + dt / this.at.secs);
      const k = 1 - ease(this.at.t);
      this.look = { yaw: this.unturn.yaw * k, pitch: this.unturn.pitch * k };
    }
    const { lean } = this;
    const f = 1 - Math.exp(-dt * 3);
    lean.x += ((this.o.still ? 0 : lean.gx) - lean.x) * f;
    lean.y += ((this.o.still ? 0 : lean.gy) - lean.y) * f;
    const { eye, aim } = this.pose();
    E.set(...eye);
    D.set(...aim).sub(E);
    const far = Math.min(1, D.length() / 3);
    const yaw = Math.atan2(-D.x, -D.z) + this.look.yaw;
    const pitch = Math.atan2(D.y, Math.hypot(D.x, D.z)) + this.look.pitch;
    // leaning a little to one side shows how deep things are
    E.x += Math.cos(yaw) * lean.x * 0.07 * far;
    E.z -= Math.sin(yaw) * lean.x * 0.07 * far;
    E.y -= lean.y * 0.04 * far;
    this.camera.position.copy(E);
    this.camera.rotation.set(pitch, yaw + lean.x * 0.02 * far, 0, "YXZ");
    this.camera.updateMatrixWorld();
    const snow = this.flakes;
    if (snow && !this.o.still) {
      const top = snow.points.userData.top as [number, number][];
      for (let i = 0; i < snow.v.length; i++) {
        let y = snow.p[i * 3 + 1] - snow.v[i] * dt;
        if (y < top[i][0]) y += top[i][1];
        snow.p[i * 3 + 1] = y;
        snow.p[i * 3] += Math.sin(this.time * 0.7 + i) * dt * 0.06;
      }
      snow.points.geometry.attributes.position.needsUpdate = true;
    }
    this.tick(dt);
  }

  /** For tests: stand anywhere at once. */
  readonly debug = { see: (eye: V3, aim: V3) => (this.glide({ eye, aim }, 0.01), this.step(0.02)) };

  dispose() {
    this.off.abort();
    this.scene.remove(this.root);
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const x of m.material ? [m.material].flat() : []) {
        (x as THREE.MeshBasicMaterial).map?.dispose();
        x.dispose();
      }
    });
    this.env.dispose();
    this.canvas.style.cursor = "";
    this.canvas.style.touchAction = this.touch;
  }
}
