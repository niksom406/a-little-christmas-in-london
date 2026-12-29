import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { GRAIN, NOISE, type Lamp } from "../ChristmasMarket/material";
import type { Board } from "../ChristmasMarket/stalls";
import type { Mask } from "../WinterVillage/kit";
import { U, type Bulb } from "../WinterVillage/look";
import { DISC, DISTRICTS, GLASS, WATER, ZONE } from "./plan";

/**
 * London's light. Everything that can shine belongs to a zone (see ZONE in plan.ts), and a zone's light spreads
 * outwards from its lever: windows, bulbs, lamplight on the walls and reflections all follow the same front.
 */
export const ZONES = 8;
/** Per zone: where its light starts (x, z), how far it has come, how strong it is. */
export const L = {
  uZone: { value: Array.from({ length: ZONES }, (_, i) => {
    const d = DISTRICTS[i]?.lever;
    return new THREE.Vector4(d?.x ?? 0, d?.z ?? 0, i === ZONE.always ? 1000 : -100, 1);
  }) },
  /** How bright a district is before its lever is pulled: lamps and windows, turned low. */
  uBase: { value: 0 },
  uTime: U.uTime,
};
const ON = /* glsl */ `
  uniform vec4 uZone[${ZONES}]; uniform float uBase;
  float lightOn(float zone, vec2 p) {
    vec4 q = uZone[int(zone + 0.5)];
    float d = q.z - distance(p, q.xy);
    // the front itself is brightest
    return max(uBase, clamp(d / 3.0, 0.0, 1.0) * q.w * (1.0 + 1.2 * exp(-0.35 * max(d, 0.0))));
  }`;

/* ───────────── surfaces ───────────── */

/** Beyond the market's grains: brick, cut stone and paint in the house's own colour; paintwork in one of the shop colours; windows with a room behind them. */
export const BRICK: Mask = [0.9, 0, -6];
export const ASHLAR: Mask = [0.82, 0, -7];
export const PAINTED: Mask = [0.6, 0, -8];
export const TIMBER: Mask = [0.42, 1, -8];
/** `n` picks the room: who is at home, how warm the light. */
export const pane = (n: number, k = 0.8): Mask => [(n * 0.6180339) % 1, 1, k];

const WALLS = /* glsl */ `
  if (kind < -5.5) {
    vec2 w = vec2(vAt.x + vAt.z, vAt.y);
    if (kind > -6.5) {
      float row = floor(w.y / 0.17);
      vec2 q = vec2(fract(w.x / 0.42 + 0.5 * mod(row, 2.0)) * 0.42, fract(w.y / 0.17) * 0.17);
      float seam = smoothstep(0.0, 0.03 + px, min(min(q.x, 0.42 - q.x), min(q.y, 0.17 - q.y)));
      float each = h2(vec2(floor(w.x / 0.42 + 0.5 * mod(row, 2.0)), row));
      vec3 brick = vTint * (0.82 + 0.34 * each);
      diffuseColor.rgb = mix(mix(vTint * 0.62 + 0.12, brick, seam), vTint * 0.95, smoothstep(0.03, 0.12, px));
    } else if (kind > -7.5) {
      float row = floor(w.y / 0.55);
      vec2 q = vec2(fract(w.x / 1.2 + 0.5 * mod(row, 2.0)) * 1.2, fract(w.y / 0.55) * 0.55);
      float seam = smoothstep(0.0, 0.035 + px, min(min(q.x, 1.2 - q.x), min(q.y, 0.55 - q.y)));
      diffuseColor.rgb = vTint * diffuseColor.rgb * (0.92 + 0.12 * n2(w * 2.0)) * mix(mix(0.74, 1.0, seam), 0.98, smoothstep(0.04, 0.16, px));
    } else if (metal > 0.5) {
      float pick = floor(fract(vSeed * 7.7) * 5.0);
      diffuseColor.rgb *= pick < 1.0 ? vec3(0.055, 0.155, 0.115) : pick < 2.0 ? vec3(0.30, 0.03, 0.05) : pick < 3.0 ? vec3(0.035, 0.07, 0.17) : pick < 4.0 ? vec3(0.03, 0.035, 0.04) : vec3(0.16, 0.05, 0.10);
      metal = 0.0;
    } else diffuseColor.rgb *= vTint;
  } else if (kind < -4.5) {`;

