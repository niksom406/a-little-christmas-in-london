import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Everything small that is modelled in 3D: ornaments, presents, stockings, and the room they reflect. No assets to load. */
export const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** What shiny things reflect: dark wood, the fire low right, the snowy window left, and hundreds of fairy lights. */
export function roomLight(renderer: THREE.WebGLRenderer, size = 256) {
  const rnd = random(7);
  const glow = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: "#2a140a", side: THREE.BackSide })));
  const panel = (x: number, y: number, z: number, w: number, h: number, c: string, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(c, k));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(9, -4, 8, 7, 5, "#ff8a30", 5);
  panel(-9, 4, 9, 2.6, 6, "#7fa2e0", 2.6);
  panel(-6, 5, 11.5, 2.6, 6, "#7fa2e0", 2.6);
  panel(4, 10, 8, 8, 4, "#ffd9a0", 4);
  panel(0, -14, 2, 20, 20, "#5a2412", 0.7);
  panel(-3, 2, -14, 12, 8, "#ffb060", 2);
  const dot = new THREE.SphereGeometry(1, 8, 6);
  const warm = glow("#ffc36a", 16);
  for (let i = 0; i < 260; i++) {
    const m = new THREE.Mesh(dot, warm);
    m.scale.setScalar(0.1 + rnd() * 0.14);
    m.position.setFromSphericalCoords(15, Math.acos(2 * rnd() - 1), rnd() * 6.283);
    room.add(m);
  }
  const p = new THREE.PMREMGenerator(renderer);
  const target = p.fromScene(room, 0, 0.1, 100, { size });
  p.dispose();
  room.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
  return target.texture;
}

const M = (color: THREE.ColorRepresentation, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.4, side: THREE.DoubleSide, ...o });
const metal = (c: string, roughness = 0.16, metalness = 1) => M(c, { metalness, roughness, clearcoat: 1, clearcoatRoughness: 0.04 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
};
const G = (...c: THREE.Object3D[]) => new THREE.Group().add(...c);
const gold = metal("#f0b850", 0.2);
const cap = metal("#d9a441", 0.3);
const satin = M("#b8142a", { roughness: 0.36, sheen: 1, sheenColor: new THREE.Color("#ff8a80"), sheenRoughness: 0.4 });

const hanger = (y: number, s = 1) => {
  const g = G(
    mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 24), cap),
    mesh(new THREE.TorusGeometry(0.19, 0.02, 8, 30).rotateX(Math.PI / 2), cap, 0, -0.07),
    mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 22), cap, 0, 0.15)
  );
  g.position.y = y;
  g.scale.setScalar(s);
  return g;
};
/** A surface from a formula of (u, v), both 0 to 1. */
const surface = (f: (u: number, v: number) => number[], U = 44, V = 10) => {
  const p: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) p.push(...f(i / U, j / V));
  for (let i = 0; i < U; i++)
    for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j;
      const b = a + V + 1;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};
const bauble = (m: THREE.Material, trim?: THREE.Material) => {
  const g = G(mesh(new THREE.SphereGeometry(0.86, 56, 40), m, 0, -0.12), hanger(0.79));
  if (trim) for (const y of [-0.2, 0.2]) g.add(mesh(new THREE.TorusGeometry(Math.sqrt(0.865 ** 2 - y * y), 0.014, 6, 80).rotateX(Math.PI / 2), trim, 0, y - 0.12));
  g.rotation.x = 0.16;
  return g;
};
/** A tied satin bow: two loops that open towards you, two tails with a notch, a knot. */
export const bow = (m: THREE.Material = satin) => {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    g.add(
      new THREE.Mesh(
        surface((u, v) => {
          const t = u * Math.PI;
          const a = Math.sin(t);
          const h = 0.1 + 0.34 * a ** 0.8;
          const k = v * 2 - 1;
          return [s * (0.02 + 0.92 * a ** 0.75), 0.2 * a + k * h + 0.03 * Math.sin(k * 7) * (1 - a), 0.36 * Math.sin(2 * t) + 0.1 * (1 - k * k) * a + 0.025 * Math.sin(k * 9) * (1 - a)];
        }),
        m
      ),
      new THREE.Mesh(
        surface((u, v) => {
          const k = v * 2 - 1;
          const w = 0.08 + 0.13 * u;
          const notch = u > 0.86 ? (u - 0.86) * 1.3 * (1 - Math.abs(k)) : 0;
          return [s * (0.04 + 0.5 * u ** 1.1) + k * w, -0.05 - 0.95 * (u - notch) + k * s * 0.07, 0.1 * Math.sin(u * 5) + 0.03 * Math.sin(k * 5 + u * 3)];
        }),
        m
      )
    );
  }
  const knot = mesh(new THREE.SphereGeometry(0.17, 24, 18), m, 0, 0, 0.12);
  knot.scale.set(1, 1.15, 0.8);
  g.add(knot);
  return g;
};

