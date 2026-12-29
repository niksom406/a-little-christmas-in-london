import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { flake, rng } from "@/lib/materials";
import type { V3 } from "./plan";
import { ROOM } from "./plan";

/**
 * What the living room is made of. A `Joiner` collects shapes by surface and turns each surface into one mesh, so the
 * whole house is a dozen draw calls. Every pattern is drawn here in code, in metres, and runs along the grain of its part.
 */
export type Surface = "oak" | "boards" | "plaster" | "stone" | "brick" | "paint" | "brass" | "iron" | "velvet" | "tartan" | "wool" | "matt" | "lacquer" | "wax";

/* ───────────── patterns ───────────── */

type Draw = (g: CanvasRenderingContext2D, r: () => number, w: number, h: number) => void;
function canvas(w: number, h: number, seed: number, draw: Draw, colour = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, rng(seed), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Soft blotches that join up at the edges. */
const mottle = (g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, size: number, dark: string, light: string) => {
  for (let i = 0; i < n; i++) {
    const [x, y, s] = [r() * w, r() * h, size * (0.4 + r())];
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (x + dx < -s || x + dx > w + s || y + dy < -s || y + dy > h + s) continue;
      const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
      q.addColorStop(0, i % 2 ? dark : light);
      q.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = q;
      g.fillRect(x + dx - s, y + dy - s, s * 2, s * 2);
    }
  }
};
/** Long wood grain from left to right, with a few knots. */
const grain: Draw = (g, r, w, h) => {
  g.fillStyle = "#d2cbc2";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const y = r() * h;
    g.strokeStyle = r() > 0.42 ? `rgba(58,36,18,${0.05 + r() * 0.13})` : `rgba(255,240,214,${0.04 + r() * 0.1})`;
    g.lineWidth = 0.6 + r() * 2.6;
    const [a, b] = [(r() - 0.5) * 12, (r() - 0.5) * 12];
    for (const dy of [-h, 0, h]) {
      g.beginPath();
      g.moveTo(0, y + dy);
      g.bezierCurveTo(w * 0.3, y + a + dy, w * 0.7, y + b + dy, w, y + dy);
      g.stroke();
    }
  }
  for (let i = 0; i < 5; i++) {
    const [x, y] = [60 + r() * (w - 120), 20 + r() * (h - 40)];
    for (let k = 7; k > 0; k--) {
      g.strokeStyle = `rgba(30,16,6,${0.4 - k * 0.04})`;
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(x, y, k * 5.4, k * 2.1, 0, 0, 7);
      g.stroke();
    }
  }
};
/** Wide floorboards, side by side and end to end. */
const planks = (rough: boolean): Draw => (g, r, w, h) => {
  const rows = 8;
  const step = h / rows;
  for (let y = 0; y < rows; y++) {
    const cut = r() * w;
    for (const [x0, x1] of [[cut - w, cut], [cut, cut + w]]) {
      const v = 0.78 + r() * 0.32;
      g.fillStyle = rough ? `rgb(${100 + r() * 46},${100 + r() * 46},0)` : `rgb(${176 * v},${164 * v},${150 * v})`;
      if (rough) g.fillStyle = `rgb(0,${98 + Math.floor(r() * 44)},0)`;
      g.fillRect(x0, y * step, x1 - x0, step);
      g.save();
      g.beginPath();
      g.rect(x0, y * step, x1 - x0, step);
      g.clip();
      for (let i = 0; i < 30; i++) {
        const yy = y * step + r() * step;
        g.strokeStyle = rough ? `rgba(0,${r() > 0.5 ? 210 : 60},0,0.2)` : r() > 0.4 ? `rgba(40,22,12,${0.06 + r() * 0.17})` : `rgba(255,228,190,${0.05 + r() * 0.12})`;
        g.lineWidth = 0.7 + r() * 2.4;
        g.beginPath();
        g.moveTo(x0, yy);
        g.bezierCurveTo(x0 + w * 0.33, yy + (r() - 0.5) * 14, x0 + w * 0.66, yy + (r() - 0.5) * 14, x1, yy + (r() - 0.5) * 6);
        g.stroke();
      }
      g.restore();
      g.fillStyle = rough ? "rgb(0,235,0)" : "rgba(8,4,2,0.85)";
      g.fillRect(x1 - 2, y * step, 3, step);
      if (!rough) for (const o of [step * 0.25, step * 0.75]) g.beginPath(), g.arc(x1 - 13, y * step + o, 2.2, 0, 7), g.arc(x1 + 13, y * step + o, 2.2, 0, 7), g.fill();
    }
    g.fillStyle = rough ? "rgb(0,235,0)" : "rgba(8,4,2,0.9)";
    g.fillRect(0, y * step, w, 2.6);
  }
};
/** Rough limestone blocks in courses of different heights. */
const blocks = (height: boolean): Draw => (g, r, w, h) => {
  g.fillStyle = height ? "#5c5c5c" : "#b5a288";
  g.fillRect(0, 0, w, h);
  const rows = [0, 0.19, 0.33, 0.54, 0.7, 0.86, 1];
  for (let y = 0; y < rows.length - 1; y++) {
    const [y0, y1] = [rows[y] * h + 3, rows[y + 1] * h - 3];
    const start = r() * 90;
    const cuts = [start];
    while (cuts[cuts.length - 1] < start + w - 110) cuts.push(cuts[cuts.length - 1] + 90 + r() * 120);
    cuts[cuts.length - 1] = start + w;
    for (let i = 0; i < cuts.length - 1; i++) {
      const v = 0.9 + r() * 0.13;
      const tint = r() * 14;
      const wob = Array.from({ length: 8 }, () => (r() - 0.5) * 9);
      for (const dx of [-w, 0]) {
        const [x0, x1] = [cuts[i] + 3 + dx, cuts[i + 1] - 3 + dx];
        g.fillStyle = height ? `rgb(${170 * v},${170 * v},${170 * v})` : `rgb(${(214 + tint) * v},${(198 + tint * 0.6) * v},${172 * v})`;
        g.beginPath();
        g.moveTo(x0 + wob[0], y0 + 4);
        g.quadraticCurveTo((x0 + x1) / 2, y0 + wob[1], x1 + wob[2], y0 + 4);
        g.quadraticCurveTo(x1 + wob[3], (y0 + y1) / 2, x1 + wob[4], y1 - 4);
        g.quadraticCurveTo((x0 + x1) / 2, y1 + wob[5], x0 + wob[6], y1 - 4);
        g.quadraticCurveTo(x0 + wob[7], (y0 + y1) / 2, x0 + wob[0], y0 + 4);
        g.fill();
      }
    }
  }
  mottle(g, r, w, h, 260, 30, height ? "rgba(0,0,0,0.3)" : "rgba(104,78,50,0.2)", height ? "rgba(255,255,255,0.24)" : "rgba(255,246,226,0.22)");
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(40,26,14,0.22)" : "rgba(255,248,232,0.2)";
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
  }
};
const bricks: Draw = (g, r, w, h) => {
  g.fillStyle = "#2c1b13";
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) {
    g.fillStyle = `hsl(${12 + r() * 9}, ${30 + r() * 14}%, ${16 + r() * 13}%)`;
    g.fillRect(x * (w / 4) + (y % 2 ? w / 8 : 0) + 3, y * (h / 8) + 3, w / 4 - 6, h / 8 - 6);
  }
  mottle(g, r, w, h, 50, 40, "rgba(0,0,0,0.35)", "rgba(190,120,80,0.12)");
};
const tartan: Draw = (g, _r, w, h) => {
  g.fillStyle = "#8e1822";
  g.fillRect(0, 0, w, h);
  const bands = [["#123626", 0.02, 0.2], ["#0c1c16", 0.09, 0.05], ["#123626", 0.52, 0.2], ["#0c1c16", 0.6, 0.05], ["#d9b25a", 0.36, 0.018], ["#efe3c8", 0.85, 0.022], ["#1c2f52", 0.42, 0.05]] as const;
  g.globalAlpha = 0.6;
  for (const [c, at, wide] of bands) {
    g.fillStyle = c;
    g.fillRect(at * w, 0, wide * w, h);
    g.fillRect(0, at * h, w, wide * h);
  }
  // the twill
  g.globalAlpha = 0.16;
  g.strokeStyle = "#000";
  g.lineWidth = 1.4;
  for (let i = -h; i < w; i += 5) g.beginPath(), g.moveTo(i, 0), g.lineTo(i + h, h), g.stroke();
  g.globalAlpha = 1;
};
/** Chunky cable knit. */
const cable: Draw = (g, _r, w, h) => {
  g.fillStyle = "#8f8f8f";
  g.fillRect(0, 0, w, h);
  const n = 8;
  for (let x = 0; x < n; x++) for (let y = -1; y < 16; y++) {
    const [cx, cy] = [((x + 0.5) * w) / n, (y * h) / 16];
    for (const s of [-1, 1]) {
      const q = g.createLinearGradient(cx, cy, cx + (s * w) / n / 2, cy);
      q.addColorStop(0, "#5c5c5c");
      q.addColorStop(0.5, "#f4f4f4");
      q.addColorStop(1, "#6b6b6b");
      g.fillStyle = q;
      g.beginPath();
      g.ellipse(cx + (s * w) / n / 4, cy, w / n / 4.2, h / 19, s * 0.55, 0, 7);
      g.fill();
    }
  }
};
const nap: Draw = (g, r, w, h) => {
  g.fillStyle = "#cfcfcf";
  g.fillRect(0, 0, w, h);
  mottle(g, r, w, h, 60, 60, "rgba(70,70,70,0.3)", "rgba(255,255,255,0.3)");
};
const lime: Draw = (g, r, w, h) => {
  g.fillStyle = "#e9e4da";
  g.fillRect(0, 0, w, h);
  mottle(g, r, w, h, 70, 90, "rgba(120,96,64,0.045)", "rgba(255,252,242,0.14)");
  for (let i = 0; i < 700; i++) {
    g.strokeStyle = r() > 0.5 ? "rgba(96,74,46,0.05)" : "rgba(255,255,255,0.09)";
    g.lineWidth = 1 + r() * 3;
    const [x, y, a] = [r() * w, r() * h, r() * 7];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30);
    g.stroke();
  }
};

