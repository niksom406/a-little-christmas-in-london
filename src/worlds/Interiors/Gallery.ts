import * as THREE from "three";
import { NOISE } from "../ChristmasMarket/material";
import { makeTree } from "../ChristmasMarket/square";
import { ringWreath, swag, type Build } from "../ChristmasMarket/stalls";
import { HUE, S, facetStar, holly, lathe, lit, rod } from "../ChristmasMarket/surface";
import { Kit, move, type V3 } from "../WinterVillage/kit";
import { Interior, type InteriorOptions } from "./Interior";
import { GILT, bow, boards, candle, ceiling, facing, hanging, outside, parcel, rug, sash, sheet, wall, type Opening } from "./joinery";
import { sconce } from "./Studio";

export const ROOM = { x: 6, back: -4, front: 4.4, h: 4.2 };
const MID = (ROOM.front + ROOM.back) / 2;
const DEEP = ROOM.front - ROOM.back;

/** One photograph on the wall. */
export interface Hanging { id: string; url: string; caption: string }
interface Spot { at: V3; turn: number; size: number; card: boolean }

const sag = (f: number) => 2.62 - Math.sin(f * Math.PI) * 0.2;
/** Where pictures go, best places first: over the fire, then either side of it, then pegged on the two strings of lights. */
export const SPOTS: Spot[] = [
  { at: [0, 2.62, ROOM.back + 0.03], turn: 0, size: 1.3, card: false },
  ...[[1.72, 2.72, 0.86], [1.66, 1.68, 0.74], [2.85, 2.55, 0.92], [2.78, 1.56, 0.7]].flatMap(([x, y, size]) => [-1, 1].map((s): Spot => ({ at: [s * x, y, ROOM.back + 0.03], turn: 0, size, card: false }))),
  ...[0.5, 0.3, 0.7, 0.1, 0.9].flatMap((f) => [-1, 1].map((s): Spot => ({ at: [s * (ROOM.x - 0.34), sag(f) - 0.42, -2.1 + f * 4.6], turn: s < 0 ? Math.PI / 2 : -Math.PI / 2, size: 0.6, card: true }))),
];
/** How many frames hang on the end wall even when there is nothing to put in them. */
const FRAMES = 9;

interface Options extends InteriorOptions {
  /** A picture was pressed; null is an empty frame. */
  onPick: (index: number | null) => void;
  onHover: (index: number | null | undefined) => void;
}
interface Hung { item: Hanging; index: number; spot: Spot; img: HTMLImageElement | null; w: number; h: number; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; c: HTMLCanvasElement }

