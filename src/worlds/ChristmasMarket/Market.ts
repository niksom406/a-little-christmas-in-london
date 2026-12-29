import * as THREE from "three";
import type { Quality } from "@/lib/device";
import { MARKET_START, type MarketSnapshot, type Ride, type Speaker } from "@/store/market-store";
import { Kit, type V3 } from "../WinterVillage/kit";
import { U, bulbs } from "../WinterVillage/look";
import { MARKET } from "../WinterVillage/plan";
import { Shadows, angle } from "../WinterVillage/moving";
import { People, type Person } from "../WinterVillage/people";
import { Carousel, Train, Wonders, makeIce, makeRink } from "./fair";
import { STALLS } from "./goods";
import { bake, pack, reflections, stillMaterial } from "./material";
import { BOXES, FAIR, GATE, LANTERNS, OUT, RENTAL, RINK, SKATING, STAGE, STALL_SPOTS, STROLLS, TABLES, TRACK, front, ground, offIce, onIce, settle } from "./plan";
import { Shop } from "./shop";
import { makeGround, makeSquare, rim } from "./square";
import { lettering } from "./lettering";
import { makeRental, makeStall, seat, type Build } from "./stalls";

export type MarketSound = "step" | "glide" | "pop" | "bell" | "sparkle" | "whistle" | "lid" | "hats" | "lantern" | "music" | "turn";

interface Options {
  quality: Quality;
  /** Reduced motion: no arrival flight, no camera glides, less snow. */
  still: boolean;
  onChange: (s: MarketSnapshot) => void;
  onSound: (n: MarketSound, level?: number) => void;
  onRode: (r: Ride) => void;
  /** Somebody answers: who (a keeper's name, or the kind of passer-by), for the bubble. */
  onSay: (who: Speaker | null) => void;
  /** The visitor leaves: on foot through the arch, or straight to a view of the whole village. */
  onOut: (how: "walk" | "whole") => void;
}

const V = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const ease = (t: number) => THREE.MathUtils.smootherstep(t, 0, 1);
/** Metres a rider travels round before the carousel's bell rings, in turns. */
const TURNS = 2;
/** Shopkeepers stand on a step behind their counter, to see over it. */
const floor = (x: number, z: number) => (STALL_SPOTS.some((s) => Math.abs(x - s.x) < 0.9 && Math.abs(z - s.z) < 2.2) ? 0.26 : ground(x, z));

/**
 * The Christmas market and its fairground, a square in the winter village. The village owns the picture, the sky, the
 * clocks and the camera; while the visitor is in here (`on`) the market moves that camera and listens to the hands.
 * Everything in this file counts in the market's own metres (plan.ts); only `cast`, `aimCamera` and `speak` touch the world outside.
 */
export class Market {
  readonly group = new THREE.Group();
  /** The visitor is in here, not elsewhere in the village. */
  private on = false;
  private low: boolean;
  private shop: Shop;
  private people: People;
  private shade: Shadows;
  private carousel: Carousel;
  private train: Train;
  private wonders: Wonders;
  private points: THREE.Points[] = [];
  private keepers: Person[] = [];
  private browsing: { p: Person; stall: number }[] = [];
  private riders: { p: Person; at: { p: THREE.Vector3; turn: number } }[] = [];
  private lamp = new THREE.PointLight("#ffd9b0", 7, 11, 1.7);
  private env: THREE.WebGLRenderTarget;
  private sheet: THREE.CanvasTexture;
  private time = 0;
  private frame = 0;

  private snap: MarketSnapshot = MARKET_START;
  private eye = new THREE.Vector3(-7, 11, 36.5);
  private aim = new THREE.Vector3(2, 5, 0);
  private wantEye = new THREE.Vector3();
  private wantAim = new THREE.Vector3();
  /** A move from one way of looking to the next: where it began, how far along it is. */
  private glide: { eye: THREE.Vector3; aim: THREE.Vector3; t: number; dur: number; lift: number } | null = null;
  private look = { az: Math.PI, el: 0.1 };
  private pan = 0;
  private leanIn = 0;

  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private goTo: { x: number; z: number; best: number; stuck: number; then?: string } | null = null;
  private stride = 0;
  private v = new THREE.Vector2();
  private lap = { at: 0, sum: 0 };
  private cut = 0;
  private ridden = 0;
  private chat: { p: Person; left: number } | null = null;
  /** The speech bubble's element: the engine moves it along with whoever is speaking. */
  bubble: HTMLElement | null = null;

  private pointers = new Map<number, { x: number; y: number }>();
  private down: { x: number; y: number; t: number; moved: boolean } | null = null;
  private off = new AbortController();
  private canvas: HTMLCanvasElement;
  private ray = new THREE.Raycaster();
  private still: THREE.Mesh[] = [];