/** A red Persian carpet: nested borders with rosettes, a field of flowers, and a medallion. */
export function persianRug() {
  const [W, H] = [1536, 1088];
  const t = canvas(W, H, 91, (g, r) => {
    const flower = (x: number, y: number, s: number, petals: number, a: string, b: string, c: string) => {
      for (const [k, col] of [[1, a], [0.66, b]] as const) {
        g.fillStyle = col;
        for (let i = 0; i < petals; i++) {
          const q = (i / petals) * Math.PI * 2 + (k < 1 ? Math.PI / petals : 0);
          g.beginPath();
          g.ellipse(x + Math.cos(q) * s * 0.52 * k, y + Math.sin(q) * s * 0.52 * k, s * 0.46 * k, s * 0.22 * k, q, 0, 7);
          g.fill();
        }
      }
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, s * 0.2, 0, 7);
      g.fill();
    };
    const [red, navy, cream, gold, rose, green] = ["#7c1019", "#17213f", "#cdb68a", "#a8752f", "#a33a36", "#33513f"];
    const frame = (inset: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(inset, inset, W - inset * 2, H - inset * 2);
    };
    frame(0, "#3b0a10");
    frame(14, cream);
    frame(20, navy);
    frame(50, gold);
    frame(55, red);
    // the wide border, with rosettes joined by a winding stem
    frame(60, "#5e0c15");
    const run = (y0: number, flip: number) => {
      g.strokeStyle = gold;
      g.lineWidth = 4;
      g.beginPath();
      for (let x = 90; x <= W - 90; x += 4) g.lineTo(x, y0 + Math.sin(((x - 90) / 101) * Math.PI) * 20 * flip);
      g.stroke();
    };
    const side = (x0: number, flip: number) => {
      g.strokeStyle = gold;
      g.lineWidth = 4;
      g.beginPath();
      for (let y = 90; y <= H - 90; y += 4) g.lineTo(x0 + Math.sin(((y - 90) / 101) * Math.PI) * 20 * flip, y);
      g.stroke();
    };
    run(118, 1), run(H - 118, -1), side(118, 1), side(W - 118, -1);
    for (let i = 0; i <= 26; i++) for (const y of [118, H - 118]) flower(118 + (i * (W - 236)) / 26, y, i % 2 ? 24 : 17, 8, i % 2 ? cream : navy, i % 2 ? rose : gold, i % 2 ? navy : cream);
    for (let i = 1; i < 18; i++) for (const x of [118, W - 118]) flower(x, 118 + (i * (H - 236)) / 18, i % 2 ? 24 : 17, 8, i % 2 ? cream : navy, i % 2 ? rose : gold, i % 2 ? navy : cream);
    g.save();
    frame(176, gold);
    frame(181, navy);
    for (let x = 200; x < W - 190; x += 15) for (const y of [196, H - 196]) g.fillStyle = cream, g.beginPath(), g.arc(x, y, 3.2, 0, 7), g.fill();
    for (let y = 222; y < H - 210; y += 15) for (const x of [196, W - 196]) g.fillStyle = cream, g.beginPath(), g.arc(x, y, 3.2, 0, 7), g.fill();
    frame(211, gold);
    frame(215, "#8a121c");
    g.beginPath();
    g.rect(215, 215, W - 430, H - 430);
    g.clip();
    // the field: small flowers and leaves, mirrored left to right and top to bottom like the real thing
    // stems first, curling through the whole field
    for (let i = 0; i < 46; i++) {
      const [x, y, a, k] = [230 + r() * (W / 2 - 240), 230 + r() * (H / 2 - 240), r() * 6.283, 18 + r() * 26];
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        g.strokeStyle = i % 3 ? "rgba(226,207,164,0.5)" : "rgba(23,33,63,0.8)";
        g.lineWidth = 2;
        g.beginPath();
        for (let q = 0; q < 26; q++) {
          const [u, v] = [x + Math.cos(a + q * 0.24) * k * (1 - q / 34), y + Math.sin(a + q * 0.24) * k * (1 - q / 34)];
          g.lineTo(sx > 0 ? u : W - u, sy > 0 ? v : H - v);
        }
        g.stroke();
      }
    }
    for (let i = 0; i < 250; i++) {
      const [x, y, s, p] = [225 + r() * (W / 2 - 230), 225 + r() * (H / 2 - 230), 5 + r() * (i % 5 ? 6 : 12), 5 + Math.floor(r() * 4)];
      const c = [[gold, rose, navy], [gold, red, cream], [navy, gold, cream], [rose, cream, gold], [green, cream, red]][i % 5];
      for (const [X, Y] of [[x, y], [W - x, y], [x, H - y], [W - x, H - y]]) flower(X, Y, s, p, c[0], c[1], c[2]);
    }
    const [cx, cy] = [W / 2, H / 2];
    const lobed = (k: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      for (let i = 0; i <= 240; i++) {
        const a = (i / 240) * Math.PI * 2;
        const q = (1 + 0.09 * Math.abs(Math.sin(a * 8))) * k;
        g.lineTo(cx + Math.cos(a) * 300 * q, cy + Math.sin(a) * 200 * q);
      }
      g.fill();
    };
    lobed(1.06, gold), lobed(1.03, navy);
    for (let i = 0; i < 28; i++) flower(cx + Math.cos((i / 28) * 6.283) * 254, cy + Math.sin((i / 28) * 6.283) * 168, 14, 6, i % 2 ? cream : rose, gold, red);
    lobed(0.72, gold), lobed(0.69, "#8a121c");
    for (let i = 0; i < 18; i++) flower(cx + Math.cos((i / 18) * 6.283) * 156, cy + Math.sin((i / 18) * 6.283) * 101, 15, 7, cream, navy, gold);
    lobed(0.34, cream), lobed(0.31, navy);
    flower(cx, cy, 44, 12, cream, rose, gold);
    for (const s of [-1, 1]) flower(cx + s * 372, cy, 44, 8, cream, navy, gold);
    g.restore();
    // worn in places, and woven in rows
    mottle(g, r, W, H, 60, 150, "rgba(20,4,4,0.16)", "rgba(255,220,180,0.05)");
    g.fillStyle = "rgba(0,0,0,0.13)";
    for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.4);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
