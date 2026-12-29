import * as THREE from "three";
import type { Quality } from "@/lib/device";
import { bulbColor, bulbLevel, type TreeLights } from "../tree-lights";
import { BOX, CAMERA, FOV, GIFTS, SHIFT_Y, floorAt, TREE_AT } from "../room-view";
import { ORNAMENTS, gift, polaroid, random, roomLight } from "./models";

/** The Christmas tree: one model for the page where it is decorated and for the room it stands in. Metres, foot at (0, 0, 0). */
export const HEIGHT = 3.04;
/** How far the branches reach at height h (0 to 1). */
const reach = (h: number) => 0.045 + 1.2 * Math.pow(Math.max(0, 1 - h), 0.94) * Math.min(1, 0.86 + h * 1.6);

export interface Hung {
  id: string;
  kind: string;
  photo?: string;
  a: number; // angle round the trunk; 0 faces the room
  h: number; // height, 0 to 1
}
export interface GiftLook {
  id: string;
  wrap: string;
  ribbon: string;
  open: boolean;
}
interface Options {
  view: "room" | "page";
  quality: Quality;
  calm?: boolean;
  onFirstFrame?: () => void;
  /** Stands in somebody else's scene, `scale` times its size: they draw it and light it, and move it on with `pose()`. */
  host?: { in: THREE.Object3D; scale: number };
}
type GiftModel = { g: THREE.Group; lid: THREE.Group; w: number; turn: number; open: boolean; act: "open" | "nudge" | null; t0: number };

