import * as THREE from "three";
import { Gait, clamp } from "./avatar-animation";
import { avatarMaterial } from "./avatar-material";
import { Rig } from "./avatar-rig";
import { BUILDS, type AvatarId } from "./builds";
import { dress } from "./clothes";

interface Options { low: boolean; calm: boolean; ground?: (x: number, z: number) => number; env: THREE.Texture | null }

/** One of the two people who can walk through Little London. Stands in the space of `group`. */
export class Avatar {
  readonly group = new THREE.Group();
  readonly gait: Gait;
  readonly rig: Rig;
  readonly mesh: THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

  constructor(readonly id: AvatarId, o: Options) {
    const f = BUILDS[id];
    this.gait = new Gait(f, o.ground ?? (() => 0), o.calm);
    this.rig = new Rig(f);
    const s = f.head / 0.234;
    this.rig.eyes(f.chin + 0.1125 * s, 0.012 + 0.0665 * s);
    this.mesh = new THREE.SkinnedMesh(dress(id, o.low), avatarMaterial(o.env));
    this.mesh.add(this.rig.bones.root);
    this.mesh.bind(this.rig.skeleton, new THREE.Matrix4());
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
    this.place(0, 0, 0);
  }
  place(x: number, z: number, turn: number) {
    this.gait.place(x, z, turn);
    this.rig.pose(this.gait, 0);
  }
  step(dt: number, x: number, z: number, turn: number, walk: boolean) {
    this.gait.step(dt, x, z, turn, walk);
    this.rig.pose(this.gait, dt);
  }
  /** The right hand goes out to something: where, and how far along the movement is. */
  hold(at: THREE.Vector3 | null, k: number) {
    if (at) this.rig.target.copy(at);
    this.rig.reach = at ? clamp(k) : 0;
  }
  get triangles() {
    return this.mesh.geometry.index!.count / 3;
  }
  dispose() {
    this.group.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.rig.skeleton.dispose();
  }
}