/** The memory gallery: a room by the fire, with the visitor's own photographs on its walls. */
export class Gallery extends Interior {
  private o2: Options;
  private list: Hanging[] = [];
  private page = 0;
  private hung: Hung[] = [];
  private blanks: THREE.Mesh[] = [];
  private loose: THREE.Mesh[] = [];
  private flame: THREE.ShaderMaterial;
  private wish: number | null = null;
  private job = 0;
  private here = false;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, o: Options) {
    super(renderer, scene, o);
    this.o2 = o;
    this.furnish([shell, hearth, furniture, strings]);
    this.shade([
      { at: [0, 0.012, -3.4], w: 3, h: 1.4, k: 0.6 },
      { at: [-1.75, 0.02, -1.15], w: 1.5, h: 1.5, k: 0.6 },
      { at: [1.75, 0.02, -1.15], w: 1.5, h: 1.5, k: 0.6 },
      { at: [2.95, 0.02, -1.75], w: 0.9, h: 0.9, k: 0.5 },
      { at: [-4.9, 0.012, -3], w: 3, h: 2.6, k: 0.6 },
      { at: [4.9, 0.012, -3], w: 3, h: 2.6, k: 0.6 },
      { at: [-ROOM.x + 0.3, 0.012, 0], w: 0.9, h: 9, k: 0.4 },
      { at: [ROOM.x - 0.3, 0.012, 0], w: 0.9, h: 9, k: 0.4 },
    ]);
    this.snowfall([{ at: [-ROOM.x - 2.4, 2, 0.2], size: [3.6, 6, 8] }, { at: [ROOM.x + 2.4, 2, 0.2], size: [3.6, 6, 8] }]);
    this.flame = fire();
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.72), this.flame);
    f.position.set(0, 0.5, -3.78);
    f.renderOrder = 2;
    this.root.add(f);
    this.glide({ eye: [0.5, 1.7, 4.2], aim: [0, 1.75, -4] }, 0.01);
    super.step(0.02);
    this.listen();
  }

  /** The pictures to show, in order. Those that are already up stay up. */
  async hang(list: Hanging[]) {
    const same = list.length === this.list.length && list.every((x, i) => x.id === this.list[i].id);
    this.list = list;
    if (same && this.here) {
      for (const h of this.hung) if (h.item.caption !== list[h.index].caption) (h.item = list[h.index]), this.paint(h);
      return;
    }
    this.page = Math.min(this.page, Math.max(0, Math.ceil(list.length / SPOTS.length) - 1));
    await this.fill();
  }
  /** Walks up to a picture, or back to the middle of the room. */
  async visit(index: number | null) {
    this.wish = index;
    if (index !== null) {
      const page = Math.floor(index / SPOTS.length);
      if (page !== this.page) {
        this.page = page;
        await this.fill();
        if (this.wish !== index) return;
      }
    }
    this.settle(1.7);
  }
  /** Stands in the right place for what is being looked at and for the shape of the window. */
  settle(secs = 0.7) {
    const h = this.wish === null ? null : this.hung.find((x) => x.index === this.wish);
    if (!h) return this.glide(this.camera.aspect < 0.8 ? { eye: [0, 1.75, 4.1], aim: [0, 1.62, -4] } : { eye: [0, 1.7, 3.5], aim: [0, 1.72, -4] }, secs);
    const { at, turn } = h.spot;
    this.glide(this.frame([at[0], at[1], at[2]], [Math.sin(turn), 0, Math.cos(turn)], h.w + 0.3, h.h + 0.34, 1.12), secs);
  }

  private async fill() {
    const job = ++this.job;
    const first = this.page * SPOTS.length;
    const items = this.list.slice(first, first + SPOTS.length);
    const imgs = await Promise.all(items.map((x) => load(x.url)));
    if (job !== this.job || this.off.signal.aborted) return;
    this.clear();
    const k = new Kit();
    const dark: Parameters<Interior["shade"]>[0] = [];
    const nail = (s: Spot, w: number, h: number) => {
      const n: V3 = [Math.sin(s.turn), 0, Math.cos(s.turn)];
      if (!s.card) dark.push({ at: [s.at[0] + n[0] * 0.003 + 0.03, s.at[1] - 0.06, s.at[2] - 0.02 + n[2] * 0.003], w: w + 0.5, h: h + 0.5, wall: s.turn, k: 0.55 });
    };
    SPOTS.forEach((spot, i) => {
      const m = move(...spot.at, spot.turn);
      const item = items[i];
      if (!item) {
        if (i >= FRAMES) return;
        const [w, h] = [spot.size * (i % 3 === 1 ? 0.78 : 0.96), spot.size * (i % 3 === 1 ? 0.96 : 0.78)];
        facing(k, m, () => {
          moulding(k, w, h, i);
          k.box(w, h, 0.012, 0, 0, 0.012, "#efe2c6", S.cloth);
          k.add(facetStar(Math.min(w, h) * 0.13, 0.012), HUE.gold, S.foil, [0, 0, 0.022]);
        });
        nail(spot, w, h);
        const hit = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ visible: false }));
        hit.applyMatrix4(m);
        hit.translateZ(0.05);
        this.blanks.push(hit);
        this.root.add(hit);
        return;
      }
      const img = imgs[i];
      const a = THREE.MathUtils.clamp(img ? img.naturalWidth / img.naturalHeight : 1, 0.55, 1.9);
      const [w, h] = spot.card ? [spot.size, spot.size * 1.18] : [a > 1 ? spot.size : spot.size * a, a > 1 ? spot.size / a : spot.size];
      const c = document.createElement("canvas");
      const side = this.low ? 640 : 1024;
      [c.width, c.height] = w > h ? [side, Math.round((side * h) / w)] : [Math.round((side * w) / h), side];
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: "#ebe6de" }));
      facing(k, m, () => {
        if (!spot.card) return void moulding(k, w, h, i);
        k.box(w + 0.004, h + 0.004, 0.006, 0, 0, 0.004, "#efe9dc", S.matt);
        k.box(0.03, 0.1, 0.03, 0, h / 2 + 0.01, 0.012, HUE.pale, S.wood, 0.005);
      });
      nail(spot, w, h);
      mesh.applyMatrix4(m);
      mesh.translateZ(spot.card ? 0.0085 : 0.02);
      this.root.add(mesh);
      const one: Hung = { item, index: first + i, spot, img, w, h, mesh, c };
      this.hung.push(one);
      this.paint(one);
    });
    this.loose.push(this.still(k.build()));
    if (dark.length) this.loose.push(this.shade(dark));
    this.here = true;
  }
  /** The photograph as it hangs: in a cream mount, or as a print with its caption written under it. */
  private paint({ item, img, spot, c, mesh, index }: Hung) {
    const g = c.getContext("2d")!;
    const { width: w, height: h } = c;
    g.fillStyle = spot.card ? "#fbf7ec" : "#f3e9d2";
    g.fillRect(0, 0, w, h);
    const m = spot.card ? w * 0.06 : Math.min(w, h) * 0.075;
    const [bw, bh] = [w - m * 2, spot.card ? w - m * 2 : h - m * 2];
    if (img) {
      const k = Math.max(bw / img.naturalWidth, bh / img.naturalHeight);
      const [sw, sh] = [bw / k, bh / k];
      g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, m, m, bw, bh);
    } else {
      g.fillStyle = "#d9cbb0";
      g.fillRect(m, m, bw, bh);
    }
    g.strokeStyle = "rgba(60,40,20,0.35)";
    g.lineWidth = w * 0.004;
    g.strokeRect(m, m, bw, bh);
    if (spot.card && item.caption) {
      g.fillStyle = "#3b2a1a";
      g.textAlign = "center";
      g.textBaseline = "middle";
      let size = w * 0.1;
      do g.font = `italic ${size}px "Cormorant Garamond", Georgia, serif`;
      while (g.measureText(item.caption).width > bw && (size -= 2) > w * 0.045);
      g.save();
      g.translate(w / 2, (h + m + bh) / 2);
      g.rotate(((index % 3) - 1) * 0.018);
      g.fillText(item.caption, 0, 0, bw);
      g.restore();
    }
    mesh.material.map!.needsUpdate = true;
  }
  private clear() {
    for (const m of [...this.hung.map((h) => h.mesh), ...this.blanks, ...this.loose]) {
      this.root.remove(m);
      m.geometry.dispose();
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.map?.dispose();
      if (!this.isShared(mat)) mat.dispose();
    }
    this.hung = [];
    this.blanks = [];
    this.loose = [];
  }

  private find(ray: THREE.Raycaster): number | null | undefined {
    const hit = ray.intersectObjects([...this.hung.map((h) => h.mesh), ...this.blanks])[0]?.object;
    if (!hit) return undefined;
    return this.hung.find((h) => h.mesh === hit)?.index ?? null;
  }
  protected tap(ray: THREE.Raycaster) {
    const i = this.find(ray);
    if (i !== undefined) this.o2.onPick(i);
  }
  protected over(ray: THREE.Raycaster | null) {
    const i = ray ? this.find(ray) : undefined;
    this.canvas.style.cursor = i === undefined ? "" : "pointer";
    this.o2.onHover(i);
  }
  /** A finger drawn across the screen goes on to the next picture. */
  protected swipe(dir: 1 | -1) {
    if (this.wish === null || this.list.length < 2) return;
    this.o2.onPick((this.wish + dir + this.list.length) % this.list.length);
  }
  protected tick() {
    this.flame.uniforms.uTime.value = this.o.still ? 3 : this.time;
  }
}