export class TreeScene {
  private renderer: THREE.WebGLRenderer | null = null;
  readonly scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 40);
  private pivot = new THREE.Group();
  private hit!: THREE.Mesh; // only where the visitor can touch the tree
  private boughs!: THREE.InstancedMesh;
  private glow!: THREE.InstancedBufferAttribute;
  private bulbs!: THREE.InstancedMesh;
  private halo!: THREE.Points;
  private bulbH: number[] = [];
  private hung = new Map<string, { o: THREE.Object3D; data: Hung; born: number }>();
  private protos = new Map<string, THREE.Object3D>();
  private photos = new Map<string, THREE.Texture>();
  private gifts = new Map<string, GiftModel>();
  private sparks: { p: THREE.Vector3; v: THREE.Vector3; age: number; life: number; g: number; size: number }[] = [];
  private dust!: THREE.Points;
  private spiralAt = -10;
  private lights: TreeLights = { on: true, theme: "warm", mode: "twinkle", speed: 1 };
  private raf = 0;
  private drawn = -1;
  private last = 0;
  private dirty = true;
  private spin = 0;
  turn = 0;
  held = false; // a finger is on the tree: no drifting

  constructor(
    private canvas: HTMLCanvasElement,
    private o: Options
  ) {
    if (o.host) {
      o.host.in.add(this.scene);
      this.scene.add(this.pivot);
      this.grow();
      this.skin();
      this.stand();
      return;
    }
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene.environment = roomLight(this.renderer);
    this.scene.environmentIntensity = 0.75;
    const fire = new THREE.DirectionalLight("#ff9a4a", 2.6);
    fire.position.set(4, 1.4, 2.4);
    const room = new THREE.DirectionalLight("#ffe2bd", 2.6);
    room.position.set(-1, 2.2, 5);
    const night = new THREE.DirectionalLight("#6f94e6", 0.9);
    night.position.set(-4, 2.5, -1.5);
    this.scene.add(fire, room, night, this.pivot);
    this.grow();
    this.skin();
    this.stand();
    this.resize();
    this.raf = requestAnimationFrame(this.tick);
  }

  /* ───────────── building ───────────── */

  private grow() {
    const fine = this.o.quality === "high";
    const rnd = random(20);
    // one bough: a stem with side twigs, every needle a thin triangle
    const pos: number[] = [];
    const nor: number[] = [];
    const col: number[] = [];
    const LONG = 0.62;
    const twig = (from: THREE.Vector3, dir: THREE.Vector3, len: number) => {
      const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      const up = new THREE.Vector3().crossVectors(side, dir).normalize();
      const n = Math.round(len / (fine ? 0.0074 : 0.013));
      for (let i = 0; i < n; i++) {
        const u = (i + rnd() * 0.8) / n;
        for (const s of [-1, 1]) {
          const az = s * (0.25 + rnd() * 1.55);
          const out = side.clone().multiplyScalar(Math.sin(az)).addScaledVector(up, Math.cos(az));
          const d = dir.clone().multiplyScalar(0.55 + 0.5 * u).addScaledVector(out, 0.85).normalize();
          const p = from.clone().addScaledVector(dir, u * len);
          p.y -= 0.12 * (p.z / LONG) ** 2 * LONG * 0.5; // the stem sags towards its end
          const l = (0.026 + rnd() * 0.012) * (1 - 0.25 * u);
          const w = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(fine ? 0.0021 : 0.0036);
          const tip = p.clone().addScaledVector(d, l);
          pos.push(p.x - w.x, p.y - w.y, p.z - w.z, p.x + w.x, p.y + w.y, p.z + w.z, tip.x, tip.y, tip.z);
          const m = out.multiplyScalar(0.7).addScaledVector(up, 0.7).normalize();
          for (let k = 0; k < 3; k++) nor.push(m.x, m.y, m.z);
          const f = 0.55 + 0.75 * u * (0.4 + (0.6 * p.z) / LONG) + (rnd() - 0.5) * 0.3;
          col.push(0.014 * f, 0.05 * f, 0.022 * f, 0.014 * f, 0.05 * f, 0.022 * f, 0.042 * f, 0.125 * f, 0.05 * f);
        }
      }
    };
    twig(new THREE.Vector3(), new THREE.Vector3(0, 0, 1), LONG);
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) {
        const z = 0.06 + i * 0.085 + (s > 0 ? 0.03 : 0);
        const len = 0.27 * (1 - i / 8.5);
        const b = 0.95 - i * 0.05;
        twig(new THREE.Vector3(0, 0, z), new THREE.Vector3(s * Math.sin(b), 0.1, Math.cos(b)).normalize(), len);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));

    const OUTER = fine ? 560 : 440;
    const INNER = fine ? 230 : 170;
    const N = OUTER + INNER + 3;
    const bulb = new Float32Array(N * 3);
    this.glow = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aGlow", this.glow);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
    // each bough is lit by the bulb it carries, and gets darker towards the trunk
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 aBulb; attribute vec3 aGlow; varying vec3 vNear; varying vec3 vGlow; varying float vOut;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>\nvec3 tp = (instanceMatrix * vec4(position, 1.0)).xyz; vNear = tp - aBulb; vGlow = aGlow; float hh = clamp(tp.y / ${HEIGHT.toFixed(2)}, 0.0, 1.0); vOut = length(tp.xz) / (0.045 + 1.2 * pow(1.0 - hh, 0.94));`);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vNear; varying vec3 vGlow; varying float vOut;")
        .replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"))
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix(0.2, 1.2, smoothstep(0.35, 1.0, vOut));")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (diffuseColor.rgb + 0.004) * vGlow * 34.0 / (1.0 + 380.0 * dot(vNear, vNear));");
    };
    this.boughs = new THREE.InstancedMesh(g, m, N);
    this.boughs.frustumCulled = false;
    const o = new THREE.Object3D();
    o.rotation.order = "YXZ";
    const at: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) {
      const inner = i >= OUTER && i < OUTER + INNER;
      const leader = i >= OUTER + INNER;
      const u = inner ? (i - OUTER + 0.5) / INNER : (i + 0.5) / OUTER;
      const h = leader ? 0.885 : 0.035 + 0.94 * (1 - Math.sqrt(1 - u * 0.999)); // even cover: more boughs low down, where the tree is wide
      const a = leader ? i * 2.1 : i * 2.39996 + (rnd() - 0.5) * 0.35;
      const R = reach(h) * (inner ? 0.72 : 0.95 + rnd() * 0.14);
      const tilt = leader ? 1.5 : -0.62 + 0.25 * h + 0.95 * h ** 5 + (rnd() - 0.5) * 0.26;
      const s = leader ? 0.52 : Math.min(1.02, (R + 0.02) / (LONG * Math.cos(tilt))) * (0.92 + rnd() * 0.12);
      const r0 = leader ? 0 : Math.max(0, R - LONG * s * Math.cos(tilt));
      o.position.set(Math.sin(a) * r0, h * HEIGHT - (leader ? 0.02 : Math.sin(tilt) * LONG * s * 0.75), Math.cos(a) * r0);
      o.rotation.set(-tilt, a, leader ? i : (rnd() - 0.5) * 0.5);
      o.scale.setScalar(s);
      o.updateMatrix();
      this.boughs.setMatrixAt(i, o.matrix);
      this.boughs.setColorAt(i, new THREE.Color(0.85 + rnd() * 0.4, 0.9 + rnd() * 0.25, 0.75 + rnd() * 0.4));
      const b = new THREE.Vector3((rnd() - 0.5) * 0.16, 0.022, LONG * (0.7 + rnd() * 0.2)).applyMatrix4(o.matrix);
      b.toArray(bulb, i * 3);
      if (!inner && !leader) {
        at.push(b);
        this.bulbH.push(b.y / HEIGHT);
      }
    }
    g.setAttribute("aBulb", new THREE.InstancedBufferAttribute(bulb, 3));
    this.pivot.add(this.boughs);

    // the dark heart of the tree, so you never see through it
    const heart = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 12 }, (_, i) => new THREE.Vector2(reach(0.05 + (i / 11) * 0.87) * 0.46 * (1 - (i / 11) ** 4), HEIGHT * (0.05 + (i / 11) * 0.87))), 24), new THREE.MeshBasicMaterial({ map: thicket() }));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.6, 14).translate(0, 0.28, 0), new THREE.MeshStandardMaterial({ color: "#3a2214", roughness: 0.95 }));
    if (this.o.host) heart.material.color.setRGB(2.6, 3.2, 2.1); // seen from further off, with fewer boughs before it
    this.pivot.add(heart, trunk);

    // the bulbs and the haze round each
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0115, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), at.length);
    at.forEach((p, i) => this.bulbs.setMatrixAt(i, new THREE.Matrix4().setPosition(p)));
    this.bulbs.setColorAt(0, new THREE.Color());
    this.bulbs.frustumCulled = false;
    const hg = new THREE.BufferGeometry().setFromPoints(at);
    hg.setAttribute("color", new THREE.BufferAttribute(new Float32Array(at.length * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.halo = new THREE.Points(hg, soft(0.26));
    this.halo.frustumCulled = false;
    this.pivot.add(this.bulbs, this.halo);

    // gold beads draped round in swags
    const beads = fine ? 760 : 460;
    const string = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0105, 10, 8), new THREE.MeshStandardMaterial({ color: "#e0a648", metalness: 1, roughness: 0.24 }), beads);
    for (let i = 0; i < beads; i++) {
      const u = 1 - Math.sqrt(1 - (i / beads) * 0.97);
      const h = 0.1 + 0.84 * u;
      const a = 34 * Math.sqrt(1 - u) + 0.6;
      const sag = Math.abs(Math.sin(a * 2.5));
      const r = reach(h) * 1.0 + 0.015 + 0.02 * sag;
      string.setMatrixAt(i, new THREE.Matrix4().setPosition(Math.sin(a) * r, h * HEIGHT - 0.1 * sag * (1 - h), Math.cos(a) * r));
    }
    string.frustumCulled = false;
    this.pivot.add(string);

    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(600 * 3), 3));
    sg.setAttribute("color", new THREE.BufferAttribute(new Float32Array(600 * 3), 3));
    this.dust = new THREE.Points(sg, soft(0.07));
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  /** The outline of the tree, for finding where a tap lands; never drawn. */
  private skin() {
    this.hit = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 24 }, (_, i) => new THREE.Vector2(reach(i / 23), 0.05 + (i / 23) * (HEIGHT - 0.05))), 40), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    this.hit.visible = false;
    this.pivot.add(this.hit);
  }

  /** What it stands on: a velvet skirt, soft shadows, and on its own page a patch of polished floor. */
  private stand() {
    // points know nothing of the size of what they stand in
    if (this.o.host) for (const q of [this.halo, this.dust]) (q.material as THREE.PointsMaterial).size *= this.o.host.scale;
    const p: number[] = [];
    const ix: number[] = [];
    const [A, B] = [120, 10];
    for (let i = 0; i <= A; i++)
      for (let j = 0; j <= B; j++) {
        const a = (i / A) * Math.PI * 2;
        const v = j / B;
        const r = 0.09 + 0.66 * v + 0.025 * v * Math.sin(a * 11);
        p.push(Math.sin(a) * r, 0.24 * (1 - v) ** 1.7 + 0.012 + 0.022 * v * (1 + Math.sin(a * 11 + 1)), Math.cos(a) * r);
        if (i < A && j < B) {
          const k = i * (B + 1) + j;
          ix.push(k, k + 1, k + B + 1, k + B + 1, k + 1, k + B + 2);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const velvet = new THREE.MeshPhysicalMaterial({ color: "#5a0a14", roughness: 0.75, sheen: 1, sheenColor: new THREE.Color("#a83a34"), sheenRoughness: 0.35, side: THREE.DoubleSide });
    const edge = Array.from({ length: A }, (_, i) => new THREE.Vector3(...(p.slice((i * (B + 1) + B) * 3, (i * (B + 1) + B) * 3 + 3) as [number, number, number])));
    const trim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 240, 0.014, 8, true), new THREE.MeshStandardMaterial({ color: "#d9a441", metalness: 0.9, roughness: 0.35 }));
    this.scene.add(new THREE.Mesh(g, velvet), trim, shadow(1.75, 0.8));
    if (this.o.view === "room") return;
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    const x = c.getContext("2d")!;
    const rnd = random(3);
    for (let i = 0; i < 16; i++) {
      x.fillStyle = `hsl(${20 + rnd() * 6} 52% ${11 + rnd() * 5}%)`;
      x.fillRect(0, i * 64, 1024, 63);
      for (let k = 0; k < 26; k++) {
        x.fillStyle = `rgba(20,8,2,${rnd() * 0.25})`;
        x.fillRect(rnd() * 1024, i * 64 + rnd() * 62, 120 + rnd() * 400, 1.5);
      }
    }
    x.globalCompositeOperation = "destination-in";
    const q = x.createRadialGradient(512, 512, 120, 512, 512, 512);
    q.addColorStop(0, "#000");
    q.addColorStop(0.5, "rgba(0,0,0,0.7)");
    q.addColorStop(1, "transparent");
    x.fillStyle = q;
    x.fillRect(0, 0, 1024, 1024);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, depthWrite: false }));
    floor.renderOrder = -2;
    this.scene.add(floor);
  }

  /* ───────────── what the visitor changes ───────────── */

  setLights(l: TreeLights) {
    this.lights = l;
    this.dirty = true;
  }

  setHung(list: Hung[], photoUrl: (id?: string) => string | undefined, hidden?: string) {
    const keep = new Set(list.map((o) => o.id));
    for (const [id, h] of this.hung)
      if (!keep.has(id)) {
        this.pivot.remove(h.o);
        this.hung.delete(id);
      }
    for (const d of list) {
      let h = this.hung.get(d.id);
      if (!h) {
        const inner = d.kind === "photo" ? polaroid(this.photo(photoUrl(d.photo))) : this.proto(d.kind).clone();
        inner.position.y -= 1; // hang from the hook, so a swing turns about it
        const o = new THREE.Group().add(inner);
        o.scale.setScalar(d.kind === "photo" ? 0.105 : 0.098);
        this.pivot.add(o);
        h = { o, data: d, born: this.drawn < 0 ? -10 : performance.now() / 1000 };
        this.hung.set(d.id, h);
      } else if (h.data.a !== d.a || h.data.h !== d.h) h.born = performance.now() / 1000;
      h.data = d;
      const r = reach(d.h) + 0.045;
      h.o.position.set(Math.sin(d.a) * r, d.h * HEIGHT, Math.cos(d.a) * r);
      h.o.rotation.set(0, d.a, 0);
      h.o.visible = d.id !== hidden;
    }
    this.dirty = true;
  }
  private proto(kind: string) {
    if (!this.protos.has(kind)) this.protos.set(kind, (ORNAMENTS[kind] ?? ORNAMENTS.red)());
    return this.protos.get(kind)!;
  }
  private photo(url?: string) {
    if (!url) return null;
    let t = this.photos.get(url);
    if (!t) {
      t = new THREE.TextureLoader().load(url, (tex) => {
        const { width: w, height: h } = tex.image as HTMLImageElement;
        if (w > h) tex.repeat.set(h / w, 1);
        else tex.repeat.set(1, w / h);
        tex.offset.set((1 - tex.repeat.x) / 2, (1 - tex.repeat.y) / 2);
        this.dirty = true;
      });
      t.colorSpace = THREE.SRGBColorSpace;
      this.photos.set(url, t);
    }
    return t;
  }

  setGifts(list: GiftLook[]) {
    list.slice(0, GIFTS.length).forEach((l, i) => {
      let m = this.gifts.get(l.id);
      if (!m) {
        const spot = GIFTS[i];
        const { box, lid } = gift(l.wrap, l.ribbon, l.id === "gold" || l.id === "silver");
        const f = floorAt(spot.x, spot.y);
        const [gx, gz] = this.o.host ? BESIDE[i] : this.o.view === "room" ? [f.x - TREE_AT.x, TREE_AT.d - f.d] : AROUND[i];
        const g = new THREE.Group().add(box, lid);
        g.position.set(gx, 0, gz);
        g.rotation.y = spot.turn;
        g.scale.setScalar(spot.w);
        const s = shadow(spot.w * 0.98, 0.95);
        s.position.set(g.position.x - spot.w * 0.1, 0.004 + i * 0.0005, g.position.z + spot.w * 0.02);
        this.scene.add(g, s);
        m = { g, lid, w: spot.w, turn: spot.turn, open: l.open, act: null, t0: 0 };
        this.gifts.set(l.id, m);
      }
      m.open = l.open;
      if (m.act !== "open") m.lid.visible = !l.open || !!this.o.host;
      // seen from close by, an opened present has its lid propped up behind it and a softer light inside
      if (this.o.host && l.open) {
        const p = new THREE.Vector3(0, 0.68, -0.47);
        m.lid.rotation.x = -0.9;
        m.lid.position.copy(p).sub(p.clone().applyEuler(m.lid.rotation));
        ((m.g.children[0].children[3] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set("#ffc46a").multiplyScalar(0.8);
      }
    });
    this.dirty = true;
  }
  playGift(id: string, act: "open" | "nudge") {
    const m = this.gifts.get(id);
    if (m) Object.assign(m, { act, t0: performance.now() / 1000 });
  }

  /* ───────────── sparkle ───────────── */

  private spark(p: THREE.Vector3, v: THREE.Vector3, life: number, size: number, g = 0) {
    if (this.sparks.length < 600 && !this.o.calm) this.sparks.push({ p, v, age: 0, life, g, size });
  }
  private surface(a: number, h: number, out = 0.06) {
    const r = reach(h) + out;
    return new THREE.Vector3(Math.sin(a + this.pivot.rotation.y) * r, h * HEIGHT, Math.cos(a + this.pivot.rotation.y) * r);
  }
  burst(a: number, h: number) {
    for (let i = 0; i < 34; i++) this.spark(this.surface(a, h), new THREE.Vector3().randomDirection().multiplyScalar(0.15 + Math.random() * 0.35), 0.5 + Math.random() * 0.6, 0.6 + Math.random() * 0.8, 0.5);
    this.spiralAt = performance.now() / 1000;
  }
  fountain() {
    for (let i = 0; i < 420; i++) this.spark(this.surface(Math.random() * 6.283, 0.05 + Math.random() * 0.93), new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.3 + Math.random() * 0.9, (Math.random() - 0.5) * 0.3), 1.2 + Math.random() * 1.8, 0.6 + Math.random() * 1.2, 0.5);
  }

  /* ───────────── looking and pointing ───────────── */

  /** Fits the canvas to its box; on the tree's page `right` and `bottom` pixels are covered by the panel. */
  resize(right = 0, bottom = 0) {
    if (!this.renderer) return;
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.o.view === "room") {
      // drawn larger than shown, so walking closer stays sharp
      const k = Math.min(dpr * 1.35, (this.o.quality === "high" ? 1900 : 1200) / h);
      this.renderer.setPixelRatio(Math.max(1, k));
      this.camera.position.set(CAMERA.x, CAMERA.y, CAMERA.z);
      this.camera.setViewOffset(1600, 900, BOX.x * 1600, (BOX.y + SHIFT_Y) * 900, BOX.w * 1600, BOX.h * 900);
    } else {
      this.renderer.setPixelRatio(dpr);
      const see = Math.max((3.8 * h) / (h - bottom), (3 * h) / (w - right));
      this.camera.fov = 30;
      this.camera.position.set(0, 1.62, see / (2 * Math.tan((15 * Math.PI) / 180)));
      this.camera.lookAt(0, 1.4, 0);
      this.camera.aspect = w / h;
      this.camera.setViewOffset(w, h, right / 2, bottom / 2, w, h);
    }
    this.renderer.setSize(w, h, false);
    this.dirty = true;
  }
  /** Standing in somebody else's scene: the camera and the canvas it is seen through. */
  seenBy(camera: THREE.PerspectiveCamera, canvas: HTMLCanvasElement) {
    this.camera = camera;
    this.canvas = canvas;
  }
  private ndc(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
  }
  /** Where on the tree a point of the screen lands, or null beside it. */
  spotAt(x: number, y: number) {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(this.ndc(x, y), this.camera);
    this.pivot.updateWorldMatrix(true, true);
    const hit = ray.intersectObject(this.hit)[0];
    if (!hit) return null;
    const p = this.pivot.worldToLocal(hit.point.clone());
    return { a: Math.atan2(p.x, p.z), h: Math.min(0.97, Math.max(0.15, p.y / HEIGHT)) };
  }
  /** The ornament under a point of the screen, on the side facing us. */
  ornamentAt(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect();
    let best: string | null = null;
    let near = Infinity;
    const trunk = this.scene.getWorldPosition(new THREE.Vector3());
    const toEye = this.camera.position.clone().sub(trunk).setY(0).normalize();
    for (const [id, { o }] of this.hung) {
      const p = o.localToWorld(new THREE.Vector3(0, -1.1, 0));
      if (p.clone().sub(trunk).dot(toEye) < -0.1 || !o.visible) continue;
      const size = (0.1 * (this.o.host?.scale ?? 1) * r.height) / (2 * Math.tan((this.camera.fov * Math.PI) / 360) * p.distanceTo(this.camera.position));
      p.project(this.camera);
      const d = Math.hypot(((p.x + 1) / 2) * r.width + r.left - x, ((1 - p.y) / 2) * r.height + r.top - y);
      if (d < Math.max(size * 1.1, 14) && d < near) [best, near] = [id, d];
    }
    return best;
  }
  /** From far away: fewer boughs. */
  thin(far: boolean) {
    this.boughs.count = far ? Math.round(this.bulbH.length / (this.o.quality === "high" ? 4 : 2)) : this.boughs.instanceMatrix.count;
  }
  rotate(by: number) {
    this.turn += by;
    this.spin = Math.max(-0.05, Math.min(0.05, by));
    this.dirty = true;
  }

  /* ───────────── every frame ───────────── */

  private tick = (ms: number) => {
    this.raf = requestAnimationFrame(this.tick);
    this.pose(ms / 1000);
  };
  /** Everything as it is at `t` seconds, and drawn unless somebody else does that. */
  pose(t: number) {
    const gap = t - this.last;
    const l = this.lights;
    const flicker = l.on && l.mode !== "steady" && !this.o.calm;
    const swing = !this.o.calm && [...this.hung.values()].some((h) => t - h.born < 2.4);
    const busy = this.sparks.length > 0 || t - this.spiralAt < 2 || swing || [...this.gifts.values()].some((g) => g.act) || Math.abs(this.spin) > 0.0002;
    // the lights alone don't need 60 pictures a second
    if (!this.dirty && !busy && (!flicker || gap < (this.o.view === "room" ? 0.04 : 0.02))) return;
    const dt = Math.min(0.05, gap);
    this.last = t;
    this.dirty = false;
    // let go while moving and it glides on a little; let go at rest and it stays
    this.spin *= Math.exp(-dt * 6);
    if (!this.held && Math.abs(this.spin) > 0.0002) this.turn += this.spin * dt * 60;
    this.pivot.rotation.y = this.turn;

    const glow = this.glow.array as Float32Array;
    const halo = this.halo.geometry.attributes.color as THREE.BufferAttribute;
    const c = new THREE.Color();
    const hot = new THREE.Color();
    const n = this.bulbH.length;
    for (let i = 0; i < n; i++) {
      const k = bulbLevel(l, t, i, this.bulbH[i], this.o.calm);
      c.set(bulbColor(l.theme, i));
      hot.copy(c).lerp(WHITE, 0.22 * k).multiplyScalar(0.05 + 2.2 * k);
      this.bulbs.setColorAt(i, hot);
      c.multiplyScalar(k);
      c.toArray(glow, i * 3);
      halo.setXYZ(i, c.r * 0.8, c.g * 0.8, c.b * 0.8);
    }
    for (let i = n; i < this.boughs.instanceMatrix.count; i++) for (let j = 0; j < 3; j++) glow[i * 3 + j] = glow[(i % n) * 3 + j] * 0.6;
    this.glow.needsUpdate = halo.needsUpdate = true;
    this.bulbs.instanceColor!.needsUpdate = true;

    for (const h of this.hung.values()) {
      const s = t - h.born;
      h.o.rotation.z = s < 2.4 && !this.o.calm ? 0.42 * Math.exp(-2.1 * s) * Math.cos(8 * s) * (1 - s / 2.4) : 0;
    }
    if (!this.o.host) for (const g of this.gifts.values()) this.poseGift(g, t);

    const s = (t - this.spiralAt) / 1.7;
    if (s < 1 && !this.o.calm) for (let i = 0; i < 3; i++) this.spark(this.surface(s * 24 - this.turn, 0.04 + 0.95 * s, 0.09), new THREE.Vector3().randomDirection().multiplyScalar(0.05), 0.5 + Math.random() * 0.7, 0.5 + Math.random() * 0.8, 0.12);
    const pos = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    const col = this.dust.geometry.attributes.color as THREE.BufferAttribute;
    this.sparks = this.sparks.filter((p) => (p.age += dt) < p.life);
    this.sparks.forEach((p, i) => {
      p.v.y -= p.g * dt;
      p.p.addScaledVector(p.v, dt);
      pos.setXYZ(i, p.p.x, p.p.y, p.p.z);
      const k = Math.sin((p.age / p.life) * Math.PI) * p.size * 1.6;
      col.setXYZ(i, k, k * 0.72, k * 0.32);
    });
    this.dust.geometry.setDrawRange(0, this.sparks.length);
    pos.needsUpdate = col.needsUpdate = true;

    this.renderer?.render(this.scene, this.camera);
    if (this.drawn < 0) this.o.onFirstFrame?.();
    this.drawn = t;
  }

  private poseGift(g: GiftModel, t: number) {
    const s = t - g.t0;
    g.g.rotation.set(0, g.turn, 0);
    g.lid.position.set(0, 0, 0);
    g.lid.rotation.set(0, 0, 0);
    if (!g.act) return;
    if (g.act === "nudge") {
      g.g.rotation.z = Math.max(0, 1 - s / 0.6) * 0.07 * Math.sin(s * 26);
      if (s > 0.6) g.act = null;
      return;
    }
    // shiver on the floor, then the lid leaps off and light pours out
    g.g.rotation.z = s < 0.6 ? Math.sin(s * 34) * 0.05 * Math.sin((s / 0.6) * Math.PI) : 0;
    const u = Math.max(0, s - 0.62);
    g.lid.position.set(u * 1.1, 4.4 * u - 3.4 * u * u, -u * 0.5);
    g.lid.rotation.set(-u * 1.4, 0, -u * 2.6);
    g.lid.scale.setScalar(Math.max(0.001, 1 - Math.max(0, u - 0.55) * 2.4));
    if (u > 0 && u < 0.5) for (let i = 0; i < 4; i++) this.spark(g.g.position.clone().setY(g.w * 0.7), new THREE.Vector3((Math.random() - 0.5) * 0.9, 0.9 + Math.random() * 1.3, (Math.random() - 0.5) * 0.9), 0.6 + Math.random() * 0.8, 0.7 + Math.random(), 1.8);
    if (u > 1) {
      g.act = null;
      g.lid.visible = !g.open;
      g.lid.scale.setScalar(1);
      this.dirty = true;
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.scene.environment?.dispose();
    this.photos.forEach((t) => t.dispose());
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    if (!this.o.host) return;
    this.scene.removeFromParent();
    this.scene.traverse((x) => {
      const m = x as THREE.Mesh;
      m.geometry?.dispose();
      if (m.material) [m.material].flat().forEach((q) => q.dispose());
    });
  }
}

/** Where the presents stand on the tree's own page, round the skirt. */
const AROUND = [[-0.98, 0.42], [0.98, 0.4], [-0.62, 0.86], [0.66, 0.84], [-1.12, 0.92]];
/** Two rows in front of the tree, on the side of the fire, where the ending looks at them. */
const BESIDE = [[0.72, 0.96], [1.13, 0.84], [1.53, 0.62], [0.5, 1.4], [0.94, 1.36]];
const WHITE = new THREE.Color("#fff");
let dot: THREE.Texture | null = null;
const blob = (stops: [number, string][]) => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([a, s]) => q.addColorStop(a, s));
  x.fillStyle = q;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};
/** Soft glowing points, coloured one by one. */
const soft = (size: number) =>
  new THREE.PointsMaterial({ size, map: (dot ??= blob([[0, "rgba(255,255,255,1)"], [0.12, "rgba(255,255,255,0.5)"], [0.4, "rgba(255,255,255,0.1)"], [1, "rgba(255,255,255,0)"]])), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
/** Needles in deep shade, painted: what you glimpse between the branches. */
const thicket = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const x = c.getContext("2d")!;
  const rnd = random(9);
  x.fillStyle = "#070d07";
  x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 15000; i++) {
    const [px, py, a, l] = [rnd() * 1024, rnd() * 1024, Math.PI * (0.15 + rnd() * 0.7), 8 + rnd() * 16];
    const k = rnd() ** 2;
    x.strokeStyle = `rgb(${9 + k * 24} ${20 + k * 42} ${10 + k * 20})`;
    x.lineWidth = 0.8 + rnd() * 1.4;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * l * 0.5, py + Math.sin(a) * l);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1.5);
  return t;
};
/** A soft shadow lying on the floor. */
const shadow = (r: number, k: number) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob([[0, "#000"], [0.45, `rgba(0,0,0,${k})`], [0.7, `rgba(0,0,0,${k * 0.4})`], [1, "transparent"]]), transparent: true, depthWrite: false }));
  m.position.y = 0.002;
  m.renderOrder = -1;
  return m;
};
