import * as THREE from "three";
import { C, COAT, FIX, GLASS, Kit } from "./kit";
import { U, blocks, type Put } from "./look";
import { ONE, Shadows, advance, body, type Body } from "./moving";
import { INNER, OUTER, groundAt, seeded } from "./plan";
import { OPENING } from "./timeline";

const V = new THREE.Vector3();
const R = new THREE.Matrix4();
const M = new THREE.Matrix4();
const L = new THREE.Matrix4();

function car() {
  const k = new Kit();
  k.box(1.5, 0.52, 3.5, 0, 0.66, 0, "#ffffff", COAT, 0.16).box(1.05, 0.34, 1.25, 0, 0.98, 1.05, "#ffffff", COAT, 0.13).box(1.3, 0.62, 1.75, 0, 1.2, -0.45, "#ffffff", COAT, 0.2);
  k.box(1.34, 0.34, 1.2, 0, 1.24, -0.45, "#5c7690", GLASS, 0.03).box(1.02, 0.34, 1.79, 0, 1.24, -0.45, "#5c7690", GLASS, 0.03);
  k.box(1.24, 0.13, 1.6, 0, 1.54, -0.45, C.snow, FIX, 0.06);
  wheels(k, 0.78, 1.12, -1.15);
  nose(k, 1.75, 0.5);
  return k.build();
}
function wheels(k: Kit, x: number, front: number, back: number) {
  for (const z of [front, back]) for (const s of [-1, 1]) {
    k.tube(0.34, 0.34, 0.2, s * x, 0.34, z, "#23262e", FIX, 16, [0, 0, Math.PI / 2]).tube(0.17, 0.17, 0.23, s * x, 0.34, z, "#dfe5ee", FIX, 12, [0, 0, Math.PI / 2]);
    k.ball(0.47, s * (x - 0.05), 0.5, z, "#ffffff", COAT, [0.36, 0.82, 1.08], 12);
  }
}
function nose(k: Kit, z: number, lamp: number) {
  k.box(0.6, 0.42, 0.1, 0, 0.76, z, "#c9d2de", FIX, 0.04).box(1.55, 0.1, 0.14, 0, 0.42, z + 0.09, "#c9d2de", FIX, 0.04);
  for (const s of [-1, 1]) k.ball(0.135, s * lamp, 0.86, z - 0.02, "#fff3cf", GLASS, [1, 1, 0.7], 10);
  k.ring(0.15, 0.055, 0, 0.8, z + 0.07, C.green, FIX).ball(0.04, 0, 0.66, z + 0.13, C.red, FIX, [1, 1, 1], 6);
}
function pickup() {
  const k = new Kit();
  k.box(1.5, 0.44, 4.1, 0, 0.64, 0, "#ffffff", COAT, 0.12).box(1.05, 0.36, 1.1, 0, 0.98, 1.4, "#ffffff", COAT, 0.13).box(1.36, 0.78, 1.15, 0, 1.22, 0.4, "#ffffff", COAT, 0.18);
  k.box(1.4, 0.36, 0.7, 0, 1.3, 0.4, "#5c7690", GLASS, 0.03).box(1.06, 0.36, 1.19, 0, 1.3, 0.4, "#5c7690", GLASS, 0.03).box(1.28, 0.13, 1.05, 0, 1.63, 0.4, C.snow, FIX, 0.06);
  for (const s of [-1, 1]) k.box(0.09, 0.34, 1.8, s * 0.7, 1.0, -1.1, "#ffffff", COAT, 0.03);
  k.box(1.32, 0.34, 0.09, 0, 1.0, -1.99, "#ffffff", COAT, 0.03);
  wheels(k, 0.78, 1.42, -1.3);
  nose(k, 2.05, 0.5);
  // the Christmas tree on the back, tied down
  [[0.5, 1.0, -0.65], [0.62, 1.1, -1.25], [0.72, 1.0, -1.95]].forEach(([w, h, z], i) => k.add(new THREE.ConeGeometry(w, h, 9), ["#2f6b4a", "#2a5f45", "#26583f"][i], FIX, [0, 1.42, z], [Math.PI / 2, i, 0]));
  k.tube(0.09, 0.09, 0.4, 0, 1.42, -2.6, "#6b4a34", FIX, 7, [Math.PI / 2, 0, 0]);
  for (const z of [-0.95, -1.7]) k.ring(0.55 + (z < -1.2 ? 0.05 : -0.1), 0.02, 0, 1.4, z, "#e6d9bd", FIX);
  return k.build();
}