const load = (url: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = url;
  });

/** A gilded or wooden frame round something w by h, its back on the wall. */
function moulding(k: Kit, w: number, h: number, i: number) {
  const gold = i % 4 !== 3;
  const [a, b, m] = gold ? (["#dba445", "#f3cf80", GILT] as const) : (["#6b3f24", HUE.gold, S.varnish] as const);
  const t = i ? 0.075 : 0.11;
  k.box(w + t, h + t, 0.02, 0, 0, 0, "#3a2416", S.wood);
  for (const s of [-1, 1]) {
    k.box(t, h + t * 2, 0.07, s * (w / 2 + t / 2), 0, 0.03, a, m, 0.018).box(w + t * 2, t, 0.072, 0, s * (h / 2 + t / 2), 0.03, a, m, 0.018);
    k.box(0.018, h + 0.01, 0.05, s * (w / 2 + 0.004), 0, 0.03, b, GILT, 0.005).box(w + 0.01, 0.018, 0.051, 0, s * (h / 2 + 0.004), 0.03, b, GILT, 0.005);
  }
  for (const s of [-1, 1]) for (const r of [-1, 1]) k.add(facetStar(t * 0.62, 0.016, 0.55), b, GILT, [s * (w / 2 + t / 2), r * (h / 2 + t / 2), 0.068]);
  if (i % 3 === 0) {
    for (const s of [-1, 1]) holly(k, s * 0.09, h / 2 + t + 0.01, 0.075, 0.12);
    bow(k, 0, h / 2 + t - 0.01, 0.09, i ? 0.2 : 0.28, HUE.red);
  }
}

