import * as THREE from "three";
import { U } from "../WinterVillage/look";

/** Light and surface of the market. Colours leave the shared London effects unmapped, so nothing here goes much above 1 unless it should bloom. */

export const NOISE = /* glsl */ `
  float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float n3(vec3 p) { return (n2(p.xy) + n2(p.yz + 7.3) + n2(p.zx + 3.1)) / 3.0; }`;

/** Grain by the third number of a vertex's surface (see surface.ts). -5 is the paved ground: its colour says how much snow lies there. */
export const GRAIN = /* glsl */ `
  float rough = vMask.x, metal = vMask.y, kind = vMask.z;
  // fine grain fades out before it could shimmer
  float px = length(fwidth(vAt));
  if (kind < -4.5) {
    vec2 p = vAt.xz;
    float row = floor(p.y / 0.62), along = p.x / 0.94 + h1(row) * 3.0;
    vec2 cell = vec2(floor(along), row), q = vec2(fract(along) * 0.94, fract(p.y / 0.62) * 0.62);
    float edge = min(min(q.x, 0.94 - q.x), min(q.y, 0.62 - q.y));
    float seam = smoothstep(0.0, 0.05 + px, edge);
    vec3 stone = mix(vec3(0.25, 0.27, 0.32), vec3(0.42, 0.42, 0.45), h2(cell)) * (0.86 + 0.28 * n2(p * 7.0));
    float drift = n2(p * 0.45) * 0.6 + n2(p * 1.9) * 0.28 + n2(p * 8.0) * 0.12;
    // snow stays in the seams longest
    float snow = smoothstep(0.42, 0.62, drift + (diffuseColor.r - 0.5) * 1.15 + (1.0 - seam) * 0.2);
    diffuseColor.rgb = mix(stone * mix(0.55, 1.0, seam), vec3(0.83, 0.87, 0.95) * (0.93 + 0.09 * n2(p * 3.1)), snow);
    rough = mix(0.5, 0.95, snow);
  } else if (kind < -3.5) {
    float g = h2(floor(vAt.xy * 420.0) + floor(vAt.z * 420.0));
    diffuseColor.rgb *= mix(0.93 + 0.14 * g, 1.0, smoothstep(0.001, 0.004, px));
  } else if (kind < -2.5) {
    float g = sin(vAt.x * 520.0) * sin(vAt.y * 520.0 + vAt.z * 300.0);
    diffuseColor.rgb *= mix(0.94 + 0.12 * g, 1.0, smoothstep(0.0015, 0.004, px));
  } else if (kind < -1.5) {
    float g = n3(vAt * 95.0) * 0.6 + n3(vAt * 240.0) * 0.4;
    diffuseColor.rgb *= mix(0.72 + 0.56 * g, 1.0, smoothstep(0.003, 0.012, px));
  } else if (kind < -0.5) {
    float g = n2(vec2(dot(vAt, vec3(1.0, 1.0, 1.0)) * 2.3, dot(vAt, vec3(31.0, 27.0, 35.0)) + n3(vAt * 2.0) * 5.0));
    diffuseColor.rgb *= mix(0.74 + 0.46 * g, 0.97, smoothstep(0.012, 0.05, px));
  }`;

/** `baked`: the lamps' light is stored per vertex (still things). Otherwise a soft warm light comes from above the viewer's shoulder. */
function patch(m: THREE.MeshStandardMaterial, baked: boolean) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uKey = KEY;
    s.uniforms.uLights = U.uLights;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec3 mask; ${baked ? "attribute vec3 lit;" : ""} varying vec3 vMask, vLit, vAt;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvMask = mask * vec3(1.0, 1.0, 8.0); vAt = position; vLit = ${baked ? "lit" : "vec3(0.0)"};`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform vec3 uKey; uniform float uLights; varying vec3 vMask, vLit, vAt;${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        // the rim of the paving is snowed over in patches (see rim() in square.ts)
        ${baked ? "if (vMask.z < -4.5 && diffuseColor.r > 0.872 + 0.12 * (n2(vAt.xz * 0.55) * 0.6 + n2(vAt.xz * 2.3) * 0.4)) discard;" : ""}
        ${GRAIN}`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        vec3 warm = ${baked ? "vLit * mix(0.2, 1.0, uLights)" : "uKey * (0.32 + 0.68 * max(0.0, dot(normal, normalize(vec3(0.25, 0.85, 0.5)))))"};
        totalEmissiveRadiance += diffuseColor.rgb * warm * (1.0 - metal * 0.7);
        if (kind > 0.0) totalEmissiveRadiance += diffuseColor.rgb * kind;`)
      // bright things ease towards white instead of burning out; only what is meant to glow goes past 1 and blooms
      .replace("#include <opaque_fragment>", `
        if (kind <= 0.0) {
          float top = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
          if (top > 0.55) outgoingLight *= (0.55 + 0.4 * (1.0 - exp(-(top - 0.55) / 0.8))) / top;
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `market-${baked}`;
  return m;
}
const KEY = { value: new THREE.Color(0.8, 0.68, 0.54) };