/** The backs of books: cloth, raised bands and a gilt title. Tinted per book. */
export function spineTexture() {
  return canvas(64, 256, 5, (g, r, w, h) => {
    const q = g.createLinearGradient(0, 0, w, 0);
    q.addColorStop(0, "#6d6d6d");
    q.addColorStop(0.5, "#ffffff");
    q.addColorStop(1, "#6d6d6d");
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (const y of [22, 60, 122, 184, 226]) {
      g.fillStyle = "rgba(0,0,0,0.38)";
      g.fillRect(0, y + 5, w, 4);
      g.fillStyle = "#ffcf7a";
      g.fillRect(4, y, w - 8, 3);
    }
    g.fillStyle = "rgba(20,8,4,0.45)";
    g.fillRect(6, 72, w - 12, 40);
    g.fillStyle = "#ffd98c";
    for (let i = 0; i < 4; i++) g.fillRect(13 + r() * 6, 79 + i * 8, 24 + r() * 10, 2.4);
    g.beginPath();
    g.arc(w / 2, 152, 9, 0, 7);
    g.fill();
    mottle(g, r, w, h, 14, 22, "rgba(0,0,0,0.25)", "rgba(255,255,255,0.1)");
  });
}
/** Gilt snowflakes on dark glass: the plate over the fire and the pictures use their own; this is for small frames. */
export function flakePrint(base: string) {
  return canvas(256, 320, 12, (g, _r, w, h) => {
    g.fillStyle = "#efe4cc";
    g.fillRect(0, 0, w, h);
    g.fillStyle = base;
    g.fillRect(26, 26, w - 52, h - 52);
    g.strokeStyle = "#f3ead8";
    flake(g, w / 2, h / 2, 74);
    flake(g, 66, 74, 18);
    flake(g, w - 66, h - 78, 18);
  });
}