const WINDOWS: Opening[] = [{ x: -1.15, w: 1.35, y0: 1.12, y1: 3.2 }, { x: 1.15, w: 1.35, y0: 1.12, y1: 3.2 }];
function shell(k: Kit, b: Build) {
  const { x, back, h } = ROOM;
  const [paper, stripe, wood] = ["#24365f", "#2b3f6d", "#5b3824"];
  boards(k, -x, x, back, ROOM.front, ["#6b4128", "#74492e", "#5f3a24", "#7c5033"]);
  facing(k, move(0, 0, back), () => {
    wall(k, x * 2, h, paper, stripe, wood);
    for (const s of [-1, 1]) sconce(k, b, s * 1, 2.2, 0.9), sconce(k, b, s * 3.72, 2.18, 0.8);
    swag(k, b, Array.from({ length: 13 }, (_, i): V3 => [-x + i, i % 2 ? 3.52 : 3.76, 0.14]), 0.14, 0.19);
  });
  for (const s of [-1, 1]) facing(k, move(s * x, 0, MID, (-s * Math.PI) / 2), () => {
    wall(k, DEEP, h, paper, stripe, wood, WINDOWS);
    for (const w of WINDOWS) sash(k, b, w);
    outside(k, 6 + s);
    for (const q of [-1, 1]) sconce(k, b, q * 2.55, 2.0, 0.65);
  });
  facing(k, move(0, 0, ROOM.front, Math.PI), () => sheet(k, x * 2, h, paper, S.cloth, [0, h / 2, 0], undefined, 0.6));
  ceiling(k, b, x * 2, DEEP, h, "#4a2d1c", [-2.2, 0.6, 3.4]);
  for (const s of [-1, 1]) hanging(k, b, s * 2.2, 3.05, -0.6, 0.5, 0.9), hanging(k, b, s * 4.2, 3.05, 1.6, 0.5, 0.8);
  rug(k, 0, -1.05, 2.3, "#8a1a28", "#1f4a3b", 0.72);
  b.lamps.push({ x: 0, y: 2.9, z: 0.8, k: 0.6, reach: 5.5 }, { x: -2.3, y: 2.6, z: -2.6, k: 0.7, reach: 3 }, { x: 2.3, y: 2.6, z: -2.6, k: 0.7, reach: 3 });
}

