import * as THREE from "three";
import type { Quality } from "@/lib/device";
import { radialTexture } from "@/lib/materials";
import { LONDON_START, type LondonSnapshot } from "@/store/london-store";
import { lettering } from "../ChristmasMarket/lettering";
import { nightfall, pack, reflections } from "../ChristmasMarket/material";
import { makeTree } from "../ChristmasMarket/square";
import type { Board, Build } from "../ChristmasMarket/stalls";
import { HUE, S, lit } from "../ChristmasMarket/surface";
import { Kit, move, type V3 } from "../WinterVillage/kit";
import { U, flakes } from "../WinterVillage/look";
import { Dust, Shadows, angle, chance } from "../WinterVillage/moving";
import { People, type Cast } from "../WinterVillage/people";
import { L, bakeZones, cityBoards, cityBulbs, cityMaterial, copies, makeGlobe, makeWater, type Copy, type Glint, type ZoneBulb, type ZoneLamp } from "./city";
import { HOUSES, HOUSE_LAMPS, NAMEPLATE, houseBulbs } from "./houses";
import { DIAL, PODS, bigBen, bridge, eyeLegs, eyePod, eyeRim, galleryFront, hut, marketHall, palace, studioFront, towerBridge } from "./landmarks";
import { finished, isDistrict } from "./lighting";
import { BEN, BOXES, DISC, DISTRICTS, DOORSTEP, EYE, FIRS, GLASS, HOUSE_BOX, HUTS, KERB, LAMPS, PHONES, PLANES, PLOTS, POSTS, RING, SIZE, SPOTS, START, STROLLS, TOWNHOUSE, TREES, WAY_HOME, ZONE, clearOfHome, footing, ground, offBox, settle, type DistrictId, type House, type Turned } from "./plan";
import { angels, bankLights, carnabyLights, coventLights, embankment, firTree, lampPost, leverArm, leverPost, makeLand, makeRoad, phoneBox, planeBulbs, planeTree, postBox } from "./street";
import { LEAF, homeDoor, seat, townhouse } from "./townhouse";
import { Traffic } from "./traffic";
import { Avatar } from "./avatar/Avatar";
import { LIGHT } from "./avatar/avatar-material";
import { AVATARS, type AvatarId } from "./avatar/builds";

export type LondonSound = "step" | "bell" | "lever" | "lights" | "finale" | "ring" | "turn" | "horn" | "dim" | "latch" | "door" | "shut";
export type Door = "studio" | "gallery" | "home";
const isDoor = (id: string): id is Door => id === "studio" || id === "gallery" || id === "home";
/** Going home, in seconds: a hand on the handle, the door swings, we go up the steps and over the threshold; there the veil closes. Until then it can be left. */
const PACE = { walk: 1.65, brisk: 2.05, run: 3.5 }; // metres a second
const KNOCK = { latch: 0.75, open: 1.0, swing: 1.6, go: 1.7, enter: 3.9, inside: 5.2 };
const WIDE = 1.66; // radians: the leaf stands open, clear of the wall of the hall
/** How bright the city is before its levers are pulled; brighter while it is seen from above for the first time. */
const BASE = { dark: 0.4, welcome: 1.05 };
interface Options {
  quality: Quality;
  /** Reduced motion: no flights, the light fades in instead of travelling, less snow. */
  still: boolean;
  /** Districts lit on an earlier visit. */
  lit: DistrictId[];
  /** For the ending: the city only plays itself. No hands on it, no levers' beacons, and room for the house at the edge. */
  film?: boolean;
  /** Who walks, if they have chosen before. */
  who?: AvatarId | null;
  /** Stand here at once, for somebody coming back out of a building; "welcome" is the opening, over the city. */
  from: string | null;
  names: { shops: string[]; carnaby: string; studio: string; gallery: string; huts: string[] };
  onChange: (s: LondonSnapshot) => void;
  onLight: (id: DistrictId) => void;
  onSound: (n: LondonSound, level?: number) => void;
  /** Through a door: the studio, the gallery, or one that leads to another world. */
  onEnter: (id: Door) => void;
}

/** Where they stand to open the door, seen from it: a little to the side of the handle. */
const DOOR = { x: 0.17, z: 0.6 };
/** Places seen from the front door: to its right (as you face the house, their +x), and out into the street. */
const atHome = (side: number, out: number) => {
  const [s, c] = [Math.sin(TOWNHOUSE.turn), Math.cos(TOWNHOUSE.turn)];
  return { x: TOWNHOUSE.x + side * c + out * s, z: TOWNHOUSE.z - side * s + out * c };
};
const fromHome = (p: { x: number; z: number }): [number, number] => {
  const [dx, dz, s, c] = [p.x - TOWNHOUSE.x, p.z - TOWNHOUSE.z, Math.sin(TOWNHOUSE.turn), Math.cos(TOWNHOUSE.turn)];
  return [dx * c - dz * s, dx * s + dz * c];
};

interface Pose { x: number; y: number; z: number; dist: number; az: number; el: number }
const WHOLE: Pose = { x: 4, y: 2, z: 0, dist: 122, az: -0.62, el: 0.5 };
/** The opening: over Regent Street, with the Christmas home, the river and the great clock beyond. */
const WELCOME: Pose = { x: -11, y: 12.5, z: 9, dist: 66, az: -2.36, el: 0.28 };
/** The same on a phone held upright: closer to the house, so that it is in the picture. */
const WELCOME_TALL: Pose = { x: -14, y: 12, z: 0, dist: 58, az: -2.02, el: 0.3 };
/** Out in the dark room, looking at the globe on its foot. */
const OUTSIDE: Pose = { x: 0, y: 2, z: 0, dist: 300, az: -0.75, el: 0.2 };
const KEYS = ["x", "y", "z", "dist", "az", "el"] as const;
const V = new THREE.Vector3();
const M = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);
const ease = (t: number) => THREE.MathUtils.smootherstep(t, 0, 1);
const LIT = 400; // metres: the light has reached everything

/** London inside the snow globe. Lives in the shared canvas, drawn by the shared effects. */
export class London {
  readonly camera = Object.assign(new THREE.PerspectiveCamera(50, 1, 0.1, 1100), { manual: true });
  readonly root = new THREE.Group();
  private low: boolean;
  private people: People;
  private shade = new Shadows(110, ground, "0.012, 0.013, 0.03");
  private traffic: Traffic;
  private globe: ReturnType<typeof makeGlobe>;
  private water: THREE.Mesh;
  private points: THREE.Points[] = [];
  private arms: THREE.Group[] = [];
  private beacons: THREE.InstancedMesh;
  private wheel = new THREE.Group();
  private rim = new THREE.Group();
  private pods: THREE.InstancedMesh;
  private hands: THREE.InstancedMesh;
  private storm: THREE.Points;
  private gold = new Dust(360, "#ffcf7a", { size: 0.17, grow: 0.3, life: 3.4, rise: 3.2, glow: 2.4, add: true, alpha: 0.9 });
  private env: THREE.WebGLRenderTarget;
  private sheet: THREE.Texture;
  private time = 0;
  private frame = 0;
  private spin = 0.4;

  private snap: LondonSnapshot = LONDON_START;
  private lit: DistrictId[];
  /** The page listens here for the bell and the telephone. */
  onUse: ((id: string) => void) | null = null;
  /** How far each lever has swung, and how long ago it was pulled. */
  private pulled = new Map<number, number>();
  private showing = 0;
  /** The front door of the Christmas home: its leaf, the light it lets out, how far it is open (0 to 1), and how long ago they went up to it. */
  private leaf = new THREE.Group();
  private spill: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private ajar = 0;
  private knocked = 0;

  private eye = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private wantEye = new THREE.Vector3();
  private wantAim = new THREE.Vector3();
  /** `drop`: comes down onto its place from above, rather than in a straight line through the houses. */
  private glide: { eye: THREE.Vector3; aim: THREE.Vector3; t: number; dur: number; lift: number; drop?: boolean } | null = null;
  private pose: Pose = { ...WHOLE };
  private goal: Pose = { ...WHOLE };
  private look = { az: START.turn, el: 0.1 };
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private goTo: { x: number; z: number; best: number; stuck: number } | null = null;
  /** What is left of the way home while the visitor is being led there. */
  private way: { x: number; z: number }[] = [];
  /** Which way to turn once they have been led there, until they look round themselves. */
  private facing: number | null = null;
  private stride = 0;
  /** Who walks. Nobody until the visitor has said so; then what they were about to do goes on. */
  private avatar: Avatar | null = null;
  private after: (() => void) | null = null;
  private seen = true;
  private close = false;
  /** The two of them before the visitor, while they choose: where on the screen, and who is being looked at. */
  private stage = new THREE.Group();
  private pair: Avatar[] = [];
  private frames: { at: Record<AvatarId, { x: number; y: number; w: number; h: number }>; on: AvatarId | null } | null = null;
  private walked = [0, 0];
  private trot = [0, 0];
  /** Seconds on the way up to the door, before a hand goes to it. */
  private nearing: number | null = null;
  /** Over the threshold: the walls of the hall hold them, not those of the house. */
  private within = false;
  /** Changed their mind at the door: they walk out while the view stays on it. */
  private backing = false;
  private ridden = 0;
  private pod = 0;