/* ───────────── materials ───────────── */

/** Corners gather shadow: darker where two walls, or a wall and the floor, come together. */
function corners(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRoom;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoom = (modelMatrix * vec4(position, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRoom;").replace(
      "#include <color_fragment>",
      /* glsl */ `#include <color_fragment>
      {
        float dx = max(0.0, min(vRoom.x - ${ROOM.x0.toFixed(2)}, ${ROOM.x1.toFixed(2)} - vRoom.x));
        float dz = max(0.0, min(vRoom.z - ${ROOM.z0.toFixed(2)}, ${ROOM.z1.toFixed(2)} - vRoom.z));
        float dy = max(0.0, min(vRoom.y, ${ROOM.h.toFixed(2)} - vRoom.y));
        float near = min(min(dx, dy), dz);
        float second = max(min(dx, dy), min(max(dx, dy), dz));
        diffuseColor.rgb *= 1.0 - 0.5 * exp(-second * 2.1) * exp(-near * 2.6);
      }`
    );
  };
  m.customProgramCacheKey = () => "home-corners";
  return m;
}

/** How many metres one repeat of the pattern covers, along and across. */
const REPEAT: Partial<Record<Surface, [number, number]>> = { oak: [2.4, 0.8], boards: [4.2, 2.1], plaster: [3.4, 3.4], stone: [2.3, 2.3], brick: [0.9, 0.9], velvet: [1.3, 1.3], tartan: [0.62, 0.62], wool: [0.5, 0.5] };
let made: Record<Surface, THREE.MeshStandardMaterial> | null = null;
export function surfaces(): Record<Surface, THREE.MeshStandardMaterial> {
  if (made) return made;
  const oak = canvas(1024, 256, 3, grain);
  const stone = canvas(512, 512, 21, blocks(false));
  const std = (p: THREE.MeshStandardMaterialParameters) => corners(new THREE.MeshStandardMaterial({ vertexColors: true, ...p }));
  const soft = (p: THREE.MeshPhysicalMaterialParameters) => corners(new THREE.MeshPhysicalMaterial({ vertexColors: true, ...p }));
  made = {
    oak: std({ map: oak, bumpMap: oak, bumpScale: 0.7, roughness: 0.42 }),
    boards: std({ map: canvas(1024, 512, 9, planks(false)), roughnessMap: canvas(1024, 512, 9, planks(true), false), roughness: 0.78, metalness: 0 }),
    plaster: std({ map: canvas(512, 512, 14, lime), roughness: 0.93 }),
    stone: std({ map: stone, bumpMap: canvas(512, 512, 21, blocks(true), false), bumpScale: 5, roughness: 0.9 }),
    brick: std({ map: canvas(256, 256, 8, bricks), roughness: 1 }),
    paint: std({ roughness: 0.42 }),
    brass: std({ metalness: 1, roughness: 0.26 }),
    iron: std({ metalness: 0.75, roughness: 0.5 }),
    velvet: soft({ map: canvas(256, 256, 33, nap), roughness: 0.88, sheen: 1, sheenRoughness: 0.42, sheenColor: new THREE.Color("#b8404a") }),
    tartan: std({ map: canvas(256, 256, 4, tartan), roughness: 0.92 }),
    wool: std({ map: canvas(256, 256, 6, cable), bumpMap: canvas(256, 256, 6, cable, false), bumpScale: 3, roughness: 1 }),
    matt: std({ roughness: 0.85 }),
    lacquer: std({ roughness: 0.34 }),
    wax: std({ roughness: 0.5, emissive: "#ff9a3c", emissiveIntensity: 0.1 }),
  };
  return made;
}