  constructor(private renderer: THREE.WebGLRenderer, private camera: THREE.PerspectiveCamera, private o: Options) {
    this.low = Kit.light = o.quality === "low";
    this.canvas = renderer.domElement;
    this.env = reflections(renderer);
    stillMaterial.envMapIntensity = 0.3; // the village's own sky does the rest
    this.group.rotation.y = MARKET.turn;
    this.group.position.set(MARKET.x, MARKET.y, MARKET.z);

    /* what stands still: put together once, lit once */
    const b: Build = { bulbs: [], lamps: [], boards: [] };
    const shapes = makeSquare(b);
    const part = (f: (k: Kit) => void) => {
      const k = new Kit();
      f(k);
      shapes.push(k.build());
    };
    for (const pair of [[0, 2], [1, 3], [4, 6], [5, 7]]) part((k) => pair.forEach((i) => makeStall(k, b, i)));
    part((k) => makeRental(k, b));
    part((k) => makeRink(k, b));
    part((k) => Carousel.base(k, b));
    const paving = makeGround(this.low);
    shapes.push(paving);
    for (const g of shapes) {
      bake(g, b.lamps);
      if (g === paving) {
        // the lamplight dies away towards the snow outside
        const { lit, position: p } = g.attributes;
        for (let i = 0; i < p.count; i++) {
          const k = 0.72 * (1 - rim(p.getX(i), p.getZ(i)));
          lit.setXYZ(i, lit.getX(i) * k, lit.getY(i) * k, lit.getZ(i) * k);
        }
      }
      const mesh = new THREE.Mesh(pack(g), stillMaterial);
      g.computeBoundingSphere();
      mesh.receiveShadow = true;
      this.still.push(mesh);
      this.group.add(mesh);
    }
    const { geometry, map } = lettering(b.boards);
    this.group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, color: "#e6dccb" })));
    this.sheet = map;

    /* what moves */
    this.shop = new Shop(this.low);
    this.carousel = new Carousel();
    this.train = new Train();
    this.wonders = new Wonders(o.still);
    const lights = bulbs(b.bulbs);
    this.points = [lights, this.carousel.lights, ...this.train.lights, this.train.smoke.points, this.wonders.gold.points];
    this.shade = new Shadows(140, ground);
    this.group.add(this.shop.group, makeIce(), this.carousel.group, this.train.group, this.wonders.group, lights, this.shade.mesh, this.lamp);
    this.people = new People(this.low, [], { ground: floor, me: { x: 1.3, z: 20.6, turn: Math.PI }, fill: (make, r) => this.invite(make, r) });
    this.people.onStep = () => o.onSound("step", 0.45);
    this.me.hidden = true;
    this.group.add(this.people.group);
    this.points.push(this.people.dust);
    this.train.onWhistle = () => this.on && o.onSound("whistle", this.near(this.train.car(0).position, 22));
    this.train.onArrive = () => {
      if (!this.on) return;
      o.onSound("bell", 0.5 * this.near(this.train.car(0).position, 20));
      // hopped on shortly before the platform? then it goes round once more
      if (this.snap.mode !== "train" || this.ridden < TRACK.length * 0.6) return;
      o.onRode("train");
      this.stand("train");
    };

    this.listen();
  }

  /* ───────────── coming and going ───────────── */

  /** Where the camera stands now, in the market's own metres. */
  private here() {
    this.group.updateWorldMatrix(true, false);
    this.camera.updateMatrixWorld();
    this.group.worldToLocal(this.eye.copy(this.camera.position));
    this.group.worldToLocal(this.aim.set(0, 0, -4).applyMatrix4(this.camera.matrixWorld));
  }
  /** From behind the veil: down over the lane and in through the arch, under the market's name. */
  arrive() {
    this.enter();
    this.me.p.set(1.3, 0, 20.6);
    this.me.turn = this.look.az = Math.PI;
    this.me.q.setFromAxisAngle(UP, Math.PI);
    this.eye.set(-7, 11, 36.5);
    this.aim.set(2, 5, 0);
    if (this.o.still) return;
    this.set({ mode: "arrive" });
    this.move(6.5, 0);
  }
  /** From anywhere in the village: the camera flies over and comes down behind the visitor's shoulder. */
  fly() {
    this.here();
    this.enter();
    this.stand(null);
    const d = this.eye.distanceTo(this.wantEye);
    this.move(THREE.MathUtils.clamp(1.6 + d * 0.014, 1.8, 4.6), Math.min(26, d * 0.16));
  }
  /** On foot through the arch, without a break: same step, same view, same keys held down. */
  walkIn(from: { x: number; z: number; turn: number; az: number; el: number; stride: number; keys: Set<string>; stick: { x: number; y: number }; going: boolean }) {
    this.here();
    this.enter();
    this.me.p.set(from.x, 0, from.z);
    this.me.turn = from.turn;
    this.me.q.setFromAxisAngle(UP, from.turn);
    this.look = { az: from.az, el: from.el };
    this.stride = from.stride;
    this.keys = new Set(from.keys);
    this.stick = { ...from.stick };
    if (from.going) this.goTo = { x: 1.3, z: 20.6, best: Infinity, stuck: 0 };
  }
  private enter() {
    this.on = true;
    this.free();
    this.glide = null;
    this.set({ ...MARKET_START, mode: "walk" });
  }
  /** The visitor is elsewhere: everything here goes on without them. Says where they stood and what they were about. */
  rest() {
    const { me, look, stride } = this;
    const was = { x: me.p.x, z: me.p.z, turn: me.turn, az: look.az, el: look.el, stride, keys: new Set(this.keys), stick: { ...this.stick } };
    this.free();
    this.on = false;
    me.hidden = true;
    this.shop.hot = null;
    this.glide = null;
    this.pointers.clear();
    this.down = null;
    this.canvas.style.cursor = "";
    this.set(MARKET_START);
    return was;
  }
  /** Still things cast their shadow once the village has stopped building. */
  set shadows(on: boolean) {
    for (const m of this.still) m.castShadow = on;
  }
  /** Point sprites are sized in pixels, so they need the picture's height. */
  set scale(px: number) {
    for (const p of this.points) {
      const { uScale } = (p.material as THREE.ShaderMaterial).uniforms;
      if (uScale) uScale.value = px;
    }
  }

  /** How loudly something far away is heard, 0..1. */
  private near(p: THREE.Vector3, reach: number) {
    return THREE.MathUtils.clamp(1.15 - p.distanceTo(this.eye) / reach, 0.05, 1);
  }

  /** Everybody on the square. */
  private invite(make: (o: Partial<Person>, wear?: { part: "apron" | "book"; c: string }) => Person, r: () => number) {
    const share = this.low ? 0.5 : 1;
    STALL_SPOTS.forEach((s, i) => {
      const f = s.turn === 1 ? 1 : -1;
      const out = (s.turn * Math.PI) / 2;
      this.keepers.push(make({ kind: "sell", home: { x: s.x - f * 0.42, z: s.z + (i % 3) * 0.3 - 0.3, turn: out }, tall: 1.02 }, { part: "apron", c: STALLS[i].tint }));
      const n = this.low ? (i % 2 ? 0 : 1) : 1 + (i % 2);
      for (let j = 0; j < n; j++) this.browsing.push({ p: make({ kind: "shop", home: { x: s.x + f * (2.15 + r() * 0.2), z: s.z + (j ? 1.1 : -1.1) + (r() - 0.5) * 0.5, turn: out + Math.PI + (r() - 0.5) * 0.5 } }), stall: i });
    });
    this.keepers.push(make({ kind: "sell", home: { x: RENTAL.x + 0.25, z: RENTAL.z, turn: -Math.PI / 2 }, tall: 1.02 }, { part: "apron", c: "#2d5f8f" }));
    for (const { loop, people, speed } of STROLLS) {
      const n = Math.max(1, Math.round(people * share));
      for (const dir of [1, -1] as const) for (let i = 0; i < Math.ceil(n / 2); i++) make({ loop, s: ((i + r() * 0.5) / Math.ceil(n / 2)) * loop.length, dir, off: 0.36, speed: speed * (dir > 0 ? 1 : 0.92) });
    }
    for (const { loop, people, speed } of SKATING) {
      const n = Math.max(1, Math.round(people * share));
      for (let i = 0; i < n; i++) make({ loop, s: ((i + r() * 0.3) / n) * loop.length, dir: 1, speed, kind: "skate" });
    }
    // little groups in conversation
    for (const [x, z, n] of [[-1.6, 9.4, 2], [2.1, -5.4, 3], [-15.6, 7.2, 2], [13.6, -21.6, 2], [-3.2, -21.8, 3], [13.4, 7.6, 2]].slice(0, this.low ? 3 : 6)) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.6;
      make({ kind: "chat", home: { x: x + Math.sin(a) * 0.62, z: z + Math.cos(a) * 0.62, turn: a + Math.PI } });
    }
    // the carol singers
    for (let i = 0; i < (this.low ? 3 : 5); i++) {
      const a = -Math.PI / 2 + (i - (this.low ? 1 : 2)) * 0.5;
      make({ kind: "sing", home: { x: STAGE.x + 1.0 + Math.sin(a) * 1.75, z: STAGE.z + Math.cos(a) * 1.75, turn: a } }, { part: "book", c: ["#a92332", "#1f5a3a"][i % 2] });
    }
    // at the tables, on the horses and in the carriages
    TABLES.forEach((t, i) => {
      if (i === 0 || (this.low && i % 2)) return;
      for (const s of i % 2 ? [-1, 1] : [1]) this.sit(make({ kind: "sit" }), { p: new THREE.Vector3(t.x + s * 0.95, ground(t.x, t.z) + 0.52, t.z), turn: -s * (Math.PI / 2) });
    });
    for (const i of this.low ? [1, 4] : [1, 3, 6, 9, 12]) this.riders.push({ p: this.sit(make({ kind: "sit", astride: true }), this.carousel.seats[i]), at: this.carousel.seats[i] });
    for (const i of this.low ? [4, 9] : [4, 5, 7, 8, 11]) this.riders.push({ p: this.sit(make({ kind: "sit" }), this.train.seats[i]), at: this.train.seats[i] });
  }
  private sit(p: Person, at: { p: THREE.Vector3; turn: number }) {
    p.p.copy(at.p);
    p.turn = at.turn;
    p.q.setFromAxisAngle(UP, at.turn);
    return p;
  }

  /* ───────────── what the page can ask for ───────────── */

  private set(p: Partial<MarketSnapshot>) {
    this.snap = { ...this.snap, ...p };
    this.o.onChange(this.snap);
  }
  private get me() {
    return this.people.me;
  }
  /** Begins a camera move from wherever it is now. */
  private move(dur: number, lift = 0) {
    this.glide = this.o.still ? null : { eye: this.eye.clone(), aim: this.aim.clone(), t: 0, dur, lift };
  }
  /** Straight to your own feet. */
  skip() {
    if (this.snap.mode === "arrive") this.land();
  }
  private land() {
    this.glide = null;
    this.set({ mode: "walk" });
  }
  /** Puts the visitor on their feet in front of something, or just inside the arch. */
  private stand(id: string | null) {
    const out = id === null ? { x: 1.3, z: 20.6, turn: Math.PI } : id.startsWith("stall-") ? front(+id.slice(6)) : FAIR.find((f) => f.id === id)!.out;
    this.me.p.set(out.x, ground(out.x, out.z), out.z);
    this.me.turn = out.turn;
    this.me.q.setFromAxisAngle(UP, out.turn);
    this.look = { az: out.turn, el: 0.1 };
    this.free();
    this.travel();
    this.set({ mode: "walk", skating: false, stall: null, product: null, hover: null, near: id });
  }
  /** Lets go of whatever the visitor was doing. */
  private free() {
    this.people.seated = this.me.hidden = this.me.astride = false;
    this.goTo = null;
    this.keys.clear();
    this.stick = { x: 0, y: 0 };
    this.stride = 0;
    this.v.set(0, 0);
    this.shop.held = null;
    this.hush();
  }
  /** A camera move whose length and height suit the distance. */
  private travel() {
    this.view(this.wantEye, this.wantAim, 0);
    const d = this.eye.distanceTo(this.wantEye);
    this.move(THREE.MathUtils.clamp(0.7 + d * 0.055, 0.9, 2.6), d > 9 ? Math.min(7, d * 0.2) : 0);
  }
  private busy() {
    return this.snap.mode === "arrive";
  }
  /** Go and stand by a stall or an attraction. */
  visit(id: string) {
    this.skip();
    if (id.startsWith("stall-")) return this.browse(+id.slice(6));
    this.o.onSound("turn", 0.5);
    this.stand(id);
  }
  /** Up to a stall's counter. */
  browse(stall: number, product: string | null = null) {
    this.skip();
    if (this.snap.mode === "stall" && this.snap.stall === stall) return this.take(product);
    this.free();
    const out = front(stall, 2.7);
    this.me.p.set(out.x, 0, out.z);
    this.me.turn = out.turn;
    this.me.q.setFromAxisAngle(UP, out.turn);
    this.me.hidden = true; // you look over your own shoulder otherwise
    this.look = { az: out.turn, el: 0.1 };
    this.pan = 0;
    this.shop.held = product;
    this.set({ mode: "stall", skating: false, stall, product, hover: null, near: `stall-${stall}` });
    this.travel();
    this.o.onSound("bell", 0.35);
    this.keepers[stall].wave = 2.2;
    this.say(this.keepers[stall], 5.5);
  }
  /** Take a product in hand, or put it back. */
  take(product: string | null) {
    if (this.snap.mode !== "stall" || product === this.snap.product) return;
    this.shop.held = product;
    if (product) this.hush();
    this.o.onSound("pop", 0.6);
    this.set({ product });
  }
  /** The next product along, or the one before. */
  leaf(by: 1 | -1) {
    if (this.snap.stall === null) return;
    const goods = STALLS[this.snap.stall].goods;
    const i = goods.findIndex((g) => g.id === this.snap.product);
    this.take(goods[(i < 0 ? (by > 0 ? 0 : goods.length - 1) : i + by + goods.length) % goods.length].id);
  }
  /** The keeper thanks you. */
  thank() {
    if (this.snap.stall === null) return;
    const k = this.keepers[this.snap.stall];
    k.wave = 1.6;
    k.talk = 2.5;
  }
  /** Back to walking, from anything. */
  leave() {
    const { mode, skating, stall } = this.snap;
    if (mode === "arrive") return this.skip();
    if (mode === "walk") return skating ? this.stand("rink") : this.o.onOut("whole");
    this.o.onSound("turn", 0.4);
    this.stand(mode === "stall" ? `stall-${stall}` : mode === "carousel" ? "carousel" : mode === "train" ? "train" : "seat");
  }
  /** Does the one thing a place is for. */
  use(id: string) {
    if (this.busy()) this.skip();
    if (id.startsWith("stall-")) return this.browse(+id.slice(6));
    const near = this.snap.mode === "walk" && !this.snap.skating && this.snap.near === id;
    switch (id) {
      case "carousel":
        this.free();
        this.ridden = 0;
        this.me.astride = this.people.seated = true;
        this.look = { az: 0, el: 0.05 };
        this.set({ mode: "carousel", skating: false, hover: null, stall: null, product: null });
        this.travel();
        return this.o.onSound("bell", 0.8);
      case "train":
        this.free();
        this.people.seated = this.me.hidden = true;
        this.look = { az: 0, el: 0 };
        this.ridden = 0;
        this.set({ mode: "train", skating: false, hover: null, stall: null, product: null });
        this.travel();
        return this.o.onSound("whistle", 0.8);
      case "rink":
      case "rental":
        this.free();
        this.me.p.set(GATE.x, ground(GATE.x, GATE.z - 1.7), GATE.z - 1.7);
        this.me.turn = Math.PI;
        this.look = { az: Math.PI, el: 0.16 };
        this.lap = { at: Math.atan2(this.me.p.x - RINK.x, this.me.p.z - RINK.z), sum: 0 };
        this.set({ mode: "walk", skating: true, near: null, hover: null, stall: null, product: null });
        this.travel();
        return this.o.onSound("glide", 0.7);
      case "seat":
        this.free();
        this.people.seated = this.me.hidden = true;
        this.look = { az: 0, el: 0 };
        this.set({ mode: "seat", skating: false, hover: null, stall: null, product: null });
        return this.travel();
    }
    // the rest happens in front of you
    if (!near) this.stand(id);
    this.set({ near: id });
    if (id === "gifts") this.wonders.open(), this.o.onSound("lid");
    else if (id === "snowmen") this.wonders.bow(), this.o.onSound("hats");
    else if (id === "lanterns") {
      this.wonders.release(this.time);
      this.look.el = -0.12;
      this.o.onSound("lantern");
    } else if (id === "band") {
      this.o.onSound("music");
      const s = this.people.list.find((p) => p.kind === "sing")!;
      this.say(s, 4);
    }
  }
  /** The thumb stick: x to the right, y ahead, each -1 to 1. */
  steer(x: number, y: number) {
    this.stick = { x, y };
    if (x || y) this.goTo = null;
  }
  /** A picture of a product, for the bag. */
  portrait(id: string) {
    return this.shop.portrait(this.renderer, id);
  }

  private say(p: Person, seconds: number) {
    this.chat = { p, left: seconds };
    p.talk = seconds * 0.7;
    const keeper = this.keepers.indexOf(p);
    this.o.onSay(keeper >= 0 ? { keeper } : { kind: p.kind === "skate" ? "skater" : p.kind === "sing" ? "singer" : p.kind === "sit" ? "rider" : "visitor" });
  }
  private hush() {
    if (!this.chat) return;
    this.chat = null;
    this.o.onSay(null);
  }

  /* ───────────── hands on ───────────── */

  private listen() {
    const { signal } = this.off;
    const c = this.canvas;
    const opt = { signal };
    c.addEventListener("pointerdown", (e) => {
      if (!this.on) return;
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.down = this.pointers.size > 1 ? null : { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    }, opt);
    c.addEventListener("pointermove", (e) => {
      if (!this.on) return;
      const p = this.pointers.get(e.pointerId);
      if (!p) return void (e.pointerType === "mouse" && !this.busy() && this.over(e));
      const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
      [p.x, p.y] = [e.clientX, e.clientY];
      const d = this.down;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true;
      if (!d?.moved) return;
      const k = 3.2 / this.canvas.clientHeight;
      if (this.snap.mode === "stall") this.pan = THREE.MathUtils.clamp(this.pan - dx * k * 0.9, -1.7, 1.7);
      else {
        this.look.az -= dx * k;
        this.look.el = THREE.MathUtils.clamp(this.look.el + dy * k, this.snap.mode === "walk" ? -0.3 : -0.8, this.snap.mode === "walk" ? 1.0 : 0.8);
      }
    }, opt);
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      const d = this.down;
      this.down = null;
      if (!this.on || e.type === "pointercancel" || !d || d.moved || performance.now() - d.t > 600) return;
      if (this.busy()) return this.skip();
      this.press(e);
    };
    c.addEventListener("pointerup", up, opt);
    c.addEventListener("pointercancel", up, opt);
    c.addEventListener("pointerleave", () => this.snap.hover && this.set({ hover: null }), opt);
    window.addEventListener("keydown", (e) => {
      if (!this.on || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.("input,textarea,[contenteditable],[role=dialog]")) return;
      const k = e.key.toLowerCase();
      if (this.busy() && k !== "tab") return this.skip();
      if (k === "escape") return this.snap.product ? this.take(null) : this.leave();
      const { mode } = this.snap;
      if (mode === "stall" && (k === "arrowleft" || k === "arrowright")) return e.preventDefault(), this.leaf(k === "arrowright" ? 1 : -1);
      if (mode === "walk" && (k.startsWith("arrow") || k === "shift" || "wasd".includes(k))) {
        this.keys.add(k);
        if (k !== "shift") this.goTo = null;
        if (k.startsWith("arrow")) e.preventDefault();
        return;
      }
      if (e.repeat || (e.target as HTMLElement)?.closest?.("button,a")) return;
      if (mode === "walk" && (k === "e" || k === "enter") && this.snap.near) this.use(this.snap.near);
    }, opt);
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()), opt);
    window.addEventListener("blur", () => this.keys.clear(), opt);
  }
  private cast(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    return this.ray.ray.applyMatrix4(this.inverse.copy(this.group.matrixWorld).invert());
  }
  private inverse = new THREE.Matrix4();
  /** What is under a ray: a product, a person, a stall or an attraction, whichever is nearest. */
  private hit(ray: THREE.Ray) {
    let best: { d: number; kind: "goods" | "person" | "place"; id: string; person?: Person; stall?: number } | null = null;
    const closer = (n: NonNullable<typeof best>) => void ((!best || n.d < best.d) && (best = n));
    const goods = this.shop.pick(ray, this.snap.mode === "stall" ? 7 : 9);
    if (goods) closer({ d: goods.d - 0.7, kind: "goods", id: goods.id, stall: goods.stall });
    const box = new THREE.Box3();
    const at = (id: string, x: number, y0: number, z: number, hx: number, y1: number, hz: number) => {
      box.min.set(x - hx, y0, z - hz);
      box.max.set(x + hx, y1, z + hz);
      const p = ray.intersectBox(box, V);
      if (p) closer({ d: p.distanceTo(ray.origin), kind: "place", id });
    };
    STALL_SPOTS.forEach((s, i) => at(`stall-${i}`, s.x, 0, s.z, 1.5, 4.3, 2.5));
    at("carousel", -12.5, 0, -32, 5.2, 6.8, 5.2);
    at("rental", RENTAL.x, 0, RENTAL.z, 1.2, 3.3, 1.9);
    at("rink", GATE.x, 0, GATE.z, 1.7, 3.1, 0.35);
    if (!this.snap.skating) at("rink", RINK.x, 0, RINK.z, RINK.hx - 1, 0.1, RINK.hz - 1);
    at("band", STAGE.x, 0, STAGE.z, 2.8, 4.8, 2.8);
    at("gifts", -18.5, 0, 11, 1.7, 3.6, 1.7);
    at("snowmen", -20, 0, 3.3, 1.5, 2.1, 1.6);
    at("lanterns", LANTERNS.x + 0.4, 0, LANTERNS.z + 0.3, 1.1, 2.9, 1.0);
    at("seat", TABLES[0].x, 0, TABLES[0].z, 1.1, 1.0, 0.5);
    for (let i = 0; i < 4; i++) {
      const p = this.train.car(i).position;
      at("train", p.x, 0.1, p.z, 1.0, 2.1, 1.0);
    }
    for (const p of this.people.list) {
      if (p === this.me || p.hidden) continue;
      const foot = p.kind === "sit" ? p.p.y - 0.2 : p.p.y;
      const d = V.set(p.p.x, foot + 0.9, p.p.z).distanceTo(ray.origin);
      if (d > 26) continue;
      // near enough to the line from foot to head
      const top = new THREE.Vector3(p.p.x, foot + 1.7 * p.tall, p.p.z);
      const off = Math.sqrt(ray.distanceSqToSegment(new THREE.Vector3(p.p.x, foot + 0.2, p.p.z), top));
      if (off < 0.26 + d * 0.004) closer({ d: d - 0.3, kind: "person", id: "", person: p });
    }
    return best as { d: number; kind: "goods" | "person" | "place"; id: string; person?: Person; stall?: number } | null;
  }
  private over(e: PointerEvent) {
    if (this.snap.mode !== "walk" && this.snap.mode !== "stall") return;
    const h = this.hit(this.cast(e));
    const own = h?.kind === "place" && this.snap.mode === "stall";
    const id = !h || own ? null : h.kind === "goods" ? h.id : h.kind === "person" ? "person" : h.id;
    this.shop.hot = h?.kind === "goods" ? h.id : null;
    this.canvas.style.cursor = id ? "pointer" : "";
    if (id !== this.snap.hover) this.set({ hover: id });
  }
  private press(e: PointerEvent) {
    const ray = this.cast(e);
    const h = this.hit(ray);
    const { mode, skating } = this.snap;
    if (h?.kind === "person") {
      h.person!.wave = 2.2;
      this.o.onSound("pop", 0.4);
      return this.say(h.person!, 4.5);
    }
    if (mode === "stall") {
      if (h?.kind === "goods") return h.stall === this.snap.stall ? this.take(h.id) : this.browse(h.stall!, h.id);
      return this.take(null);
    }
    if (mode !== "walk") return;
    if (h?.kind === "goods") return this.browse(h.stall!, h.id);
    if (h?.kind === "place" && !(skating && h.id !== "rink")) return this.use(h.id);
    // the ground: walk there
    const t = -ray.origin.y / ray.direction.y;
    if (t > 0 && t < 60) this.goTo = { x: ray.origin.x + ray.direction.x * t, z: ray.origin.z + ray.direction.z * t, best: Infinity, stuck: 0 };
  }

  /* ───────────── every frame ───────────── */

  /** Moves the market on, whether or not the visitor is in it. The village has already moved its own camera. */
  step(dt: number) {
    this.time += dt;
    this.frame++;
    const { on, me } = this;
    if (!on) {
      this.here();
      // from across the valley nobody can tell a gingerbread house from a pudding
      const far = Math.hypot(this.eye.x, this.eye.z + 13);
      this.detail(far < 110);
    } else this.detail(true);
    const { mode } = this.snap;

    /* rides */
    const c = this.carousel;
    c.speed += ((mode === "carousel" ? 0.5 : 0.22) - c.speed) * (1 - Math.exp(-dt * 0.9));
    const was = c.angle;
    c.tick(dt, this.time);
    // it waits until you have sat down
    this.train.wanted = !on ? false : mode === "train" ? this.train.stopped && this.glide !== null : Math.hypot(me.p.x + 13, me.p.z + 18) < 9;
    this.train.tick(dt, mode === "train" ? Infinity : this.onLine());
    if (mode === "carousel") {
      this.sit(me, c.seats[0]);
      this.ridden += c.angle - was;
      if (this.ridden > TURNS * Math.PI * 2) {
        this.o.onRode("carousel");
        this.stand("carousel");
      }
    } else if (mode === "train") {
      this.ridden += this.train.speed * dt;
      this.sit(me, this.train.seats[2]);
    }
    if (!on) me.hidden = true;
    else if (mode === "seat") this.sit(me, { p: V.set(TABLES[0].x - 0.95, 0.52, TABLES[0].z), turn: Math.PI / 2 });
    else if (mode === "walk") this.stroll(dt);
    for (const { p, at } of this.riders) this.sit(p, at);
    for (const { p, stall } of this.browsing) p.hidden = mode === "stall" && stall === this.snap.stall;

    this.wonders.tick(dt, this.time);
    this.shop.peek(this.wonders.peek, this.wonders.out, this.time);

    // through the arch and away
    if (on && mode === "walk" && me.p.z > OUT) return this.o.onOut("walk");
    if (on) this.aimCamera(dt);
    this.shop.tick(dt, this.eye);
    this.shade.start();
    for (let i = 0; i < 4; i++) {
      const car = this.train.car(i);
      this.shade.put(car.position.x, car.position.z, 1.0, 1.7, car.rotation.y);
    }
    this.people.tick(dt, this.time, 999, this.shade, on, this.eye);
    this.shade.end();
    this.lamp.intensity = on ? 7 * U.uLights.value : 0;
    if (!on) return;
    this.warm(dt);
    if (this.frame % 8 === 0) this.notice();
    this.speak(dt);
  }

  /** Goods, benches, planters and lamp posts (the fifth part of makeSquare): their lights stay on when they are left out. */
  private detail(on: boolean) {
    this.shop.group.visible = this.wonders.group.visible = this.still[4].visible = on;
  }
  /** How far in front of the engine the visitor stands on the line. */
  private onLine() {
    const { x, z } = this.me.p;
    for (let d = 0; d < 9; d += 0.5) {
      const q = TRACK.at(this.train.s + 1.2 + d);
      if (Math.hypot(q.x - x, q.z - z) < 1.25) return d;
    }
    return Infinity;
  }
  /** The one light that follows the visitor, so faces near by are never in the dark. */
  private warm(dt: number) {
    const m = this.snap.mode;
    const p = m === "stall" ? V.copy(this.wantAim).setY(2.5).lerp(this.wantEye, 0.45) : V.copy(this.me.p).add(new THREE.Vector3(Math.sin(this.look.az) * 1.5, 3.1, Math.cos(this.look.az) * 1.5));
    this.lamp.position.lerp(p, 1 - Math.exp(-dt * 4));
  }
  private notice() {
    if (this.snap.mode !== "walk") return;
    const { x, z } = this.me.p;
    let [id, d]: [string | null, number] = [null, 1];
    if (!this.snap.skating) {
      STALL_SPOTS.forEach((_, i) => {
        const f = front(i, 2.4);
        const q = Math.hypot(x - f.x, z - f.z) / 2.9;
        if (q < d) [id, d] = [`stall-${i}`, q];
      });
      for (const f of FAIR) {
        const q = Math.hypot(x - f.x, z - f.z) / f.r;
        if (q < d) [id, d] = [f.id, q];
      }
    }
    if (id !== this.snap.near) this.set({ near: id });
  }
  private speak(dt: number) {
    const c = this.chat;
    if (!c) return;
    c.left -= dt;
    if (c.left <= 0) return this.hush();
    if (!this.bubble) return;
    const head = c.p.kind === "sit" ? 0.95 : 1.95;
    this.group.localToWorld(V.set(c.p.p.x, c.p.p.y + head * c.p.tall, c.p.p.z)).project(this.camera);
    const [w, h] = [this.canvas.clientWidth, this.canvas.clientHeight];
    const seen = V.z < 1 && Math.abs(V.x) < 1.05 && Math.abs(V.y) < 1.1;
    const half = this.bubble.offsetWidth / 2 + 10;
    // beside the card, never over it
    const left = half + (this.snap.mode === "stall" && w >= 640 ? 372 : 0);
    const px = THREE.MathUtils.clamp(((V.x + 1) / 2) * w, left, Math.max(left, w - half));
    const py = Math.max(this.bubble.offsetHeight + 74, ((1 - V.y) / 2) * h);
    this.bubble.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
    this.bubble.style.opacity = seen ? "1" : "0";
  }

  private stroll(dt: number) {
    const me = this.me;
    const has = (...names: string[]) => names.some((n) => this.keys.has(n));
    let f = (has("w", "arrowup") ? 1 : 0) - (has("s", "arrowdown") ? 1 : 0) + this.stick.y;
    let r = (has("d", "arrowright") ? 1 : 0) - (has("a", "arrowleft") ? 1 : 0) + this.stick.x;
    let push = Math.min(1, Math.hypot(f, r));
    let to = this.look.az + Math.atan2(-r, f);
    const skating = onIce(me.p.x, me.p.z);
    if (skating !== this.snap.skating) {
      if (skating) {
        this.v.set(Math.sin(me.turn), Math.cos(me.turn)).multiplyScalar(this.stride);
        this.lap = { at: Math.atan2(me.p.x - RINK.x, me.p.z - RINK.z), sum: 0 };
        this.o.onSound("glide", 0.6);
      } else this.stride = this.v.length();
      this.set({ skating, near: null });
    }
    me.skating = skating;
    let want = push * (has("shift") ? 4.6 : this.stick.x || this.stick.y ? 2.6 : 2.2);
    const go = this.goTo;
    if (go) {
      const [dx, dz] = [go.x - me.p.x, go.z - me.p.z];
      const d = Math.hypot(dx, dz);
      // shortcut: walks straight and slides along whatever is in the way; give it real path-finding if people tap far across the square
      go.stuck = d < go.best - 0.02 ? 0 : go.stuck + dt;
      go.best = Math.min(go.best, d);
      if (d < (skating ? 1.2 : 0.25) || go.stuck > (skating ? 2.5 : 0.9)) this.goTo = null;
      else {
        want = Math.min(d > 10 ? 3.4 : 2.2, 0.5 + d * 1.6);
        to = Math.atan2(dx, dz);
        this.look.az += angle(this.look.az, to) * (1 - Math.exp(-dt * 1.6));
      }
      [f, r, push] = this.goTo ? [1, 0, 1] : [0, 0, 0];
      if (!this.goTo) want = 0;
    }
    const from = { x: me.p.x, z: me.p.z };
    if (skating) this.skate(dt, push, f, to);
    else {
      this.stride += (want - this.stride) * (1 - Math.exp(-dt * 9));
      if (f || r) {
        me.turn += angle(me.turn, to) * (1 - Math.exp(-dt * 9));
        if (r) this.look.az -= r * dt * 0.9;
      }
      me.p.x += Math.sin(me.turn) * this.stride * dt;
      me.p.z += Math.cos(me.turn) * this.stride * dt;
      me.lean += -me.lean * (1 - Math.exp(-dt * 8));
    }
    const aim = { x: me.p.x, z: me.p.z };
    for (let i = 0; i < 4; i++) {
      // nobody walks through a carriage
      const q = this.train.car(i).position;
      const [dx, dz] = [me.p.x - q.x, me.p.z - q.z];
      const d = Math.hypot(dx, dz);
      if (d < 1.15 && d > 0) (me.p.x = q.x + (dx / d) * 1.15), (me.p.z = q.z + (dz / d) * 1.15);
    }
    settle(me.p, from);
    if (skating && dt) {
      // the barrier takes the speed out of you, and sends a little back
      const [bx, bz] = [(me.p.x - aim.x) / dt, (me.p.z - aim.z) / dt];
      if (Math.hypot(bx, bz) > 0.05) this.v.x += bx * 1.25, (this.v.y += bz * 1.25);
      if (this.v.length() > 6.5) this.v.setLength(6.5);
      const a = Math.atan2(me.p.x - RINK.x, me.p.z - RINK.z);
      // a lap only counts out towards the edge, not turning on the spot in the middle
      if (offIce(me.p.x, me.p.z) > -5.2) this.lap.sum += angle(this.lap.at, a);
      this.lap.at = a;
      if (Math.abs(this.lap.sum) > Math.PI * 2) {
        this.lap.sum = 0;
        this.o.onRode("skate");
      }
    }
    me.p.y += (ground(me.p.x, me.p.z) - me.p.y) * (1 - Math.exp(-dt * 18));
    me.q.setFromAxisAngle(UP, me.turn);
  }
  /** On the ice you push, glide, lean into the bend and take a while to stop. */
  private skate(dt: number, push: number, f: number, to: number) {
    const { me, v } = this;
    const brake = f < -0.3 && !this.goTo;
    const speed = v.length();
    if (push && !brake) {
      const turn = angle(me.turn, to);
      const step = turn * (1 - Math.exp(-dt * 2.7));
      me.turn += step;
      this.look.az += angle(this.look.az, me.turn) * (1 - Math.exp(-dt * 1.5));
      const thrust = 3.9 * push * Math.max(0.15, Math.cos(turn)) * (0.75 + 0.25 * Math.sin(this.time * 5));
      v.x += Math.sin(me.turn) * thrust * dt;
      v.y += Math.cos(me.turn) * thrust * dt;
      me.lean += (THREE.MathUtils.clamp((-step / (dt || 1)) * speed * 0.055, -0.34, 0.34) - me.lean) * (1 - Math.exp(-dt * 5));
    } else me.lean += -me.lean * (1 - Math.exp(-dt * 4));
    // blades hold sideways and run freely forwards
    const [sx, sz] = [Math.sin(me.turn), Math.cos(me.turn)];
    const along = v.x * sx + v.y * sz;
    const side = v.x * sz - v.y * sx;
    const [a, s] = [along * Math.exp(-dt * (brake ? 3.4 : 0.36 + Math.max(0, speed - 4.6) * 0.6)), side * Math.exp(-dt * 3.2)];
    v.set(a * sx + s * sz, a * sz - s * sx);
    me.p.x += v.x * dt;
    me.p.z += v.y * dt;
    this.stride = v.length();
    this.cut += speed * dt;
    if (this.cut > 3.4 && push) {
      this.cut = 0;
      this.o.onSound("glide", 0.35);
    }
  }

  /** Where the camera wants to be for what the visitor is doing. */
  private view(eye: THREE.Vector3, aim: THREE.Vector3, dt: number) {
    const { mode, stall, product } = this.snap;
    const { az, el } = this.look;
    const me = this.me;
    const tall = this.camera.aspect < 0.85;
    if (mode === "stall" && stall !== null) {
      const m = seat(STALL_SPOTS[stall]);
      let x = this.pan;
      const at = product ? this.shop.where(product, V) : null;
      if (at) x = at.applyMatrix4(m.clone().invert()).x;
      this.leanIn += ((product ? 1 : 0) - this.leanIn) * (dt ? 1 - Math.exp(-dt * 4) : 1);
      const k = this.leanIn;
      this.side += (x - this.side) * (dt ? 1 - Math.exp(-dt * 5) : 1);
      const s = this.side;
      // the card covers the left of a wide window and the foot of a tall one
      const [dx, dy] = tall ? [0, -0.75 + 0.45 * k] : [-0.85 + 0.43 * k, 0];
      // far enough back to see the whole counter, however narrow the window
      const back = tall ? 3.1 - k * 1.15 : 2.2 + (1 - k) * (1.6 + Math.max(0, 1.75 - this.camera.aspect) * 1.9);
      eye.set(s * (tall ? 1 : 0.42 + 0.5 * k) + dx * 0.6, 2.02 - 0.14 * k, 1.4 + back).applyMatrix4(m);
      aim.set(s * (tall ? 1 : 0.5 + 0.5 * k) + dx, 1.42 + dy, 0.9).applyMatrix4(m);
    } else if (mode === "carousel") {
      const a = me.turn + az;
      // outwards from the middle
      const [ox, oz] = [(me.p.x + 12.5) / 4.55, (me.p.z + 32) / 4.55];
      eye.set(me.p.x - Math.sin(a) * 1.9 + ox * 0.75, me.p.y + 1.2 + el * 1.2, me.p.z - Math.cos(a) * 1.9 + oz * 0.75);
      aim.set(me.p.x + Math.sin(a) * 2.4 - ox * 0.1, me.p.y + 0.8 - el, me.p.z + Math.cos(a) * 2.4 - oz * 0.1);
    } else if (mode === "train" || mode === "seat") {
      const a = me.turn + az;
      const h = me.p.y + 0.78;
      eye.set(me.p.x - Math.sin(me.turn) * 0.1, h, me.p.z - Math.cos(me.turn) * 0.1);
      const up = mode === "seat" ? 0.06 - el : -0.03 - el;
      aim.set(eye.x + Math.sin(a) * 4, h + up * 4, eye.z + Math.cos(a) * 4);
    } else {
      const far = this.snap.skating ? 5.4 : 4.4;
      const nod = this.o.still || this.snap.skating ? 0 : Math.sin(me.step * 2) * 0.014 * Math.min(1, this.stride / 2);
      aim.set(me.p.x, me.p.y + 1.6 + nod, me.p.z);
      eye.set(me.p.x - Math.sin(az) * Math.cos(el) * far, me.p.y + 1.72 + nod + Math.sin(el) * far, me.p.z - Math.cos(az) * Math.cos(el) * far);
      // stay out of the stalls: come closer when one is in the way
      const dir = eye.clone().sub(aim);
      const len = dir.length();
      const ray = new THREE.Ray(aim, dir.normalize());
      let d = len;
      for (const b of BOXES) {
        const p = ray.intersectBox(new THREE.Box3(new THREE.Vector3(b.x - b.hx - 0.5, 0, b.z - b.hz - 0.2), new THREE.Vector3(b.x + b.hx + 0.5, b.h + 0.5, b.z + b.hz + 0.2)), V);
        if (p) d = Math.min(d, Math.max(0.8, p.distanceTo(aim) - 0.15));
      }
      eye.copy(aim).addScaledVector(dir, d);
      // squeezed between two stalls there is no room to look over your own shoulder
      if (dt) me.hidden = d < 1.7;
      eye.y = Math.max(eye.y, ground(eye.x, eye.z) + 0.35);
      aim.x += Math.sin(az) * 3;
      aim.z += Math.cos(az) * 3;
      aim.y += 0.05;
    }
  }
  private side = 0;
  /** For the tests: a camera that stays where it is put. */
  private fixed: [V3, V3] | null = null;

  private aimCamera(dt: number) {
    const { mode } = this.snap;
    this.view(this.wantEye, this.wantAim, dt);
    const g = this.glide;
    if (mode === "arrive" && g) {
      // down over the street, through the arch, to just behind you
      g.t += dt;
      const t = Math.min(1, g.t / g.dur);
      const e = ease(t);
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-7, 11, 36.5), new THREE.Vector3(-3.4, 7.2, 32.6), new THREE.Vector3(-0.4, 3.5, 28.8), this.wantEye.clone()]);
      this.eye.copy(path.getPoint(e));
      this.aim.copy(g.aim).lerp(this.wantAim, THREE.MathUtils.smoothstep(e, 0.2, 1));
      if (t >= 1) this.land();
    } else if (g) {
      g.t += dt;
      const t = Math.min(1, g.t / g.dur);
      const e = ease(t);
      this.eye.lerpVectors(g.eye, this.wantEye, e);
      this.eye.y += Math.sin(e * Math.PI) * g.lift;
      this.aim.lerpVectors(g.aim, this.wantAim, THREE.MathUtils.smoothstep(t, 0, 0.92));
      if (t >= 1) this.glide = null;
    } else {
      // with reduced motion a long way is a cut, not a flight
      const k = mode === "walk" && !(this.o.still && this.eye.distanceTo(this.wantEye) > 2) ? 1 - Math.exp(-dt * 12) : 1;
      this.eye.lerp(this.wantEye, k);
      this.aim.lerp(this.wantAim, k);
    }
    if (this.fixed) this.eye.set(...this.fixed[0]), this.aim.set(...this.fixed[1]);
    this.group.localToWorld(this.camera.position.copy(this.eye));
    this.camera.lookAt(this.group.localToWorld(V.copy(this.aim)));
    this.camera.updateMatrixWorld();
  }

  /** For the tests: what is where. */
  get debug() {
    return { info: this.renderer.info, me: this.me, train: this.train, carousel: this.carousel, speed: () => this.v.length(), shop: this.shop, people: this.people, camera: this.camera, see: (eye?: V3, aim?: V3) => (this.fixed = eye && aim ? [eye, aim] : null), wonders: this.wonders };
  }

  dispose() {
    this.off.abort();
    this.group.removeFromParent();
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const x of m.material ? [m.material].flat() : []) x.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    this.shop.dispose();
    this.env.dispose();
    this.sheet.dispose();
  }
}