/** The fireplace in the middle of the end wall, dressed for the season. */
export function hearth(k: Kit, b: Build) {
  const [z, stone, pale] = [ROOM.back, "#e9e2d4", "#f4efe4"];
  for (const s of [-1, 1]) {
    k.box(0.34, 1.12, 0.36, s * 0.76, 0.56, z + 0.2, stone, S.satin, 0.014).box(0.4, 0.14, 0.44, s * 0.76, 0.07, z + 0.22, pale, S.satin, 0.014).box(0.4, 0.08, 0.42, s * 0.76, 1.1, z + 0.22, pale, S.satin, 0.014);
    k.box(0.18, 0.66, 0.02, s * 0.76, 0.58, z + 0.386, pale, S.satin, 0.008).add(facetStar(0.07, 0.016, 0.55), HUE.gold, S.foil, [s * 0.76, 0.98, z + 0.386]);
  }
  k.box(1.86, 0.26, 0.38, 0, 1.24, z + 0.21, stone, S.satin, 0.014).box(1.5, 0.12, 0.02, 0, 1.24, z + 0.402, pale, S.satin, 0.006);
  k.box(2.2, 0.07, 0.52, 0, 1.4, z + 0.27, pale, S.satin, 0.016).box(2.08, 0.04, 0.45, 0, 1.35, z + 0.25, stone, S.satin, 0.01);
  k.box(2.1, 0.06, 0.95, 0, 0.03, z + 0.62, "#4a4650", S.satin, 0.014);
  // the firebox, sooty brick, and what is burning
  k.box(1.2, 1.02, 0.03, 0, 0.55, z + 0.04, "#2a1712", S.matt);
  for (const s of [-1, 1]) k.box(0.03, 1.02, 0.34, s * 0.6, 0.55, z + 0.2, "#3a1f16", S.matt);
  k.box(1.2, 0.03, 0.34, 0, 1.1, z + 0.2, "#1a0f0c", S.matt);
  for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) k.box(0.18, 0.09, 0.012, -0.5 + i * 0.2 + (r % 2) * 0.05, 0.14 + r * 0.108, z + 0.06, ["#5a2c1f", "#4a241a", "#673524"][(r * 5 + i) % 3], S.matt);
  for (const [x, y, dz, t] of [[-0.12, 0.17, 0.26, 0.12], [0.16, 0.17, 0.17, -0.1], [0.02, 0.28, 0.22, 0.28]]) {
    k.tube(0.06, 0.066, 0.66, x, y, z + dz, "#4a2d1c", S.wood, 10, [0, t, Math.PI / 2]);
    k.box(0.4, 0.02, 0.05, x, y - 0.05, z + dz + 0.03, "#ff7a2c", lit(1.1), 0, [0, t, 0]);
  }
  for (const s of [-1, 1]) k.add(rod([[s * 0.34, 0.06, z + 0.45], [s * 0.34, 0.32, z + 0.45], [s * 0.34, 0.12, z + 0.3], [s * 0.34, 0.12, z + 0.1]], 0.014, 14, 7), HUE.dark, S.iron).ball(0.034, s * 0.34, 0.35, z + 0.45, HUE.brass, S.brass, [1, 1, 1], 12);
  for (const [y, dz, power, reach, c] of [[0.5, 0.95, 1.5, 4.2, "#ff9a4a"], [0.45, 0.3, 0.9, 1.1, "#ff8a3a"]] as const) {
    const p = new THREE.Vector3(0, y, z + dz).applyMatrix4(k.frame);
    b.lamps.push({ x: p.x, y: p.y, z: p.z, k: power, reach, c });
  }
  // greenery and candles on the shelf
  swag(k, b, [[-1.1, 1.42, z + 0.52], [-0.75, 1.24, z + 0.54], [-0.38, 1.4, z + 0.54], [0, 1.22, z + 0.55], [0.38, 1.4, z + 0.54], [0.75, 1.24, z + 0.54], [1.1, 1.42, z + 0.52]], 0.15, 0.14);
  for (const x of [-1, -0.36, 0.36, 1]) bow(k, x, 1.42, z + 0.62, 0.2, HUE.red);
  for (const [x, h] of [[-0.92, 0.26], [-0.78, 0.18], [0.78, 0.18], [0.92, 0.26]]) candle(k, b, x, 1.435, z + 0.3, h, Math.abs(x) > 0.9 ? 0.4 : 0);
}

