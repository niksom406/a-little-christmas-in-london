import * as THREE from "three";
import type { Quality } from "@/lib/device";
import type { TreeLights } from "@/film/tree-lights";
import { roomLight, stocking } from "@/film/three/models";
import { HEIGHT, TreeScene, type GiftLook, type Hung } from "@/film/three/tree3d";
import { L } from "../MiniatureLondon/city";
import { London } from "../MiniatureLondon/London";
import { DISTRICTS, HOME, ZONE } from "../MiniatureLondon/plan";
import { makeHome } from "./home";
import { GLIDE, LOOK, MOST, TREE_AT, WIDE, beats, blend, ease, pullBack, shot, warmth, type Beat, type BeatId, type Cue, type Shot, type V } from "./timeline";

interface Options {
  quality: Quality;
  /** Reduced motion: one still picture after another; the light still comes up slowly. */
  still: boolean;
  names: ConstructorParameters<typeof London>[2]["names"];
  /** What the visitor made. All of it may be missing. */
  tree: { hung: Hung[]; turn: number; lights: TreeLights };
  gifts: GiftLook[];
  stockings: { color: string; pattern: string }[];
  onBeat: (b: BeatId) => void;
  onCue: (c: Cue) => void;
}

const V3 = new THREE.Vector3();
const list = (v: THREE.Vector3) => v.toArray() as V;
const DUSK = 0.16; // the city before the fire has woken it
const FAR = { dist: 325, el: 0.2, up: 17 }; // the globe a little low in the picture, so the words have the dark above it

/** The ending: the visitor's own room, and then everything that is around it. London's engine draws the city; this is its director. */
export class Finale {
  readonly london: London;
  private home: ReturnType<typeof makeHome>;
  private tree: TreeScene;
  private plan: Beat[];
  private at = 0;
  private t = 0;
  private from: Shot = WIDE;
  private view: Shot = WIDE;
  private env: THREE.Texture;
  private turn: { from: number; to: number; t: number };
  /** After the last word the globe can be turned by hand. */
  private orbit = { az: 0, el: 0, gaz: 0, gel: 0 };
  private off = new AbortController();

  constructor(gl: THREE.WebGLRenderer, private scene: THREE.Scene, private o: Options) {
    this.london = new London(gl, scene, { quality: o.quality, still: o.still, lit: DISTRICTS.map((d) => d.id), from: null, film: true, names: o.names, onChange: () => {}, onLight: () => {}, onSound: () => {}, onEnter: () => {} });
    const low = o.quality === "low";
    this.home = makeHome(low, o.still);
    this.london.root.add(this.home.group);
    this.london.adopt(this.home.bulbs);
    this.london.roof(HOME.x, HOME.z, HOME.w * 1.3);
    // the tree's and the stockings' own soft light; the city brings its own
    this.env = roomLight(gl);
    scene.environment = this.env;
    const spot = new THREE.Group();
    spot.position.set(...TREE_AT);
    this.home.group.add(spot);
    this.tree = new TreeScene(gl.domElement, { view: "room", quality: o.quality, calm: o.still, host: { in: spot, scale: HOME.scale } });
    this.tree.turn = o.tree.turn;
    this.tree.setLights(o.tree.lights);
    this.tree.setGifts(o.gifts);
    const { mantel } = this.home;
    o.stockings.forEach((s, i, all) => {
      const g = stocking(s.color, s.pattern);
      g.scale.setScalar(0.27);
      g.position.set(mantel.x + (i - (all.length - 1) / 2) * 0.46, mantel.y, mantel.z);
      g.rotation.z = (i % 2 ? 1 : -1) * 0.04;
      this.home.group.add(g);
    });
    this.turn = { from: o.tree.turn, to: o.tree.turn, t: 1 };
    this.plan = beats({ ornaments: o.tree.hung.length, photos: this.photos.length, gifts: o.gifts.filter((g) => g.open).length }).filter((b) => !o.still || b.id !== "away");
    const { x, z } = this.home.hearth;
    Object.assign(L.uZone.value[ZONE.home], { x, y: z });
    this.listen(gl.domElement);
    this.play();
  }

  /** Photographs arrive when they have been read from the visitor's device. */
  photosReady(url: (id?: string) => string | undefined) {
    this.tree.setHung(this.o.tree.hung, url);
  }
  private get photos() {
    return this.o.tree.hung.filter((h) => h.kind === "photo");
  }
  private get tall() {
    return this.london.camera.aspect < 0.85;
  }
  private get beat() {
    return this.plan[this.at];
  }

