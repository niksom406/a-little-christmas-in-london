import * as THREE from "three";
import { C, COAT, FIX, Kit } from "./kit";
import { blocks } from "./look";
import { Dust, ONE, Shadows, advance, angle, body, type Body } from "./moving";
import { FACING, LOTS, RINK, WALKS, Y, clear, ellipse, groundAt, inBlock, seeded } from "./plan";
import { OPENING } from "./timeline";

const E = new THREE.Euler();
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const R = new THREE.Matrix4();
const M = new THREE.Matrix4();
const L = new THREE.Matrix4();

/* ───────────── what people are made of ───────────── */

const HIP = 0.9;
const KNEE = 0.44;
const SHOULDER = 1.35;

function peopleParts() {
  const lathe = (pts: [number, number][], squash = 0.62) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 14).scale(1, 1, squash);
  const jacket = new Kit().add(lathe([[0, 0.8], [0.2, 0.8], [0.205, 0.86], [0.185, 1.02], [0.2, 1.2], [0.215, 1.34], [0.17, 1.42], [0.07, 1.47], [0, 1.47]]), "#ffffff", COAT);
  const long = new Kit().add(lathe([[0, 0.5], [0.255, 0.5], [0.25, 0.56], [0.2, 0.86], [0.165, 1.02], [0.185, 1.2], [0.195, 1.34], [0.155, 1.42], [0.065, 1.47], [0, 1.47]], 0.68), "#ffffff", COAT).add(lathe([[0.2, 0.96], [0.187, 0.98], [0.187, 1.04], [0.17, 1.06]], 0.68), C.dark, FIX);
  for (const k of [jacket, long]) for (let i = 0; i < 3; i++) k.ball(0.014, 0, 1.0 + i * 0.12, 0.128 + i * 0.004, C.gold, FIX, [1, 1, 1], 6);
  const head = new Kit();
  head.ball(0.112, 0, 1.6, 0, "#ffffff", COAT, [0.88, 1.12, 0.98], 16).tube(0.045, 0.05, 0.1, 0, 1.485, 0, "#ffffff", COAT, 8);
  head.ball(0.022, 0, 1.588, 0.112, "#f2d9cc", COAT, [0.8, 1, 1], 7);
  for (const s of [-1, 1]) {
    head.ball(0.013, s * 0.038, 1.622, 0.098, "#22242c", FIX, [1, 1.15, 0.6], 7).box(0.036, 0.008, 0.012, s * 0.038, 1.648, 0.1, "#4a372c", FIX, 0, [0, 0, s * -0.12]);
    head.ball(0.024, s * 0.1, 1.6, 0, "#f7e4da", COAT, [0.45, 1, 0.8], 7).ball(0.02, s * 0.058, 1.572, 0.086, "#f3a79c", COAT, [1, 0.8, 0.4], 7);
  }
  head.box(0.042, 0.009, 0.01, 0, 1.546, 0.098, "#a3484a", FIX, 0.003);
  const cap = (r: number, y: number, z: number, from: number) => new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, from).translate(0, y, z);
  const short = new Kit().add(cap(0.121, 1.612, -0.012, 1.5).scale(0.92, 1, 1), "#ffffff", COAT);
  const bob = new Kit().add(cap(0.128, 1.61, -0.016, 1.45).scale(0.95, 1, 1), "#ffffff", COAT).ball(0.115, 0, 1.545, -0.045, "#ffffff", COAT, [1.08, 1, 0.75], 12);
  const mane = new Kit().add(cap(0.126, 1.61, -0.014, 1.45).scale(0.94, 1, 1), "#ffffff", COAT).ball(0.1, 0, 1.45, -0.09, "#ffffff", COAT, [1.05, 1.9, 0.55], 12);
  const beanie = new Kit().add(cap(0.133, 1.635, -0.006, 1.42).scale(0.93, 1.1, 1).translate(0, -0.16, 0), "#ffffff", COAT).ring(0.119, 0.024, 0, 1.655, -0.006, "#e9edf4", COAT, [Math.PI / 2, 0, 0]);
  const bobble = new Kit().add(cap(0.133, 1.635, -0.006, 1.42).scale(0.93, 1.16, 1).translate(0, -0.255, 0), "#ffffff", COAT).ring(0.119, 0.026, 0, 1.655, -0.006, C.white, FIX, [Math.PI / 2, 0, 0]).ball(0.05, 0, 1.81, -0.006, C.white, FIX, [1, 1, 1], 10);
  const felt = new Kit().tube(0.215, 0.225, 0.018, 0, 1.675, 0, "#ffffff", COAT, 20).tube(0.105, 0.126, 0.13, 0, 1.745, 0, "#ffffff", COAT, 16).tube(0.127, 0.129, 0.03, 0, 1.7, 0, C.dark, FIX, 16);
  const muffs = new Kit().add(new THREE.TorusGeometry(0.122, 0.011, 6, 16, Math.PI).translate(0, 1.61, 0), C.dark, FIX);
  for (const s of [-1, 1]) muffs.ball(0.045, s * 0.12, 1.6, 0, "#ffffff", COAT, [0.6, 1, 1], 10);
  const scarf = new Kit().ring(0.082, 0.036, 0, 1.462, 0.004, "#ffffff", COAT, [Math.PI / 2, 0, 0]).box(0.075, 0.3, 0.03, 0.05, 1.31, 0.145, "#ffffff", COAT, 0.012, [-0.06, 0, 0.08]).box(0.078, 0.035, 0.034, 0.063, 1.18, 0.153, C.white, FIX, 0, [-0.06, 0, 0.08]);
  const thigh = new Kit().tube(0.082, 0.062, KNEE + 0.04, 0, -KNEE / 2, 0, "#ffffff", COAT, 9);
  const shin = new Kit().tube(0.062, 0.05, 0.36, 0, -0.17, 0, "#ffffff", COAT, 9).ball(0.062, 0, 0, 0, "#ffffff", COAT, [1, 1, 1], 8).tube(0.062, 0.062, 0.16, 0, -0.33, 0, "#3b2c25", FIX, 9).box(0.1, 0.085, 0.25, 0, -0.418, 0.05, "#3b2c25", FIX, 0.03);
  const arm = new Kit().ball(0.064, 0, -0.01, 0, "#ffffff", COAT, [1, 1, 1], 9).tube(0.062, 0.052, 0.29, 0, -0.15, 0, "#ffffff", COAT, 9).tube(0.052, 0.046, 0.25, 0, -0.4, 0.035, "#ffffff", COAT, 9, [-0.28, 0, 0]).ball(0.05, 0, -0.545, 0.078, "#4a2f35", FIX, [0.8, 1.15, 1], 8);
  const apron = new Kit().add(new THREE.CylinderGeometry(0.216, 0.262, 0.72, 12, 1, true, -1.15, 2.3).scale(1, 1, 0.72), "#ffffff", COAT, [0, 0.9, 0.012]).box(0.2, 0.26, 0.02, 0, 1.3, 0.143, "#ffffff", COAT, 0.008, [-0.05, 0, 0]).box(0.16, 0.11, 0.02, 0, 0.87, 0.187, "#ffffff", COAT, 0.006).ball(0.045, 0, 1.075, 0.16, C.white, FIX, [1.6, 0.7, 0.5], 8);
  const book = new Kit();
  for (const s of [-1, 1]) book.box(0.15, 0.2, 0.018, s * 0.072, 1.16, 0.4, "#ffffff", COAT, 0, [-0.75, s * 0.22, 0]).box(0.135, 0.185, 0.02, s * 0.07, 1.168, 0.394, "#f7f0df", FIX, 0, [-0.75, s * 0.22, 0]);
  return { jacket, long, head, short, bob, mane, beanie, bobble, felt, muffs, scarf, apron, book, thigh, shin, arm };
}
const HEAD = new Set<string>(["head", "short", "bob", "mane", "beanie", "bobble", "felt", "muffs"]);
const NECK = 1.47;
type Part = keyof ReturnType<typeof peopleParts>;