interface Car extends Body {
  type: 0 | 1;
  i: number;
}
export class Cars {
  readonly group = new THREE.Group();
  readonly list: Car[] = [];
  private mesh: THREE.InstancedMesh[];
  private beams: THREE.InstancedMesh;
  constructor(low: boolean) {
    const arrive = OPENING.dress + 3.4;
    const puts: [Put[], Put[]] = [[], []];
    const r = seeded(5);
    const paints = ["#a3262f", "#1f7f86", "#5aa5d6", "#d9a02b", "#3f7d4a", "#d8702e", "#e9e4d8"];
    for (const [loop, n, speed] of [[OUTER, low ? 4 : 7, 6.2], [INNER, low ? 2 : 4, 5.2]] as const)
      for (const dir of [1, -1] as const)
        for (let i = 0; i < n; i++) {
          const type = r() < 0.4 ? 1 : 0;
          const t = arrive + r() * 3;
          puts[type].push({ m: new THREE.Matrix4(), t: [t, 0, 0], tint: new THREE.Color(paints[Math.floor(r() * 7)]) });
          this.list.push({ ...body({ loop, dir, off: -1.5, speed, s: ((i + (dir > 0 ? 0 : 0.4) + r() * 0.35) / n) * loop.length, arrive: t, size: 2.4 }), type, i: puts[type].length - 1 });
        }
    this.mesh = [blocks(car(), puts[0], false), blocks(pickup(), puts[1], false)];
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
    this.beams = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: U,
      vertexShader: `varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uLights; varying vec2 vP; void main() { float w = 0.18 + vP.y * 0.32; float a = smoothstep(w, 0.0, abs(vP.x)) * (1.0 - vP.y) * smoothstep(0.0, 0.08, vP.y); gl_FragColor = vec4(vec3(1.0, 0.82, 0.5) * a * 0.42 * uLights, 1.0); }`,
    }), this.list.length);
    this.beams.frustumCulled = false;
    this.beams.renderOrder = 2;
    this.group.add(...this.mesh, this.beams);
  }
  reset() {
    for (const c of this.list) (c.s = c.from), (c.mode = "path");
  }
  tick(dt: number, t: number, clock: number, shade: Shadows) {
    this.list.forEach((c, n) => {
      advance(c, dt, 0.7, 9);
      const up = c.mode === "path" || c.mode === "back" || c.mode === "rising";
      R.compose(V.copy(c.p), c.q, ONE);
      if (!up) R.multiply(L.makeTranslation(0, -0.8, 0));
      else if (c.mode === "path") R.multiply(L.makeTranslation(0, Math.sin(t * 9 + n) * 0.008, 0));
      this.mesh[c.type].setMatrixAt(c.i, R);
      const seen = clock > c.arrive;
      if (seen) shade.put(c.p.x, c.p.z, 1.25, 2.6, c.turn, Math.max(0, c.p.y - groundAt(c.p.x, c.p.z)));
      if (seen && up) this.beams.setMatrixAt(n, M.compose(c.p, c.q, ONE).multiply(L.makeScale(4.2, 1, 7).setPosition(0, 0.09, 1.9)));
      else this.beams.setMatrixAt(n, M.makeScale(0, 0, 0));
    });
    for (const m of [...this.mesh, this.beams]) m.instanceMatrix.needsUpdate = true;
  }
}
