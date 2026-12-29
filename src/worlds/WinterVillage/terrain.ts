import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FIX, Kit } from "./kit";
import { OPENING } from "./timeline";
import { BLOCKS, CROSSINGS, INNER, OUTER, PAVE, RAIL, RINK, RUNWAY, TARMAC, Y, hill, nearest, rrect, type Loop } from "./plan";

/** The valley, its mountains, roads, kerbs, crossings, square, ice and railway track. */

const noShadow = <T extends THREE.Object3D>(o: T) => ((o.receiveShadow = true), o);
const snowMat = new THREE.MeshStandardMaterial({ color: "#f6f9ff", roughness: 0.95 });

function shape(loop: Loop, n = 160) {
  const pts = Array.from({ length: n }, (_, i) => loop.at((i / n) * loop.length)).map((p) => new THREE.Vector2(p.x, -p.z));
  return new THREE.Shape(pts);
}
/** A flat slab with an upstanding edge, its top at `top`. */
function slab(s: THREE.Shape, top: number, thick: number, mat: THREE.Material) {
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, top - thick, 0);
  return noShadow(new THREE.Mesh(g, mat));
}

const KERB = 0.26;
/** The rim of a rounded block: inwards for a positive width, outwards for a negative one. */
function lip(a: number, b: number, c: number, d: number, r: number, w: number) {
  const edge = (k: number) => shape(rrect(a + k, b + k, c - k, d - k, r - k));
  const [outer, inner] = w > 0 ? [edge(0), edge(w)] : [edge(w), edge(0)];
  outer.holes.push(inner);
  return new THREE.ExtrudeGeometry(outer, { depth: 0.2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, Y.pave + 0.025 - 0.2, 0);
}

export function makeGround(low: boolean) {
  const group = new THREE.Group();
  // the valley and its mountains are one sheet of snow, with bare rock where it is steep
  const n = low ? 130 : 220;
  const g = new THREE.PlaneGeometry(820, 720, Math.round(n * 1.14), n).rotateX(-Math.PI / 2).translate(-50, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const [col, nor] = [new Float32Array(p.count * 3), g.attributes.normal];
  const [snow, rock, c] = [new THREE.Color("#f6f9ff"), new THREE.Color("#7f8da6"), new THREE.Color()];
  for (let i = 0; i < p.count; i++) {
    c.lerpColors(snow, rock, THREE.MathUtils.smoothstep(1 - nor.getY(i), 0.24, 0.42) * THREE.MathUtils.smoothstep(p.getY(i), 14, 34));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  group.add(noShadow(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))));

  // before the village is built the streets are only a faint drawing under the snow
  const white = new THREE.Color("#f6f9ff");
  const inked: { m: THREE.MeshStandardMaterial; full: THREE.Color; faint: number }[] = [];
  const ink = <T extends THREE.MeshStandardMaterial>(m: T, faint: number) => (inked.push({ m, full: m.color.clone(), faint }), m);
  /** Things that come up out of the snow: how far down each starts. */
  const rising: { o: THREE.Object3D; from: number }[] = [];
  const road = new THREE.MeshStandardMaterial({ color: "#8492a8", roughness: 0.7 });
  const pave = new THREE.MeshStandardMaterial({ color: "#c9d3e1", roughness: 0.9 });
  ink(road, 0.16);
  ink(pave, 0.1);
  const tarmac = rrect(TARMAC.x0, TARMAC.z0, TARMAC.x1, TARMAC.z1, TARMAC.r);
  group.add(slab(shape(tarmac), Y.road, 0.5, road));
  const ring = shape(rrect(TARMAC.x0 - PAVE, TARMAC.z0 - PAVE, TARMAC.x1 + PAVE, TARMAC.z1 + PAVE, TARMAC.r + PAVE));
  ring.holes.push(shape(tarmac));
  group.add(slab(ring, Y.pave, 0.5, pave));
  // kerbstones: a paler lip along every edge a car could meet, all in one shape
  const lips = [lip(TARMAC.x0, TARMAC.z0, TARMAC.x1, TARMAC.z1, TARMAC.r, -KERB)];
  for (const { box: [a, b, c1, d], paved } of BLOCKS) {
    group.add(slab(shape(rrect(a, b, c1, d, 4)), Y.pave, 0.5, pave));
    lips.push(lip(a, b, c1, d, 4, KERB));
    if (!paved) group.add(slab(shape(rrect(a + PAVE, b + PAVE, c1 - PAVE, d - PAVE, 2.6), 100), Y.lawn, 0.5, snowMat));
  }
  // the corners leave a few slivers without a direction; one such pixel would turn the whole glowing picture black
  const edge = mergeGeometries(lips);
  const way = edge.attributes.normal;
  for (let i = 0; i < way.count; i++) if (!(Math.hypot(way.getX(i), way.getY(i), way.getZ(i)) > 0.5)) way.setXYZ(i, 0, 1, 0);
  const kerbs = noShadow(new THREE.Mesh(edge, new THREE.MeshStandardMaterial({ color: "#e3e9f2", roughness: 0.85 })));
  rising.push({ o: kerbs, from: -0.16 });
  group.add(kerbs);
  // the round square: rings of paler stone, the tree's bed of snow
  const round = (r0: number, r1: number, y: number, mat: THREE.Material) => {
    const s = new THREE.Shape().absarc(0, 0, r1, 0, Math.PI * 2);
    if (r0) s.holes.push(new THREE.Path().absarc(0, 0, r0, 0, Math.PI * 2));
    const m = noShadow(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 72 }).rotateX(-Math.PI / 2).translate(0, y - 0.2, 0), mat));
    group.add(m);
    rising.push({ o: m, from: -0.2 });
  };
  const pale = new THREE.MeshStandardMaterial({ color: "#dfe6f0", roughness: 0.9 });
  for (const r of [8.6, 11.2, 25.6]) round(r, r + 0.55, Y.pave + 0.03, pale);
  round(0, 6.6, Y.pave + 0.16, snowMat);
  // white dashes down the middle of both rings
  const dash = new Kit();
  for (const loop of [OUTER, INNER])
    for (let s = 0; s < loop.length; s += 5) {
      const q = loop.at(s);
      if (CROSSINGS.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < 2.6)) continue;
      dash.box(1.7, 0.02, 0.14, q.x, Y.road + 0.012, q.z, "#e8eef7", FIX, 0, [0, -Math.atan2(q.dz, q.dx), 0]);
    }
  // zebra crossings, their bars lying the way the cars drive
  for (const c of CROSSINGS)
    for (let i = -2; i <= 2; i++) dash.box(c.over === "x" ? 0.58 : 2.4, 0.02, c.over === "x" ? 2.4 : 0.58, c.x + (c.over === "x" ? i * 1.12 : 0), Y.road + 0.012, c.z + (c.over === "x" ? 0 : i * 1.12), "#f4f7fc", FIX);
  for (let x = RUNWAY.x0 + 4; x < RUNWAY.x1; x += 7) dash.box(3, 0.02, 0.24, x, 0.092, RUNWAY.z, "#c23a4b", FIX);
  const lines = noShadow(new THREE.Mesh(dash.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
  const strip = new THREE.Mesh(new THREE.BoxGeometry(RUNWAY.x1 - RUNWAY.x0, 0.4, RUNWAY.half * 2 - 1.4).translate(0, 0.08 - 0.2, RUNWAY.z), pave);
  rising.push({ o: lines, from: -0.09 }, { o: strip, from: -0.3 });
  group.add(lines, noShadow(strip));

  // ice, with a snowy rim
  const ice = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.1, 64).scale(RINK.rx, 1, RINK.rz).translate(RINK.x, Y.pave + 0.02, RINK.z), new THREE.MeshPhysicalMaterial({ color: "#a9d2ee", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12 }));
  const rim: THREE.Vector3[] = Array.from({ length: 72 }, (_, i) => new THREE.Vector3(RINK.x + Math.cos((i / 72) * 6.2832) * (RINK.rx + 0.4), Y.pave + 0.1, RINK.z + Math.sin((i / 72) * 6.2832) * (RINK.rz + 0.4)));
  const bank = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 110, 0.36, 8, true), snowMat);
  bank.castShadow = true;
  rising.push({ o: ice, from: -0.3 }, { o: bank, from: -0.8 });
  group.add(noShadow(ice), noShadow(bank));

  // rails and sleepers, laid both ways round from the station until they meet
  const start = nearest(RAIL, 0, 92);
  const steel = new THREE.MeshStandardMaterial({ color: "#5c6575", roughness: 0.45, metalness: 0.5 });
  const rails = [-0.72, 0.72].flatMap((off) => [-1, 1].map((way) => {
    const pts = Array.from({ length: 101 }, (_, i) => RAIL.at(start + (way * i * RAIL.length) / 200)).map((q) => new THREE.Vector3(q.x - q.dz * off, 0.31, q.z + q.dx * off));
    const m = noShadow(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 300, 0.07, 5), steel));
    group.add(m);
    return m;
  }));
  const count = Math.floor(RAIL.length / 0.9);
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.2, 2.3), new THREE.MeshStandardMaterial({ color: "#6b5140", roughness: 1 }), count);
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const q = RAIL.at(start + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * RAIL.length) / count);
    sleepers.setMatrixAt(i, m.makeRotationY(-Math.atan2(q.dz, q.dx)).setPosition(q.x, 0.13, q.z));
  }
  sleepers.frustumCulled = false;
  group.add(noShadow(sleepers));

  let last = -1;
  /** Draws the ground as it is at this second of the opening. */
  const set = (clock: number) => {
    const { emerge: [a, b], dress } = OPENING;
    const now = Math.min(clock, dress + 3);
    if (now === last) return;
    last = now;
    const f = THREE.MathUtils.smootherstep(now, a, b);
    for (const { m, full, faint } of inked) m.color.lerpColors(white, full, faint + (1 - faint) * f);
    for (const { o, from } of rising) {
      o.position.y = from * (1 - f);
      o.visible = f > 0;
    }
    const laid = THREE.MathUtils.smoothstep(now, dress, dress + 2.6);
    sleepers.count = Math.floor(count * Math.min(1, laid * 1.05));
    for (const r of rails) r.geometry.setDrawRange(0, Math.floor((r.geometry.index!.count / 30) * Math.max(0, laid * 1.05 - 0.05)) * 30);
  };
  return { group, set };
}