const COATS = ["#a3262f", "#1f6f78", "#2f4a7a", "#c98a1f", "#3b6b46", "#c25f2a", "#6a3b5e", "#d8cdbb", "#4b5563", "#8a2d4a", "#5a8fc0", "#374231"];
const SKIN = ["#f3cdb4", "#e6b491", "#c98f68", "#9b6644", "#6f4630", "#f7d9c6"];
const HAIR = ["#2a1d17", "#4a2f20", "#7a4a28", "#b98645", "#9a3f20", "#c9c9cc", "#17151a"];

/** Someone seen from far off: the same silhouette in one small shape. */
function faraway() {
  return new Kit()
    .tube(0.16, 0.25, 0.92, 0, 1.0, 0, "#ffffff", COAT, 7).box(0.26, 0.6, 0.2, 0, 0.3, 0, "#2c3242", FIX).ball(0.13, 0, 1.6, 0, "#e6b491", FIX, [1, 1.1, 1], 6).tube(0.09, 0.14, 0.16, 0, 1.73, 0, "#ffffff", COAT, 6)
    .box(0.09, 0.56, 0.1, -0.23, 1.08, 0, "#ffffff", COAT, 0, [0, 0, -0.12]).box(0.09, 0.56, 0.1, 0.23, 1.08, 0, "#ffffff", COAT, 0, [0, 0, 0.12]).build();
}

