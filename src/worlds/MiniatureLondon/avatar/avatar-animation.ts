/**
 * How somebody walks. No three.js, no DOM: `node films/avatar-check.mjs` measures it.
 *
 * A foot is either planted, and then it does not move by a hair, or it swings to the place where the body will need it next.
 * The gait cycle is driven by the ground that was really covered, so a slow step is short and a blocked walker stands still.
 */

const { PI, sin, cos, hypot, min, max, exp, sqrt, abs } = Math;
const TAU = PI * 2;
export const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));
export const smooth = (v: number, a = 0, b = 1) => ((t) => t * t * (3 - 2 * t))(clamp((v - a) / (b - a)));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const turnTo = (from: number, to: number) => Math.atan2(sin(to - from), cos(to - from));
const toward = (dt: number, rate: number) => 1 - exp(-dt * rate);

/** Measures of a body, in metres. `ankle` is its height over the sole; `heel` and `ball` are how far behind and before it the boot rolls. */
export interface Build { hip: number; thigh: number; shin: number; ankle: number; heel: number; ball: number; wide: number }
export type Gear = "idle" | "start" | "walk" | "turn" | "stop";

export interface Foot {
  /** +1 left, -1 right. */
  side: 1 | -1;
  /** Where the sole stands (below the ankle when flat), and which way it points. */
  x: number; y: number; z: number; yaw: number;
  /** How far the boot is rolled: above zero the toes are up and it turns on its heel, below zero the heel is up and it turns on its ball. */
  roll: number;
  /** How high the whole foot is carried. */
  lift: number;
  down: boolean;
  /** While it swings: from where, how far along (0 to 1), and at what phase it left the ground. */
  from: { x: number; y: number; z: number; yaw: number; roll: number };
  to: { x: number; y: number; z: number; yaw: number };
  u: number;
  left: number;
  /** Seconds for a step that is not part of the cycle: shuffling round on the spot, or coming to a stand. 0 while walking. */
  dur: number;
}

/** Everything the skeleton needs besides the feet. Angles in radians. */
export interface Carriage {
  y: number; side: number; yaw: number; list: number; lean: number; chest: number; sway: number;
  arm: [number, number]; elbow: [number, number]; breath: number; head: number; nod: number; blink: number;
}

/** Of a whole cycle, the part a foot is on the ground: a lot when strolling, little when running. */
const duty = (v: number) => (v < 2.1 ? mix(0.66, 0.575, smooth(v, 0.3, 1.8)) : mix(0.575, 0.34, smooth(v, 2.1, 3.3)));
/** One step, in metres. Faster is both longer and quicker, as it is for people. */
export const stepLength = (v: number, leg: number) => (0.33 + 0.25 * v) * (leg / 0.83);
const REACH = 0.996; // a leg is never quite straight
const SINK = 0.6; // metres a second the hips may go down before a leg runs out

export class Gait {
  readonly feet: [Foot, Foot];
  readonly pose: Carriage = { y: 0, side: 0, yaw: 0, list: 0, lean: 0, chest: 0, sway: 0, arm: [0, 0], elbow: [0.2, 0.2], breath: 0, head: 0, nod: 0, blink: 0 };
  gear: Gear = "idle";
  /** 0 to 1, a whole cycle: the left heel strikes at 0, the right one at a half. */
  phase = 0;
  speed = 0;
  /** The ground under them, softened, for the body to ride on. */
  y = 0;
  /** A heel has just come down. */
  onStep?: () => void;
  private x = 0;
  private z = 0;
  private yaw = 0;
  private vx = 0;
  private vz = 0;
  private spin = 0;
  private time = 0;
  private still = 0;
  private go = 0;
  private hipY = 0;
  private push = 0;
  private leg: number;
  private rate = 1;
  private duty = 0.6;
  /** Walking, as opposed to standing or finishing a step. */
  private moving = false;

  private b: Build;
  private ground: (x: number, z: number) => number;
  private calm: boolean;

  constructor(b: Build, ground: (x: number, z: number) => number, calm = false) {
    [this.b, this.ground, this.calm] = [b, ground, calm];
    this.leg = b.thigh + b.shin;
    const foot = (side: 1 | -1): Foot => ({ side, x: 0, y: 0, z: 0, yaw: 0, roll: 0, lift: 0, down: true, from: { x: 0, y: 0, z: 0, yaw: 0, roll: 0 }, to: { x: 0, y: 0, z: 0, yaw: 0 }, u: 1, left: 0, dur: 0 });
    this.feet = [foot(1), foot(-1)];
  }