function patch(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, L);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec3 mask; attribute vec4 lightA, lightB;
        #ifdef USE_INSTANCING
          attribute vec3 aTint; attribute float aZone;
        #endif
        varying vec3 vMask, vAt, vTint; varying float vWarm, vOn, vSeed;${ON}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vMask = mask * vec3(1.0, 1.0, 8.0); vAt = position; vTint = vec3(1.0); vSeed = 0.37;
        vec4 at = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          at = modelMatrix * instanceMatrix * at;
          vTint = aTint;
          vSeed = fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(12.9898, 78.233))) * 43758.5453);
          vOn = lightOn(aZone, at.xz);
          vWarm = lightA.x * vOn + lightB.z;
        #else
          at = modelMatrix * at;
          vOn = lightOn(lightB.w * 255.0, at.xz);
          vWarm = lightB.z;
          if (lightA.x > 0.0) vWarm += lightA.x * lightOn(0.0, at.xz);
          if (lightA.y > 0.0) vWarm += lightA.y * lightOn(1.0, at.xz);
          if (lightA.z > 0.0) vWarm += lightA.z * lightOn(2.0, at.xz);
          if (lightA.w > 0.0) vWarm += lightA.w * lightOn(3.0, at.xz);
          if (lightB.x > 0.0) vWarm += lightB.x * lightOn(4.0, at.xz);
          if (lightB.y > 0.0) vWarm += lightB.y * lightOn(5.0, at.xz);
        #endif`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vMask, vAt, vTint; varying float vWarm, vOn, vSeed; uniform float uTime;${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        ${GRAIN.replace("if (kind < -4.5) {", WALLS)}
        vec3 shine = vec3(0.0);
        if (kind > 0.0) {
          vec3 own = diffuseColor.rgb;
          if (metal > 0.5) {
            // a window: who is at home, by its own number and its house's
            float room = fract(rough * 7.13 + vSeed * 5.7);
            float busy = room < 0.13 ? 0.08 : 0.6 + 0.55 * fract(room * 9.0);
            // a few people were in already, before the lights came on
            float early = step(0.9, fract(room * 31.0 + 0.4)) * 0.2;
            if (room > 0.8) busy *= 0.92 + 0.08 * sin(uTime * 6.0 + room * 90.0) * sin(uTime * 4.1 + room * 50.0);
            shine = own * mix(vec3(1.05, 0.56, 0.20), vec3(1.05, 0.76, 0.42), fract(room * 23.0)) * kind * max(early, busy * vOn);
            rough = 0.12;
          } else {
            shine = own * kind * (vOn + 0.03);
            rough = 0.4;
          }
          metal = 0.0;
          diffuseColor.rgb = mix(vec3(0.045, 0.06, 0.10), own * 0.35, 0.3);
        }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.46) * vWarm * 1.5 * (1.0 - metal * 0.6) + shine;`)
      .replace("#include <opaque_fragment>", `
        if (kind <= 0.0) {
          float top = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
          if (top > 0.55) outgoingLight *= (0.55 + 0.4 * (1.0 - exp(-(top - 0.55) / 0.8))) / top;
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "london";
  return m;
}
export const cityMaterial = patch(new THREE.MeshStandardMaterial({ vertexColors: true }));

/* ───────────── lamplight, worked out once ───────────── */

export interface ZoneLamp extends Lamp { zone: number }
const [V, N] = [new THREE.Vector3(), new THREE.Vector3()];
/**
 * Works out how much of each zone's lamplight falls on every vertex. `own` is the zone the shape's own lights belong to.
 * Shapes that are drawn many times pass `alone`: all their light is their own zone's.
 */