/* ───────────── putting parts together ───────────── */

const [N, P, C] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Color()];
export class Joiner {
  private piles = new Map<Surface, THREE.BufferGeometry[]>();
  private r = rng(4711);
  /** Applied to everything added while it is set. */
  frame = new THREE.Matrix4();

  /** Adds a shape. Its pattern runs along its longest side, and starts somewhere else on every part. */
  add(s: Surface, shape: THREE.BufferGeometry, c: string, at: V3 = [0, 0, 0], turn?: V3) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.computeBoundingBox();
    const size = g.boundingBox!.getSize(P).toArray();
    const [along, across] = REPEAT[s] ?? [1, 1];
    const [ou, ov] = s === "plaster" || s === "boards" ? [0, 0] : [this.r(), this.r()];
    const shade = s === "oak" ? 0.86 + this.r() * 0.26 : 1;
    const [p, n] = [g.attributes.position, g.attributes.normal];
    const [uv, col] = [new Float32Array(p.count * 2), new Float32Array(p.count * 3)];
    C.set(c).multiplyScalar(shade);
    for (let i = 0; i < p.count; i++) {
      const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
      const axis = a[0] > a[1] && a[0] > a[2] ? 0 : a[1] > a[2] ? 1 : 2;
      let [u, v] = [0, 1, 2].filter((k) => k !== axis);
      // stone, brick and cloth keep their pattern upright; wood follows the part
      if (s === "oak" ? size[v] > size[u] : u === 1) [u, v] = [v, u];
      uv[i * 2] = p.getComponent(i, u) / along + ou;
      uv[i * 2 + 1] = p.getComponent(i, v) / across + ov;
      C.toArray(col, i * 3);
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    if (turn) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)));
    g.translate(...at).applyMatrix4(this.frame);
    const pile = this.piles.get(s);
    if (pile) pile.push(g);
    else this.piles.set(s, [g]);
    return this;
  }
  box(s: Surface, w: number, h: number, d: number, x: number, y: number, z: number, c = "#ffffff", r = 0, turn?: V3) {
    return this.add(s, r ? soft(w, h, d, Math.min(r, w / 2.05, h / 2.05, d / 2.05), 0, 2) : new THREE.BoxGeometry(w, h, d), c, [x, y, z], turn);
  }
  tube(s: Surface, r0: number, r1: number, h: number, x: number, y: number, z: number, c = "#ffffff", sides = 14, turn?: V3) {
    return this.add(s, new THREE.CylinderGeometry(r0, r1, h, sides), c, [x, y, z], turn);
  }
  /** A turned shape from its outline: [radius, height] from the bottom up. */
  lathe(s: Surface, pts: [number, number][], x: number, y: number, z: number, c = "#ffffff", sides = 22) {
    return this.add(s, new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(Math.max(a, 0.0005), b)), sides), c, [x, y, z]);
  }
  ball(s: Surface, r: number, x: number, y: number, z: number, c = "#ffffff", squash: V3 = [1, 1, 1], detail = 14) {
    return this.add(s, new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7)).scale(...squash), c, [x, y, z]);
  }
  build(shadows: boolean) {
    const out = new THREE.Group();
    const m = surfaces();
    for (const [s, list] of this.piles) {
      const mesh = new THREE.Mesh(mergeGeometries(list), m[s]);
      list.forEach((g) => g.dispose());
      mesh.castShadow = mesh.receiveShadow = shadows;
      mesh.name = s;
      mesh.raycast = () => {}; // touching is done with simple shapes of its own
      out.add(mesh);
    }
    this.piles.clear();
    return out;
  }
}