  /* ───────────── what the page can ask for ───────────── */

  play() {
    this.tree.turn = this.o.tree.turn;
    this.orbit = { az: 0, el: 0, gaz: 0, gel: 0 };
    this.start(0);
  }
  private start(i: number) {
    this.at = i;
    this.t = 0;
    this.from = this.view;
    this.aimed = -1;
    this.turn = { from: this.tree.turn, to: this.tree.turn, t: 1 };
    if (this.beat.id === "gifts" || this.beat.id === "letter") this.spinTo(this.o.tree.turn, 0);
    this.o.onBeat(this.beat.id);
  }
  /** On to the next beat; used by the letter. */
  next() {
    if (this.at < this.plan.length - 1) this.start(this.at + 1);
  }
  /** Skips to the letter, and from the flight to its end. */
  skip() {
    const to = this.plan.findIndex((b, i) => i > this.at && b.secs === null);
    if (to > 0) this.start(to);
  }

  /* ───────────── every frame ───────────── */

  private aimed = -1;
  /** Turns the tree the short way round until it faces `to`. */
  private spinTo(to: number, more: number) {
    const d = THREE.MathUtils.euclideanModulo(to - this.tree.turn + Math.PI, Math.PI * 2) - Math.PI;
    this.turn = { from: this.tree.turn, to: this.tree.turn + d + more, t: this.o.still ? 1 : 0 };
    if (this.o.still) this.tree.turn = this.turn.to;
  }

  step(dt: number) {
    const b = this.beat;
    const was = this.t;
    this.t += dt;
    for (const [at, c] of b.cues) if (was <= at && this.t > at) this.o.onCue(c);
    const past = this.plan.findIndex((x) => x.id === "warm") < this.at;
    const w = past ? { fire: 1, room: 1, city: 1 } : warmth(this.t);

    /* light */
    this.london.shineAt(THREE.MathUtils.lerp(DUSK, 1, w.city));
    const q = L.uZone.value[ZONE.home];
    // it spreads through the room from the hearth, candle by candle
    q.z = w.room >= 1 ? 1000 : this.o.still ? 1000 : w.room * 30 - 0.5;
    q.w = this.o.still ? w.room : 1;
    this.scene.environmentIntensity = 0.3 + 0.55 * w.room;
    const time = performance.now() / 1000;
    this.home.flame.uniforms.uTime.value = this.o.still ? 3 : time;
    this.home.flame.uniforms.uK.value = 0.42 + 0.62 * w.fire + (this.o.still ? 0 : 0.25 * Math.max(0, w.fire - Math.abs(this.t - 2.4) * 0.6) * (past ? 0 : 1));
    this.home.flames.scale.set(0.78 + 0.22 * w.fire, 0.5 + 0.5 * w.fire, 1);

    /* the tree */
    if (this.turn.t < 1) {
      this.turn.t = Math.min(1, this.turn.t + dt / (b.id === "photos" ? 1.5 : 2.4));
      this.tree.turn = THREE.MathUtils.lerp(this.turn.from, this.turn.to, ease(this.turn.t));
    }
    // once round, slowly, so that everything on it is seen
    if (b.id === "tree" && !this.o.still) this.tree.turn = this.turn.from + Math.PI * 2 * ease(this.t / b.secs!);
    // far away nobody can count its needles
    this.tree.thin(b.id === "away" || b.id === "last" ? this.london.camera.position.distanceTo(this.home.group.position) > 70 : false);
    this.tree.pose(time);

    this.view = this.look(b.id);
    const { eye, aim } = this.view;
    if (b.id === "away" || b.id === "last") this.london.hold(eye, aim);
    else {
      const m = this.home.group.matrixWorld;
      this.london.hold(list(V3.set(...eye).applyMatrix4(m)), list(V3.set(...aim).applyMatrix4(m)));
    }
    this.london.step(dt);
    if (b.secs !== null && this.t >= b.secs) this.next();
  }