  /** Stands them somewhere, both feet under them. */
  place(x: number, z: number, yaw: number) {
    [this.x, this.z, this.yaw, this.vx, this.vz, this.spin, this.speed, this.go, this.phase] = [x, z, yaw, 0, 0, 0, 0, 0, 0];
    for (const f of this.feet) {
      Object.assign(f, this.rest(f, 0), { roll: 0, lift: 0, down: true, u: 1, dur: 0 });
    }
    [this.gear, this.moving] = ["idle", false];
    this.y = (this.feet[0].y + this.feet[1].y) / 2;
    this.hipY = this.y + this.b.hip;
    this.carry(0);
  }

  /** Where a foot belongs when standing, `ahead` seconds from now. */
  private rest(f: Foot, ahead: number) {
    const yaw = this.yaw + this.spin * ahead;
    const [x, z] = [this.x + this.vx * ahead, this.z + this.vz * ahead];
    // one foot a hand's breadth before the other: nobody stands to attention
    const fore = f.side > 0 ? 0.045 : -0.045;
    return this.sound({ x: x + cos(yaw) * f.side * this.b.wide * 0.96 + sin(yaw) * fore, z: z - sin(yaw) * f.side * this.b.wide * 0.96 + cos(yaw) * fore, yaw: yaw + f.side * 0.16 });
  }
  /** Finds a whole tread near a place, so that no boot hangs half over an edge. */
  private sound(p: { x: number; z: number; yaw: number }) {
    const [s, c] = [sin(p.yaw), cos(p.yaw)];
    const at = (d: number) => this.ground(p.x + s * d, p.z + c * d);
    for (const d of [0, 0.05, -0.05, 0.1, -0.1, 0.15, -0.15, 0.2, -0.2]) {
      const y = at(d);
      if (abs(at(d - this.b.heel) - y) < 0.03 && abs(at(d + this.b.ball) - y) < 0.03) return { x: p.x + s * d, y, z: p.z + c * d, yaw: p.yaw };
    }
    return { ...p, y: max(at(-this.b.heel), at(0), at(this.b.ball)) };
  }

  private raise(f: Foot, dur: number) {
    f.from = { x: f.x, y: f.y, z: f.z, yaw: f.yaw, roll: f.roll };
    f.to = { x: f.x, y: f.y, z: f.z, yaw: f.yaw };
    [f.down, f.u, f.dur] = [false, 0, dur];
  }
  private land(f: Foot) {
    Object.assign(f, f.to);
    [f.down, f.u, f.lift, f.dur] = [true, 1, 0, 0];
    this.onStep?.();
  }
  /** Carries a foot to `to` while its journey is `f.u` done. */
  private swing(f: Foot, dt: number, to: { x: number; y: number; z: number; yaw: number }, high: number) {
    // where it is going is still being corrected in the air; near the ground it has made up its mind
    if (f.u < 0.8) f.to = to;
    const e = smooth(f.u) * 0.55 + smooth(f.u ** 0.9, 0.04, 0.96) * 0.45;
    f.x = mix(f.from.x, f.to.x, e);
    f.z = mix(f.from.z, f.to.z, e);
    f.yaw = f.from.yaw + turnTo(f.from.yaw, f.to.yaw) * smooth(f.u, 0.05, 0.95);
    f.y = mix(f.from.y, f.to.y, smooth(f.u));
    f.lift = sin(PI * clamp(f.u) ** 0.9) ** 1.2 * high;
    if (abs(f.to.y - f.from.y) > 0.03) f.lift = max(f.lift, this.clear(f) - f.y);
  }
  /** Over a stair or a kerb: how high the sole must be here, rising before an edge and coming down after it. */
  private clear(f: Foot) {
    const [s, c] = [sin(f.yaw), cos(f.yaw)];
    let top = -Infinity;
    for (let i = -6; i <= 6; i++) {
      const u = f.u + i * 0.045;
      if (u < 0 || u > 1) continue;
      const e = smooth(u) * 0.55 + smooth(u ** 0.9, 0.04, 0.96) * 0.45;
      const [x, z] = [mix(f.from.x, f.to.x, e), mix(f.from.z, f.to.z, e)];
      const inside = min(1, u * 12, (1 - u) * 12) * 0.018;
      for (const d of [-this.b.heel - inside, 0, this.b.ball + inside]) top = max(top, this.ground(x + s * d, z + c * d) + inside - (abs(i) / 6) ** 1.6 * 0.2);
    }
    return top;
  }