type Kind = "walk" | "skate" | "chat" | "shop" | "sell" | "snow" | "sit" | "sing" | "me";
export interface Person extends Body {
  /** What they wear: part and colour. Their place in each draw is given out anew every frame, to whoever is near. */
  look: { part: Part; c: THREE.Color }[];
  coat: THREE.Color;
  trousers: THREE.Color;
  step: number;
  kind: Kind;
  home?: { x: number; z: number; turn: number };
  /** height and breadth */
  tall: number;
  wide: number;
  seed: number;
  /** how fast it is moving right now, for the legs */
  pace: number;
  near: boolean;
  /** time it has not been moved for yet, while far away */
  owed: number;
  /** seconds of waving left, and how high the arm is */
  wave: number;
  arm: number;
  /** On skates right now, and how far it leans into the bend. */
  skating: boolean;
  lean: number;
  /** Sitting astride something, holding on. */
  astride: boolean;
  /** Not to be seen for the moment. */
  hidden: boolean;
  /** seconds of talking left, and where the head is turned */
  talk: number;
  gaze: number;
}
/** People for a place other than the village: how high the ground is, who is there, and where you begin. */
export interface Cast {
  ground: (x: number, z: number) => number;
  fill: (make: (o: Partial<Person>, wear?: { part: "apron" | "book"; c: string }) => Person, r: () => number) => void;
  me: { x: number; z: number; turn: number };
}

/** A snowball fight: two children, throwing in turn. */
interface Fight {
  pair: [Person, Person];
  offset: number;
  hits: number;
}
const TURN = 5.6; // seconds between one child's throws
const FLY = 0.8;

export class People {
  readonly group = new THREE.Group();
  readonly list: Person[] = [];
  readonly me: Person;
  /** The visitor is sitting on something. */
  seated = false;
  /** A foot of the walking visitor touches the ground. */
  onStep?: () => void;
  private mesh = {} as Record<Part, THREE.InstancedMesh>;
  private used = {} as Record<Part, number>;
  private far: THREE.InstancedMesh;
  private balls: THREE.InstancedMesh;
  private fights: Fight[] = [];
  private splash = new Dust(40, "#ffffff", { size: 0.16, grow: 1.6, life: 0.7, rise: -0.5, glow: 1, alpha: 0.8 });
  private reach: number;
  private frame = 0;

  private ground: (x: number, z: number) => number;