/** Still things, with their lamplight baked in. */
export const stillMaterial = patch(new THREE.MeshStandardMaterial({ vertexColors: true }), true);
/** Products, rides and everything else that moves. */
export const movingMaterial = patch(new THREE.MeshStandardMaterial({ vertexColors: true }), false);
/** Glass: clear in the middle, bright at the rim. */
export const glassMaterial = (() => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
      float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.6);
      outgoingLight = outgoingLight * 1.3 + vec3(0.55, 0.62, 0.72) * rim * 0.5;
      diffuseColor.a = min(0.85, opacity + rim * 0.55 + dot(outgoingLight, vec3(0.12)));
      #include <opaque_fragment>`);
  };
  return m;
})();

/** What shiny things reflect: a night square hung with bulbs. Made once per visit, on the visitor's own graphics card. */
export function reflections(gl: THREE.WebGLRenderer, on: THREE.MeshStandardMaterial[] = [stillMaterial, movingMaterial, glassMaterial]) {
  const s = new THREE.Scene();
  s.background = new THREE.Color("#131a33");
  const ball = new THREE.SphereGeometry(1, 10, 8);
  const mats = ["#ffcf85", "#ffb050", "#ffe2b0", "#ff6a55", "#a9c4ff"].map((c, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i === 4 ? 5 : 16) }));
  for (let i = 0; i < 70; i++) {
    const [a, h] = [i * 2.4, -0.12 + ((i * 0.618) % 1) * 0.95];
    const q = Math.sqrt(1 - h * h) * 10;
    const m = new THREE.Mesh(ball, mats[i % 9 === 0 ? 4 : i % 4]);
    m.position.set(Math.cos(a) * q, h * 10, Math.sin(a) * q);
    m.scale.setScalar(0.22 + (i % 5) * 0.09);
    s.add(m);
  }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 24).rotateX(-Math.PI / 2).translate(0, -3, 0), new THREE.MeshBasicMaterial({ color: "#5d5560" }));
  s.add(floor);
  const pm = new THREE.PMREMGenerator(gl);
  const rt = pm.fromScene(s, 0.012);
  pm.dispose();
  ball.dispose();
  for (const m of on) (m.envMap = rt.texture), (m.envMapIntensity = m === stillMaterial ? 0.55 : 0.9), (m.needsUpdate = true);
  return rt;
}

export interface Lamp { x: number; y: number; z: number; k: number; reach: number; c?: string }
const V = new THREE.Vector3();
const N = new THREE.Vector3();
/** Works out the lamplight on every vertex of a still shape, in world space. */
export function bake(g: THREE.BufferGeometry, lamps: Lamp[]) {
  const [p, n] = [g.attributes.position, g.attributes.normal];
  const out = new Float32Array(p.count * 3);
  g.computeBoundingSphere();
  const b = g.boundingSphere!;
  const near = lamps.filter((l) => Math.hypot(l.x - b.center.x, l.y - b.center.y, l.z - b.center.z) < b.radius + l.reach).map((l) => ({ ...l, rgb: new THREE.Color(l.c ?? "#ffbe78") }));
  for (let i = 0; i < p.count; i++) {
    V.fromBufferAttribute(p, i);
    N.fromBufferAttribute(n, i);
    let [r, gr, bl] = [0, 0, 0];
    for (const l of near) {
      const [dx, dy, dz] = [l.x - V.x, l.y - V.y, l.z - V.z];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.reach * l.reach) continue;
      const d = Math.sqrt(d2) || 1e-3;
      const face = (N.x * dx + N.y * dy + N.z * dz) / d;
      const k = Math.max(0, face * 0.85 + 0.15) * (1 - d / l.reach) ** 2 * l.k;
      r += l.rgb.r * k;
      gr += l.rgb.g * k;
      bl += l.rgb.b * k;
    }
    // many lamps together get brighter ever more slowly, so nothing burns out
    const s = Math.max(r, gr, bl);
    const soft = s ? (1 - Math.exp(-s)) / s : 0;
    out.set([r * soft, gr * soft, bl * soft], i * 3);
  }
  return g.setAttribute("lit", new THREE.BufferAttribute(out, 3));
}

/** Stores a finished shape in half the memory: colours, directions and surfaces need far fewer digits than places do. */
export function pack(g: THREE.BufferGeometry) {
  const small = (name: string, make: (v: number, k: number) => number, A: typeof Int8Array | typeof Uint16Array) => {
    const a = g.attributes[name];
    if (!a) return;
    const out = new A(a.count * 4);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) out[i * 4 + k] = make(a.array[i * 3 + k], k);
    g.setAttribute(name, new THREE.BufferAttribute(out, 4, true));
  };
  small("normal", (v) => Math.round(v * 127), Int8Array);
  small("mask", (v, k) => Math.round((k === 2 ? v / 8 : v) * 127), Int8Array);
  small("color", (v) => Math.round(Math.min(1, v) * 65535), Uint16Array);
  small("lit", (v) => Math.round(Math.min(1, v) * 65535), Uint16Array);
  return g;
}

/** The clocks the shared village shaders run on, set for a square that is simply there, at night. */
export function nightfall(still: boolean) {
  U.uClock.value = 999;
  U.uLights.value = 1;
  U.uNight.value = 1;
  U.uStill.value = still ? 1 : 0;
  U.uHover.value.set(0, 0, 0);
}