/** A box with rounded edges whose faces swell by `puff`: cushions, upholstery, worn wood. */
export function soft(w: number, h: number, d: number, r: number, puff = 0, cuts = 8) {
  // points crowd towards the edges, where the rounding is
  const g = new THREE.BoxGeometry(1, 1, 1, cuts + 2, cuts + 2, cuts + 2);
  const half = [w / 2, h / 2, d / 2];
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)].map((v, k) => {
      const e = Math.round((v + 0.5) * (cuts + 2)); // 0 .. cuts + 2
      const inner = half[k] - r;
      return e === 0 ? -half[k] : e === cuts + 2 ? half[k] : e === 1 ? -inner - r * 0.32 : e === cuts + 1 ? inner + r * 0.32 : ((e - 1) / cuts) * 2 * inner - inner;
    });
    const core = q.map((v, k) => Math.max(-half[k] + r, Math.min(half[k] - r, v)));
    N.set(q[0] - core[0], q[1] - core[1], q[2] - core[2]);
    if (N.lengthSq() > 1e-9) N.normalize();
    const f = q.map((v, k) => 1 - (v / half[k]) ** 2);
    const swell = q.map((v, k) => (Math.abs(Math.abs(v) - half[k]) < 1e-6 ? puff * Math.max(0, f[(k + 1) % 3]) * Math.max(0, f[(k + 2) % 3]) * Math.sign(v) : 0));
    p.setXYZ(i, core[0] + N.x * r + swell[0], core[1] + N.y * r + swell[1], core[2] + N.z * r + swell[2]);
  }
  return smooth(g);
}
/** Shades a shape as one smooth skin. */
export function smooth(g: THREE.BufferGeometry) {
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const m = mergeVertices(g, 1e-4);
  m.computeVertexNormals();
  return m;
}
/** A scatter cushion: pinched at its corners, fat in the middle. Its face looks along +z. */
export function pillow(w: number, h: number, thick: number, n = 14) {
  const pos: number[] = [];
  const at = (i: number, j: number, s: number) => {
    const [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1];
    const pull = 1 - 0.09 * (1 - Math.abs(u * v)) * (Math.abs(u) > Math.abs(v) ? Math.abs(u) : Math.abs(v)) ** 3;
    const fat = Math.max(0, (1 - u ** 4) * (1 - v ** 4)) ** 0.55;
    return [(u * w * pull) / 2, (v * h * pull) / 2, (s * fat * thick) / 2];
  };
  for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const [a, b, c, d] = [at(i, j, s), at(i + 1, j, s), at(i + 1, j + 1, s), at(i, j + 1, s)];
    pos.push(...(s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]).flat());
  }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return smooth(g);
}
/** A strip of cloth along a path, `wide` across (along `side`), with folds. */
export function drape(path: V3[], side: V3, wide: number, fold: (u: number, v: number) => number, cuts: [number, number] = [36, 14]) {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
  const across = new THREE.Vector3(...side).normalize();
  const g = new THREE.PlaneGeometry(1, 1, cuts[0], cuts[1]);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) + 0.5, p.getY(i)];
    const t = curve.getTangentAt(Math.min(0.999, Math.max(0.001, u)));
    N.crossVectors(across, t).normalize();
    P.copy(curve.getPointAt(u)).addScaledVector(across, v * wide).addScaledVector(N, fold(u, v));
    p.setXYZ(i, P.x, P.y, P.z);
  }
  return smooth(g);
}
/** A flat outline pushed out along z, centred. */
export function cut(points: [number, number][], depth: number, holes: [number, number][][] = [], bevel = 0) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  s.holes = holes.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 20 });
  return g.translate(0, 0, -(depth - bevel * 2) / 2);
}
/** Points of an arch from left to right, `w` wide and `rise` high, standing on y. */
export const arch = (w: number, y: number, rise: number, n = 18): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [-Math.cos((i / n) * Math.PI) * (w / 2), y + Math.sin((i / n) * Math.PI) * rise]);