  constructor(low: boolean, solids: { x: number; z: number; r: number }[], private cast?: Cast) {
    const arrive = cast ? 0 : OPENING.dress + 4;
    this.ground = cast?.ground ?? groundAt;
    this.reach = low ? 30 : 58;
    const r = seeded(99);
    const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
    const parts = peopleParts();
    const make: Parameters<Cast["fill"]>[0] = (o, extra) => {
      const wear = (part: Part, c: string) => ({ part, c: new THREE.Color(c) });
      const any = pick(COATS);
      const coat = o.kind === "me" ? C.red : any; // you are easy to spot
      const lady = r() > 0.5;
      const other = () => {
        let c = pick(COATS);
        while (c === coat) c = pick(COATS);
        return c;
      };
      const trousers = pick(["#2c3242", "#3a332f", "#39465c", "#4d4038", "#23272f"]);
      const look = [wear(lady || r() > 0.7 ? "long" : "jacket", coat), wear("head", pick(SKIN)), wear("scarf", other()), wear(lady ? pick(["bob", "mane"]) : "short", pick(HAIR))];
      const hat = pick<Part | null>(["beanie", "bobble", "bobble", "felt", "muffs", null]);
      if (hat) look.push(wear(hat, other()));
      if (extra) look.push(wear(extra.part, extra.c));
      // you look the same in the village and in its market
      if (o.kind === "me") look.splice(0, look.length, wear("long", coat), wear("head", SKIN[0]), wear("scarf", COATS[COATS.length - 1]), wear("mane", HAIR[0]), wear("bobble", "#f4efe4"));
      const child = o.kind === "snow" || (o.kind === "walk" && r() < 0.14);
      const p: Person = {
        ...body({ size: 1, arrive: arrive + r() * 2.4 }), look, coat: new THREE.Color(coat), trousers: new THREE.Color(trousers), step: r() * 6, kind: "walk",
        tall: child ? 0.62 + r() * 0.12 : 0.92 + r() * 0.14, wide: child ? 1.12 : 0.92 + r() * 0.24, seed: r() * 10, pace: 0, near: false, owed: 0, wave: 0, arm: 0, skating: o.kind === "skate", lean: 0, astride: false, hidden: false, talk: 0, gaze: 0, ...o,
      };
      if (p.home) {
        p.p.set(p.home.x, this.ground(p.home.x, p.home.z), p.home.z);
        p.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, (p.turn = p.home.turn));
      }
      this.list.push(p);
      return p;
    };
    if (cast) cast.fill(make, r);
    else this.villagers(low, make, r, solids);
    // the one you become when you take a walk
    this.me = make({ kind: "me", home: cast?.me ?? { x: 3.9, z: 34.2, turn: Math.PI } });