export function bakeZones(g: THREE.BufferGeometry, lamps: ZoneLamp[], own: number, alone = false) {
  const [p, n] = [g.attributes.position, g.attributes.normal];
  const [a, b] = [new Uint8Array(p.count * 4), new Uint8Array(p.count * 4)];
  g.computeBoundingSphere();
  const s = g.boundingSphere!;
  const near = lamps.filter((l) => Math.hypot(l.x - s.center.x, l.y - s.center.y, l.z - s.center.z) < s.radius + l.reach);
  const sum = new Float32Array(ZONES);
  for (let i = 0; i < p.count; i++) {
    V.fromBufferAttribute(p, i);
    N.fromBufferAttribute(n, i);
    // a sliver without a direction would turn the whole picture black through the bloom
    if (!(N.lengthSq() > 0.01)) n.setXYZ(i, ...N.set(0, 1, 0).toArray());
    sum.fill(0);
    for (const l of near) {
      const [dx, dy, dz] = [l.x - V.x, l.y - V.y, l.z - V.z];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.reach * l.reach) continue;
      const d = Math.sqrt(d2) || 1e-3;
      sum[alone ? 0 : l.zone] += Math.max(0, ((N.x * dx + N.y * dy + N.z * dz) / d) * 0.85 + 0.15) * (1 - d / l.reach) ** 2 * l.k;
    }
    // many lamps together get brighter ever more slowly
    const v = (z: number) => Math.round((1 - Math.exp(-sum[z])) * 255);
    a.set([v(0), v(1), v(2), v(3)], i * 4);
    b.set([v(4), v(5), v(6), own], i * 4);
  }
  g.setAttribute("lightA", new THREE.BufferAttribute(a, 4, true));
  return g.setAttribute("lightB", new THREE.BufferAttribute(b, 4, true));
}

export interface Copy { m: THREE.Matrix4; tint?: string; zone: number }
/** One shape, many times over. */
export function copies(g: THREE.BufferGeometry, list: Copy[], shadow = false) {
  const mesh = new THREE.InstancedMesh(g, cityMaterial, list.length);
  const [t, z, c] = [new Float32Array(list.length * 3), new Float32Array(list.length), new THREE.Color()];
  list.forEach((o, i) => {
    mesh.setMatrixAt(i, o.m);
    c.set(o.tint ?? "#ffffff").toArray(t, i * 3);
    z[i] = o.zone;
  });
  g.setAttribute("aTint", new THREE.InstancedBufferAttribute(t, 3));
  g.setAttribute("aZone", new THREE.InstancedBufferAttribute(z, 1));
  mesh.castShadow = mesh.receiveShadow = shadow;
  mesh.computeBoundingSphere();
  return mesh;
}

/* ───────────── bulbs ───────────── */