  /** One frame. x, z and yaw are where the body really is now; `walk` is whether they mean to go on. */
  step(dt: number, x: number, z: number, yaw: number, walk: boolean) {
    if (dt <= 0) return;
    this.time += dt;
    const [dx, dz] = [x - this.x, z - this.z];
    // put somewhere else: nobody runs there
    if (hypot(dx, dz) > 1.2) return this.place(x, z, yaw);
    const k = toward(dt, 16);
    const was = this.speed;
    this.vx += (dx / dt - this.vx) * k;
    this.vz += (dz / dt - this.vz) * k;
    this.spin += (turnTo(this.yaw, yaw) / dt - this.spin) * k;
    [this.x, this.z, this.yaw] = [x, z, yaw];
    const v = (this.speed = hypot(this.vx, this.vz));
    this.push += ((v - was) / dt - this.push) * toward(dt, 7);
    this.go += (smooth(v, 0.15, 1.1) - this.go) * toward(dt, 9);

    const [a, b] = this.feet;
    const going = v > (walk ? 0.22 : 0.5);
    if (going && !this.moving) this.begin();
    this.moving = going;
    if (going) this.stride(dt, v);
    else this.shuffle(dt);

    const spin = abs(this.spin);
    if (going) this.gear = this.still < 0.3 ? "start" : spin > 1.4 ? "turn" : "walk";
    else this.gear = a.down && b.down ? (spin > 0.4 ? "turn" : "idle") : spin > 0.4 && v < 0.2 ? "turn" : "stop";
    this.still = going ? this.still + dt : 0;

    // the body rides on both feet: up a stair with the first, all the way with the second
    const under = (a.down ? a.y : mix(a.from.y, a.to.y, smooth(a.u))) * 0.5 + (b.down ? b.y : mix(b.from.y, b.to.y, smooth(b.u))) * 0.5;
    this.y += (under - this.y) * toward(dt, 11);
    this.carry(dt);
  }

  /** From standing: the foot that is behind goes first, and the cycle starts just as it leaves the ground. */
  private begin() {
    const [a, b] = this.feet;
    const d = duty(this.speed);
    const airborne = [a, b].find((f) => !f.down);
    const behind = (f: Foot) => (f.x - this.x) * this.vx + (f.z - this.z) * this.vz;
    const first = airborne ?? (abs(this.spin) > 1.5 ? (this.spin > 0 ? a : b) : behind(a) < behind(b) ? a : b);
    const at = airborne ? d + airborne.u * (1 - d) : d - 0.04;
    if (airborne) [airborne.dur, airborne.left] = [0, d];
    this.phase = first === a ? at : (at + 0.5) % 1;
    this.still = 0;
  }

