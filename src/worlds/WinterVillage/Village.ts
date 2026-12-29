import { N8AOPostPass } from "n8ao";
import { BloomEffect, EffectComposer, EffectPass, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Quality } from "@/lib/device";
import { START, type CameraMode, type Snapshot } from "@/store/village-store";
import { makeBuildings } from "./buildings";
import { Kit, type V3 } from "./kit";
import { Life, stepTo, type Grab } from "./life";
import { FALL, Sky, U, blocks, bulbs, flakes, gusts, pools, puffs, spread, type Bulb, type Puff, type Put } from "./look";
import { Market } from "../ChristmasMarket/Market";
import { CAROUSEL, FLAT, LOTS, MARKET, RINK, TREE, FACING, atDoor, fromMarket, groundAt, hill, toMarket, type Lot } from "./plan";
import { STAR, makeCableCar, makeCarousel, makeScenery } from "./scenery";
import { makeGround } from "./terrain";
import { OPENING, SNOW_AFTER, SNOW_FOR, startOf, type Stage } from "./timeline";

/** Reduced motion sees the same opening as a series of soft fades, this many times faster. */
const BRISK = 5;

export type VillageSound = "lights" | "gift" | "land" | "knock" | "star" | "block" | "paint" | "tree" | "step" | "whistle";

interface Options {
  quality: Quality;
  /** Start with the finished village instead of watching it build. */
  calm: boolean;
  /** Reduced motion: nothing falls, the camera holds still, fewer and slower snowflakes. */
  still: boolean;
  signs: { shops: string[]; inn: string; workshop: string; station: string };
  onChange: (s: Snapshot) => void;
  onSound: (name: VillageSound, level?: number) => void;
  /** Someone has gone all the way round on the train. */
  onRode: () => void;
  /** What the Christmas market, a square of this village, tells the page. */
  market: Pick<ConstructorParameters<typeof Market>[2], "onChange" | "onSound" | "onRode" | "onSay">;
}

interface Pose {
  x: number;
  y: number;
  z: number;
  dist: number;
  az: number;
  el: number;
}
const WHOLE: Pose = { x: -34, y: 26, z: 4, dist: 250, az: 0.1, el: 0.25 };
/** The camera's path through the opening: [second, pose]. Smooth all the way, never stopping. */
const PATH: [number, Pose][] = [
  [0, { x: 0, y: 0, z: 14, dist: 250, az: -0.8, el: 0.66 }],
  [4.4, { x: 0, y: 2, z: 42, dist: 118, az: -0.72, el: 0.52 }],
  [8.5, { x: 0, y: 4, z: 50, dist: 58, az: -0.48, el: 0.4 }],
  [14, { x: -6, y: 4, z: 34, dist: 84, az: -0.2, el: 0.44 }],
  [19.5, { x: 0, y: 6, z: 8, dist: 150, az: 0.1, el: 0.5 }],
  [23.5, { x: 0, y: 8, z: 4, dist: 84, az: 0.26, el: 0.34 }],
  [28.5, { x: 0, y: 7, z: 14, dist: 70, az: 0.16, el: 0.3 }],
  [33, { x: 0, y: 10, z: 8, dist: 112, az: 0, el: 0.29 }],
  [36.5, { x: 0, y: 12, z: 4, dist: 140, az: -0.1, el: 0.27 }],
  [OPENING.end, WHOLE],
];
const KEYS = ["x", "y", "z", "dist", "az", "el"] as const;
function along(t: number): Pose {
  const n = PATH.length;
  let i = 0;
  while (i < n - 2 && t > PATH[i + 1][0]) i++;
  const [t0, a] = PATH[i];
  const [t1, b] = PATH[i + 1];
  const h = t1 - t0;
  const f = THREE.MathUtils.clamp((t - t0) / h, 0, 1);
  const [f2, f3] = [f * f, f * f * f];
  const slope = (j: number, k: (typeof KEYS)[number]) => (j <= 0 || j >= n - 1 ? 0 : (PATH[j + 1][1][k] - PATH[j - 1][1][k]) / (PATH[j + 1][0] - PATH[j - 1][0]));
  const out = {} as Pose;
  for (const k of KEYS) out[k] = (2 * f3 - 3 * f2 + 1) * a[k] + (f3 - 2 * f2 + f) * h * slope(i, k) + (3 * f2 - 2 * f3) * b[k] + (f3 - f2) * h * slope(i + 1, k);
  return out;
}

/** Where a landmark's name board hangs: height, and how far in front of its middle. Shops have theirs over the awning. */
const BOARD = { inn: [3.56, 5.86], workshop: [3.43, 4.44], station: [4.04, 8.7] } as const;

/** A smooth step from one place to a new one never pops through a wall: anywhere near a house the eye glides up over it. */
function above(eye: THREE.Vector3) {
  let over = eye.y;
  for (const l of LOTS) {
    const d = Math.hypot(Math.max(0, Math.abs(eye.x - l.x) - l.hx), Math.max(0, Math.abs(eye.z - l.z) - l.hz));
    if (d < 5) over = Math.max(over, THREE.MathUtils.lerp(eye.y, Math.max(eye.y, l.height + 1.5), 1 - THREE.MathUtils.smoothstep(d, 1, 5)));
  }
  eye.y = over;
}

const turnOf = (l: Lot) => (l.turn * Math.PI) / 2;
const near = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

export class Village {
  private composer: EffectComposer;
  private ao: N8AOPostPass | null = null;
  /** Everything the village puts into the shared scene. */
  private root = new THREE.Group();
  readonly camera = Object.assign(new THREE.PerspectiveCamera(38, 1, 1, 1600), { manual: true }); // manual: the canvas leaves its lens alone
  private sky: Sky;
  private falling = new THREE.Group();
  private settled = new THREE.Group();
  private signs: { mesh: THREE.Mesh; y: number; t: number }[] = [];
  private glow: THREE.Points;
  private snow: THREE.Points;
  private life: Life;
  private carousel = makeCarousel();
  readonly market: Market;
  private cable = makeCableCar();
  private scenery: ReturnType<typeof makeScenery>;
  private ground: ReturnType<typeof makeGround>;
  private wind: THREE.Points;
  private dust: THREE.Points;
  /** Seconds at which something lands, for the ears: when, and how loud. */
  private knocks: { t: number; k: number }[] = [];
  private heard = 0;
  private quiet = 0;
  private last = 0;
  /** When the last block, garland and flake of roof snow is in place. */
  private built = 0;
  private low: boolean;