export interface ZoneBulb extends Bulb { zone: number }
/** Every bulb in the city in one draw: small glass beads until their district is lit. */
export function cityBulbs(list: ZoneBulb[], still: boolean) {
  const g = new THREE.BufferGeometry();
  const c = new THREE.Color();
  g.setAttribute("position", new THREE.Float32BufferAttribute(list.flatMap((b) => b.p), 3));
  g.setAttribute("tint", new THREE.Float32BufferAttribute(list.flatMap((b) => c.set(b.c).toArray()), 3));
  g.setAttribute("info", new THREE.Float32BufferAttribute(list.flatMap((b) => [b.zone, b.size ?? 0.06]), 2));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...L, uScale: { value: 900 }, uTwinkle: { value: still ? 0 : 1 } },
    vertexShader: `attribute vec3 tint; attribute vec2 info; uniform float uTime, uScale, uTwinkle; varying vec3 vTint; varying float vA;${ON}
      void main() {
        vec4 at = modelMatrix * vec4(position, 1.0), v = viewMatrix * at;
        gl_Position = projectionMatrix * v;
        vec4 fore = projectionMatrix * vec4(v.xy, v.z + info.y * 2.2, 1.0);
        gl_Position.z = fore.z / fore.w * gl_Position.w;
        float on = lightOn(info.x, at.xz);
        float px = info.y * 2.0 * uScale * projectionMatrix[1][1] / -v.z;
        gl_PointSize = max(px * mix(0.9, 1.5, min(on, 1.0)), 2.0);
        float tw = 1.0 - uTwinkle * 0.16 * (1.0 + sin(uTime * 1.7 + position.x * 3.0 + position.z * 5.0) * sin(uTime * 0.9 + position.y * 4.0));
        vTint = tint * (0.12 + 1.75 * tw * on);
        vA = min(1.0, px / 1.0) * mix(0.55, 1.0, min(on, 1.0));
      }`,
    fragmentShader: `varying vec3 vTint; varying float vA; void main() { float a = smoothstep(1.0, 0.5, length(gl_PointCoord - 0.5) * 2.0) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vTint, a); }`,
  }));
  p.frustumCulled = false;
  p.renderOrder = 3;
  return p;
}

/** Painted lettering that is lit with its street. */
export function cityBoards(geometry: THREE.BufferGeometry, map: THREE.Texture, list: (Board & { zone: number })[]) {
  geometry.setAttribute("zone", new THREE.Float32BufferAttribute(list.flatMap((b) => [b.zone, b.zone, b.zone, b.zone]), 1));
  return new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { ...L, map: { value: map } },
    vertexShader: `attribute float zone; varying vec2 vUv; varying float vOn;${ON} void main() { vUv = uv; vOn = lightOn(zone, position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vOn; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb * mix(vec3(0.2, 0.23, 0.33), vec3(0.96, 0.88, 0.76), min(vOn, 1.0)), 1.0); }`,
  }));
}

/* ───────────── the river ───────────── */

/** Lights along the banks, whose long reflections lie on the water: [x, height, z], colour, zone, width. */
export type Glint = { p: [number, number, number]; c: string; zone: number; w: number };
/** Dark water. With `mirror` it truly reflects the city; the long streaks of light are worked out, and cost next to nothing. */
export function makeWater(glints: Glint[], mirror: boolean) {
  const g = new THREE.CircleGeometry(GLASS.r - 2, 72);
  const n = glints.length;
  const shader = {
    name: "Thames",
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uZone: { value: null }, uBase: { value: 0 }, uTime: { value: 0 }, uAt: { value: null }, uC: { value: null } } as Record<string, THREE.IUniform>,
    vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv4; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vUv4 = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform vec4 uAt[${n}]; uniform vec4 uC[${n}]; varying vec4 vUv4; varying vec3 vW;${ON}${NOISE}
      void main() {
        vec3 eye = vW - cameraPosition; float far = length(eye); eye /= far;
        vec2 p = vW.xz;
        vec2 flow = vec2(n2(p * 0.55 + uTime * vec2(0.12, 0.2)) - 0.5, n2(p * 0.6 + 11.0 - uTime * vec2(0.16, 0.1)) - 0.5) + 0.5 * vec2(n2(p * 1.9 + uTime * 0.4) - 0.5, n2(p * 2.1 + 5.0 - uTime * 0.35) - 0.5);
        float calm = 1.0 / (1.0 + far * 0.012);
        vec3 up = normalize(vec3(flow.x * 0.09 * calm, 1.0, flow.y * 0.09 * calm));
        vec3 r = reflect(eye, up); r.y = abs(r.y);
        float graze = pow(1.0 - max(0.0, -eye.y), 3.0);
        vec3 c = mix(vec3(0.010, 0.020, 0.042), vec3(0.075, 0.095, 0.19), 0.25 + 0.75 * graze);
        #ifdef MIRROR
          vec2 uv = vUv4.xy / vUv4.w + flow * vec2(0.022, 0.05) * calm;
          c += texture2D(tDiffuse, uv).rgb * vec3(0.72, 0.76, 0.86) * mix(0.42, 0.95, graze);
        #endif
        for (int i = 0; i < ${n}; i++) {
          vec3 d = uAt[i].xyz - vW; float l = length(d); d /= l;
          // near in bearing, loose in height: that is what makes a streak
          float side = (d.x * r.z - d.z * r.x) / max(0.08, length(r.xz)) * l / uAt[i].w;
          float high = (d.y - r.y) * 3.2;
          float a = exp(-side * side * 1.6) * exp(-high * high) * lightOn(uC[i].w, uAt[i].xz);
          c += uC[i].rgb * a * (0.45 + 0.75 * n2(vec2(p.x * 1.4 + flow.x * 3.0, p.y * 1.4) + uTime * 0.3)) * ${mirror ? "0.34" : "0.62"};
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  };
  const col = new THREE.Color();
  const own = { uAt: { value: glints.map((l) => new THREE.Vector4(...l.p, l.w)) }, uC: { value: glints.map((l) => (col.set(l.c), new THREE.Vector4(col.r, col.g, col.b, l.zone))) }, ...L };
  let mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  if (mirror) {
    const r = new Reflector(g, { shader, textureWidth: 768, textureHeight: 768, clipBias: 0.02, multisample: 0 });
    mesh = r as unknown as typeof mesh;
    mesh.material.defines = { MIRROR: 1 };
    Object.assign(mesh.material.uniforms, own);
  } else mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...shader, uniforms: { ...own, textureMatrix: { value: new THREE.Matrix4() }, tDiffuse: { value: null } } }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = WATER;
  return mesh;
}