/** The ornaments, each about 2 units tall with its hook near y = 1. */
export const ORNAMENTS: Record<string, () => THREE.Object3D> = {
  red: () => bauble(metal("#d4142a", 0.12, 0.55)),
  gold: () => bauble(metal("#e8a63a", 0.26), cap),
  silver: () => bauble(metal("#dfe5ee", 0.12, 0.75), metal("#ffffff", 0.3)),
  glass: () => bauble(M("#5cc3ee", { roughness: 0.03, transparent: true, opacity: 0.5, clearcoat: 1, envMapIntensity: 1.8, metalness: 0.25, side: THREE.FrontSide })),
  bow: () => {
    const b = bow();
    b.position.y = 0.32;
    return b;
  },
  star: () => {
    const p: number[] = [];
    const pt = (i: number) => {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const q = i % 2 ? 0.42 : 1;
      return [Math.cos(a) * q, Math.sin(a) * q, 0];
    };
    for (let i = 0; i < 10; i++) p.push(0, 0, 0.3, ...pt(i), ...pt(i + 1), 0, 0, -0.3, ...pt(i + 1), ...pt(i));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    const m = metal("#ffc957", 0.22);
    m.emissive = new THREE.Color("#7a4a08");
    const o = mesh(g, m, 0, -0.05);
    o.rotation.set(0.12, 0.3, 0.06);
    return o;
  },
  snowflake: () => {
    const ice = M("#eaf4ff", { roughness: 0.18, clearcoat: 1, emissive: "#5a7fae", emissiveIntensity: 0.35 });
    const g = new THREE.Group();
    const rod = (l: number, w: number, x: number, y: number, a: number, to: THREE.Group) => {
      const o = mesh(new THREE.CapsuleGeometry(w, l, 3, 8), ice, x, y);
      o.rotation.z = a;
      o.scale.z = 0.7;
      to.add(o);
    };
    for (let i = 0; i < 6; i++) {
      const arm = new THREE.Group();
      rod(0.86, 0.045, 0, 0.47, 0, arm);
      for (const [y, l] of [[0.36, 0.2], [0.58, 0.28], [0.8, 0.16]]) for (const s of [-1, 1]) rod(l, 0.034, s * l * 0.4, y + l * 0.36, -s * 0.85, arm);
      arm.rotation.z = (i * Math.PI) / 3;
      g.add(arm);
    }
    g.add(mesh(new THREE.OctahedronGeometry(0.17), ice));
    g.rotation.y = 0.35;
    g.scale.setScalar(0.93);
    return g;
  },
  candy: () => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff6ee";
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = "#cc1024";
    for (const o of [-64, 0, 64]) {
      x.beginPath();
      x.moveTo(o, 0);
      x.lineTo(o + 30, 0);
      x.lineTo(o + 94, 64);
      x.lineTo(o + 64, 64);
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(9, 1);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(0.3, -1 + i * 0.145, 0));
    for (let i = 1; i <= 14; i++) {
      const a = (i / 14) * 3.5;
      pts.push(new THREE.Vector3(-0.05 + 0.35 * Math.cos(a), 0.45 + 0.42 * Math.sin(a), 0));
    }
    const g = G(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.13, 16), M("#fff", { map: t, roughness: 0.14, clearcoat: 1 })));
    const end = M("#fff6ee", { roughness: 0.14, clearcoat: 1 });
    for (const q of [pts[0], pts[pts.length - 1]]) g.add(mesh(new THREE.SphereGeometry(0.13, 16, 12), end, q.x, q.y));
    const b = bow(M("#1f6b45", { roughness: 0.4, sheen: 1 }));
    b.scale.setScalar(0.36);
    b.position.set(0.3, 0.05, 0.16);
    g.add(b);
    g.rotation.z = -0.12;
    g.position.x = -0.1;
    g.scale.setScalar(0.9);
    return g;
  },
  pinecone: () => {
    const rnd = random(11);
    const g = G(hanger(0.86, 0.7), mesh(new THREE.SphereGeometry(0.42, 16, 12).scale(1, 1.6, 1), M("#3a1f10", { roughness: 0.9 }), 0, -0.06));
    const n = 130;
    const scale = new THREE.SphereGeometry(1, 10, 7);
    const wood = new THREE.InstancedMesh(scale, M("#ffffff", { roughness: 0.6 }), n);
    const snow = new THREE.InstancedMesh(scale, M("#f4f8ff", { roughness: 0.7 }), n);
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const a = i * 2.39996;
      const y = 0.68 - 1.55 * u;
      const w = 0.56 * Math.sin(Math.PI * (0.13 + 0.8 * u)) ** 0.75;
      o.position.set(Math.cos(a) * w, y, Math.sin(a) * w);
      o.scale.set(0.13, 0.035, 0.17);
      o.lookAt(Math.cos(a) * 3, y - 1.1, Math.sin(a) * 3);
      o.updateMatrix();
      wood.setMatrixAt(i, o.matrix);
      wood.setColorAt(i, new THREE.Color("#5e3418").offsetHSL(0, 0, (rnd() - 0.5) * 0.09));
      if (rnd() < 0.55 - 0.45 * u) {
        o.position.set(Math.cos(a) * (w + 0.1), y - 0.008, Math.sin(a) * (w + 0.1));
        o.scale.set(0.085, 0.03, 0.07);
        o.updateMatrix();
        snow.setMatrixAt(k++, o.matrix);
      }
    }
    snow.count = k;
    g.add(wood, snow);
    g.rotation.x = 0.15;
    return g;
  },
  bell: () => {
    const pr = [[0, 0.62], [0.16, 0.61], [0.3, 0.52], [0.38, 0.34], [0.43, 0.05], [0.52, -0.28], [0.68, -0.52], [0.82, -0.62], [0.84, -0.67], [0.78, -0.68], [0.6, -0.5], [0.4, -0.1]].map(([x, y]) => new THREE.Vector2(x, y));
    const g = G(
      mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(50), 60), gold),
      mesh(new THREE.SphereGeometry(0.17, 20, 14), cap, 0, -0.72),
      mesh(new THREE.TorusGeometry(0.475, 0.018, 6, 60).rotateX(Math.PI / 2), cap, 0, -0.12),
      mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 22), cap, 0, 0.7)
    );
    const b = bow();
    b.scale.setScalar(0.42);
    b.position.set(0, 0.6, 0.3);
    g.add(b);
    g.rotation.set(0.12, 0, 0.1);
    return g;
  },
  present: () => {
    const g = G(
      mesh(new RoundedBoxGeometry(1.15, 1, 1.15, 3, 0.05), M("#a5121f", { roughness: 0.34, clearcoat: 0.6 }), 0, -0.3),
      mesh(new THREE.BoxGeometry(0.22, 1.012, 1.162), gold, 0, -0.3),
      mesh(new THREE.BoxGeometry(1.162, 1.012, 0.22), gold, 0, -0.3)
    );
    const b = bow(gold);
    b.scale.set(0.55, 0.5, 0.55);
    b.position.set(0, 0.38, 0.05);
    g.add(b);
    g.rotation.set(0.3, 0.55, 0);
    g.scale.setScalar(0.86);
    return g;
  },
};