export function chair(k: Kit, x: number, z: number, turn: number, c: string) {
  facing(k, move(x, 0, z, turn), () => {
    k.box(0.86, 0.2, 0.8, 0, 0.32, 0, c, S.cloth, 0.05).box(0.62, 0.17, 0.7, 0, 0.48, 0.05, c, S.cloth, 0.07);
    k.box(0.8, 0.86, 0.2, 0, 0.8, -0.36, c, S.cloth, 0.09, [-0.14, 0, 0]);
    for (const s of [-1, 1]) {
      k.box(0.17, 0.44, 0.76, s * 0.4, 0.5, 0.0, c, S.cloth, 0.07).box(0.12, 0.44, 0.24, s * 0.4, 0.94, -0.28, c, S.cloth, 0.055, [-0.14, 0, 0]);
      for (const t of [-1, 1]) k.add(lathe([[0.018, 0], [0.03, 0.06], [0.04, 0.22]], 10), "#4a2d1c", S.varnish, [s * 0.34, 0, t * 0.3]);
    }
    for (let i = 0; i < 6; i++) k.ball(0.014, -0.2 + (i % 3) * 0.2, 0.86 + Math.floor(i / 3) * 0.2, -0.275 - Math.floor(i / 3) * 0.028, HUE.gold, S.brass, [1, 1, 0.6], 8);
    k.box(0.4, 0.36, 0.13, 0.04, 0.72, -0.12, HUE.cream, S.cloth, 0.06, [-0.25, 0, 0.12]).add(facetStar(0.1, 0.008), HUE.gold, S.foil, [0.045, 0.725, -0.05], [-0.25, 0, 0.12]);
  });
}
function furniture(k: Kit, b: Build) {
  chair(k, -1.75, -1.15, 1.95, "#7d1523");
  chair(k, 1.75, -1.15, -1.95, "#1f5a3a");
  // a small table with a lamp-lit album on it
  facing(k, move(2.95, 0, -1.75), () => {
    k.add(lathe([[0.2, 0], [0.21, 0.03], [0.06, 0.07], [0.03, 0.14], [0.05, 0.3], [0.03, 0.46], [0.09, 0.56], [0, 0.57]], 20), "#6b4128", S.varnish).add(lathe([[0, 0.56], [0.33, 0.56], [0.345, 0.575], [0.33, 0.595], [0, 0.595]], 32), "#7a4a2c", S.varnish);
    k.box(0.32, 0.045, 0.24, -0.05, 0.62, 0.05, HUE.red, S.cloth, 0.008, [0, 0.4, 0]).box(0.3, 0.03, 0.225, -0.045, 0.622, 0.052, HUE.cream, S.matt, 0, [0, 0.4, 0]);
    candle(k, b, 0.16, 0.6, -0.1, 0.17, 0.45);
  });
  makeTree(k, b, { x: -5, z: -3.05, h: 3, r: 0.62 });
  makeTree(k, b, { x: 5, z: -3.05, h: 3, r: 0.62 });
  for (const [x, z, w, h, t, c, r] of [[-4.2, -2.3, 0.44, 0.32, 0.3, HUE.red, HUE.gold], [-4.75, -1.95, 0.34, 0.42, -0.3, HUE.green, HUE.cream], [-5.35, -1.95, 0.42, 0.24, 0.2, HUE.gold, HUE.red], [4.2, -2.3, 0.4, 0.4, -0.3, HUE.blue, HUE.gold], [4.8, -1.95, 0.46, 0.26, 0.25, HUE.red, HUE.cream], [5.35, -2, 0.32, 0.36, -0.2, HUE.cream, HUE.green]] as const) parcel(k, x, 0.02, z, w, h, t, c, r);
  for (const s of [-1, 1]) ringWreath(k, s * 4.35, 2.7, ROOM.back + 0.08, 0.27);
}
/** The strings that prints are pegged to, one along each side, with a bulb between every two. */
function strings(k: Kit, b: Build) {
  for (const s of [-1, 1]) {
    const x = s * (ROOM.x - 0.34);
    const at = (f: number): V3 => [x, sag(f), -2.1 + f * 4.6];
    k.add(rod(Array.from({ length: 13 }, (_, i) => at(-0.04 + (i / 12) * 1.08)), 0.007, 60, 5), "#3a2a20", S.cloth);
    for (const f of [-0.04, 1.04]) k.add(rod([at(f), [s * ROOM.x, sag(f) + 0.02, -2.1 + f * 4.6]], 0.014, 3, 7), HUE.brass, S.brass).ball(0.03, ...at(f), HUE.brass, S.brass, [1, 1, 1], 10);
    for (let i = 0; i <= 25; i++) {
      const [px, py, pz] = at(i / 25);
      k.ball(0.021, px, py - 0.045, pz, "#ffdf9f", lit(1.2), [1, 1.35, 1], 8).tube(0.012, 0.014, 0.03, px, py - 0.012, pz, "#1f3a2a", S.satin, 6);
      b.bulbs.push({ p: [px, py - 0.045, pz], c: i % 5 === 2 ? "#ff8a6a" : "#ffcf85", t: 0, size: 0.045 });
    }
    b.lamps.push({ x: x - s * 0.5, y: 2.3, z: -0.8, k: 0.5, reach: 3 }, { x: x - s * 0.5, y: 2.3, z: 1.4, k: 0.5, reach: 3 });
  }
}
export function fire() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 3 }, uK: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uTime, uK; varying vec2 vUv;${NOISE}
      void main() {
        vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y);
        float t = uTime;
        float n = n2(vec2(p.x * 3.2 + 9.0, p.y * 2.6 - t * 1.9)) * 0.62 + n2(vec2(p.x * 7.5 + 3.0, p.y * 6.0 - t * 3.4)) * 0.38;
        p.x += (n2(vec2(p.y * 3.0 - t * 1.4, 4.0)) - 0.5) * 0.35 * p.y;
        float tongues = 0.62 + 0.3 * sin(p.x * 9.0 + sin(t * 1.3) * 0.8) * cos(p.x * 4.0 - t * 0.7);
        float body = (1.0 - p.x * p.x * 1.15) * tongues - p.y * 0.98;
        float f = smoothstep(0.0, 0.42, body + (n - 0.5) * 0.75);
        f *= smoothstep(0.0, 0.08, vUv.y) * smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x) * smoothstep(1.0, 0.8, vUv.y);
        vec3 c = mix(vec3(0.9, 0.16, 0.02), vec3(1.5, 0.72, 0.18), smoothstep(0.2, 0.75, f));
        c = mix(c, vec3(1.7, 1.3, 0.65), smoothstep(0.72, 1.0, f) * smoothstep(0.7, 0.0, p.y));
        gl_FragColor = vec4(c * f * uK, f);
      }`,
  });
}
