import * as THREE from "three";
import { Gait, clamp, mix, smooth, turnTo } from "./avatar-animation";
import type { Frame } from "./builds";
import { BONES, type Bone, type V3 } from "./tailor";

/** The skeleton: its joints, and how the walk becomes angles. Everything is worked out in the space the person stands in; every bone rests looking along +z. */

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const [A, B, C, D, E] = Array.from({ length: 5 }, () => new THREE.Vector3());
const [Q, R, W] = Array.from({ length: 3 }, () => new THREE.Quaternion());
const M = new THREE.Matrix4();
const euler = new THREE.Euler();

/** Something loose: follows where it is asked to be, a little late, and swings past it. */
class Loose {
  x = 0;
  private v = 0;
  constructor(private stiff: number, private damp: number) {}
  to(want: number, dt: number) {
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.v += ((want - this.x) * this.stiff - this.v * this.damp) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

export class Rig {
  readonly bones: Record<Bone, THREE.Bone>;
  readonly skeleton: THREE.Skeleton;
  /** What the right hand reaches for, in the space they stand in, and how much of the arm obeys. */
  readonly target = new THREE.Vector3();
  reach = 0;
  private rest: Record<Bone, V3>;
  private coat = [0, 1, 2, 3].map(() => new Loose(190, 17));
  private scarf = [new Loose(70, 7), new Loose(46, 5.5), new Loose(60, 6)];
  private hair = [new Loose(80, 9), new Loose(50, 6.5), new Loose(70, 8), new Loose(70, 8)];
  private bag = [new Loose(75, 6), new Loose(60, 6)];
  private up = 0;
  private upV = 0;

  constructor(private f: Frame) {
    const H = f.ankle + f.shin + f.thigh;
    const [s, c] = [f.shoulder, f.chin];
    const elbow = s - f.upper;
    const out = f.reach + 0.02;
    const both = (n: string, x: number, y: number, z: number, from: string) => (["L", "R"] as const).map((e): [string, V3, string] => [n + e, [e === "L" ? x : -x, y, z], from.replace("*", e)]);
    const list = [
      ["root", [0, 0, 0], ""], ["pelvis", [0, H, 0], "root"], ["spine", [0, f.waist, 0], "pelvis"], ["chest", [0, f.chest, 0], "spine"], ["neck", [0, f.neck, -0.015], "chest"], ["head", [0, c + 0.03, 0.0], "neck"], ["lid", [0, c + 0.1125 * (f.head / 0.234), 0], "head"],
      ...both("arm", f.reach, s, -0.01, "chest"), ...both("fore", out, elbow, -0.006, "arm*"), ...both("hand", out, elbow - f.fore, 0.006, "fore*"),
      ...both("thigh", f.wide, H, 0, "pelvis"), ...both("shin", f.wide, f.ankle + f.shin, 0, "thigh*"), ...both("foot", f.wide, f.ankle, 0, "shin*"), ...both("toe", f.wide, 0.012, f.ball, "foot*"),
      ...both("coatF", 0.1, f.waist - 0.03, 0.07, "pelvis"), ...both("coatB", 0.1, f.waist - 0.03, -0.07, "pelvis"),
      ["scarf", [0, f.neck - 0.02, 0.1], "chest"], ["scarfEnd", [0, f.neck - 0.17, 0.135], "scarf"], ["hairB", [0, c + 0.04, -0.09], "head"], ["hairEnd", [0, c - 0.14, -0.13], "hairB"],
      ...both("hair", 0.085, c + 0.04, 0.02, "head"), ["bag", [-0.17, f.waist - 0.02, -0.07], "pelvis"],
    ] as [Bone, V3, Bone | ""][];
    this.bones = Object.fromEntries(BONES.map((n) => [n, Object.assign(new THREE.Bone(), { name: n })])) as Record<Bone, THREE.Bone>;
    this.rest = Object.fromEntries(list.map(([n, p]) => [n, p])) as Record<Bone, V3>;
    for (const [n, p, from] of list) {
      const b = this.bones[n];
      b.position.set(...p);
      if (from) b.position.sub(A.set(...this.rest[from])), this.bones[from].add(b);
    }
    // where the lids turn: at the middle of the eyes
    this.bones.root.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(BONES.map((n) => this.bones[n]));
  }
  /** The lids turn about the middle of the eyes, which the face decides. */
  eyes(y: number, z: number) {
    const { lid } = this.bones;
    lid.position.set(0, y - this.rest.head[1], z - this.rest.head[2]);
    this.bones.root.updateMatrixWorld(true);
    this.skeleton.calculateInverses();
  }

  private turn(n: Bone, x: number, y = 0, z = 0, order: THREE.EulerOrder = "YXZ") {
    this.bones[n].quaternion.setFromEuler(euler.set(x, y, z, order));
  }
  /** Turns two bones so that the end of the second is at `to`, bent towards `pole`. Everything in the space they stand in. */
  private limb(first: Bone, second: Bone, l1: number, l2: number, from: THREE.Vector3, to: THREE.Vector3, pole: THREE.Vector3, parent: THREE.Quaternion, forward: 1 | -1, k = 1) {
    const d = A.subVectors(to, from);
    const long = clamp(d.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9995);
    d.normalize();
    const side = B.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const cos = clamp((l1 * l1 + long * long - l2 * l2) / (2 * l1 * long), -1, 1);
    const joint = C.copy(d).multiplyScalar(cos).addScaledVector(side, Math.sqrt(1 - cos * cos));
    const end = D.copy(d).multiplyScalar(long).addScaledVector(joint, -l1).normalize();
    const hinge = E.crossVectors(side, d).multiplyScalar(forward).normalize();
    const bone = (along: THREE.Vector3, q: THREE.Quaternion) => {
      const y = along.clone().negate();
      return q.setFromRotationMatrix(M.makeBasis(hinge, y, new THREE.Vector3().crossVectors(hinge, y)));
    };
    const q1 = bone(joint, new THREE.Quaternion());
    const q2 = bone(end, new THREE.Quaternion());
    const l = new THREE.Quaternion().copy(parent).invert().multiply(q1);
    const m = new THREE.Quaternion().copy(q1).invert().multiply(q2);
    this.bones[first].quaternion.slerp(l, k);
    this.bones[second].quaternion.slerp(m, k);
    return q2;
  }

  pose(g: Gait, dt: number) {
    const { bones: b, f } = this;
    const p = g.pose;
    const yaw = g.turn;
    const [hx, hz] = [g.feet[0], g.feet[1]].reduce(([x, z], foot) => ((q) => [x + q[0] / 2, z + q[1] / 2])(g.hipAt(foot.side)), [0, 0]);
    /* the trunk: hips lead, shoulders answer the other way, the head keeps looking where they go */
    b.pelvis.position.set(hx, p.y, hz);
    const hips = b.pelvis.quaternion.setFromEuler(euler.set(p.lean * 0.35, yaw + p.yaw, p.list, "YXZ"));
    this.turn("spine", p.lean * 0.3 + 0.01, (p.chest - p.yaw) * 0.45, p.sway * 0.5 - p.list * 0.4);
    this.turn("chest", p.lean * 0.35 - 0.012 * p.breath, (p.chest - p.yaw) * 0.55, p.sway * 0.5 - p.list * 0.35);
    b.chest.scale.setScalar(1 + 0.006 * p.breath);
    this.turn("neck", -p.lean * 0.45 + p.nod * 0.4 + 0.03, -p.chest * 0.55 + p.head * 0.35, -p.sway * 0.35);
    this.turn("head", -p.lean * 0.4 + p.nod * 0.6 - 0.03, -p.chest * 0.4 + p.head * 0.65, -p.sway * 0.3);
    this.turn("lid", 0.86 * smooth(p.blink, 0, 1));

    /* legs: the feet are where the walk has put them, and hips and knees follow from that */
    const lift = [0, 0];
    g.feet.forEach((foot, i) => {
      const e = i ? "R" : "L";
      const [fore, up] = g.ankle(foot.roll);
      const [s, c] = [Math.sin(foot.yaw), Math.cos(foot.yaw)];
      const to = new THREE.Vector3(foot.x + s * fore, foot.y + foot.lift + up, foot.z + c * fore);
      const from = new THREE.Vector3(foot.side * f.wide, 0, 0).applyQuaternion(hips).add(b.pelvis.position);
      // knees point between where the hips and where the foot are looking
      const way = yaw + turnTo(yaw, foot.yaw) * 0.6;
      const shin = this.limb(`thigh${e}`, `shin${e}`, f.thigh, f.shin, from, to, new THREE.Vector3(Math.sin(way), 0.12, Math.cos(way)), hips, 1);
      Q.setFromAxisAngle(Y, foot.yaw).multiply(R.setFromAxisAngle(X, -foot.roll));
      b[`foot${e}`].quaternion.copy(shin).invert().multiply(Q);
      // toes stay on the ground while the heel comes up
      this.turn(`toe${e}`, foot.down ? Math.min(0, foot.roll) : Math.min(0, foot.roll) * (1 - smooth(foot.u, 0, 0.35)) - 0.12 * smooth(foot.u, 0.5, 0.9));
      lift[i] = Math.asin(clamp(A.subVectors(to, from).normalize().dot(B.set(Math.sin(yaw), 0, Math.cos(yaw))), -1, 1));
      const knee = Math.max(0, new THREE.Euler().setFromQuaternion(b[`thigh${e}`].quaternion, "YXZ").x * -1);
      lift[i] = Math.max(lift[i], knee);
    });

    /* arms: each with the other leg; the forearm trails, the hand hangs */
    (["L", "R"] as const).forEach((e, i) => {
      const s = i ? -1 : 1;
      const [a, el] = [p.arm[i], p.elbow[i]];
      this.turn(`arm${e}`, -a, 0.12 * s * Math.max(0, a), s * (0.075 + 0.02 * Math.abs(a)) - p.sway * 0.4, "XYZ");
      this.turn(`fore${e}`, -el, -0.22 * s * Math.min(1, el), 0);
      this.turn(`hand${e}`, -0.06 + 0.12 * a, 0.1 * s, -s * 0.05);
    });
    if (this.reach > 0) {
      b.root.updateMatrixWorld(true);
      M.copy(b.root.matrixWorld).invert();
      const from = b.armR.getWorldPosition(new THREE.Vector3()).applyMatrix4(M);
      const parent = b.chest.getWorldQuaternion(W).premultiply(b.root.getWorldQuaternion(new THREE.Quaternion()).invert());
      const k = smooth(this.reach, 0, 1);
      const down = new THREE.Vector3(-Math.cos(yaw) * 0.5, -1, Math.sin(yaw) * 0.5);
      this.limb("armR", "foreR", f.upper, f.fore, from, new THREE.Vector3().copy(this.target).add(A.set(-Math.sin(yaw) * 0.075, -0.01, -Math.cos(yaw) * 0.075)), down, parent, -1, k);
      this.turn("handR", mix(-0.06, -0.35, k), 0, 0.05);
    }

    /* what is loose: the coat is pushed by the thighs, the ends of the scarf, the hair and the bag come after */
    const v = Math.min(3.5, g.speed);
    const [go, acc] = [g.going, clamp(g.acceleration, -4, 4)];
    if (dt > 0) {
      const vy = (p.y - this.up) / dt;
      const jolt = clamp((vy - this.upV) * 0.05, -0.12, 0.12);
      this.up = p.y;
      this.upV += (vy - this.upV) * (1 - Math.exp(-dt * 20));
      const beat = Math.sin(g.phase * Math.PI * 2);
      const drag = v * 0.05 + acc * 0.03;
      (["FL", "FR", "BL", "BR"] as const).forEach((n, i) => {
        const [leg, front] = [lift[i % 2], i < 2];
        const want = front ? Math.max(0.0, leg * 0.92 + 0.03) + jolt * 0.4 : Math.min(-0.0, leg * 0.78 - v * 0.035) - Math.abs(jolt) * 0.4;
        const q = this.coat[i].to(want, dt);
        // cloth can be late, but never inside a leg
        this.turn(`coat${n}` as Bone, -(front ? Math.max(q, leg * 0.8) : Math.min(q, leg * 0.62)), 0, (i % 2 ? -1 : 1) * 0.02 * go);
      });
      this.turn("scarf", Math.max(-0.03, this.scarf[0].to(drag * 0.55 + jolt * 1.4, dt)) * -0.6 - 0.02, 0, this.scarf[2].to(beat * 0.07 * go - p.sway, dt));
      this.turn("scarfEnd", Math.max(-0.05, this.scarf[1].to(drag * 0.5 + jolt * 2, dt)) * -0.7, 0, this.scarf[2].x * 0.8);
      this.turn("hairB", Math.max(-0.02, this.hair[0].to(drag * 0.5 + jolt, dt)) + p.nod * -0.6, 0, this.hair[2].to(-beat * 0.05 * go + p.head * 0.05, dt));
      this.turn("hairEnd", Math.max(-0.03, this.hair[1].to(drag * 0.7 + jolt * 1.6, dt)), 0, this.hair[2].x * 1.3);
      const swing = this.hair[3].to(beat * 0.045 * go, dt);
      for (const e of ["L", "R"] as const) this.turn(`hair${e}`, -Math.max(0, jolt) * 0.3 - 0.01 * go, -p.head * 0.25, swing);
      const back = Math.min(0, lift[1]);
      this.turn("bag", -Math.min(back * 0.5, this.bag[0].to(back * 0.55 - jolt - drag * 0.3, dt)), 0, Math.min(0, this.bag[1].to(-0.02 - 0.05 * Math.abs(beat) * go - Math.abs(jolt), dt)));
    }
  }
}