/** A visitor's photo in a cream frame, printed on both sides, with a bow on top. */
export function polaroid(map: THREE.Texture | null) {
  const pic = new THREE.MeshStandardMaterial(map ? { map, roughness: 0.5, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.22 } : { color: "#b9a688" });
  const g = G(mesh(new RoundedBoxGeometry(1.7, 2.02, 0.06, 2, 0.03), M("#efe0c4", { roughness: 0.6 }), 0, -0.25));
  for (const s of [1, -1]) {
    const p = mesh(new THREE.PlaneGeometry(1.46, 1.46), pic, 0, -0.12, s * 0.034);
    if (s < 0) p.rotation.y = Math.PI;
    g.add(p);
  }
  const b = bow();
  b.scale.setScalar(0.5);
  b.position.set(0, 0.82, 0.06);
  g.add(b);
  return g;
}

/** A wrapped present 1 unit wide standing on y = 0, as a box and a lid. */
export function gift(wrap: string, tie: string, shiny: boolean) {
  const paper = M(wrap, { roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4, specularIntensity: 0.5, metalness: shiny ? 0.5 : 0 });
  const ribbon = M(tie, { roughness: 0.34, sheen: 1, metalness: tie === "#E8BD75" ? 0.55 : 0 });
  const inside = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffcf7a").multiplyScalar(1.6) });
  const box = G(
    mesh(new RoundedBoxGeometry(0.94, 0.7, 0.94, 4, 0.02), paper, 0, 0.35),
    mesh(new THREE.BoxGeometry(0.17, 0.698, 0.948), ribbon, 0, 0.352),
    mesh(new THREE.BoxGeometry(0.948, 0.698, 0.17), ribbon, 0, 0.352),
    mesh(new THREE.BoxGeometry(0.86, 0.01, 0.86), inside, 0, 0.7)
  );
  const b = bow(ribbon);
  b.scale.set(0.42, 0.38, 0.42);
  b.position.set(0, 1.03, 0.05);
  const lid = G(
    mesh(new RoundedBoxGeometry(1.02, 0.2, 1.02, 4, 0.025), paper, 0, 0.75),
    mesh(new THREE.BoxGeometry(0.17, 0.206, 1.03), ribbon, 0, 0.75),
    mesh(new THREE.BoxGeometry(1.03, 0.206, 0.17), ribbon, 0, 0.75),
    b
  );
  return { box, lid };
}