  private stride(dt: number, v: number) {
    const d = duty(v);
    const cycle = 2 * stepLength(v, this.leg);
    // turning sharply takes steps of its own
    const rate = min(3.2, max(v / cycle, abs(this.spin) / 4.2, 0.55));
    [this.rate, this.duty] = [rate, d];
    this.phase = (this.phase + dt * rate) % 1;
    const [fx, fz] = v > 0.3 ? [this.vx / v, this.vz / v] : [sin(this.yaw), cos(this.yaw)];
    const run = smooth(v, 2.1, 3.3);
    this.feet.forEach((f) => {
      const p = this.at(f);
      if (f.down) {
        // a leg that is left too far behind, or to the side in a sharp turn, comes along early
        const early = p > d * 0.45 && p < 0.98 && this.limit(f, 0, f.roll) < this.y + this.b.hip - 0.13;
        if ((p >= d && p < 0.98) || early) this.raise(f, 0), (f.left = p);
      } else if (f.dur) {
        // it was on a step of its own when the walk began
        f.dur = 0;
        f.left = d;
      }
      if (!f.down) {
        const landed = p < 0.35;
        f.u = landed ? 1 : clamp((p - f.left) / (1 - f.left));
        const t = landed ? 0 : (1 - p) / rate;
        // feet come nearly under the middle of the body, and nearer still the faster it goes
        const w = f.side * this.b.wide * mix(0.78, 0.5, run);
        const lead = v * (d / rate) * mix(0.42, 0.4, run);
        const face = this.yaw + this.spin * min(t, 0.25) * 0.8;
        const to = this.sound({ x: this.x + this.vx * t + fx * lead + cos(face) * w, z: this.z + this.vz * t + fz * lead - sin(face) * w, yaw: face + f.side * 0.09 });
        this.swing(f, dt, to, mix(0.022 + 0.012 * v, 0.13, run));
        if (landed) this.land(f);
      }
      f.roll += (this.rolls(f, p, d, v) - f.roll) * toward(dt, 45);
    });
  }
  private at(f: Foot) {
    return (this.phase + (f.side > 0 ? 0 : 0.5)) % 1;
  }
  /** How high the hips can be over a planted foot, `ahead` seconds from now. */
  private limit(f: { x: number; y: number; z: number; yaw: number; side: 1 | -1 }, ahead: number, roll: number) {
    const [fore, up] = this.ankle(roll);
    const [hx, hz] = this.hipAt(f.side);
    const top = this.leg * REACH;
    const flat = min(hypot(f.x + sin(f.yaw) * fore - hx - this.vx * ahead, f.z + cos(f.yaw) * fore - hz - this.vz * ahead), top * 0.98);
    return f.y + up + sqrt(top * top - flat * flat);
  }
  /** Heel first, then flat, then up over the ball; through the air the toes come up again for the next heel. */
  private rolls(f: Foot, p: number, d: number, v: number) {
    const strike = 0.36 * smooth(v, 0.2, 1.5) * (1 - 0.75 * smooth(v, 2.2, 3.3));
    const off = -1.08 * smooth(v, 0, 1.3);
    // on stairs, feet are set down flat
    const flat = 1 - smooth(abs(f.to.y - f.from.y), 0.04, 0.12) * 0.8;
    if (f.down) {
      const s = p / d;
      return strike * flat * (1 - smooth(s, 0, 0.2)) + off * smooth(s, 0.52, 1.02) ** 1.25;
    }
    return mix(off * (1 + 0.1 * sin(PI * clamp(f.u * 4))), strike * flat, smooth(f.u ** 0.85, 0.05, 0.92));
  }

  /** Not going anywhere: finish the step, bring the feet under the body, follow it round when it turns. */
  private shuffle(dt: number) {
    const [a, b] = this.feet;
    for (const f of [a, b]) {
      if (f.down) {
        f.roll += (0 - f.roll) * toward(dt, 14);
        continue;
      }
      if (!f.dur) [f.from, f.dur, f.u] = [{ x: f.x, y: f.y, z: f.z, yaw: f.yaw, roll: f.roll }, max(0.2, (1 - f.u) * 0.42), 0];
      f.u = min(1, f.u + dt / f.dur);
      this.swing(f, dt, this.rest(f, (1 - f.u) * f.dur * 0.7), 0.03);
      f.roll += (mix(min(f.from.roll, -0.25 * (1 - f.u)), 0, smooth(f.u, 0, 0.9)) - f.roll) * toward(dt, 40);
      if (f.u >= 1) this.land(f);
    }
    if (!a.down || !b.down) return;
    const off = (f: Foot) => {
      const r = this.rest(f, 0);
      return hypot(f.x - r.x, f.z - r.z) / 0.085 + abs(turnTo(f.yaw, r.yaw)) / 0.5;
    };
    const [p, q] = [off(a), off(b)];
    if (max(p, q) > 1) this.raise(p > q ? a : b, 0.34 - 0.1 * smooth(abs(this.spin), 1, 5));
  }

  /** Where the ankle is, for a foot turned on its heel or its ball: forward, and up from the sole. */
  ankle(r: number): [number, number] {
    const { ankle: h, heel, ball } = this.b;
    const pivot = r >= 0 ? -heel : ball;
    // toes up (r > 0) turns the ankle backwards over the heel
    return [pivot + -pivot * cos(r) - h * sin(r), h * cos(r) - pivot * sin(r)];
  }