/* ───────────── the globe ───────────── */

/** The painted dusk inside the glass, the glass itself, and the dark room it stands in. */
export function makeGlobe(low: boolean) {
  const group = new THREE.Group();
  const uGlow = { value: 0 };
  const inside = new THREE.Mesh(
    new THREE.SphereGeometry(GLASS.r, 64, 40, 0, Math.PI * 2, 0, 1.82),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uTime: U.uTime, uGlow },
      vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTime, uGlow; varying vec3 vD;${NOISE}
        void main() {
          vec3 d = normalize(vD); float h = d.y + 0.17;
          vec3 c = mix(vec3(0.075, 0.085, 0.180), vec3(0.012, 0.020, 0.062), smoothstep(0.0, 0.62, h));
          // the last of the daylight in the west, and the city's own glow once it is lit
          c += vec3(0.24, 0.10, 0.10) * exp(-max(h, 0.0) * 6.0) * pow(max(0.0, dot(normalize(d.xz + 1e-4), vec2(-0.8, -0.6))), 2.0);
          c += vec3(0.115, 0.062, 0.028) * uGlow * exp(-max(h, 0.0) * 5.0);
          float cloud = smoothstep(0.48, 0.8, n2(d.xz * 4.0 / (0.25 + max(h, 0.0)) + uTime * 0.01) * 0.6 + n2(d.xz * 9.0 / (0.25 + max(h, 0.0))) * 0.4);
          c = mix(c, c * 1.25 + vec3(0.012, 0.012, 0.022), cloud * 0.6 * smoothstep(0.02, 0.2, h));
          vec3 g = d * 80.0, cell = floor(g); float s = h1(dot(cell, vec3(1.0, 57.0, 113.0)));
          float dot_ = smoothstep(0.2, 0.02, length(fract(g) - 0.5));
          c += step(0.945, s) * dot_ * (0.5 + 0.2 * sin(uTime * 1.2 + s * 900.0)) * smoothstep(0.1, 0.35, h) * (1.0 - cloud);
          gl_FragColor = vec4(c, 1.0);
        }`,
    })
  );
  inside.position.y = GLASS.y;
  inside.renderOrder = -2;
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(GLASS.r + 0.4, 72, 48, 0, Math.PI * 2, 0, 1.82),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 vN, vE; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = -v.xyz; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec3 vN, vE; void main() { vec3 n = normalize(vN), e = normalize(vE); float rim = pow(1.0 - max(0.0, dot(n, e)), 3.0);
        // two windows of the room, mirrored in the glass
        vec3 r = reflect(-e, n); float w = smoothstep(0.07, 0.0, abs(r.x + 0.52)) * smoothstep(0.16, 0.05, abs(r.y - 0.55)) + 0.5 * smoothstep(0.04, 0.0, abs(r.x + 0.36)) * smoothstep(0.14, 0.05, abs(r.y - 0.57));
        gl_FragColor = vec4(vec3(0.62, 0.74, 1.0) * (0.35 + rim) + vec3(1.0, 0.86, 0.66) * w, clamp(rim * 0.62 + w * 0.16 + 0.015, 0.0, 0.8)); }`,
    })
  );
  glass.position.y = GLASS.y;
  glass.renderOrder = 6;
  // a dark room full of soft, far-off fairy lights
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(620, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vD;${NOISE}
        void main() { vec3 d = normalize(vD); vec3 c = mix(vec3(0.050, 0.022, 0.016), vec3(0.020, 0.014, 0.022), smoothstep(-0.4, 0.5, d.y));
          vec2 q = vec2(atan(d.x + d.z, d.x - d.z) * 5.0, d.y * 7.0);
          for (int i = 0; i < 2; i++) { vec2 cell = floor(q), f = fract(q) - 0.5; float h = h2(cell + float(i) * 17.0); vec2 o = vec2(h1(h * 91.0), h1(h * 53.0)) * 0.5 - 0.25; float r = 0.11 + 0.14 * h1(h * 7.0);
            float ring = smoothstep(r, r - 0.05, length(f - o)); c += step(0.52, h) * ring * mix(vec3(0.34, 0.16, 0.05), vec3(0.30, 0.05, 0.04), step(0.86, h)) * (0.35 + 0.4 * smoothstep(r - 0.09, r, length(f - o))); q = q * 1.43 + 3.7; }
          gl_FragColor = vec4(c, 1.0); }`,
    })
  );
  room.renderOrder = -3;
  // the turned wooden foot, with a brass band
  const n = low ? 48 : 96;
  const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), n);
  const wood = new THREE.Mesh(lathe([[GLASS.r - 3, -0.4], [98.5, -0.9], [100.5, -2.6], [100, -5], [97.5, -7], [101, -9], [106, -13], [109, -20], [109, -25], [112, -27], [112, -31]]), new THREE.MeshStandardMaterial({ color: "#5a2f1c", roughness: 0.38, emissive: "#2a1208", emissiveIntensity: 0.55 }));
  const brass = new THREE.Mesh(lathe([[109.3, -20.4], [110.4, -21], [110.4, -24], [109.3, -24.6]]), new THREE.MeshStandardMaterial({ color: "#d9a441", roughness: 0.3, metalness: 0.8, emissive: "#6a4210", emissiveIntensity: 0.7 }));
  const table = new THREE.Mesh(new THREE.CircleGeometry(420, 48).rotateX(-Math.PI / 2).translate(0, -31, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vP;${NOISE} void main() { float r = length(vP); float grain = n2(vec2(vP.x * 0.05, vP.y * 1.1)) * 0.5 + n2(vec2(vP.x * 0.12, vP.y * 3.1)) * 0.5; vec3 c = mix(vec3(0.055, 0.024, 0.013), vec3(0.11, 0.05, 0.025), grain) * (0.45 + 0.9 * exp(-max(0.0, r - 112.0) / 60.0)) * smoothstep(104.0, 135.0, r); gl_FragColor = vec4(c, smoothstep(400.0, 190.0, r)); }`,
  }));
  group.add(room, table, inside, wood, brass, glass);
  return { group, uGlow, glass, outside: [room, table, wood, brass], disc: DISC };
}