    const white = new THREE.Color("#ffffff");
    const none = () => ({ m: new THREE.Matrix4().makeScale(0, 0, 0), t: [0, 0, 0] as [number, number, number], tint: white });
    const worn = (part: Part) => (part === "thigh" || part === "shin" || part === "arm" ? this.list.length * 2 : this.list.filter((p) => p.look.some((q) => q.part === part)).length);
    (Object.keys(parts) as Part[]).forEach((k) => {
      if (!worn(k)) return;
      const mesh = blocks(parts[k].build(), Array.from({ length: Math.max(1, worn(k)) }, none), false);
      this.mesh[k] = mesh;
      this.used[k] = 0;
      this.group.add(mesh);
    });
    this.far = blocks(faraway(), this.list.map((p) => ({ ...none(), t: [p.arrive, 0, 0], tint: p.coat })), false);
    this.balls = blocks(new Kit().ball(0.075, 0, 0, 0, C.snow, FIX, [1, 1, 1], 7).build(), this.fights.flatMap(() => [none(), none()]), false);
    this.group.add(this.far, this.balls, this.splash.points);
  }
  /** Everyone who lives in the village. */
  private villagers(low: boolean, make: Parameters<Cast["fill"]>[0], r: () => number, solids: { x: number; z: number; r: number }[]) {
    // two files on every pavement, each at one steady pace, so they pass and never collide
    const share = low ? 0.5 : 1;
    WALKS.forEach((loop, w) => {
      for (const dir of [1, -1] as const) {
        const n = Math.max(1, Math.round((loop.length / (w === 0 ? 24 : w > 6 || w === 5 ? 38 : 48)) * share));
        const speed = 1.15 + r() * 0.3;
        const from = r() * loop.length;
        for (let i = 0; i < n; i++) make({ loop, s: from + ((i + r() * 0.5) / n) * loop.length, dir, off: 0.4, speed });
      }
    });
    // skaters, on two rings of the ice
    for (const [k, n, speed] of [[0.82, 8, 3.1], [0.48, 4, 2.3]] as const) {
      const loop = ellipse(RINK.x, RINK.z, RINK.rx * k, RINK.rz * k);
      for (let i = 0; i < n * share; i++) make({ loop, s: ((i + r() * 0.3) / (n * share)) * loop.length, dir: 1, off: 0, speed, kind: "skate" });
    }
    // little groups chatting on the square
    for (const [x, z] of [[-3.4, 11.4], [3.2, 20.2], [-12, -9.5], [11.5, -11], [12, 20.5], [-13, 18.5], [-3, 24.2], [3, -24]]) {
      const n = 2 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r();
        make({ kind: "chat", home: { x: x + Math.sin(a) * 0.62, z: z + Math.cos(a) * 0.62, turn: a + Math.PI } });
      }
    }
    // the market: someone behind every counter, someone choosing in front of it
    LOTS.forEach((l, i) => {
      if (l.kind !== "stall") return;
      const [fx, fz] = FACING[l.turn];
      const out = Math.atan2(fx, fz);
      make({ kind: "sell", home: { x: l.x - fx * 0.4, z: l.z - fz * 0.4, turn: out } });
      if (low && i % 2) return;
      make({ kind: "shop", home: { x: l.x + fx * (l.hx + 0.62), z: l.z + (r() - 0.5) * 1.4, turn: out + Math.PI + (r() - 0.5) * 0.4 } });
    });
    // snowball fights, on lawns with room for them
    const room = (x: number, z: number) => !!inBlock(x, z, 3.4) && !inBlock(x, z, 0)!.paved && clear(x, z, 1.1) && solids.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + 0.7);
    for (let tries = 0; this.fights.length < (low ? 2 : 4) && tries < 4000; tries++) {
      const [x, z, a] = [(r() - 0.5) * 130, (r() - 0.5) * 104, r() * Math.PI];
      const [dx, dz] = [Math.sin(a) * 3, Math.cos(a) * 3];
      // clear all the way along the throw, and not beside another fight
      if (![-1, -0.5, 0, 0.5, 1].every((k) => room(x + dx * k, z + dz * k)) || this.fights.some((f) => Math.hypot(f.pair[0].p.x - x, f.pair[0].p.z - z) < 30)) continue;
      const one = make({ kind: "snow", home: { x: x - dx, z: z - dz, turn: a } });
      const two = make({ kind: "snow", home: { x: x + dx, z: z + dz, turn: a + Math.PI } });
      this.fights.push({ pair: [one, two], offset: r() * TURN, hits: 0 });
    }
  }
  get dust() {
    return this.splash.points;
  }
  /** Everyone back where they started. */
  reset() {
    this.splash.clear();
    this.frame = 0;
    for (const p of this.list) {
      p.s = p.from;
      p.mode = "path";
      p.wave = p.arm = p.owed = 0;
      p.step = p.seed;
      p.near = false;
      if (p.home) p.p.set(p.home.x, this.ground(p.home.x, p.home.z), p.home.z), (p.turn = p.home.turn), p.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, p.turn);
    }
  }
  /** Everybody near a spot waves for a moment. */
  hello(x: number, z: number, r: number) {
    for (const p of this.list) if (p !== this.me && p.mode === "path" && Math.hypot(p.p.x - x, p.p.z - z) < r) p.wave = 2.6 + (p.seed % 1);
  }

  /** `eye` is where the camera is: whoever is far from it is drawn as one small shape and moved every third frame. */
  tick(dt: number, t: number, clock: number, shade: Shadows, walking: boolean, eye: THREE.Vector3) {
    this.frame++;
    for (const k in this.used) this.used[k as Part] = 0;
    this.list.forEach((p, i) => {
      const mine = p === this.me && walking;
      const d = p.p.distanceTo(eye);
      const near = mine || p.mode !== "path" || d < this.reach * (p.near ? 1.12 : 1);
      p.owed += dt;
      if (near || p.near || (this.frame + i) % 3 === 0) {
        const was = V.copy(p.p).clone();
        const spent = p.owed;
        p.owed = 0;
        if (!mine && p.kind !== "sit") advance(p, spent, 0.18, 2.6, p.home, this.ground);
        if (near) {
          const moved = Math.hypot(p.p.x - was.x, p.p.z - was.z);
          const ground = p.mode === "path" || p.mode === "back" || mine;
          p.pace += (((ground && spent > 0 && moved < 1 ? moved / spent : 0) || 0) - p.pace) * Math.min(1, spent * 8);
          const before = Math.floor(p.step / Math.PI);
          p.step += ground ? moved / (p.skating ? 4.4 : (0.42 + Math.min(p.pace, 4) * 0.14) * p.tall) * (p.skating ? Math.PI * 2 : 1) : spent * 13;
          if (mine && !p.skating && p.pace > 0.4 && Math.floor(p.step / Math.PI) !== before) this.onStep?.();
          this.gestures(p, spent, t, walking);
        }
        if (!near && !p.hidden) this.far.setMatrixAt(i, R.compose(p.kind === "sit" ? V.copy(p.p).setY(p.p.y - HIP * p.tall) : p.p, p.q, S.set(p.tall * p.wide, p.tall, p.tall * p.wide)));
        else if (!p.near || p.hidden) this.far.setMatrixAt(i, M.makeScale(0, 0, 0));
        p.near = near;
      }
      if (clock < p.arrive || p.hidden) return;
      if (near) this.pose(p, t);
      if (p.kind === "sit") return;
      shade.put(p.p.x, p.p.z, 0.42 * p.tall, 0.42 * p.tall, 0, Math.max(0, p.p.y - this.ground(p.p.x, p.p.z)));
    });
    this.throwing(t, clock);
    for (const [k, m] of Object.entries(this.mesh)) {
      m.count = this.used[k as Part];
      if (!m.count) continue;
      m.instanceMatrix.needsUpdate = true;
      m.geometry.attributes.aTint.needsUpdate = m.geometry.attributes.aTime.needsUpdate = true;
    }
    this.far.instanceMatrix.needsUpdate = true;
  }

  /** Decides who waves: now and then to each other, and to you when you come close. */
  private gestures(p: Person, dt: number, t: number, walking: boolean) {
    if (this.cast && p !== this.me) {
      // they look round at you as you come by
      const me = this.me.p;
      const to = angle(p.turn, Math.atan2(me.x - p.p.x, me.z - p.p.z));
      const see = p.kind !== "sing" && Math.hypot(me.x - p.p.x, me.z - p.p.z) < 5 && Math.abs(to) < 1.7;
      p.gaze += ((see ? THREE.MathUtils.clamp(to, -0.95, 0.95) : 0) - p.gaze) * (1 - Math.exp(-dt * 4));
      p.talk = Math.max(0, p.talk - dt);
    }
    if (p !== this.me && p.wave <= -6 && (p.kind === "walk" || p.kind === "chat" || p.kind === "sell")) {
      const me = this.me.p;
      const close = walking && Math.hypot(me.x - p.p.x, me.z - p.p.z) < 5 && Math.abs(angle(p.turn, Math.atan2(me.x - p.p.x, me.z - p.p.z))) < 1.1;
      if (close || Math.sin(t * 0.19 + p.seed * 9) > 0.997) p.wave = 2.4;
    }
    p.wave = Math.max(-6, p.wave - dt); // below zero: resting before the next one
    p.arm += ((p.wave > 0 ? 1 : 0) - p.arm) * (1 - Math.exp(-dt * 7));
  }

  private put(part: Part, m: THREE.Matrix4, c: THREE.Color, arrive: number) {
    const i = this.used[part]++;
    const mesh = this.mesh[part];
    mesh.setMatrixAt(i, m);
    (mesh.geometry.attributes.aTint as THREE.BufferAttribute).setXYZ(i, c.r, c.g, c.b);
    (mesh.geometry.attributes.aTime as THREE.BufferAttribute).setX(i, arrive);
  }

  private pose(p: Person, t: number) {
    const ground = p.mode === "path" || p.mode === "back" || (p === this.me && p.mode !== "held");
    const go = Math.min(1, p.pace / 1.1);
    const run = THREE.MathUtils.clamp((p.pace - 1.9) / 1.6, 0, 1);
    const sin = Math.sin(p.step);
    const root = R.compose(V.copy(p.p), p.q, ONE);
    if (p.mode === "flying" || p.mode === "lying" || p.mode === "held") root.multiply(L.makeTranslation(0, -0.95, 0));
    root.scale(S.set(p.tall * p.wide, p.tall, p.tall * p.wide));
    const sit = p.kind === "sit" || (p === this.me && this.seated);
    const skate = p.skating && ground && !sit;
    if (sit) root.multiply(L.makeTranslation(0, -HIP + 0.02, 0));
    const [crouch, cast] = p.kind === "snow" && ground && p.mode === "path" ? this.making(p, t) : [0, 0];
    if (crouch) root.multiply(L.makeTranslation(0, -0.36 * crouch, 0));
    if (skate) root.multiply(L.makeRotationX(0.17)).multiply(L.makeRotationZ(sin * 0.07 * (p === this.me ? go : 1) + p.lean));
    else if (ground) root.multiply(L.makeTranslation(0, go * Math.abs(Math.cos(p.step)) * (0.025 + run * 0.05), 0)).multiply(L.makeRotationX(run * 0.16 + crouch * 0.3));
    // standing about, people shift their weight from one foot to the other
    if (ground && go < 0.1 && !crouch && !sit) root.multiply(L.makeRotationZ(Math.sin(t * (p.kind === "sing" ? 1.5 : 0.7) + p.seed * (p.kind === "sing" ? 0.2 : 5)) * (p.kind === "sing" ? 0.05 : 0.025)));
    if (!ground && p.mode !== "rising") sway.set(Math.sin(t * 11 + p.seed) * 0.9, Math.cos(t * 9 + p.seed) * 0.9);
    const breathe = Math.sin(t * 1.6 + p.seed) * 0.03;
    // heads nod while people talk, bob while they sing, and turn to whoever comes by
    const chatty = p.talk > 0 || ((p.kind === "chat" || p.kind === "sell") && Math.sin(t * 0.4 + p.seed) > 0);
    const nod = !this.cast ? 0 : p.kind === "sing" ? Math.sin(t * 3 + p.seed) * 0.05 : chatty ? Math.sin(t * 5.2 + p.seed * 7) * 0.06 : 0;
    const turned = nod || Math.abs(p.gaze) > 0.01;
    if (turned) neck.multiplyMatrices(root, L.makeRotationFromEuler(E.set(nod, p.gaze, 0)).setPosition(0, NECK, 0)).multiply(L.makeTranslation(0, -NECK, 0));
    for (const { part, c } of p.look) this.put(part, turned && HEAD.has(part) ? neck : root, c, p.arrive);
    const loose = !ground && p.mode !== "rising";
    for (const side of [-1, 1]) {
      let thigh = sin * side * (0.42 + run * 0.32) * go + crouch * (side > 0 ? 1.25 : 0.5);
      let knee = Math.max(0, Math.cos(p.step) * side) * (0.72 + run * 0.7) * go + 0.04 + crouch * 1.5;
      let out = 0;
      if (skate) {
        const push = Math.max(0, sin * side);
        thigh = -0.24 + push * 0.62;
        knee = 0.42 - push * 0.3;
        out = push * 0.34 * side;
      }
      if (sit) [thigh, knee, out] = p.astride ? [0.95, 1.25, 0.5 * side] : [1.48, 1.42, 0.07 * side];
      if (loose) {
        thigh = sway.x * side;
        knee = 0.5 + 0.4 * sway.y * side;
        out = 0.25 * side;
      }
      M.multiplyMatrices(root, L.makeRotationFromEuler(E.set(-thigh, 0, out)).setPosition(side * 0.085, HIP, 0));
      this.put("thigh", M, p.trousers, p.arrive);
      M.multiply(L.makeRotationX(knee).setPosition(0, -KNEE, 0));
      this.put("shin", M, p.trousers, p.arrive);
      let swing = -sin * side * (0.4 + run * 0.45) * go;
      let wide = 0.12 + breathe;
      if (skate) [swing, wide] = [sin * side * 0.5, 0.42];
      const busy = Math.max(0, Math.sin(t * 0.5 + p.seed * 3 + side)); // hands come up for a while, then rest
      if (p.kind === "chat" && ground) swing = side > 0 ? -0.55 - 0.35 * Math.max(0, Math.sin(t * 2.1 + p.seed * 3)) * (Math.sin(t * 0.4 + p.seed) > 0 ? 1 : 0) : 0.05;
      if ((p.kind === "shop" || p.kind === "sell") && ground) swing = -0.35 - 0.85 * THREE.MathUtils.smoothstep(busy, 0.3, 0.8) + Math.sin(t * 3 + p.seed) * 0.05 * busy;
      if (p.kind === "snow" && ground) [swing, wide] = [-0.3 - crouch * 0.7 - (side > 0 ? cast : 0), 0.16];
      if (p.kind === "sing") [swing, wide] = [-0.82, -0.12];
      if (sit) [swing, wide] = p.astride ? [-1.2, -0.06] : [-0.55 - (side > 0 ? 0.6 * THREE.MathUtils.smoothstep(busy, 0.8, 1) : 0), 0.02];
      if (p.talk > 0 && side < 0 && !sit) [swing, wide] = [-0.9 - Math.sin(t * 6 + p.seed) * 0.25, 0.2];
      if (side > 0 && p.arm > 0.01 && !loose) {
        swing += (-2.75 - swing) * p.arm;
        wide += (0.25 + Math.sin(t * 9 + p.seed) * 0.28 - wide) * p.arm;
      }
      if (loose) [swing, wide] = [sway.y * 1.6, 1.5 + sway.x * 0.6];
      this.put("arm", M.multiplyMatrices(root, L.makeRotationFromEuler(E.set(swing - run * 0.3, 0, side * wide)).setPosition(side * 0.192, SHOULDER, 0)), p.coat, p.arrive);
    }
  }

  /** Where a child is in making and throwing a snowball: how low it crouches, how far back its arm is. */
  private making(p: Person, t: number): [number, number] {
    const f = this.fights.find((q) => q.pair.includes(p))!;
    const u = this.phase(f, f.pair.indexOf(p), t);
    const ss = THREE.MathUtils.smoothstep;
    return [ss(u, 0.3, 0.7) * (1 - ss(u, 1.5, 1.9)), 2.6 * ss(u, 1.9, 2.3) * (1 - ss(u, 2.35, 2.55))];
  }
  /** Seconds into this child's turn. */
  private phase(f: Fight, who: number, t: number) {
    return (((t + f.offset + (who * TURN) / 2) % TURN) + TURN) % TURN;
  }
  private throwing(t: number, clock: number) {
    this.fights.forEach((f, n) => f.pair.forEach((a, who) => {
      const b = f.pair[1 - who];
      const u = (this.phase(f, who, t) - 2.35) / FLY;
      const on = clock > a.arrive + 1 && a.near && a.mode === "path" && b.mode === "path" && u > 0 && u < 1;
      if (on) {
        V.lerpVectors(a.p, b.p, 0.08 + u * 0.87);
        this.balls.setMatrixAt(n * 2 + who, L.makeTranslation(V.x, V.y + 1.15 - 0.35 * u + Math.sin(u * Math.PI) * 0.9, V.z));
        f.hits |= 1 << who;
      } else {
        // it has just landed: a burst of snow on the other one's coat
        if (f.hits & (1 << who) && u >= 1) for (let i = 0; i < 6; i++) this.splash.emit(b.p.x + (a.p.x - b.p.x) * 0.05, b.p.y + 0.8, b.p.z + (a.p.z - b.p.z) * 0.05);
        f.hits &= ~(1 << who);
        this.balls.setMatrixAt(n * 2 + who, L.makeScale(0, 0, 0));
      }
    }));
    this.balls.instanceMatrix.needsUpdate = true;
  }
}
const sway = new THREE.Vector2();
const neck = new THREE.Matrix4();