  /** The body above the feet. */
  private carry(dt: number) {
    const c = this.pose;
    const v = this.speed;
    const [go, t] = [this.go, this.time];
    const run = smooth(v, 2.1, 3.3);
    const w = this.phase * TAU;
    const rest = 1 - go;
    const life = this.calm ? 0.35 : 1;
    const drift = sin(t * 0.43) * 0.6 + sin(t * 0.27 + 1.3) * 0.4;

    c.side = go * (1 - run * 0.6) * 0.026 * sin(w - 0.32) + rest * 0.014 * drift * life;
    c.yaw = -go * (0.1 + 0.03 * run) * cos(w) + rest * 0.03 * sin(t * 0.21) * life;
    c.list = go * 0.055 * sin(w - 0.32) + rest * 0.02 * drift * life;
    c.lean = 0.012 + go * 0.028 * v + run * 0.07 + clamp(this.push * 0.018, -0.07, 0.09);
    c.chest = go * (0.2 + 0.12 * run) * cos(w);
    c.sway = -c.list * 0.8 + clamp(-this.spin * v * 0.012, -0.08, 0.08);
    c.breath = sin(t * (1.7 + go * 1.4)) * (0.6 + 0.4 * go);

    const reach = go * mix(0.1 + 0.2 * v, 0.62, run);
    this.feet.forEach((f, i) => {
      // each arm goes with the other leg, a moment late
      const a = -f.side * reach * cos(w - 0.18);
      c.arm[i] = a * (a > 0 ? 1 : 0.85) + go * 0.05 + rest * (0.02 + 0.015 * sin(t * 0.8 + i * 2) * life);
      c.elbow[i] = mix(0.26 + go * (0.12 + 0.3 * max(0, a)), 1.45 + 0.25 * a, run) + rest * 0.03 * c.breath * life;
    });

    // a look round now and then while standing; eyes on the way while walking
    const beat = (t % 9.5) / 9.5;
    const look = smooth(beat, 0.3, 0.38) * (1 - smooth(beat, 0.56, 0.64)) - 0.8 * smooth(beat, 0.7, 0.77) * (1 - smooth(beat, 0.88, 0.95));
    c.head += (rest * look * 0.55 * life + clamp(this.spin * 0.13, -0.5, 0.5) - c.head) * toward(dt || 1, 5);
    c.nod = go * 0.016 * sin(w * 2 + 0.6) + rest * 0.02 * sin(t * 0.61) * life;
    const lid = t % 3.7;
    c.blink = max(0, 1 - abs(lid - 0.1) / 0.085, 1 - abs(((t + 1.1) % 11.3) - 0.1) / 0.085);

    /* the height of the hips: highest over the standing leg, lowest with both feet down; the other way round in a run */
    const walkBob = -(0.012 + 0.011 * min(v, 2)) * (0.5 + 0.5 * cos(2 * w - 0.5));
    const runBob = -0.05 - 0.035 * cos(2 * (w - duty(3.3) * PI));
    let y = this.y + this.b.hip - 0.004 + go * mix(walkBob, runBob, run) + rest * 0.003 * c.breath * life;
    // no higher than the legs reach, now and in the next moment, so that they go down in time and gently
    let hard = Infinity;
    for (const f of this.feet) {
      const p = this.at(f);
      if (f.down) {
        hard = min(hard, this.limit(f, 0, f.roll));
        const stays = this.moving ? (this.duty - p) / this.rate : 1;
        for (const t of [0.04, 0.08, 0.13, 0.2]) if (t < stays) y = min(y, this.limit(f, t, this.moving ? this.rolls(f, p + t * this.rate, this.duty, v) : 0) + t * SINK);
      } else {
        const t = f.dur ? (1 - f.u) * f.dur : (1 - p) / this.rate;
        if (t < 0.36) y = min(y, this.limit({ ...f.to, side: f.side }, t, this.moving ? 0.2 : 0) + t * SINK);
      }
    }
    y = min(y, hard);
    if (dt) this.hipY += clamp((y - this.hipY) * (y < this.hipY ? 0.8 : toward(dt, 26)), -1.2 * dt, 0.75 * dt);
    else this.hipY = y;
    // what a planted foot needs comes before what looks smooth
    this.hipY = min(this.hipY, hard);
    c.y = this.hipY;
  }
  /** A hip joint, seen from above. */
  hipAt(side: 1 | -1): [number, number] {
    const [yaw, c] = [this.yaw + this.pose.yaw, this.pose];
    return [this.x + cos(this.yaw) * c.side + cos(yaw) * side * this.b.wide * 0.94, this.z - sin(this.yaw) * c.side - sin(yaw) * side * this.b.wide * 0.94];
  }
  get turn() {
    return this.yaw;
  }
  get velocity(): [number, number] {
    return [this.vx, this.vz];
  }
  get acceleration() {
    return this.push;
  }
  /** How much of a walk this is, 0 standing to 1. */
  get going() {
    return this.go;
  }
}