  /** Where the camera is: in the room's own metres until it leaves, then in the city's. */
  private look(id: BeatId): Shot {
    if (id === "away" || id === "last") {
      const m = this.home.group.matrixWorld;
      const start = shot("letter", 0, this.tall);
      const [e, a] = [new THREE.Vector3(...start.eye).applyMatrix4(m), new THREE.Vector3(...start.aim).applyMatrix4(m)];
      const d = e.clone().sub(a);
      const dist = d.length();
      const az = Math.atan2(d.x, d.z);
      const k = id === "last" ? 1 : this.t / this.beat.secs!;
      if (id === "last") {
        const o = this.orbit;
        o.az += (o.gaz - o.az) * 0.12;
        o.el += (o.gel - o.el) * 0.12;
      }
      const drift = id === "last" && !this.o.still ? 0.016 * (this.t - 2 * (1 - Math.exp(-this.t / 2))) : 0;
      const out = pullBack(k, { aim: list(a), dist, az, el: Math.asin(d.y / dist) }, { aim: [0, FAR.up, 0], dist: FAR.dist * (this.tall ? 1.55 : 1), az: az + 0.34, el: FAR.el });
      if (id === "away") return out;
      // the same picture, slowly turning, or turned by hand
      const v = new THREE.Vector3(...out.eye).sub(V3.set(...out.aim));
      const s = new THREE.Spherical().setFromVector3(v);
      s.theta += drift + this.orbit.az;
      s.phi = THREE.MathUtils.clamp(s.phi - this.orbit.el, 0.35, 1.5);
      return { aim: out.aim, eye: list(v.setFromSpherical(s).add(V3.set(...out.aim))) };
    }
    let to: Shot;
    if (id === "photos") {
      const mine = this.photos.slice(0, MOST);
      const i = Math.min(mine.length - 1, Math.floor(this.t / LOOK));
      const p = mine[i];
      const [az, r] = [-0.12, 1.42 + 0.62 * (1 - p.h)];
      if (i !== this.aimed) {
        this.aimed = i;
        this.spinTo(az - p.a, 0);
      }
      const y = p.h * HEIGHT - 0.11;
      const k = i === 0 || this.o.still ? 1 : ease((this.t - i * LOOK) / 1.5);
      const before = mine[Math.max(0, i - 1)];
      const by = before.h * HEIGHT - 0.11, br = 1.42 + 0.62 * (1 - before.h);
      const [yy, rr] = [by + (y - by) * k, br + (r - br) * k];
      // a little below the middle, so the words have room
      to = { eye: [TREE_AT[0] + Math.sin(az) * rr, yy + 0.05, TREE_AT[2] + Math.cos(az) * rr], aim: [TREE_AT[0], yy - 0.03, TREE_AT[2]] };
    } else to = shot(id, !this.o.still ? this.t : id === "warm" ? 99 : 3, this.tall); // reduced motion: one held picture for each part
    const g = this.o.still ? 0 : GLIDE[id];
    return g ? blend(this.from, to, ease(this.t / g)) : to;
  }

  private listen(c: HTMLCanvasElement) {
    const opt = { signal: this.off.signal };
    let down: { x: number; y: number } | null = null;
    c.addEventListener("pointerdown", (e) => {
      if (this.beat.id !== "last") return;
      c.setPointerCapture(e.pointerId);
      down = { x: e.clientX, y: e.clientY };
    }, opt);
    c.addEventListener("pointermove", (e) => {
      if (!down) return;
      const k = 3 / c.clientHeight;
      this.orbit.gaz -= (e.clientX - down.x) * k;
      this.orbit.gel = THREE.MathUtils.clamp(this.orbit.gel + (e.clientY - down.y) * k, -0.12, 0.9);
      down = { x: e.clientX, y: e.clientY };
    }, opt);
    for (const n of ["pointerup", "pointercancel"] as const) c.addEventListener(n, () => (down = null), opt);
  }

  resize(w: number, h: number, dpr: number) {
    this.london.resize(w, h, dpr);
  }
  /** For the tests. */
  readonly debug = {
    beat: () => [this.beat.id, this.t] as const,
    plan: () => this.plan.map((b) => b.id),
    /** Runs on to `t` seconds into a beat. */
    at: (id: BeatId, t = 0) => {
      const i = this.plan.findIndex((b) => b.id === id);
      if (this.at !== i || t < this.t) this.start(i);
      while (this.t < t && this.at === i) this.step(0.05);
    },
  };

  dispose() {
    this.off.abort();
    this.scene.environment = null;
    this.scene.environmentIntensity = 1;
    this.env.dispose();
    this.tree.dispose();
    this.london.shineAt(1);
    L.uZone.value[ZONE.home].set(0, 0, -100, 1);
    this.london.dispose();
  }
}