/** A hand-knitted stocking with a fleece cuff; its loop is centred on (0, 0) and it hangs down 2 units. */
export function stocking(color: string, pattern: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 768;
  const x = c.getContext("2d")!;
  x.fillStyle = color;
  x.fillRect(0, 0, 512, 768);
  const pale = color === "#e9dfca" ? "#A92332" : "#f4ecdc";
  x.fillStyle = pale;
  if (pattern === "stripes") for (let y = 0; y < 768; y += 96) x.fillRect(0, y, 512, 42);
  if (pattern === "tartan") {
    for (const [col, w, step, o] of [["#0d2b22", 34, 128, 0.7], ["#e8bd75", 5, 128, 0.9], [pale, 4, 128, 0.8]] as const) {
      x.fillStyle = col;
      x.globalAlpha = o;
      const at = w === 34 ? 20 : w === 5 ? 92 : 72;
      for (let y = 0; y < 768; y += step) x.fillRect(0, y + at, 512, w);
      for (let q = 0; q < 512; q += step) x.fillRect(q + at, 0, w, 768);
    }
    x.globalAlpha = 1;
  }
  if (pattern === "snowflakes") {
    // stitched flakes: squares on the knitting grid
    const flake = ["0010100", "1010101", "0101010", "1110111", "0101010", "1010101", "0010100"];
    for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) flake.forEach((row, j) => [...row].forEach((v, i) => v === "1" && x.fillRect(q * 140 + (r % 2) * 70 + i * 11 - 10, r * 128 + j * 11 + 30, 10, 10)));
  }
  // knitting: rows of little v stitches
  const k = document.createElement("canvas");
  k.width = k.height = 64;
  const g2 = k.getContext("2d")!;
  g2.fillStyle = "#222";
  g2.fillRect(0, 0, 64, 64);
  g2.lineWidth = 9;
  g2.lineCap = "round";
  for (let r = -1; r < 3; r++) for (let q = 0; q < 2; q++) {
    g2.strokeStyle = "#fff";
    g2.beginPath();
    g2.moveTo(q * 32 + 4, r * 32 + 6);
    g2.lineTo(q * 32 + 16, r * 32 + 30);
    g2.lineTo(q * 32 + 28, r * 32 + 6);
    g2.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const knit = new THREE.CanvasTexture(k);
  knit.wrapS = knit.wrapT = THREE.RepeatWrapping;
  knit.repeat.set(16, 26);
  const s = new THREE.Shape();
  s.moveTo(-0.3, -0.3);
  s.lineTo(0.3, -0.3);
  s.bezierCurveTo(0.31, -0.8, 0.3, -1.05, 0.38, -1.2);
  s.bezierCurveTo(0.5, -1.36, 0.82, -1.38, 0.86, -1.6);
  s.bezierCurveTo(0.9, -1.86, 0.62, -1.93, 0.3, -1.9);
  s.bezierCurveTo(-0.06, -1.88, -0.36, -1.8, -0.36, -1.45);
  s.bezierCurveTo(-0.36, -1.1, -0.3, -0.8, -0.3, -0.3);
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelThickness: 0.13, bevelSize: 0.07, bevelOffset: -0.05, bevelSegments: 10, curveSegments: 40 });
  const pos = body.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + 0.45) / 1.4;
    uv[i * 2 + 1] = (pos.getY(i) + 2) / 2;
  }
  body.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  body.deleteAttribute("normal");
  body.computeVertexNormals();
  const g = G(mesh(body, M("#ffffff", { map, roughness: 0.95, bumpMap: knit, bumpScale: 3, sheen: 0.6, sheenColor: new THREE.Color(color), sheenRoughness: 0.6 }), 0, 0, -0.05));
  // the cuff: a soft roll covered in fleece
  const rnd = random(5);
  g.add(mesh(new RoundedBoxGeometry(0.8, 0.34, 0.42, 6, 0.15), M("#efe6d6", { roughness: 1 }), 0, -0.32));
  const tuft = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 5), M("#fbf4e8", { roughness: 1 }), 1300);
  const o = new THREE.Object3D();
  for (let i = 0; i < 1300; i++) {
    // evenly round a rounded rectangle, 0.8 by 0.42
    const w = rnd() * 2.44;
    const f = w % 1.22;
    const side = w < 1.22 ? 1 : -1;
    const [px, pz] = f < 0.8 ? [f - 0.4, 0.21 * (1 - 0.35 * ((f - 0.4) / 0.4) ** 6)] : [0.4 * (1 - 0.18 * ((f - 1.01) / 0.21) ** 4), f - 1.01];
    const v = rnd() * 2 - 1;
    const pinch = 1 - 0.14 * v ** 4;
    o.position.set(px * side * pinch, -0.32 + v * 0.17, pz * side * pinch);
    o.scale.setScalar(0.7 + rnd() * 0.8);
    o.updateMatrix();
    tuft.setMatrixAt(i, o.matrix);
  }
  g.add(tuft);
  const loop = mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 24), M(color, { roughness: 0.8 }), 0.02, -0.08, 0);
  loop.scale.set(0.7, 1.3, 1);
  g.add(loop);
  return g;
}