  private clock = 0;
  private time = 0;
  private night = 0;
  private wantNight = false;
  private lit = 0;
  private gone = false;
  private slow = 0;
  private tock = 0;
  private ratio = 1;

  private goal: Pose = { ...WHOLE };
  private pose: Pose = { ...PATH[0][1] };
  private snap: Snapshot = START;
  private back: Pose | null = null;

  private pointers = new Map<number, { x: number; y: number }>();
  private down: { x: number; y: number; t: number; moved: boolean } | null = null;
  private grab: Grab | null = null;
  private grabAt = new THREE.Vector3();
  private pinch = 0;
  private keys = new Set<string>();
  private look = { az: 0, el: 0.16 };
  private eye = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private stride = 0;
  /** The door you were last standing at, so a card you put away stays away. */
  private stood: number | null = null;
  /** The thumb stick, or a spot on the ground to walk to. */
  private stick = { x: 0, y: 0 };
  private goTo: { x: number; z: number; best: number; stuck: number } | null = null;
  /** Which building glows, and an extra flare when somebody answers the door. */
  private hot: number | null = null;
  private flare = 0;
  private off = new AbortController();
  private canvas: HTMLCanvasElement;
  private ray = new THREE.Raycaster();

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private o: Options) {
    this.low = Kit.light = o.quality === "low";
    this.canvas = renderer.domElement;
    this.canvas.style.touchAction = "none";
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    this.sky = new Sky(this.low ? 2048 : 4096);
    scene.fog = this.sky.fog;
    scene.add(this.root);
    U.uStill.value = o.still ? 1 : 0;
    U.uHover.value.set(0, 0, 0);
    this.ground = makeGround(this.low);
    this.root.add(this.sky.group, this.ground.group, this.falling, this.settled, this.carousel.group, this.cable.group);

    const { hung, chimneys, landings } = this.makeHouses();
    const scenery = (this.scenery = makeScenery(this.low));
    this.carousel.bulbs.forEach((p, i) => hung.push({ p, c: i % 2 ? "#ffd792" : "#ff6a5a", t: OPENING.dress + 3, size: 0.09 }));
    this.glow = bulbs([...hung, ...scenery.bulbs]);
    this.snow = flakes(o.still ? 500 : this.low ? 1400 : 4200, o.still ? 0.35 : 1);
    this.wind = gusts(o.still ? 0 : this.low ? 84 : 280);
    this.dust = puffs(landings);
    this.root.add(scenery.group, this.glow, this.snow, this.wind, this.dust);
    const warm = LOTS.filter((l) => l.kind !== "stall").map((l) => {
      const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][l.turn];
      const out = (f[0] ? l.hx : l.hz) + 1.6;
      return { x: l.x + f[0] * out, y: Math.max(groundAt(l.x, l.z), groundAt(l.x + f[0] * out, l.z + f[1] * out)) + 0.09, z: l.z + f[1] * out, r: l.shop === undefined ? 4.6 : 5.4, k: l.shop === undefined ? 0.34 : 0.5 };
    });
    this.root.add(pools([...scenery.lamps.map((l) => ({ x: l.x, y: l.y + 0.07, z: l.z, r: 4.8, k: 0.36 })), ...warm, { x: TREE.x, y: 0.36, z: TREE.z, r: 15, k: 0.42 }, { x: RINK.x, y: 0.31, z: RINK.z, r: 13, k: 0.4 }, { x: CAROUSEL.x, y: 0.26, z: CAROUSEL.z, r: 9, k: 0.5 }], 0));
    this.life = new Life(this.low, chimneys, scenery.solids);
    this.life.santa.onGift = () => o.onSound("gift");
    this.life.santa.onLand = () => o.onSound("land");
    this.life.santa.onBack = () => this.snap.mode === "ride" && this.whole();
    this.life.people.onStep = () => o.onSound("step", 0.5 + this.stride * 0.08);
    const { train } = this.life;
    train.onBoard = () => o.onSound("whistle");
    train.onBack = () => {
      if (this.snap.mode !== "train") return;
      o.onRode();
      this.visit(LOTS.findIndex((l) => l.kind === "station"));
    };
    this.root.add(this.life.group);
    this.market = new Market(renderer, this.camera, { quality: o.quality, still: o.still, ...o.market, onOut: (how) => (how === "walk" ? this.comeOut() : this.whole()) });
    this.root.add(this.market.group);

    this.composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType });
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    if (!this.low) {
      const ao = new N8AOPostPass(this.scene, this.camera, 100, 100);
      Object.assign(ao.configuration, { aoRadius: 1.7, distanceFalloff: 1, intensity: 2.6, halfRes: true, color: new THREE.Color("#1c2c4a"), gammaCorrection: false });
      ao.setQualityMode("Medium");
      this.composer.addPass(ao);
      this.ao = ao;
    }
    this.composer.addPass(new EffectPass(this.camera, new BloomEffect({ luminanceThreshold: 1.0, luminanceSmoothing: 0.12, intensity: 0.75, radius: 0.62, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new SMAAEffect()));

    this.listen();
    this.life.reset();
    if (o.calm) this.finish();
  }

  /* ───────────── building it ───────────── */

  private makeHouses() {
    const kinds = makeBuildings();
    const hung: Bulb[] = [];
    const chimneys: THREE.Vector3[] = [];
    const landings: Puff[] = [];
    const bright = ["#ffd792", "#ff5a4d", "#66d08a", "#ffd792", "#6bb8ff"];
    const V = new THREE.Vector3();
    (Object.keys(kinds) as (keyof typeof kinds)[]).forEach((kind) => {
      const { pieces, bulbs: spots, smoke, paint } = kinds[kind];
      const mine = LOTS.map((l, i) => ({ l, i })).filter(({ l }) => l.kind === kind);
      const seat = (l: Lot) => new THREE.Matrix4().makeRotationY(turnOf(l)).setPosition(l.x, groundAt(l.x, l.z), l.z);
      const puts = (stage: Stage, t: number, drop: number): Put[] => mine.map(({ l, i }) => ({ m: seat(l), t: [startOf(i, stage, t), drop, painted(i)], tint: new THREE.Color(l.tint) }));
      // once everything has landed, each kind becomes a single shape: far fewer things to draw
      const painted = (i: number) => startOf(i, "walls", paint);
      const whole = (some: typeof pieces) => spread(mergeGeometries(some.map((p) => p.g)), mine.map(({ l }) => ({ m: seat(l), t: [-99, 0, -99], tint: new THREE.Color(l.tint) })));
      this.settled.add(whole(pieces));
      // before that, while the village is being dressed, the houses themselves already stand as one
      const standing = whole(pieces.filter((p) => p.stage !== "dress"));
      const stands = Math.max(...mine.map(({ i }) => painted(i))) + SNOW_AFTER + SNOW_FOR + 0.8;
      standing.userData.from = stands;
      this.falling.add(standing);
      pieces.forEach((p, n) => {
        const mesh = blocks(p.g, puts(p.stage, p.t, p.drop));
        const starts = mine.map(({ i }) => startOf(i, p.stage, p.t));
        mesh.userData.from = Math.min(...starts);
        if (p.stage !== "dress") mesh.userData.till = stands;
        this.falling.add(mesh);
        this.built = Math.max(this.built, ...starts.map((t) => t + FALL + 0.9));
        if (p.stage === "dress" || p.stage === "joinery") return;
        // a puff where it touches down, and a knock you can hear if it is near the main street
        p.g.computeBoundingBox();
        const b = p.g.boundingBox!;
        mine.forEach(({ l, i }, k) => {
          const t = starts[k] + (p.drop < 0 ? 0.1 : FALL);
          const near = 1 - Math.min(1, Math.hypot(l.x, l.z - 46) / 95);
          if (p.drop > 0 && near > 0.35) this.knocks.push({ t, k: near });
          if (this.low && (n + i) % 3) return;
          const [x, z] = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2];
          const at = V.set(x, Math.max(0.1, b.min.y), z).applyMatrix4(seat(l));
          landings.push({ p: at.toArray() as V3, t, size: p.drop < 0 ? 1.7 : n % 3 ? 0.55 : 0.95 });
        });
      });
      for (const { l, i } of mine) {
        const m = seat(l);
        const add = (p: V3) => V.set(...p).applyMatrix4(m);
        spots.forEach((p, n) => hung.push({ p: add(p).toArray() as V3, c: bright[n % 5], t: painted(i) + 1.2, size: 0.062 }));
        if (smoke) chimneys.push(add(smoke).clone());
        const name = l.shop !== undefined ? this.o.signs.shops[l.shop] : kind in BOARD ? this.o.signs[kind as keyof typeof BOARD] : null;
        if (name) this.sign(name, l.tint, m, BOARD[kind as keyof typeof BOARD] ?? [3.84, 4.17], painted(i) + 0.9);
      }
    });
    this.settled.visible = false;
    this.knocks.sort((a, b) => a.t - b.t);
    // the big tree shakes the snow up all round when it starts to rise
    for (let i = 0; i < 26; i++) landings.push({ p: [Math.sin(i * 2.4) * (1.5 + (i % 5)), 0.3, Math.cos(i * 2.4) * (1.5 + (i % 5))], t: OPENING.tree + (i % 5) * 0.12, size: 1.5 });
    return { hung, chimneys, landings };
  }

  /** A painted board on the front, with the name in the same letters as the title. */
  private sign(name: string, tint: string, m: THREE.Matrix4, [y, z]: readonly [number, number], t: number) {
    const c = document.createElement("canvas");
    [c.width, c.height] = [1024, 144];
    const g = c.getContext("2d")!;
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const draw = () => {
      g.fillStyle = "#fbf6ea";
      g.fillRect(0, 0, 1024, 144);
      g.strokeStyle = tint;
      g.lineWidth = 9;
      g.strokeRect(12, 12, 1000, 120);
      g.fillStyle = new THREE.Color(tint).multiplyScalar(0.6).getStyle();
      g.textAlign = "center";
      g.textBaseline = "middle";
      let size = 84;
      do g.font = `${size}px Caprasimo, Georgia, serif`;
      while (g.measureText(name).width > 940 && (size -= 4) > 20);
      g.fillText(name, 512, 76);
      map.needsUpdate = true;
    };
    draw();
    document.fonts?.load("84px Caprasimo", "A").then(() => !this.gone && draw(), () => {});
    const wood = new THREE.MeshStandardMaterial({ color: "#fbf6ea", roughness: 0.8 });
    const face = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: "#ffcf8f", emissiveIntensity: 0, roughness: 0.8 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.646, 0.1), [wood, wood, wood, wood, face, wood]);
    mesh.applyMatrix4(new THREE.Matrix4().makeTranslation(0, y, z).premultiply(m));
    mesh.castShadow = true;
    this.root.add(mesh);
    this.signs.push({ mesh, y: mesh.position.y, t });
  }

  /* ───────────── what the page can ask for ───────────── */

  private set(p: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...p };
    this.o.onChange(this.snap);
  }
  replay() {
    this.leave();
    this.clock = this.time = this.heard = this.quiet = this.flare = 0;
    this.night = this.lit = 0;
    this.wantNight = false;
    this.pose = { ...(this.o.still ? WHOLE : PATH[0][1]) };
    this.goal = { ...WHOLE };
    this.drop();
    this.life.reset();
    this.settled.visible = false;
    this.falling.visible = true;
    this.market.shadows = false;
    this.set(START);
  }
  /** Straight to the finished village at night. */
  finish() {
    if (!this.snap.opening) return;
    this.clock = Math.max(this.clock, OPENING.end);
    this.wantNight = true;
    this.night = this.lit = 1;
    this.goal = { ...WHOLE };
    this.pose.az = near(WHOLE.az, this.pose.az);
    this.settle();
    this.set({ opening: false, build: 1, night: true });
  }
  private settle() {
    this.settled.visible = true;
    this.falling.visible = false;
    this.market.shadows = true;
    this.renderer.shadowMap.needsUpdate = true;
  }
  toggleNight() {
    if (this.snap.opening) return;
    this.wantNight = !this.wantNight;
    this.set({ night: this.wantNight });
  }
  /** To the Christmas market. `veiled`: nobody has seen the village yet, so it begins above the lane. */
  toMarket(veiled = false) {
    if (this.snap.opening) this.finish();
    if (this.snap.mode === "market") return;
    this.enter("market");
    this.life.people.me.hidden = true;
    if (veiled) this.market.arrive();
    else this.market.fly();
  }
  /** On foot through the arch. */
  private walkIn() {
    const me = this.life.people.me;
    const { stride, keys, stick, look, goTo } = this;
    const from = { ...toMarket(me.p.x, me.p.z), turn: me.turn - MARKET.turn, az: look.az - MARKET.turn, el: look.el, stride, keys: new Set(keys), stick: { ...stick }, going: !!goTo };
    this.enter("market");
    me.hidden = true;
    this.market.walkIn(from);
  }
  /** And back out, into the lane. */
  private comeOut() {
    const { x, z, turn, az, el, stride, keys, stick } = this.market.rest();
    const me = this.life.people.me;
    this.enter("walk");
    me.mode = "path";
    me.p.set(fromMarket(x, z).x, MARKET.y, fromMarket(x, z).z);
    me.turn = turn + MARKET.turn;
    this.look = { az: az + MARKET.turn, el };
    [this.stride, this.keys, this.stick] = [stride, keys, stick];
    this.back = this.goal; // the camera is already behind you
  }
  /** Lets go of whatever the visitor was doing: riding, walking, waiting for the train, shopping. */
  private leave() {
    if (this.snap.mode === "market") this.market.rest();
    this.life.people.me.hidden = false;
    this.life.santa.release();
    this.life.train.leave();
    this.goTo = this.stood = null;
    this.stick = { x: 0, y: 0 };
    this.keys.clear();
    this.back = null;
  }
  whole() {
    if (this.snap.opening) return;
    this.leave();
    this.goal = { ...WHOLE, az: near(this.pose.az, WHOLE.az) };
    this.set({ mode: "look", close: false, lot: null });
  }
  /** One round with Santa. He has to have arrived first. */
  ride() {
    if (this.snap.opening) return;
    if (this.snap.mode === "ride") return this.whole();
    this.look = { az: 0.35, el: 0.2 };
    this.enter("ride");
    this.life.santa.guide();
  }
  /** Wait on the platform for the train, then go once round. */
  board() {
    if (this.snap.opening) return;
    if (this.snap.mode === "train") return this.whole();
    this.look = { az: -0.42, el: 0.16 }; // over the carriages, a little towards the village
    this.enter("train");
    this.life.train.call(this.clock);
  }
  /** Go for a walk. With a building, you start on the street before its door and walk up to it. */
  walk(i?: number) {
    if (this.snap.opening) return;
    if (this.snap.mode === "walk" && i === undefined) return this.whole();
    const me = this.life.people.me;
    me.mode = "path";
    if (i !== undefined) {
      const l = LOTS[i];
      const [fx, fz] = FACING[l.turn];
      const out = (fx ? l.hx : l.hz) + 1.5;
      if (this.snap.mode !== "walk") {
        me.p.set(l.x + fx * (out + 3.6), 0, l.z + fz * (out + 3.6));
        stepTo(me.p, this.scenery.solids);
        me.turn = Math.atan2(-fx, -fz);
      }
      this.enter("walk");
      this.goTo = { x: l.x + fx * out, z: l.z + fz * out, best: Infinity, stuck: 0 };
    } else this.enter("walk");
    this.look = { az: me.turn, el: 0.13 };
  }
  /** The thumb stick: x to the right, y ahead, each -1 to 1. */
  steer(x: number, y: number) {
    if (this.snap.mode === "market") return this.market.steer(x, y);
    this.stick = { x, y };
    if (x || y) this.goTo = null;
  }
  /** Puts the card away without going anywhere. */
  close() {
    this.set({ lot: null });
  }
  /** Knock at a door: the windows flare up and everyone near by waves. */
  greet(i: number) {
    const l = LOTS[i];
    this.flare = 1;
    this.life.people.hello(l.x, l.z, 22);
  }
  /** Lights up a building, for the mouse and for keyboard focus. */
  point(i: number | null) {
    if (i !== this.snap.hover) this.set({ hover: i });
  }
  private enter(mode: CameraMode) {
    this.leave();
    this.set({ mode, close: true, lot: null, hover: null });
  }
  /** Visit a building: the keyboard's way of clicking on one. */
  visit(i: number) {
    if (this.snap.opening) return;
    this.leave();
    const l = LOTS[i];
    const big = Math.max(l.hx, l.hz, l.height * 0.6);
    // on a phone the card fills the lower half, so the building sits in the upper one
    const lift = this.camera.aspect < 1 ? big * 1.1 + 1 : 0;
    this.goal = { x: l.x, y: groundAt(l.x, l.z) + l.height * 0.42 - lift, z: l.z, dist: big * 5.2 + 6, az: near(this.pose.az, turnOf(l) + 0.42), el: 0.3 };
    this.set({ mode: "look", close: true, lot: i, hover: null });
  }

  /* ───────────── hands on ───────────── */

  private listen() {
    const { signal } = this.off;
    const c = this.canvas;
    const opt = { signal };
    // the market listens for itself
    const away = () => this.snap.mode === "market";
    c.addEventListener("pointerdown", (e) => {
      if (away()) return;
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        this.drop();
        this.pinch = this.spread();
        this.down = null;
        return;
      }
      this.down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      if (this.snap.opening || this.snap.mode !== "look") return;
      this.cast(e);
      const g = this.life.pick(this.ray.ray, this.low ? 0.012 : 0.004);
      if (!g) return;
      this.grab = g;
      this.grabAt.copy(g.body.p).setY(g.body.p.y + 1.6);
      this.o.onSound("knock");
      c.style.cursor = "grabbing";
    }, opt);
    c.addEventListener("pointermove", (e) => {
      if (away()) return;
      const p = this.pointers.get(e.pointerId);
      if (!p) {
        if (e.pointerType === "mouse" && !this.snap.opening && this.snap.mode === "look") {
          this.cast(e);
          const held = this.life.pick(this.ray.ray, 0.002);
          const over = held ? null : this.hit();
          c.style.cursor = held ? "grab" : over !== null ? "pointer" : "";
          this.point(over);
        }
        return;
      }
      const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
      [p.x, p.y] = [e.clientX, e.clientY];
      if (this.pointers.size === 2) {
        const now = this.spread();
        if (this.pinch) this.zoom(this.pinch / now);
        this.pinch = now;
        return;
      }
      const d = this.down;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true;
      if (this.grab) {
        // carried on a plane that faces the camera, never below the ground
        this.cast(e);
        const n = this.camera.getWorldDirection(new THREE.Vector3()).negate();
        const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, this.grab.body.p);
        const at = this.ray.ray.intersectPlane(plane, new THREE.Vector3());
        if (at) {
          at.x = THREE.MathUtils.clamp(at.x, FLAT.x0 + 4, FLAT.x1 - 4);
          at.z = THREE.MathUtils.clamp(at.z, -FLAT.z + 4, FLAT.z - 4);
          at.y = Math.max(at.y, groundAt(at.x, at.z) + 1.3);
          this.grabAt.copy(at);
        }
        return;
      }
      if (!d?.moved) return;
      const k = 3.4 / this.canvas.clientHeight;
      if (this.snap.mode === "look") {
        this.goal.az -= dx * k;
        this.goal.el = THREE.MathUtils.clamp(this.goal.el + dy * k, 0.07, 1.35);
      } else {
        this.look.az -= dx * k;
        this.look.el = THREE.MathUtils.clamp(this.look.el + dy * k, -0.25, 1.1);
      }
    }, opt);
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      this.pinch = 0;
      const d = this.down;
      this.down = null;
      const held = this.grab;
      this.drop();
      if (e.type === "pointercancel" || !d || d.moved || held || this.pointers.size || performance.now() - d.t > 600) return;
      if (this.snap.opening || away()) return;
      if (this.snap.mode === "look") this.click(e);
      else if (this.snap.mode === "walk") this.stepOut(e);
    };
    c.addEventListener("pointerleave", () => this.point(null), opt);
    c.addEventListener("pointerup", up, opt);
    c.addEventListener("pointercancel", up, opt);
    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.zoom(Math.exp(e.deltaY * 0.0012));
    }, { signal, passive: false });
    window.addEventListener("keydown", (e) => {
      if (away() || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.("input,textarea,[contenteditable]")) return;
      const k = e.key.toLowerCase();
      if (k === "escape") return this.whole();
      if (this.snap.mode === "walk" && (k.startsWith("arrow") || k === "shift" || "wasd".includes(k))) {
        this.keys.add(k);
        if (k !== "shift") this.goTo = null;
        if (k.startsWith("arrow")) e.preventDefault();
        return;
      }
      if (e.repeat) return;
      if (k === "r") this.replay();
      if (k === "s") this.ride();
      if (k === "d") this.toggleNight();
    }, opt);
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()), opt);
    window.addEventListener("blur", () => this.keys.clear(), opt);
  }
  private drop() {
    if (!this.grab) return;
    this.life.letGo(this.grab);
    this.grab = null;
    this.canvas.style.cursor = "";
  }
  private spread() {
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  private zoom(k: number) {
    if (this.snap.opening || this.snap.mode !== "look") return;
    this.goal.dist = THREE.MathUtils.clamp(this.goal.dist * k, 9, 300);
    const close = this.goal.dist < WHOLE.dist * 0.75;
    if (close !== this.snap.close) this.set({ close });
  }
  private cast(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
  }
  /** The building under the ray, or the market. */
  private hit(): number | null {
    let [best, d] = [null as number | null, Infinity];
    const box = new THREE.Box3();
    const p = new THREE.Vector3();
    box.min.set(MARKET.cx - MARKET.hx, 0, MARKET.z - MARKET.hz);
    box.max.set(MARKET.cx + MARKET.hx, 5, MARKET.z + MARKET.hz);
    if (this.ray.ray.intersectBox(box, p)) [best, d] = [MARKET.id, p.distanceToSquared(this.ray.ray.origin)];
    LOTS.forEach((l, i) => {
      box.min.set(l.x - l.hx, 0, l.z - l.hz);
      box.max.set(l.x + l.hx, l.height * 0.86, l.z + l.hz);
      if (!this.ray.ray.intersectBox(box, p)) return;
      const q = p.distanceToSquared(this.ray.ray.origin);
      if (q < d) [best, d] = [i, q];
    });
    return best;
  }
  /** Where the ray meets the ground. */
  private floor() {
    const { origin, direction } = this.ray.ray;
    const at = new THREE.Vector3();
    for (let s = 0; s < 700; s += 0.5) if (at.copy(origin).addScaledVector(direction, s).y <= Math.max(groundAt(at.x, at.z), hill(at.x, at.z))) return Math.hypot(at.x + 44, at.z) > 210 ? null : at;
    return null;
  }
  /** A tap while walking: go there, or up to that building's door. */
  private stepOut(e: PointerEvent) {
    this.cast(e);
    const i = this.hit();
    const at = this.floor();
    if (i === MARKET.id) this.goTo = { x: MARKET.arch - 3, z: MARKET.z, best: Infinity, stuck: 0 };
    else if (i !== null) {
      const l = LOTS[i];
      const [fx, fz] = FACING[l.turn];
      const out = (fx ? l.hx : l.hz) + 1.5;
      this.goTo = { x: l.x + fx * out, z: l.z + fz * out, best: Infinity, stuck: 0 };
    } else if (at) this.goTo = { x: at.x, z: at.z, best: Infinity, stuck: 0 };
  }
  private click(e: PointerEvent) {
    this.cast(e);
    const i = this.hit();
    if (i === MARKET.id) return this.toMarket();
    if (i !== null) return this.visit(i);
    // anywhere else: go and look at that spot, closer each time
    const at = this.floor();
    if (!at) return;
    this.goal = { ...this.goal, x: at.x, y: Math.max(at.y, 0) + 2, z: at.z, dist: THREE.MathUtils.clamp(this.goal.dist * 0.42, 22, 62), el: Math.max(0.4, Math.min(this.goal.el, 0.6)) };
    this.set({ close: true, lot: null });
  }

  /* ───────────── every frame ───────────── */

  /** Draws one frame through the village's own passes. */
  draw(dt: number) {
    this.composer.render(dt);
    this.pace(dt);
  }

  /** Moves the village on by dt without drawing it. */
  step(dt: number) {
    this.time += dt;
    U.uTime.value = this.time;
    const s = this.snap;
    if (s.opening) {
      this.clock += dt * (this.o.still ? BRISK : 1);
      const { dusk, lights, end } = OPENING;
      this.night = THREE.MathUtils.smoothstep(this.clock, dusk, lights - 0.4);
      if (this.clock > this.built && !this.settled.visible) this.settle();
      if (!this.o.still) Object.assign(this.pose, along(this.clock));
      if (!s.night && this.clock > dusk + 2) this.set({ night: true });
      this.lit = THREE.MathUtils.smoothstep(this.clock, lights, lights + 0.7);
      this.listenIn(dt);
      if (this.clock >= end) {
        this.wantNight = true;
        this.goal = { ...WHOLE };
        this.set({ opening: false, build: 1 });
      } else if (this.clock / end > s.build + 0.01) this.set({ build: this.clock / end });
    } else {
      this.clock += dt;
      const was = this.night;
      this.night = THREE.MathUtils.clamp(this.night + (this.wantNight ? 1 : -1) * dt / 2.2, 0, 1);
      if (was < 0.7 && this.night >= 0.7) this.o.onSound("lights");
      this.lit += ((this.night > 0.7 ? 1 : 0) - this.lit) * (1 - Math.exp(-dt * 7));
    }
    U.uClock.value = this.clock;
    U.uLights.value = this.lit;
    const n = THREE.MathUtils.smootherstep(this.night, 0, 1);
    U.uNight.value = n;
    this.sky.set(n);
    // the still things cast their shadow once; while blocks fall it is redrawn all the time
    this.renderer.shadowMap.autoUpdate = false;
    // (never slower than the eye can tell: every other frame, on phones every third)
    const busy = this.clock < this.built + 0.5;
    if (busy && ++this.tock % (this.low ? 3 : 2) === 0) this.renderer.shadowMap.needsUpdate = true;
    if (busy) for (const m of this.falling.children) m.visible = this.clock > m.userData.from && !(this.clock > m.userData.till);
    this.ground.set(this.clock);
    this.scenery.growTree(this.clock, this.o.still);
    for (const { mesh, y, t } of this.signs) {
      const f = THREE.MathUtils.clamp((this.clock - t) / FALL, 0, 1);
      mesh.visible = this.clock > t;
      mesh.position.y = y + (this.o.still ? 0 : 1.1 * (1 - f * f));
      (mesh.material as THREE.MeshStandardMaterial[])[4].emissiveIntensity = this.lit * 0.55;
    }
    this.scenery.cord.visible = this.clock > this.scenery.cordAt;
    const round = OPENING.dress + 1.4;
    this.carousel.group.visible = this.clock > round;
    this.carousel.group.position.y = 0.17 + (this.o.still ? 0 : 12 * (1 - THREE.MathUtils.clamp((this.clock - round) / 0.8, 0, 1) ** 2));
    this.carousel.tick(this.time);
    this.cable.tick(this.time);
    const up = THREE.MathUtils.smootherstep(this.clock, OPENING.market, OPENING.market + 2.8);
    this.market.group.visible = up > 0;
    this.market.group.position.y = MARKET.y - (this.o.still ? 0 : 11 * (1 - up));
    if (this.grab) this.life.hold(this.grab, this.grabAt, dt);
    if (s.mode === "walk") this.stroll(dt);
    this.life.tick(dt, this.time, this.clock, s.mode === "walk", this.eye);
    // the building being pointed at, visited or stood before
    const want = s.opening ? null : (s.hover ?? s.lot);
    const hover = U.uHover.value;
    if (want !== null && want !== this.hot) {
      this.hot = want;
      const at = want === MARKET.id ? MARKET : LOTS[want];
      hover.set(at.x, at.z, 0);
    }
    this.flare = Math.max(0, this.flare - dt / 1.6);
    hover.z += ((want === null ? 0 : s.hover === null ? 0.35 : 1) + this.flare * 2.4 - hover.z) * (1 - Math.exp(-dt * 9));
    if (this.snap.mode !== "market") this.aimCamera(dt);
    if (up > 0) this.market.step(dt);
    if (this.snap.mode === "market") this.follow(0.7);
    // down among the stalls the far side of the village is hidden behind its near side
    const thin = this.snap.mode === "market" && this.camera.position.y < 7;
    if (thin !== this.thin) {
      this.thin = thin;
      this.root.traverse((o) => o.userData.all && ((o as THREE.InstancedMesh).count = thin ? o.userData.some : o.userData.all));
    }
    this.lens(this.o.still ? 1 : 1 - Math.exp(-dt * 3));
  }
  private thin = false;
  /** Inside the market the lens is wider; it changes while you walk through the arch. `k` is how far to go: 1 is all the way. */
  private lens(k: number) {
    const c = this.camera;
    const [w, tall] = [this.snap.mode === "market", c.aspect < (this.snap.mode === "market" ? 0.85 : 1)];
    const want = w ? (tall ? 62 : 50) : tall ? 58 : 38;
    if (Math.abs(want - c.fov) < 0.01) return;
    c.fov += (want - c.fov) * k;
    c.updateProjectionMatrix();
  }
  /** Keeps the overview's pose where the camera is, so that leaving again starts from here. */
  private follow(near: number) {
    const c = this.camera;
    this.eye.copy(c.position);
    this.aim.set(0, 0, -4).applyMatrix4(c.matrixWorld);
    this.pose = { x: this.aim.x, y: this.aim.y, z: this.aim.z, dist: 4, az: 0, el: 0 };
    const d = this.eye.clone().sub(this.aim);
    [this.pose.az, this.pose.el] = [Math.atan2(d.x, d.z), Math.asin(THREE.MathUtils.clamp(d.y / 4, -1, 1))];
    this.setNear(near * 0.12);
  }
  private setNear(near: number) {
    const c = this.camera;
    if (Math.abs(c.near - near) <= c.near * 0.04) return;
    c.near = near;
    c.updateProjectionMatrix();
  }

  /** What the building sounds like: a few of the many landings, near ones louder, never a rattle. */
  private listenIn(dt: number) {
    const passed = (t: number) => this.clock >= t && this.last < t;
    this.quiet -= dt;
    for (; this.heard < this.knocks.length && this.knocks[this.heard].t <= this.clock; this.heard++) {
      if (this.quiet > 0) continue;
      this.o.onSound("block", 0.12 + this.knocks[this.heard].k * 0.22);
      this.quiet = 0.17 + 0.09 * Math.abs(Math.sin(this.heard));
    }
    if (passed(OPENING.build + 5)) this.o.onSound("paint", 0.6);
    if (passed(OPENING.tree)) this.o.onSound("tree", 0.9);
    if (passed(STAR)) this.o.onSound("star");
    if (passed(OPENING.lights)) this.o.onSound("lights");
    this.last = this.clock;
  }

  private stroll(dt: number) {
    const me = this.life.people.me;
    const k = this.keys;
    const has = (...names: string[]) => names.some((n) => k.has(n));
    let f = (has("w", "arrowup") ? 1 : 0) - (has("s", "arrowdown") ? 1 : 0) + this.stick.y;
    let r = (has("d", "arrowright") ? 1 : 0) - (has("a", "arrowleft") ? 1 : 0) + this.stick.x;
    const push = Math.min(1, Math.hypot(f, r));
    let want = push * (has("shift") ? 4.6 : this.stick.x || this.stick.y ? 2.5 : 2.1);
    let to = this.look.az + Math.atan2(-r, f);
    const go = this.goTo;
    if (go) {
      const [dx, dz] = [go.x - me.p.x, go.z - me.p.z];
      const d = Math.hypot(dx, dz);
      // shortcut: walks straight and slides along walls; give it real path-finding if people tap across several streets
      go.stuck = d < go.best - 0.02 ? 0 : go.stuck + dt;
      go.best = Math.min(go.best, d);
      if (d < 0.25 || go.stuck > 0.9) this.goTo = null;
      else {
        want = Math.min(d > 14 ? 3.4 : 2.1, 0.5 + d * 1.6);
        to = Math.atan2(dx, dz);
        this.look.az += Math.atan2(Math.sin(to - this.look.az), Math.cos(to - this.look.az)) * (1 - Math.exp(-dt * 1.6));
      }
      [f, r] = [this.goTo ? 1 : 0, 0];
      if (!this.goTo) want = 0;
    }
    this.stride += (want - this.stride) * (1 - Math.exp(-dt * 9));
    if (f || r) {
      me.turn += Math.atan2(Math.sin(to - me.turn), Math.cos(to - me.turn)) * (1 - Math.exp(-dt * 9));
      // the view swings round gently as you turn off to one side
      if (r) this.look.az -= r * dt * 0.9;
    }
    me.p.x += Math.sin(me.turn) * this.stride * dt;
    me.p.z += Math.cos(me.turn) * this.stride * dt;
    stepTo(me.p, this.scenery.solids);
    me.p.y += (groundAt(me.p.x, me.p.z) - me.p.y) * (1 - Math.exp(-dt * 18));
    me.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, me.turn);
    if (toMarket(me.p.x, me.p.z).z < 24.9 && Math.abs(me.p.z - MARKET.z) < MARKET.half) return this.walkIn();
    // walking up to a front door opens its card
    const lot = atDoor(me.p.x, me.p.z);
    if (lot !== this.stood) this.set({ lot: (this.stood = lot) });
  }

  private aimCamera(dt: number) {
    const c = this.camera;
    const { mode, opening } = this.snap;
    let reach = 0;
    if (mode === "look") {
      const p = this.pose;
      if (!opening) {
        const k = 1 - Math.exp(-dt * 3.4);
        for (const key of KEYS) p[key] += (this.goal[key] - p[key]) * k;
      }
      // a tall, narrow window has a wider lens (see resize); from far off it also looks down more steeply, over the near mountains
      const far = c.aspect < 1 ? THREE.MathUtils.smoothstep(p.dist, 60, 180) : 0;
      const dist = p.dist * (1 + 0.12 * far);
      const el = Math.min(1.35, p.el + 0.3 * far);
      const y = p.y * (1 - 0.7 * far);
      this.aim.set(p.x, y, p.z);
      this.eye.set(p.x + Math.sin(p.az) * Math.cos(el) * dist, y + Math.sin(el) * dist, p.z + Math.cos(p.az) * Math.cos(el) * dist);
      this.eye.y = Math.max(this.eye.y, hill(this.eye.x, this.eye.z) + 2, 1.4);
      // glides up and over any house in its way instead of ending up indoors
      above(this.eye);
      reach = dist;
    } else {
      const target = new THREE.Vector3();
      const eye = new THREE.Vector3();
      if (mode === "walk") {
        const me = this.life.people.me.p;
        // the least bit of a nod with every step
        const nod = this.o.still ? 0 : Math.sin(this.life.people.me.step * 2) * 0.016 * Math.min(1, this.stride / 2);
        const { az, el } = this.look;
        target.set(me.x, me.y + 1.62 + nod, me.z);
        eye.set(me.x - Math.sin(az) * Math.cos(el) * 4.6, me.y + 1.75 + nod + Math.sin(el) * 4.6, me.z - Math.cos(az) * Math.cos(el) * 4.6);
        // stay out of the houses: come closer when one is in the way
        const dir = eye.clone().sub(target);
        const far = dir.length();
        this.ray.ray.set(target, dir.normalize());
        const hit = this.hit();
        if (hit !== null && hit >= 0) {
          const l = LOTS[hit];
          const p = this.ray.ray.intersectBox(new THREE.Box3(new THREE.Vector3(l.x - l.hx - 0.3, 0, l.z - l.hz - 0.3), new THREE.Vector3(l.x + l.hx + 0.3, l.height, l.z + l.hz + 0.3)), new THREE.Vector3());
          if (p) eye.copy(target).addScaledVector(dir, Math.max(0.9, Math.min(far, p.distanceTo(target) - 0.2)));
        }
        eye.y = Math.max(eye.y, groundAt(eye.x, eye.z) + 0.4);
        target.addScaledVector(new THREE.Vector3(Math.sin(az), 0.02, Math.cos(az)), 3);
      } else if (mode === "train") {
        const { at, turn, passenger } = this.life.train;
        const { az, el } = this.look;
        if (passenger === "aboard") {
          // up behind the chimney, looking over the carriages at where the line goes
          const a = turn + az;
          target.set(at.x + Math.sin(turn) * 7, at.y + 2.4, at.z + Math.cos(turn) * 7);
          eye.set(at.x - Math.sin(a) * Math.cos(el) * 9, at.y + 4.4 + Math.sin(el) * 9, at.z - Math.cos(a) * Math.cos(el) * 9);
          eye.y = Math.max(eye.y, hill(eye.x, eye.z) + 1.2);
          above(eye);
        } else {
          // on the platform, watching it come in
          eye.set(-18, 3.4, 86);
          const a = Math.atan2(at.x - eye.x, at.z - eye.z) + az + 0.42;
          target.set(eye.x + Math.sin(a) * 9, eye.y - 0.5 + el, eye.z + Math.cos(a) * 9);
        }
      } else {
        const { at, q } = this.life.santa;
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
        const az = Math.atan2(fwd.x, fwd.z) + this.look.az;
        const el = this.look.el + 0.1;
        target.copy(at).add(new THREE.Vector3(0, 1.6, 0)).addScaledVector(fwd, 9);
        eye.set(at.x - Math.sin(az) * Math.cos(el) * 12.5, at.y + 2.4 + Math.sin(el) * 12.5, at.z - Math.cos(az) * Math.cos(el) * 12.5);
        eye.y = Math.max(eye.y, hill(eye.x, eye.z) + 1.5);
      }
      const k = 1 - Math.exp(-dt * (this.back ? (mode === "walk" ? 12 : mode === "ride" ? 7 : 5) : 3.2));
      this.eye.lerp(eye, k);
      this.aim.lerp(target, k);
      if (!this.back && this.eye.distanceTo(eye) < 2.5) this.back = this.goal; // arrived: follow closely from now on
      reach = 8;
      // so that leaving again starts from here
      const d = this.eye.clone().sub(this.aim);
      const len = d.length();
      this.pose = { x: this.aim.x, y: this.aim.y, z: this.aim.z, dist: len, az: near(this.goal.az, Math.atan2(d.x, d.z)), el: Math.asin(THREE.MathUtils.clamp(d.y / len, -1, 1)) };
    }
    c.position.copy(this.eye);
    c.lookAt(this.aim);
    this.setNear(THREE.MathUtils.clamp(reach * 0.12, 0.3, 14));
  }

  /** The canvas lowers its resolution by itself when a computer cannot keep up; if that is not enough, the soft contact shadows go too. */
  private pace(real: number) {
    if (real > 0.2 || document.hidden || this.ratio > 1 || !this.ao?.enabled) return;
    this.slow = Math.max(0, this.slow + (real > 0.037 ? 1 : -0.6));
    if (this.slow > 70) this.ao.enabled = false;
  }

  resize(w: number, h: number, ratio: number) {
    this.ratio = ratio;
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.lens(1);
    this.camera.updateProjectionMatrix();
    const px = (h * ratio) / 2;
    for (const p of [this.glow, this.snow, this.wind, this.dust]) (p.material as THREE.ShaderMaterial).uniforms.uScale.value = px;
    this.life.scale = this.market.scale = px;
  }

  /** For checks: jump to a second of the opening, or freeze. */
  debug = {
    at: (t: number) => {
      this.replay();
      while (this.clock < t && this.snap.opening) this.step(1 / 30);
    },
    see: (p: Partial<Pose>) => {
      this.finish();
      Object.assign(this.goal, p);
      Object.assign(this.pose, this.goal);
    },
    /** What one whole frame costs, all passes together. */
    cost: () => {
      const { info } = this.renderer;
      info.autoReset = false;
      info.reset();
      this.composer.render(0);
      const { calls, triangles } = info.render;
      info.autoReset = true;
      return { calls, triangles, programs: info.programs?.length };
    },
    info: () => ({ ratio: this.ratio, ao: !!this.ao?.enabled, clock: this.clock }),
    self: this as unknown,
  };

  /** Takes the village out of the shared scene and hands the renderer back as it was. */
  dispose() {
    this.gone = true;
    this.off.abort();
    this.scene.remove(this.root);
    this.scene.fog = null;
    this.market.dispose();
    this.root.traverse((o) => {
      (o as THREE.Mesh).geometry?.dispose();
      if (o instanceof THREE.InstancedMesh || o instanceof THREE.DirectionalLight) o.dispose();
    });
    for (const { mesh } of this.signs) (mesh.material as THREE.MeshStandardMaterial[])[4].map?.dispose();
    this.composer.dispose();
    this.renderer.autoClear = true;
    this.renderer.shadowMap.autoUpdate = true;
    this.canvas.style.cursor = this.canvas.style.touchAction = "";
  }
}