  private pointers = new Map<number, { x: number; y: number }>();
  private down: { x: number; y: number; t: number; moved: boolean } | null = null;
  private pinch = 0;
  private off = new AbortController();
  private canvas: HTMLCanvasElement;
  private ray = new THREE.Raycaster();
  private before: { auto: boolean; touch: string };

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private o: Options) {
    const low = (this.low = Kit.light = o.quality === "low");
    this.canvas = renderer.domElement;
    this.before = { auto: renderer.shadowMap.autoUpdate, touch: this.canvas.style.touchAction };
    this.canvas.style.touchAction = "none";
    nightfall(o.still);
    this.env = reflections(renderer, [cityMaterial]);
    cityMaterial.envMapIntensity = 0.5;
    scene.add(this.root);
    this.lit = o.lit;

    /* ── what stands still ── */
    const bulbs: ZoneBulb[] = [];
    const lamps: ZoneLamp[] = [];
    const boards: (Board & { zone: number })[] = [];
    const parts: { g: THREE.BufferGeometry; zone: number }[] = [];
    const part = (zone: number, f: (k: Kit, b: Build) => void) => {
      const k = new Kit();
      const b: Build = { bulbs: [], lamps: [], boards: [] };
      f(k, b);
      parts.push({ g: k.build(), zone });
      bulbs.push(...b.bulbs.map((q) => ({ ...q, zone })));
      lamps.push(...b.lamps.map((q) => ({ ...q, zone })));
      boards.push(...b.boards.map((q) => ({ ...q, zone })));
    };
    part(ZONE.regent, (k, b) => angels(k, b, low));
    part(ZONE.carnaby, (k, b) => (carnabyLights(k, b, o.names.carnaby), studioFront(k, b, o.names.studio)));
    part(ZONE.covent, (k, b) => marketHall(k, b));
    part(ZONE.covent, (k, b) => (coventLights(k, b), makeTree(k, b, TREES.covent), galleryFront(k, b, o.names.gallery), embankment(k, b, ZONE.covent)));
    part(ZONE.westminster, bigBen);
    part(ZONE.westminster, (k, b) => (palace(k, b), makeTree(k, b, TREES.parliament), embankment(k, b, ZONE.westminster)));
    part(ZONE.westminster, (k, b) => void bridge(k, b, [2, 44], "#2f6b4f", "#7fa58c", 3, true));
    part(ZONE.southbank, (k, b) => {
      eyeLegs(k, b);
      bankLights(k, b);
      embankment(k, b, ZONE.southbank);
      HUTS.forEach((h, i) => hut(k, b, h, ["#a92332", "#174630", "#24548a", "#7a3a6a"][i], o.names.huts[i]));
    });
    part(ZONE.all, (k, b) => (towerBridge(k, b), void bridge(k, b, [62, -12], "#2f6f9f", "#dfe8f0", 1, false)));

    /* ── houses, each kind drawn once ── */
    const place = (p: Turned, y = KERB, s: V3 = [1, 1, 1]) => new THREE.Matrix4().makeRotationY(p.turn).scale(V.set(...s)).setPosition(p.x, y, p.z);
    (Object.keys(HOUSES) as House[]).forEach((kind) => ([0, 1] as const).forEach((v) => {
      const mine = PLOTS.map((p, i) => ({ ...p, i })).filter((p) => p.kind === kind && p.v === v);
      if (!mine.length) return;
      const k = new Kit();
      HOUSES[kind](k, v);
      const seats = mine.map((p) => place(p, KERB, [p.sx, p.sy, p.sz]));
      this.add(copies(pack(bakeZones(k.build(), HOUSE_LAMPS[kind].map((l) => ({ ...l, zone: 0 })), 0, true)), mine.map((p, i) => ({ m: seats[i], tint: p.tint, zone: p.zone })), !low));
      const dots = houseBulbs(kind, low);
      const plate = NAMEPLATE[`${kind}${v}`];
      mine.forEach((p, i) => {
        // a street's fairy lights agree with each other; Carnaby Street's do not
        const tint = (n: number) => (p.zone === 1 ? ["#ff4f7b", "#ffb52e", "#35c2c9", "#8c6bff"][n % 4] : p.zone === 4 ? (n % 3 ? "#ffd792" : "#9fd0ff") : n % 5 === 2 ? "#ff6a55" : "#ffd792");
        dots.forEach((d, n) => bulbs.push({ p: V.set(...d).applyMatrix4(seats[i]).toArray() as V3, c: tint(n), t: 0, size: 0.05, zone: p.zone }));
        if (plate) boards.push({ text: o.names.shops[p.i % o.names.shops.length], tint: ["#1d3b31", "#5e1420", "#1b2c52", "#22242b", "#4a2140"][(p.i % o.names.shops.length) % 5], m: seats[i].clone().multiply(move(0, plate[0], plate[1])), w: SIZE[kind][0] * plate[2], h: plate[3], zone: p.zone });
        const [fx, fz] = [Math.sin(p.turn), Math.cos(p.turn)];
        // what its shop windows throw on the pavement
        lamps.push({ x: p.x + fx * 1.3, y: 2.3, z: p.z + fz * 1.3, k: 0.55, reach: 4.6, zone: p.zone });
      });
    }));

    /* ── many of one kind ── */
    const many = (f: (k: Kit) => void, list: Copy[], glow: { x: number; y: number; z: number; k: number; reach: number }[] = [], shadow = false) => {
      const k = new Kit();
      f(k);
      return this.add(copies(pack(bakeZones(k.build(), glow.map((l) => ({ ...l, zone: 0 })), 0, true)), list, shadow && !low));
    };
    const zoneAt = (x: number, z: number) => LAMPS.reduce((a, l) => (Math.hypot(l.x - x, l.z - z) < Math.hypot(a.x - x, a.z - z) ? l : a)).zone;
    many(lampPost, LAMPS.map((l) => ({ m: place({ ...l, turn: Math.atan2(l.x, l.z) }), zone: l.zone })), [{ x: 0, y: 3.4, z: 0.6, k: 0.7, reach: 3 }, { x: 0, y: 3.4, z: -0.6, k: 0.7, reach: 3 }]);
    for (const l of LAMPS) bulbs.push({ p: [l.x, KERB + 3.45, l.z], c: "#ffc070", t: 0, size: 0.16, zone: l.zone }), lamps.push({ x: l.x, y: 3.3, z: l.z, k: 0.95, reach: 7.5, zone: l.zone });
    many(phoneBox, PHONES.map((p) => ({ m: place(p), zone: zoneAt(p.x, p.z) })), [{ x: 0, y: 2.2, z: 1, k: 0.5, reach: 2.4 }], true);
    for (const p of PHONES) lamps.push({ x: p.x + Math.sin(p.turn) * 0.8, y: 1.6, z: p.z + Math.cos(p.turn) * 0.8, k: 0.5, reach: 3, zone: zoneAt(p.x, p.z) });
    many(postBox, POSTS.map((p) => ({ m: place(p), zone: zoneAt(p.x, p.z) })), [{ x: 0.6, y: 2.4, z: 1.2, k: 0.6, reach: 3 }], true);
    many(planeTree, PLANES.map((t) => ({ m: place(t, KERB, [t.s, t.s, t.s]), zone: t.zone })), [{ x: 0, y: 3.2, z: 0, k: 0.8, reach: 4 }], true);
    const twigs = planeBulbs(low);
    for (const t of PLANES) {
      const m = place(t, KERB, [t.s, t.s, t.s]);
      twigs.forEach((d, i) => bulbs.push({ p: V.set(...d).applyMatrix4(m).toArray() as V3, c: t.zone === ZONE.southbank ? (i % 4 ? "#7fb8ff" : "#ffffff") : i % 6 === 3 ? "#ff8a6a" : "#ffd792", t: 0, size: 0.048, zone: t.zone }));
    }
    many(firTree, FIRS.filter((t) => !o.film || clearOfHome(t.x, t.z, 2.4 * t.s)).slice(0, low ? 80 : FIRS.length).map((t) => ({ m: place(t, ground(t.x, t.z) - 0.05, [t.s, t.s, t.s]), zone: ZONE.all })));
    many(leverPost, DISTRICTS.map((d) => ({ m: place(d.lever), zone: ZONE.always })), [{ x: 0, y: 2.9, z: 0.7, k: 0.8, reach: 4 }, { x: 0.8, y: 1.4, z: 0.8, k: 0.8, reach: 3 }], true);
    for (const { lever: l } of DISTRICTS) {
      bulbs.push({ p: [l.x, KERB + 2.92, l.z], c: "#ffb850", t: 0, size: 0.17, zone: ZONE.always });
      lamps.push({ x: l.x, y: 2.7, z: l.z, k: 1.1, reach: 6.5, zone: ZONE.always });
      const k = new Kit();
      leverArm(k);
      const arm = new THREE.Group();
      arm.matrixAutoUpdate = true;
      arm.rotation.order = "YXZ";
      arm.position.set(0.42, 0.78, 0).applyAxisAngle(UP, l.turn).add(V.set(l.x, KERB, l.z));
      arm.rotation.y = l.turn;
      arm.add(new THREE.Mesh(pack(bakeZones(k.build(), [{ x: 0, y: 1.6, z: 1, k: 1, reach: 4, zone: ZONE.always }], ZONE.always)), cityMaterial));
      this.arms.push(arm);
      this.root.add(arm);
    }

    /* ── the Christmas home, which is never dark ── */
    const hk0 = new Kit();
    const hb: Build = { bulbs: [], lamps: [], boards: [] };
    townhouse(hk0, hb);
    const home = seat(KERB);
    const own = hb.lamps.map((l) => ({ ...l, zone: 0 }));
    this.add(copies(pack(bakeZones(hk0.build(), own, 0, true)), [{ m: home, tint: "#9c4a39", zone: ZONE.always }], !low));
    bulbs.push(...hb.bulbs.map((q) => ({ ...q, p: V.set(...q.p).applyMatrix4(home).toArray() as V3, zone: ZONE.always })));
    for (const l of own.filter((l) => l.z > 0)) {
      const p = V.set(l.x, l.y, l.z + 0.4).applyMatrix4(home);
      lamps.push({ ...l, x: p.x, y: p.y, z: p.z, k: l.k * 0.8, zone: ZONE.always });
    }
    const dk = new Kit();
    homeDoor(dk);
    this.leaf.position.set(LEAF.hinge, LEAF.step + 0.03, LEAF.z);
    this.leaf.add(new THREE.Mesh(pack(bakeZones(dk.build(), [{ x: 0.6, y: 1.9, z: 1.4, k: 1.1, reach: 3.4, zone: ZONE.always }, { x: 0.6, y: 1.4, z: -1.2, k: 1, reach: 3, zone: ZONE.always }], ZONE.always)), cityMaterial));
    this.spill = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: radialTexture(), color: "#ffb45e", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.spill.position.set(0, 0.06, 3.2);
    const front = this.add(new THREE.Group());
    front.applyMatrix4(home);
    // the wet stones in front of it hold the light of the door and of the lanterns, drawn out towards whoever comes
    const gleam = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: radialTexture(), color: "#ffad55", transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }), 4);
    [[0, 3.9, 1.5, 4.6], [-1.15, 3.6, 0.55, 3.8], [1.15, 3.6, 0.55, 3.8], [0, 3.2, 6.5, 4.4]].forEach(([x, z, w, d], i) => gleam.setMatrixAt(i, new THREE.Matrix4().makeScale(w, 1, d).setPosition(x, 0.045 + i * 0.004, z)));
    front.add(this.leaf, this.spill, gleam);

    /* ── ground and stones, lit by everything above ── */
    parts.push({ g: makeLand(low), zone: ZONE.all }, { g: makeRoad(low), zone: ZONE.all });
    for (const { g, zone } of parts) {
      const mesh = new THREE.Mesh(pack(bakeZones(g, lamps, zone)), cityMaterial);
      mesh.castShadow = mesh.receiveShadow = !low;
      this.root.add(mesh);
    }
    const { geometry, map } = lettering(boards);
    this.sheet = map;
    this.root.add(cityBoards(geometry, map, boards));

    /* ── the wheel and the clock ── */
    const rk = new Kit();
    eyeRim(rk);
    const rimGlow = (y: number) => ({ x: 0, y, z: 3, k: 0.8, reach: 15, zone: ZONE.southbank as number });
    this.rim.add(new THREE.Mesh(pack(bakeZones(rk.build(), [rimGlow(0), rimGlow(9), rimGlow(-9), { ...rimGlow(0), x: 9 }, { ...rimGlow(0), x: -9 }], ZONE.southbank)), cityMaterial));
    const around = low ? 72 : 144;
    const ringBulbs = cityBulbs(Array.from({ length: around * 2 }, (_, i) => {
      const a = (i / around) * Math.PI * 2;
      return { p: [Math.cos(a) * (EYE.r + 0.05), Math.sin(a) * (EYE.r + 0.05), i < around ? -0.62 : 0.62] as V3, c: i % 6 < 3 ? "#ff3d5e" : "#ffe2ea", t: 0, size: 0.13, zone: ZONE.southbank };
    }), o.still);
    this.rim.add(ringBulbs);
    const pk = new Kit();
    eyePod(pk);
    this.pods = copies(pack(bakeZones(pk.build(), [{ x: 0, y: -1.4, z: 0, k: 0.6, reach: 3, zone: 0 }], 0, true)), Array.from({ length: PODS }, () => ({ m: new THREE.Matrix4(), zone: ZONE.southbank })));
    this.pods.frustumCulled = false;
    this.wheel.position.set(EYE.x, EYE.y, EYE.z);
    this.wheel.rotation.y = EYE.turn;
    this.wheel.add(this.rim, this.pods);
    const hk = new Kit().box(0.13, 1, 0.05, 0, 0.42, 0, "#101a2e", S.satin).ball(0.12, 0, 0, 0.02, HUE.gold, S.brass, [1, 1, 0.5], 10);
    this.hands = copies(pack(bakeZones(hk.build(), [], 0, true)), Array.from({ length: 8 }, () => ({ m: new THREE.Matrix4(), zone: ZONE.westminster })));
    this.hands.frustumCulled = false;

    /* ── what moves and glows ── */
    const lights = cityBulbs(bulbs, o.still);
    const snow = flakes(o.still ? 300 : low ? 900 : 2600, o.still ? 0.35 : 1);
    this.storm = flakes(low ? 900 : 2800, o.still ? 0.35 : 1.5);
    this.storm.visible = false;
    this.traffic = new Traffic(low);
    this.people = new People(low, [], { ground, me: START, fill: (make, r) => this.invite(make, r) });
    this.me.hidden = true; // whoever walks is drawn by their own model
    this.globe = makeGlobe(low);
    this.beacons = this.makeBeacons();
    this.points = [lights, ringBulbs, snow, this.storm, this.gold.points, this.people.dust];
    this.water = makeWater(this.glints(low), !low);
    // people, snow and sparkles are left out of the reflection: nobody misses them there
    const { onBeforeRender } = this.water;
    const shy = () => [this.people.group, this.stage, ...(this.avatar ? [this.avatar.group] : []), snow, this.storm, this.gold.points, this.beacons, this.globe.glass, this.shade.mesh, ...this.globe.outside];
    this.water.onBeforeRender = (...a) => {
      const seen = shy().map((q) => [q, q.visible] as const);
      for (const [q] of seen) q.visible = false;
      onBeforeRender.apply(this.water, a);
      for (const [q, was] of seen) q.visible = was;
    };
    this.stage.visible = false;
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: "#080c1c", transparent: true, opacity: 0.76, depthWrite: false, fog: false }));
    veil.position.z = -9;
    veil.renderOrder = 3;
    this.stage.add(veil);
    this.root.add(this.stage, this.globe.group, this.water, this.wheel, this.hands, this.traffic.group, this.people.group, lights, snow, this.storm, this.gold.points, this.beacons, this.shade.mesh);

    /* ── the light it had when they left ── */
    DISTRICTS.forEach((d, i) => {
      const on = this.lit.includes(d.id);
      this.zone(i, on ? LIT : -100, 1);
      if (on) this.pulled.set(i, 9);
    });
    const all = finished(this.lit);
    this.zone(ZONE.all, all ? LIT : -100, 1);
    this.globe.uGlow.value = this.lit.length / DISTRICTS.length;

    L.uBase.value = o.film ? 0 : BASE.dark;
    if (!o.film) this.listen();
    this.beacons.visible = !o.film;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    if (o.who && !o.film) this.be(o.who);
    const at = o.from ? SPOTS.find((s) => s.id === o.from) : null;
    if (at) {
      this.stand(at.id);
      if (at.id === "home") {
        this.putDown(DOORSTEP);
        this.ajar = 1; // it falls shut behind them
      }
      this.glide = null;
      this.view(this.eye, this.aim, 0);
    } else if (o.from === "welcome") this.welcome();
    else if (o.still) {
      this.set({ mode: "look" });
      this.orbit(this.pose, this.eye, this.aim);
    } else {
      this.orbit(OUTSIDE, this.eye, this.aim);
      this.move(7.5);
    }
    this.people.tick(0, 0, 0, this.shade, true, this.eye);
    // back out of a building from before there was anybody to choose
    if (at) this.known(() => {});
  }

  /* ───────────── who is walking ───────────── */

  private make(id: AvatarId) {
    // on the card the floor is flat; the streets begin once they are the one who walks
    let self: Avatar | null = null;
    const a = (self = new Avatar(id, { low: this.low, calm: this.o.still, ground: (x, z) => (self && self === this.avatar ? footing(x, z) : 0), env: this.env.texture }));
    a.gait.onStep = () => this.seen && a === this.avatar && !this.snap.choosing && this.o.onSound("step", 0.3 + 0.1 * Math.min(2, this.stride));
    return a;
  }
  /** Is there somebody to walk? If not, ask first and go on afterwards. */
  private known(then: () => void) {
    if (this.o.film || this.avatar) return true;
    this.after = then;
    this.ask();
    return false;
  }
  /** Asks who is walking: the first time, or because they would like to change. */
  ask() {
    this.skip();
    this.lead([]);
    this.keys.clear();
    this.stick = { x: 0, y: 0 };
    this.set({ choosing: true, hover: null });
  }
  /** The visitor has chosen. */
  be(id: AvatarId) {
    if (this.avatar?.id !== id) {
      const next = this.pair.find((a) => a.id === id) ?? this.make(id);
      this.pair = this.pair.filter((a) => a !== next);
      this.avatar?.dispose();
      this.avatar = next;
      this.avatar.hold(null, 0);
      next.group.position.set(0, 0, 0);
      next.group.rotation.set(0, 0, 0);
      next.mesh.position.set(0, 0, 0);
      this.root.add(next.group);
      next.place(this.me.p.x, this.me.p.z, this.me.turn);
    }
    const { after } = this;
    this.cancel();
    after?.();
  }
  /** Puts the two of them away again, whoever walks. */
  cancel() {
    this.after = null;
    for (const a of this.pair) a.dispose();
    this.pair = [];
    this.frames = null;
    this.stage.visible = false;
    LIGHT.uSize.value = 1;
    if (this.snap.choosing) this.set({ choosing: false });
  }
  /** Where on the screen each of them is to stand (in pixels), and which one takes a few steps. */
  present(at: Record<AvatarId, { x: number; y: number; w: number; h: number }>, on: AvatarId | null) {
    if (!this.pair.length) this.pair = AVATARS.map((id) => {
      const a = this.make(id);
      this.stage.add(a.group);
      return a;
    });
    this.frames = { at, on };
  }
  /** They stand small and near, so that no house can be in front of them; it looks the same. */
  private show(dt: number) {
    const f = this.frames;
    this.stage.visible = !!f && this.snap.choosing;
    if (!f) return;
    const [W, H] = [this.canvas.clientWidth, this.canvas.clientHeight];
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const small = 0.3;
    LIGHT.uSize.value = small;
    LIGHT.uKey.value.setRGB(1.0, 0.87, 0.74);
    LIGHT.uWarm.value.setRGB(0.42, 0.27, 0.13);
    LIGHT.uFrom.value.set(1, 0.6, -0.4).applyQuaternion(this.camera.quaternion);
    this.stage.position.copy(this.camera.position);
    this.stage.quaternion.copy(this.camera.quaternion);
    this.stage.scale.setScalar(small);
    this.pair.forEach((a, i) => {
      const r = f.at[a.id];
      const far = (1.98 * H) / (2 * tan * r.h);
      const x = ((r.x + r.w / 2) / W * 2 - 1) * tan * this.camera.aspect * far;
      a.group.position.set(x, (1 - ((r.y + r.h) / H) * 2) * tan * far + 0.09, -far);
      a.group.rotation.y = Math.atan2(-x, far) + (i ? -0.16 : 0.16);
      this.trot[i] += ((f.on === a.id && !this.o.still ? 1.35 : 0) - this.trot[i]) * (1 - Math.exp(-dt * 3.5));
      this.walked[i] += this.trot[i] * dt;
      a.step(dt, 0, this.walked[i], 0, f.on === a.id && !this.o.still);
      a.mesh.position.z = -this.walked[i];
    });
  }
  /** The street lamps they pass, on their coat. */
  private lamplight() {
    const { x, z } = this.me.p;
    const all = this.globe.uGlow.value;
    let [k, dx, dy, dz] = [0, 0, 0.6, 0];
    const lamp = (lx: number, lz: number, y: number, power: number, reach: number) => {
      const d = Math.hypot(lx - x, lz - z);
      if (d > reach) return;
      const w = power * (1 - d / reach) ** 1.5;
      k += w;
      dx += (lx - x) * w, dy += y * w, dz += (lz - z) * w;
    };
    for (const l of LAMPS) {
      const q = L.uZone.value[l.zone];
      if (Math.hypot(l.x - q.x, l.z - q.y) < q.z) lamp(l.x, l.z, 2.4, 0.75 * q.w, 8);
    }
    for (const { lever } of DISTRICTS) lamp(lever.x, lever.z, 1.9, 0.6, 5);
    lamp(DOORSTEP.x, DOORSTEP.z, 2.4, 0.8, 7);
    if (this.within || this.snap.mode === "home") lamp(TOWNHOUSE.x, TOWNHOUSE.z, 1.4, 0.7 * this.ajar, 6);
    k = Math.min(0.85, k);
    LIGHT.uWarm.value.setRGB(k, k * 0.66, k * 0.34);
    LIGHT.uFrom.value.lerp(V.set(dx, dy, dz).normalize(), 0.12).normalize();
    LIGHT.uKey.value.setRGB(0.52, 0.47, 0.43).multiplyScalar(0.92 + 0.3 * all);
  }

  private add<T extends THREE.Object3D>(o: T) {
    this.root.add(o);
    return o;
  }
  private zone(i: number, radius: number, power: number) {
    const q = L.uZone.value[i];
    q.z = radius;
    q.w = power;
  }
  /** Lights along the river whose streaks lie on the water. */
  private glints(low: boolean): Glint[] {
    const list: Glint[] = [
      { p: [BEN.x, 23, BEN.z], c: "#ffd98f", zone: ZONE.westminster, w: 2.3 }, { p: [BEN.x + 4, 6, 64], c: "#ffb45a", zone: ZONE.westminster, w: 3.2 }, { p: [-6.6, 4.6, 43.4], c: "#ffd08a", zone: ZONE.westminster, w: 0.8 },
      { p: [0, 4.6, 38], c: "#ffd08a", zone: ZONE.westminster, w: 0.8 }, { p: [10.5, 4.6, 44], c: "#ffd08a", zone: ZONE.westminster, w: 0.8 },
      { p: [EYE.x, EYE.y + 9, EYE.z], c: "#ff4a68", zone: ZONE.southbank, w: 4.6 }, { p: [EYE.x, 5, EYE.z], c: "#ff6f86", zone: ZONE.southbank, w: 3.4 }, { p: [28, 3.2, 2], c: "#8fc4ff", zone: ZONE.southbank, w: 1.6 }, { p: [41, 3.2, 1.4], c: "#ffc070", zone: ZONE.southbank, w: 1.8 }, { p: [52, 3.2, 1.4], c: "#8fc4ff", zone: ZONE.southbank, w: 1.4 },
      { p: [12, 3.4, -10], c: "#ffd08a", zone: ZONE.covent, w: 0.9 }, { p: [26, 3.4, -20], c: "#ffd08a", zone: ZONE.covent, w: 0.9 }, { p: [42, 3.4, -23], c: "#ffd08a", zone: ZONE.covent, w: 0.9 },
      { p: [57, 10, -6.6], c: "#ffc983", zone: ZONE.all, w: 2.2 }, { p: [57, 10, -17.4], c: "#ffc983", zone: ZONE.all, w: 2.2 }, { p: [67, 10, -6.6], c: "#bfe0ff", zone: ZONE.all, w: 1.6 },
    ];
    return low ? list.filter((_, i) => i % 3 !== 2 || i === 5) : list;
  }
  /** A slender column of gold light over every lever that has not been pulled yet, tall enough to be seen over the roofs. */
  private makeBeacons() {
    const g = new THREE.CylinderGeometry(0.75, 0.4, 30, 16, 1, true).translate(0, 18.4, 0);
    const mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uTime: U.uTime },
      vertexShader: `varying vec2 vUv; varying vec3 vN, vE; varying float vNear; void main() { vUv = uv; vec4 v = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(viewMatrix) * normal); vE = normalize(-v.xyz); vNear = smoothstep(6.0, 26.0, length(v.xyz)); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vN, vE; varying float vNear; void main() { float soft = pow(abs(dot(normalize(vN), normalize(vE))), 1.6); float up = pow(max(0.0, 1.0 - vUv.y), 1.4) * smoothstep(0.0, 0.03, vUv.y); float drift = 0.75 + 0.25 * sin(vUv.y * 26.0 - uTime * 1.6); gl_FragColor = vec4(vec3(1.0, 0.68, 0.28) * soft * up * drift * vNear * 0.62, 1.0); }`,
    }), DISTRICTS.length);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    return mesh;
  }
  private invite(make: Parameters<Cast["fill"]>[0], r: () => number) {
    const share = this.low ? 0.5 : 1;
    for (const { loop, people, speed } of STROLLS) {
      const n = Math.max(2, Math.round(people * share));
      for (const dir of [1, -1] as const) for (let i = 0; i < Math.ceil(n / 2); i++) make({ loop, s: ((i + r() * 0.6) / Math.ceil(n / 2)) * loop.length, dir, off: 0.24, speed: speed * (dir > 0 ? 1 : 0.9) });
    }
    for (const [x, z, n] of [[7.4, -33.2, 3], [6.8, -42, 2], [36, -36.6, 2], [-36.6, 45.6, 2], [30, 22.6, 3], [-34, -19.4, 2]].slice(0, this.low ? 3 : 6)) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.6;
      make({ kind: "chat", home: { x: x + Math.sin(a) * 0.62, z: z + Math.cos(a) * 0.62, turn: a + Math.PI } });
    }
    HUTS.forEach((h, i) => (this.low && i % 2) || make({ kind: "shop", home: { x: h.x + (r() - 0.5), z: h.z - 1.95, turn: (r() - 0.5) * 0.4 } }));
  }

  /* ───────────── what the page can ask for ───────────── */

  private set(p: Partial<LondonSnapshot>) {
    this.snap = { ...this.snap, ...p };
    this.o.onChange(this.snap);
  }
  private get me() {
    return this.people.me;
  }
  private move(dur: number, lift = 0) {
    this.glide = this.o.still ? null : { eye: this.eye.clone(), aim: this.aim.clone(), t: 0, dur, lift };
  }
  private free() {
    this.seen = true;
    this.nearing = null;
    this.avatar?.hold(null, 0);
    this.lead([]);
    this.goTo = null;
    this.keys.clear();
    this.stick = { x: 0, y: 0 };
    this.stride = 0;
  }
  /** Ends whatever is playing: the way in, or a district lighting up. */
  skip() {
    const { mode } = this.snap;
    if (mode === "arrive") {
      this.glide = null;
      this.pose = { ...WHOLE };
      this.goal = { ...WHOLE };
      this.set({ mode: "look" });
      if (!this.o.still) this.move(0.9);
    } else if (mode === "show") this.endShow();
  }
  /** The opening: the city from above, turning slowly, until the visitor sets out. */
  welcome() {
    this.free();
    this.pose = { ...(this.canvas.clientWidth < this.canvas.clientHeight * 0.85 ? WELCOME_TALL : WELCOME) };
    this.goal = { ...this.pose };
    this.glide = null;
    this.beacons.visible = false;
    L.uBase.value = BASE.welcome;
    this.set({ ...LONDON_START, mode: "welcome" });
    this.orbit(this.pose, this.eye, this.aim);
  }
  /** Down from the opening into Regent Street, and on foot to the Christmas home. */
  walkHome() {
    if (!this.known(() => this.walkHome())) return;
    this.skip();
    this.free();
    const [from, next] = WAY_HOME;
    this.putDown({ ...from, turn: Math.atan2(next.x - from.x, next.z - from.z) });
    this.beacons.visible = true;
    this.set({ mode: "walk", hover: null, near: null });
    this.move(5);
    if (this.glide) this.glide.drop = true;
    else this.view(this.eye, this.aim, 0);
    this.lead(WAY_HOME.slice(1));
    this.o.onSound("turn", 0.5);
  }
  /** Up to the house from wherever they are: across the circus, or straight to the steps from close by. */
  private homeward() {
    const { x, z } = this.me.p;
    const end = WAY_HOME[WAY_HOME.length - 1];
    return Math.hypot(end.x - x, end.z - z) < 15 ? [end] : WAY_HOME.slice(-2);
  }
  private lead(way: { x: number; z: number }[], arrived = false) {
    // arrived, not interrupted: look at the door
    this.facing = arrived ? SPOTS.find((s) => s.id === "home")!.out.turn : null;
    this.way = way;
    this.goTo = null;
    if (this.snap.led !== !!way.length) this.set({ led: !!way.length });
  }
  /** Down in the street. */
  walk() {
    if (!this.known(() => this.walk())) return;
    this.skip();
    if (this.snap.mode === "walk") return;
    this.free();
    if (this.snap.mode !== "look") this.putDown(SPOTS.find((s) => s.id === this.snap.mode)!.out);
    this.look = { az: this.me.turn, el: 0.1 };
    this.set({ mode: "walk", hover: null });
    this.travel();
    this.o.onSound("turn", 0.5);
  }
  /** Up above the roofs. */
  over() {
    this.skip();
    if (this.snap.mode === "look") return this.toPose(WHOLE);
    this.free();
    const { x, z } = this.me.p;
    this.goal = { ...WHOLE, az: WHOLE.az };
    this.pose = { ...this.goal, x: x * 0.2, z: z * 0.2 };
    this.set({ mode: "look", near: null, hover: null });
    this.move(2.2, 4);
    this.o.onSound("turn", 0.5);
  }
  private toPose(p: Pose) {
    this.goal = { ...p, az: this.pose.az + angle(this.pose.az, p.az) };
  }
  private putDown(at: Turned) {
    this.me.p.set(at.x, ground(at.x, at.z), at.z);
    this.me.turn = at.turn;
    this.me.q.setFromAxisAngle(UP, at.turn);
    this.look = { az: at.turn, el: 0.1 };
    this.within = false;
    this.avatar?.place(at.x, at.z, at.turn);
  }
  private stand(id: string) {
    this.beacons.visible = !this.o.film;
    this.free();
    this.putDown(SPOTS.find((s) => s.id === id)!.out);
    this.travel();
    this.set({ mode: "walk", show: null, hover: null, near: id });
  }
  private travel() {
    this.view(this.wantEye, this.wantAim, 0);
    const d = this.eye.distanceTo(this.wantEye);
    this.move(THREE.MathUtils.clamp(0.8 + d * 0.035, 0.9, 3.2), d > 12 ? Math.min(20, d * 0.3) : 0);
  }
  visit(id: string) {
    if (!this.known(() => this.visit(id))) return;
    this.skip();
    this.o.onSound("turn", 0.5);
    this.stand(id);
    if (id === "ben") this.look.el = -0.42;
    if (id === "eye") this.look.el = -0.34;
  }
  /** Does the one thing a place is for. */
  use(id: string) {
    if (!this.known(() => this.use(id))) return;
    this.skip();
    if (isDistrict(id)) return this.pull(id);
    if (id === "home") return this.goHome();
    if (isDoor(id)) return this.o.onEnter(id);
    if (id === "bus" || id === "eye") {
      this.free();
      this.seen = false;
      this.ridden = 0;
      // from the wheel, look at the clock
      this.look = { az: id === "eye" ? Math.atan2(BEN.x - EYE.x, BEN.z - EYE.z) - EYE.turn : 0, el: 0 };
      // the capsule that is nearest the platform
      this.pod = Array.from({ length: PODS }, (_, i) => i).reduce((a, b) => (Math.sin(this.podAt(b)) < Math.sin(this.podAt(a)) ? b : a), 0);
      this.set({ mode: id, near: null, hover: null });
      this.travel();
      return this.o.onSound(id === "bus" ? "horn" : "bell", 0.7);
    }
    if (this.snap.mode !== "walk" || this.snap.near !== id) this.visit(id);
    if (id === "ben") this.look.el = -0.42;
    this.onUse?.(id);
    this.o.onSound(id === "ben" ? "bell" : "ring");
  }
  /** Up the steps of the Christmas home, and its door is opened. */
  private goHome() {
    if (this.snap.mode === "home") return;
    if (this.snap.mode !== "walk" || this.snap.near !== "home") this.putDown(SPOTS.find((s) => s.id === "home")!.out);
    this.free();
    this.knocked = 0;
    // up the steps first, on their own feet; with reduced motion they are simply there
    if (this.o.still) this.putDown({ ...atHome(DOOR.x, DOOR.z), turn: TOWNHOUSE.turn + Math.PI });
    else this.nearing = 0;
    this.set({ mode: "home", near: null, hover: null });
    this.move(1.7, this.eye.y > 12 ? 4 : 0);
  }
  /** Up to the door, the hand on its handle, and in. */
  private enter(dt: number) {
    const me = this.me;
    const facing = TOWNHOUSE.turn + Math.PI;
    if (this.nearing !== null) {
      this.nearing += dt;
      // straight up from the pavement, not over the edge of the steps
      const [side, out] = fromHome(me.p);
      const to = out > 2.7 && Math.abs(side) > 0.9 ? atHome(0.4, 2.7) : atHome(DOOR.x, DOOR.z);
      const [dx, dz] = [to.x - me.p.x, to.z - me.p.z];
      const d = Math.hypot(dx, dz);
      if (d < 0.1 || this.nearing > 7) this.nearing = null;
      return this.advance(dt, d < 0.14 ? facing : Math.atan2(dx, dz), this.nearing === null ? 0 : Math.min(1.45, 0.3 + d * 1.5));
    }
    const t = this.knocked;
    this.leaf.updateWorldMatrix(true, false);
    const grip = V.set(LEAF.w - 0.11, 1.06, 0.14).applyMatrix4(this.leaf.matrixWorld);
    this.avatar?.hold(this.o.still ? null : this.root.worldToLocal(grip), THREE.MathUtils.smoothstep(t, 0.1, 0.65) * (1 - THREE.MathUtils.smoothstep(t, 1.25, 1.75)));
    if (t < KNOCK.go || this.o.still) return this.advance(dt, facing, 0);
    const [side, out] = fromHome(me.p);
    this.within ||= out < 0.6;
    this.advance(dt, facing + Math.max(-0.5, Math.min(0.5, side * 1.2)), out > -3 ? 1.2 : 0);
  }
  /** Pulls a district's lever. */
  private pull(id: DistrictId) {
    const i = DISTRICTS.findIndex((d) => d.id === id);
    if (this.lit.includes(id)) return this.visit(id);
    if (this.snap.mode !== "walk" || this.snap.near !== id) this.stand(id);
    this.lit = [...this.lit, id];
    this.pulled.set(i, 0);
    this.showing = 0;
    this.goTo = null;
    this.keys.clear();
    this.set({ mode: "show", show: id });
    this.o.onSound("lever");
    this.o.onLight(id);
  }
  private endShow() {
    // the last district is followed by the whole city, once
    if (this.snap.show !== "all" && finished(this.lit)) {
      this.showing = 0;
      this.pose = { ...WHOLE, dist: 96, az: this.pose.az + angle(this.pose.az, -0.62), el: 0.4 };
      this.goal = { ...WHOLE, az: this.pose.az };
      this.set({ mode: "show", show: "all", near: null });
      this.move(3.4, 6);
      this.zone(ZONE.all, this.o.still ? LIT : 0, this.o.still ? 0 : 1);
      this.storm.visible = true;
      return this.o.onSound("finale");
    }
    if (this.snap.show === "all") {
      this.zone(ZONE.all, LIT, 1);
      this.storm.visible = false;
      this.glide = null;
      return this.set({ mode: "look", show: null });
    }
    const id = this.snap.show!;
    this.zone(DISTRICTS.findIndex((d) => d.id === id), LIT, 1);
    this.stand(id);
  }
  /** Every light goes out again, for another go. */
  dim() {
    this.skip();
    this.lit = [];
    this.pulled.clear();
    for (let i = 0; i <= ZONE.all; i++) this.zone(i, -100, 1);
    this.o.onSound("dim");
  }
  steer(x: number, y: number) {
    this.stick = { x, y };
    if (x || y) this.lead([]);
  }
  leave() {
    const { mode } = this.snap;
    if (mode === "welcome") return;
    if (mode === "home") {
      // changed their mind before the threshold: back on the pavement, and the door falls shut
      if (this.knocked >= KNOCK.enter) return;
      this.free();
      this.look = { az: TOWNHOUSE.turn + Math.PI, el: 0.1 };
      this.set({ mode: "walk", near: "home" });
      const { x, z } = atHome(0.2, 3.4);
      this.goTo = { x, z, best: Infinity, stuck: 0 };
      this.backing = true;
      return this.travel();
    }
    if (mode === "arrive" || mode === "show") return this.skip();
    if (mode === "bus" || mode === "eye") return this.o.onSound("turn", 0.4), this.stand(mode);
    this.over();
  }

  /* ───────────── hands on ───────────── */

  private listen() {
    const { signal } = this.off;
    const c = this.canvas;
    const opt = { signal };
    const spread = () => {
      const [a, b] = [...this.pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    c.addEventListener("pointerdown", (e) => {
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.down = this.pointers.size > 1 ? null : { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      this.pinch = this.pointers.size === 2 ? spread() : 0;
    }, opt);
    c.addEventListener("pointermove", (e) => {
      const p = this.pointers.get(e.pointerId);
      const { mode } = this.snap;
      if (!p) return void (e.pointerType === "mouse" && (mode === "walk" || mode === "look") && this.point(e));
      const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
      [p.x, p.y] = [e.clientX, e.clientY];
      if (this.pointers.size === 2) {
        const now = spread();
        if (this.pinch) this.zoom(this.pinch / now);
        this.pinch = now;
        return;
      }
      const d = this.down;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true;
      if (!d?.moved) return;
      const k = 3.2 / this.canvas.clientHeight;
      if (mode === "look" || mode === "welcome") {
        this.goal.az -= dx * k;
        this.goal.el = THREE.MathUtils.clamp(this.goal.el + dy * k, 0.16, 1.3);
      } else if (mode !== "arrive" && mode !== "show" && mode !== "home") {
        this.facing = null;
        this.look.az -= dx * k;
        this.look.el = THREE.MathUtils.clamp(this.look.el + dy * k, mode === "walk" ? -0.75 : -0.9, 1.0);
      }
    }, opt);
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      this.pinch = 0;
      const d = this.down;
      this.down = null;
      if (e.type === "pointercancel" || !d || d.moved || performance.now() - d.t > 600) return;
      const { mode } = this.snap;
      if (mode === "arrive" || mode === "show") return this.skip();
      this.press(e);
    };
    c.addEventListener("pointerup", up, opt);
    c.addEventListener("pointercancel", up, opt);
    c.addEventListener("pointerleave", () => this.snap.hover && this.set({ hover: null }), opt);
    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.zoom(Math.exp(e.deltaY * 0.0012));
    }, { signal, passive: false });
    window.addEventListener("keydown", (e) => {
      if (this.snap.choosing) return;
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.("input,textarea,[contenteditable],[role=dialog]")) return;
      const k = e.key.toLowerCase();
      const { mode } = this.snap;
      const onButton = !!(e.target as HTMLElement)?.closest?.("button,a");
      if (mode === "arrive" || mode === "show") return void (k !== "tab" && !e.repeat && !onButton && this.skip());
      if (k === "escape") return this.leave();
      const arrow = k.startsWith("arrow");
      if (mode === "look" && arrow) {
        e.preventDefault();
        if (k === "arrowleft" || k === "arrowright") this.goal.az += k === "arrowleft" ? -0.16 : 0.16;
        else this.zoom(k === "arrowup" ? 0.88 : 1.14);
        return;
      }
      if (mode === "home" && (k === "arrowdown" || k === "s")) return this.leave();
      if (mode === "walk" && (arrow || k === "shift" || "wasd".includes(k))) {
        this.keys.add(k);
        if (k !== "shift") this.lead([]);
        if (arrow) e.preventDefault();
        return;
      }
      if (e.repeat || onButton) return;
      if (mode === "walk" && (k === "e" || k === "enter") && this.snap.near) this.use(this.snap.near);
    }, opt);
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()), opt);
    window.addEventListener("blur", () => this.keys.clear(), opt);
  }
  private zoom(k: number) {
    if (this.snap.mode === "look") this.goal.dist = THREE.MathUtils.clamp(this.goal.dist * k, 26, 150);
  }
  private cast(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    return this.ray.ray;
  }
  /** What the pointer is on, if it can be used and no house is in front of it. */
  private hit(ray: THREE.Ray): string | null {
    const far = this.snap.mode === "look";
    const wall = blocked(ray.origin, ray.direction, 400);
    let [best, d] = [null as string | null, wall + 1.2];
    const post = (id: string, x: number, z: number, y0: number, y1: number, r: number, deep = r) => {
      const on = new THREE.Vector3();
      const off = Math.sqrt(ray.distanceSqToSegment(new THREE.Vector3(x, y0, z), new THREE.Vector3(x, y1, z), undefined, on));
      const q = on.distanceTo(ray.origin) - deep;
      if (off < r && q < d) [best, d] = [id, q];
    };
    DISTRICTS.forEach(({ id, lever: l }, i) => post(id, l.x, l.z, 0.3, far && !this.pulled.has(i) ? 24 : 3.2, far ? 2 : 0.7));
    post("ben", BEN.x, BEN.z, 2, 36, 3.2, 5); // corner to corner, or its own walls would hide it
    post("eye", EYE.x, EYE.z, 2, EYE.y, 3);
    PHONES.forEach((p) => post("phone", p.x, p.z, 0.4, 2.3, far ? 1.2 : 0.7));
    for (const c of this.traffic.list) if (c.bus) post("bus", c.p.x, c.p.z, 1.5, 3, 2.2);
    for (const s of SPOTS) if (s.id === "studio" || s.id === "gallery" || s.id === "home") {
      const b = s.id === "home" ? HOUSE_BOX : BOXES.reduce((a, c) => (offBox(c, s.x, s.z) < offBox(a, s.x, s.z) ? c : a));
      const t = through(b, ray.origin, ray.direction);
      if (t <= wall + 0.01 && t < d) [best, d] = [s.id, t];
    }
    return best;
  }
  private point(e: PointerEvent) {
    const id = this.hit(this.cast(e));
    this.canvas.style.cursor = id ? "pointer" : "";
    if (id !== this.snap.hover) this.set({ hover: id });
  }
  private press(e: PointerEvent) {
    const { mode, choosing } = this.snap;
    if (choosing || (mode !== "walk" && mode !== "look")) return;
    const ray = this.cast(e);
    const id = this.hit(ray);
    // the house from across the street: walk up to it first
    if (id === "home" && mode === "walk" && this.snap.near !== "home") return this.lead(this.homeward());
    if (id) return mode === "look" || (isDistrict(id) && this.snap.near !== id) ? this.visit(id) : this.use(id);
    const t = (KERB - ray.origin.y) / ray.direction.y;
    if (!(t > 0) || t > (mode === "look" ? 260 : 70)) return;
    const at = { x: ray.origin.x + ray.direction.x * t, z: ray.origin.z + ray.direction.z * t };
    if (mode === "walk") return this.lead([]), void (this.goTo = { ...at, best: Infinity, stuck: 0 });
    // from above: step down into the street right there
    if (Math.hypot(at.x, at.z) > DISC) return;
    for (let i = 0; i < 6; i++) settle(at, 0.6);
    const down = () => {
      this.free();
      this.putDown({ ...at, turn: this.pose.az + Math.PI });
      this.set({ mode: "walk", hover: null });
      this.travel();
      this.o.onSound("turn", 0.5);
    };
    if (this.known(down)) down();
  }

  /* ───────────── every frame ───────────── */

  step(dt: number) {
    this.time += dt;
    this.frame++;
    U.uTime.value = this.time;
    const { mode } = this.snap;
    this.shine(dt);

    /* the wheel, the clock, the traffic */
    this.spin += dt * (this.o.still && mode !== "eye" ? 0.012 : mode === "eye" ? 0.13 : 0.05);
    this.rim.rotation.z = this.spin;
    for (let i = 0; i < PODS; i++) this.pods.setMatrixAt(i, M.makeTranslation(Math.cos(this.podAt(i)) * (EYE.r + 0.95), Math.sin(this.podAt(i)) * (EYE.r + 0.95), 0));
    this.pods.instanceMatrix.needsUpdate = true;
    if (this.frame % 30 === 1) this.tellTime();
    this.shade.start();
    this.traffic.tick(dt, mode === "walk" ? this.me.p : null, this.shade);
    if (mode === "walk") this.snap.choosing ? this.advance(dt, null, 0) : this.stroll(dt);
    else if (mode === "bus") {
      this.ridden += this.traffic.list.find((c) => c.bus)!.v * dt;
      if (this.ridden > RING.length) this.leave();
    } else if (mode === "eye") {
      this.ridden += dt * 0.13;
      if (this.ridden > Math.PI * 2) this.leave();
    }
    else if (this.snap.mode === "show" && this.snap.show && this.snap.show !== "all") this.pulling(dt);
    if (mode === "home") {
      this.enter(dt);
      const was = this.knocked;
      if (this.nearing === null) this.knocked += dt;
      const passed = (t: number) => was < t && this.knocked >= t;
      if (passed(KNOCK.latch)) this.o.onSound("latch");
      if (passed(KNOCK.open)) this.o.onSound("door");
      if (passed(this.o.still ? KNOCK.go : KNOCK.enter)) this.o.onEnter("home");
      if (this.knocked > KNOCK.open) this.ajar = this.o.still ? 1 : Math.min(1, this.ajar + dt / KNOCK.swing);
    } else if (this.ajar && !this.within) {
      this.ajar = this.o.still ? 0 : Math.max(0, this.ajar - dt / 1.5);
      if (!this.ajar) this.o.onSound("shut");
    }
    const swung = ease(this.ajar);
    this.leaf.rotation.y = swung * WIDE;
    this.spill.material.opacity = swung * 0.62;
    if (!this.o.film) L.uBase.value += ((mode === "welcome" ? BASE.welcome : BASE.dark) - L.uBase.value) * (1 - Math.exp(-dt * 0.7));
    this.aimCamera(dt);
    this.people.tick(dt, this.time, 999, this.shade, mode === "walk", this.eye);
    if (this.avatar) {
      this.avatar.group.visible = this.seen && !this.close && !this.snap.choosing && mode !== "welcome" && mode !== "arrive";
      if (this.avatar.group.visible) this.lamplight();
      if (this.avatar.group.visible) this.shade.put(this.me.p.x, this.me.p.z, 0.36, 0.36, 0, 0, 0.012); // under the soles
    }
    if (this.snap.choosing) this.show(dt);
    this.shade.end();
    if (this.frame % 8 === 0) this.notice();

    // far off you see the whole globe clearly; down in the street the air is thick with snow
    const out = this.eye.distanceTo(V.set(0, GLASS.y, 0));
    const fog = this.scene.fog as THREE.FogExp2 | null;
    if (fog) fog.density = THREE.MathUtils.lerp(0.0066, 0.0016, THREE.MathUtils.smoothstep(this.eye.y + Math.max(0, out - GLASS.r), 8, 70));
    for (const p of [this.points[2], this.storm]) p.visible = out < GLASS.r + 4 && (p !== this.storm || this.snap.show === "all");
  }
  private podAt(i: number) {
    return (i / PODS) * Math.PI * 2 + this.spin;
  }
  /** The light on its way through the city. */
  private shine(dt: number) {
    const { show, mode } = this.snap;
    if (mode === "show") this.showing += dt;
    DISTRICTS.forEach(({ lever }, i) => {
      const t = this.pulled.get(i);
      if (t !== undefined) this.pulled.set(i, t + dt);
      const swing = t === undefined ? 0 : ease(Math.min(1, t / 0.55));
      this.arms[i].rotation.x = this.o.still ? (t === undefined ? -0.55 : 1.9) : -0.55 + swing * 2.45;
      const s = t === undefined ? 1 : Math.max(0, 1 - t * 1.4);
      this.beacons.setMatrixAt(i, M.makeScale(s || 0.0001, 1, s || 0.0001).setPosition(lever.x, 0, lever.z));
      const q = L.uZone.value[i];
      if (t === undefined || q.z >= LIT) return;
      if (this.o.still) this.zone(i, t > 1.8 ? LIT : 200, Math.min(1, t / 1.8));
      else this.wave(i, Math.max(0, t - 0.45), t > 6.5, dt, lever);
    });
    this.beacons.instanceMatrix.needsUpdate = true;
    if (show === "all") {
      const t = this.showing;
      if (this.o.still) this.zone(ZONE.all, 200, Math.min(1, t / 2));
      else this.wave(ZONE.all, Math.max(0, t - 0.9), t > 9, dt, { x: 0, z: 0 });
      if (t > 10.5) this.endShow();
    } else if (mode === "show" && this.showing > 6.2) this.endShow();
    const g = this.globe.uGlow;
    g.value += (this.lit.length / DISTRICTS.length - g.value) * (1 - Math.exp(-dt * 0.8));
    cityMaterial.envMapIntensity = 0.35 + 0.4 * g.value;
  }
  private wave(i: number, t: number, done: boolean, dt: number, from: { x: number; z: number }) {
    const r = done ? LIT : t * 5 + t * t * 2.1;
    if (t > 0 && !done && L.uZone.value[i].z <= 0) this.o.onSound("lights");
    this.zone(i, t > 0 ? r : -100, 1);
    if (t <= 0 || done || !dt) return;
    // gold is thrown up where the light arrives
    const n = i === ZONE.all ? 5 : 2;
    for (let j = 0; j < (this.low ? 1 : n); j++) {
      const a = chance() * Math.PI * 2;
      const [x, z] = [from.x + Math.cos(a) * r * 0.96, from.z + Math.sin(a) * r * 0.96];
      if (r < 34 || (i === ZONE.all && Math.hypot(x, z) < DISC)) this.gold.emit(x, 1 + chance() * (i === ZONE.all ? 14 : 7), z);
    }
  }
  /** The great clock tells the visitor's own time. */
  private tellTime() {
    const now = new Date();
    const m = now.getMinutes() + now.getSeconds() / 60;
    const h = (now.getHours() % 12) + m / 60;
    for (let i = 0; i < 4; i++) for (const [j, a, len, wide] of [[0, (h / 12) * Math.PI * 2, 1.05, 1.7], [1, (m / 60) * Math.PI * 2, 1.72, 1]] as const) {
      this.hands.setMatrixAt(i * 2 + j, move(BEN.x, 0, BEN.z, (i * Math.PI) / 2).multiply(M.makeTranslation(0, DIAL.y, DIAL.out + j * 0.03)).multiply(new THREE.Matrix4().makeRotationZ(-a)).multiply(new THREE.Matrix4().makeScale(wide, len, 1)));
    }
    this.hands.instanceMatrix.needsUpdate = true;
  }
  private notice() {
    if (this.snap.mode !== "walk") return;
    const { x, z } = this.me.p;
    let [id, d]: [string | null, number] = [null, 1];
    for (const s of SPOTS) {
      let q = Math.hypot(x - s.x, z - s.z) / s.r;
      if (s.id === "phone") q = Math.min(...PHONES.map((p) => Math.hypot(x - p.x, z - p.z))) / s.r;
      if (q < d) [id, d] = [s.id, q];
    }
    if (id !== this.snap.near) this.set({ near: id });
  }

  private stroll(dt: number) {
    const me = this.me;
    const has = (...names: string[]) => names.some((n) => this.keys.has(n));
    let f = (has("w", "arrowup") ? 1 : 0) - (has("s", "arrowdown") ? 1 : 0) + this.stick.y;
    let r = (has("d", "arrowright") ? 1 : 0) - (has("a", "arrowleft") ? 1 : 0) + this.stick.x;
    let want = Math.min(1, Math.hypot(f, r)) * (has("shift") ? PACE.run : PACE.walk);
    let to = this.look.az + Math.atan2(-r, f);
    // led home: the next stretch, once the camera is nearly down in the street
    if (!this.goTo && this.way.length && !(this.glide?.drop && this.glide.t < this.glide.dur * 0.6)) this.goTo = { ...this.way[0], best: Infinity, stuck: 0 };
    const go = this.goTo;
    if (go) {
      const [dx, dz] = [go.x - me.p.x, go.z - me.p.z];
      const d = Math.hypot(dx, dz);
      // shortcut: walks straight and slides along whatever is in the way; the "Where to go" list covers longer trips
      go.stuck = d < go.best - 0.02 ? 0 : go.stuck + dt;
      go.best = Math.min(go.best, d);
      const on = this.way.length > 1; // round a corner of the way without stopping
      if (d < (on ? 1.1 : 0.25) || go.stuck > 0.9) this.way.length ? this.lead(this.way.slice(1), this.way.length === 1) : (this.goTo = null);
      if (this.goTo) {
        // a long way is run, and the last of it walked
        want = Math.min(this.way.length ? PACE.brisk : d > 9 ? PACE.run : PACE.walk, on ? 9 : 0.4 + d * 1.5);
        to = Math.atan2(dx, dz);
        if (!this.backing) this.look.az += angle(this.look.az, to) * (1 - Math.exp(-dt * 1.6));
      }
      [f, r] = this.goTo ? [1, 0] : [0, 0];
      if (!this.goTo) want = this.way.length ? this.stride : 0;
    }
    if (!this.goTo) this.backing = false;
    if (this.facing !== null) this.look.az += angle(this.look.az, this.facing) * (1 - Math.exp(-dt * 3));
    if (r && !go) this.look.az -= r * dt * 0.8;
    this.advance(dt, f || r ? to : this.facing, f || r ? want : 0);
  }
  /** On their own feet: turns no faster than somebody can, sets off and stops gently, and minds walls and cars. */
  private advance(dt: number, to: number | null, want: number) {
    const me = this.me;
    if (to !== null) {
      const off = angle(me.turn, to);
      const most = Math.min(Math.abs(off), Math.min(Math.abs(off) * 7, this.stride > 2.2 ? 3.6 : 4.8) * dt);
      me.turn += Math.sign(off) * most;
      // first round, then off
      want *= THREE.MathUtils.smoothstep(Math.cos(off), -0.3, 0.8);
    }
    this.stride += THREE.MathUtils.clamp(want - this.stride, -6 * dt, 3.6 * dt);
    const [x, z] = [me.p.x, me.p.z];
    me.p.x += Math.sin(me.turn) * this.stride * dt;
    me.p.z += Math.cos(me.turn) * this.stride * dt;
    if (this.within) {
      const [side, out] = fromHome(me.p);
      const p = atHome(out < 0.5 ? THREE.MathUtils.clamp(side, -0.28, 0.62) : side, Math.max(-3.3, out));
      [me.p.x, me.p.z] = [p.x, p.z];
      if (out > 0.62 && this.snap.mode !== "home") this.within = false;
    } else {
      // they step aside for the people ahead: into the nearest gap that is clear of all of them, no faster than a sidestep
      if (this.stride > 0.2) {
        const [fx, fz] = [Math.sin(me.turn), Math.cos(me.turn)];
        const folk: number[] = [];
        for (const o of this.people.list) {
          const [dx, dz] = [o.p.x - me.p.x, o.p.z - me.p.z];
          const [before, beside] = [dx * fx + dz * fz, dx * fz - dz * fx];
          if (o !== me && before < 2.6 && before > -0.45 && Math.abs(beside) < 1.8) folk.push(beside);
        }
        const gaps = [0, ...folk.flatMap((b) => [b - 0.65, b + 0.65])].filter((g) => folk.every((b) => Math.abs(g - b) > 0.64));
        const go = gaps.reduce((a, g) => (Math.abs(g) < Math.abs(a) ? g : a), Infinity);
        if (go && Math.abs(go) < 1.4) {
          const k = Math.sign(go) * Math.min(1.1 * dt, Math.abs(go));
          me.p.x += fz * k;
          me.p.z -= fx * k;
        }
      }
      settle(me.p);
      if (this.traffic.keepOff(me.p)) settle(me.p);
    }
    // against a wall they stop walking, instead of treading on the spot
    if (dt > 0 && this.stride > 0.3) {
      const real = Math.hypot(me.p.x - x, me.p.z - z) / dt;
      if (real < this.stride * 0.6) this.stride += (Math.max(real, 0.25) - this.stride) * (1 - Math.exp(-dt * 12));
    }
    me.p.y += (ground(me.p.x, me.p.z) - me.p.y) * (1 - Math.exp(-dt * 12));
    me.q.setFromAxisAngle(UP, me.turn);
    this.avatar?.step(dt, me.p.x, me.p.z, me.turn, want > 0.05);
  }
  /** At a lever: they turn to it and reach out as it swings. */
  private pulling(dt: number) {
    const i = DISTRICTS.findIndex((d) => d.id === this.snap.show);
    const { lever } = DISTRICTS[i];
    const knob = this.arms[i].localToWorld(V.set(0, 0.66, 0));
    const d = Math.hypot(knob.x - this.me.p.x, knob.z - this.me.p.z);
    const t = this.showing;
    this.avatar?.hold(d < 1.4 && !this.o.still ? knob : null, d < 1.4 ? THREE.MathUtils.smoothstep(t, 0, 0.22) * (1 - THREE.MathUtils.smoothstep(t, 0.6, 1.1)) : 0);
    this.advance(dt, Math.atan2(lever.x - this.me.p.x, lever.z - this.me.p.z), 0);
  }

  private orbit(p: Pose, eye: THREE.Vector3, aim: THREE.Vector3) {
    const tall = this.camera.aspect < 0.85;
    const dist = p.dist * (tall ? 1.18 : 1);
    aim.set(p.x, p.y, p.z);
    eye.set(p.x + Math.sin(p.az) * Math.cos(p.el) * dist, p.y + Math.sin(p.el) * dist, p.z + Math.cos(p.az) * Math.cos(p.el) * dist);
    for (const b of BOXES) {
      const d = offBox(b, eye.x, eye.z);
      if (d < 4) eye.y = Math.max(eye.y, THREE.MathUtils.lerp(b.h + 2, eye.y, THREE.MathUtils.smoothstep(d, 1, 4)));
    }
  }
  private view(eye: THREE.Vector3, aim: THREE.Vector3, dt: number) {
    const { mode, show } = this.snap;
    const { az, el } = this.look;
    if (mode === "look" || mode === "arrive" || mode === "welcome" || show === "all") return this.orbit(this.pose, eye, aim);
    if (mode === "show" && show) {
      const p = DISTRICTS.find((d) => d.id === show)!.look;
      return this.orbit({ ...p, az: p.az + (this.o.still ? 0 : (this.showing - 3) * 0.035) }, eye, aim);
    }
    if (mode === "bus" || mode === "eye") {
      let turn = EYE.turn;
      if (mode === "bus") turn = this.traffic.seat(eye).turn;
      else eye.set(Math.cos(this.podAt(this.pod)) * (EYE.r + 0.95), Math.sin(this.podAt(this.pod)) * (EYE.r + 0.95) + 0.12, 0).applyAxisAngle(UP, EYE.turn).add(this.wheel.position);
      const a = turn + az;
      const up = (mode === "eye" ? -0.16 : -0.03) - el;
      return void aim.set(eye.x + Math.sin(a) * 4, eye.y + up * 4, eye.z + Math.cos(a) * 4);
    }
    if (mode === "home") {
      // at the foot of the steps until the door has swung, then up them and in; with reduced motion, one still view of it
      const t = this.o.still ? 0 : ease(Math.min(1, Math.max(0, (this.knocked - KNOCK.go) / (KNOCK.inside - KNOCK.go))));
      const far = 4.1 - 5.3 * t;
      const beside = -0.85 * (1 - t);
      const [fx, fz] = [Math.sin(TOWNHOUSE.turn), Math.cos(TOWNHOUSE.turn)];
      const up = 1 - THREE.MathUtils.smoothstep(far, 1.0, 2.2); // the steps
      eye.set(TOWNHOUSE.x + fx * far + fz * beside, KERB + 1.72 + up * 0.42, TOWNHOUSE.z + fz * far - fx * beside);
      return void aim.set(TOWNHOUSE.x + fx * (far - 4) + fz * beside * 0.1, KERB + 1.72 + up * 0.24, TOWNHOUSE.z + fz * (far - 4) - fx * beside * 0.1);
    }
    const me = this.me;
    // the view glides; it is the person who walks
    const far = this.camera.aspect < 0.85 ? 4.9 : 5.5;
    aim.set(me.p.x, me.p.y + 1.6, me.p.z);
    eye.set(-Math.sin(az) * Math.cos(el), Math.max(-0.28, Math.sin(el)) , -Math.cos(az) * Math.cos(el)).normalize();
    // come closer when a house is in the way
    const d = Math.min(far, Math.max(0.8, blocked(aim, eye, far + 0.4) - 0.35));
    if (dt) this.close = d < 1.05;
    eye.multiplyScalar(d).add(aim);
    eye.y = Math.max(eye.y + 0.12, ground(eye.x, eye.z) + 0.35);
    // looking up tilts the head as well as lowering the eye
    aim.x += Math.sin(az) * 3;
    aim.z += Math.cos(az) * 3;
    aim.y += 0.05 + Math.max(0, -el - 0.15) * 4.4;
  }
  /** The camera goes where somebody else puts it, until it is let go with null. */
  hold(eye: V3 | null, aim: V3 = [0, 0, 0]) {
    this.fixed = eye && [eye, aim];
  }
  /** How strongly the whole city shines, 0 to 1. */
  shineAt(k: number) {
    for (let i = 0; i <= ZONE.all; i++) this.zone(i, LIT, k);
    this.globe.uGlow.value = k;
  }
  /** More bulbs and flakes to be kept the right size on this screen. */
  adopt(...p: THREE.Points[]) {
    this.points.push(...p);
  }
  /** Keeps the snow out of a place with a roof: x, z and how far round it. */
  roof(x: number, z: number, r: number) {
    for (const p of [this.points[2], this.storm]) (p.material as THREE.ShaderMaterial).uniforms.uDry.value.set(x, z, r);
  }
  private fixed: [V3, V3] | null = null;

  private aimCamera(dt: number) {
    const { mode, show } = this.snap;
    const g = this.glide;
    if (mode === "welcome" && !this.o.still) this.goal.az += dt * 0.012 * Math.cos(this.time * 0.09);
    if (mode === "look" || mode === "welcome") {
      const k = 1 - Math.exp(-dt * 3.4);
      for (const key of KEYS) this.pose[key] += (this.goal[key] - this.pose[key]) * k;
    } else if (show === "all") this.pose.az += dt * (this.o.still ? 0 : 0.035), (this.goal.az = this.pose.az);
    this.view(this.wantEye, this.wantAim, dt);
    if (g) {
      g.t += dt;
      const t = Math.min(1, g.t / g.dur);
      const e = ease(t);
      this.eye.lerpVectors(g.eye, this.wantEye, e);
      this.eye.y += Math.sin(e * Math.PI) * g.lift;
      if (g.drop) {
        // over the roofs first, then down between them
        const over = ease(Math.min(1, t / 0.78));
        this.eye.set(THREE.MathUtils.lerp(g.eye.x, this.wantEye.x, over), THREE.MathUtils.lerp(g.eye.y, this.wantEye.y, e ** 1.8), THREE.MathUtils.lerp(g.eye.z, this.wantEye.z, over));
      }
      this.aim.lerpVectors(g.aim, this.wantAim, THREE.MathUtils.smoothstep(t, 0, 0.92));
      if (t >= 1) {
        this.glide = null;
        if (mode === "arrive") this.set({ mode: "look" });
      }
    } else if (mode === "show" && show !== "all" && this.showing < 0.6 && !this.o.still) {
      // first you watch your own hand on the lever; then the view rises over the district
      if (this.showing + dt >= 0.6) this.move(2.6, 3);
    } else {
      const k = mode === "walk" && !(this.o.still && this.eye.distanceTo(this.wantEye) > 2) ? 1 - Math.exp(-dt * 12) : 1;
      this.eye.lerp(this.wantEye, k);
      this.aim.lerp(this.wantAim, k);
    }
    if (this.fixed) this.eye.set(...this.fixed[0]), this.aim.set(...this.fixed[1]);
    this.camera.position.copy(this.eye);
    this.camera.lookAt(this.aim);
    this.camera.updateMatrixWorld();
  }

  resize(w: number, h: number, dpr: number) {
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.85 ? 62 : 50;
    this.camera.updateProjectionMatrix();
    for (const p of this.points) {
      const u = (p.material as THREE.ShaderMaterial).uniforms.uScale;
      if (u) u.value = (h * dpr) / 2;
    }
  }
  /** For the tests. */
  get debug() {
    return { avatar: this.avatar, pair: this.pair, info: this.renderer.info, me: this.me, camera: this.camera, traffic: this.traffic, see: (eye?: V3, aim?: V3) => this.hold(eye ?? null, aim), light: (all: boolean) => { for (let i = 0; i <= ZONE.all; i++) this.zone(i, all ? LIT : -100, 1); this.globe.uGlow.value = all ? 1 : 0; } };
  }
  dispose() {
    this.off.abort();
    this.avatar?.dispose();
    this.cancel();
    this.scene.remove(this.root);
    (this.water as unknown as { dispose?: () => void }).dispose?.();
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const x of m.material ? [m.material].flat() : []) x.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    this.env.dispose();
    this.sheet.dispose();
    this.canvas.style.cursor = "";
    this.canvas.style.touchAction = this.before.touch;
    this.renderer.shadowMap.autoUpdate = this.before.auto;
    this.renderer.shadowMap.needsUpdate = true;
  }
}

/** How far along a ray a box is met. */
function through(b: (typeof BOXES)[number], o: THREE.Vector3, d: THREE.Vector3) {
  const [c, s] = [Math.cos(b.turn), Math.sin(b.turn)];
  const [x, z] = [o.x - b.x, o.z - b.z];
  const [p, q] = [[x * c - z * s, o.y - b.h / 2, x * s + z * c], [d.x * c - d.z * s, d.y, d.x * s + d.z * c]];
  let [t0, t1] = [0, Infinity];
  for (const [i, h] of [b.hx, b.h / 2, b.hz].entries()) {
    if (Math.abs(q[i]) < 1e-9) {
      if (Math.abs(p[i]) > h) return Infinity;
      continue;
    }
    const [a, e] = [(-h - p[i]) / q[i], (h - p[i]) / q[i]];
    t0 = Math.max(t0, Math.min(a, e));
    t1 = Math.min(t1, Math.max(a, e));
  }
  return t0 <= t1 ? t0 : Infinity;
}
/** How far you can see along a ray before a wall, at most `max`. */
function blocked(o: THREE.Vector3, d: THREE.Vector3, max: number) {
  let t = max;
  for (const b of BOXES) t = Math.min(t, through(b, o, d));
  return t;
}
