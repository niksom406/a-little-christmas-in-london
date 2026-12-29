import * as THREE from "three";
import { H, W, compose, type CardId, type Fit, type Look } from "@/features/selfie/draw";
import { PRODUCTS, fir } from "../ChristmasMarket/products";
import { ringWreath, swag, type Build } from "../ChristmasMarket/stalls";
import { makeTree } from "../ChristmasMarket/square";
import { HUE, S, bow, facetStar, holly, lathe, lit, rod, seg, some } from "../ChristmasMarket/surface";
import { move, type Kit, type V3 } from "../WinterVillage/kit";
import { Interior, type InteriorOptions } from "./Interior";
import { GILT, boards, ceiling, drape, facing, hanging, marquee, outside, parcel, rug, sash, sheet, wall, type Opening } from "./joinery";

const ROOM = { x: 4.4, back: -4, front: 4.4, h: 4 };
/** The great mirror: what the visitor and the camera see. Same shape as the finished picture. */
const MIRROR = { w: 2, h: 2.5, y: 1.78, z: -3.3 };
const WINDOW: Opening = { x: 0.3, w: 1.5, y0: 1.12, y1: 3.1 };

/** What is in the mirror at this moment. */
export interface Picture { video: HTMLVideoElement | null; card: CardId; look: Look; fit: Fit | null }
interface Options extends InteriorOptions {
  name: string;
  /** The hat was moved or made bigger by hand. */
  onFit: (change: Partial<Fit>) => void;
  /** Where the face is in this camera picture, if anything can tell. */
  track: (video: HTMLVideoElement) => Fit | null;
  onHat: () => void;
}

/** The Winter Studio: a photographer's set with a gilded mirror that shows the picture being made. */
export class Studio extends Interior {
  private o2: Options;
  private pic: Picture = { video: null, card: "clock", look: { hat: "none", snow: false, lights: false, holly: false, words: "" }, fit: null };
  private c = document.createElement("canvas");
  private g: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private glass: THREE.Mesh;
  private flashLamp: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private flash = 0;
  private dirty = true;
  private odd = 0;
  /** A picture was taken: the mirror holds still. */
  private held = false;
  private grip: { dx: number; dy: number } | null = null;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, o: Options) {
    super(renderer, scene, o);
    this.o2 = o;
    this.furnish([shell, set, (k, b) => props(k, b, o.name)], models());
    this.shade([
      { at: [0, 0.012, MIRROR.z + 0.05], w: 3.6, h: 1.8, k: 0.65 },
      { at: [-2.35, 0.012, -1.5], w: 1.7, h: 1.7, k: 0.45 },
      { at: [2.35, 0.012, -2.55], w: 1.1, h: 1.1, k: 0.45 },
      { at: [3.25, 0.012, -2.75], w: 3, h: 2.6, k: 0.6 },
      { at: [-3.7, 0.012, -2.9], w: 1.7, h: 1.3, k: 0.6 },
      { at: [-ROOM.x + 0.3, 0.012, 0], w: 0.9, h: 9, k: 0.4 },
      { at: [ROOM.x - 0.3, 0.012, 0], w: 0.9, h: 9, k: 0.4 },
    ]);
    this.snowfall([{ at: [-ROOM.x - 2.4, 2, -0.3], size: [3.6, 6, 7] }]);

    [this.c.width, this.c.height] = this.low ? [540, 675] : [864, 1080];
    this.g = this.c.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.generateMipmaps = false;
    this.tex.minFilter = THREE.LinearFilter;
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR.w, MIRROR.h), new THREE.MeshBasicMaterial({ map: this.tex, color: "#f2f0ee" }));
    this.glass.position.set(0, MIRROR.y, MIRROR.z + 0.03);
    this.flashLamp = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), new THREE.MeshBasicMaterial({ color: "#ffe9c4", toneMapped: false }));
    this.flashLamp.position.set(-2.09, 1.98, -1.6);
    this.flashLamp.rotation.y = 0.62;
    this.root.add(this.glass, this.flashLamp);
    this.glide({ eye: [1.1, 1.75, 4.1], aim: [-0.2, 1.75, -3] }, 0.01);
    this.at0();
    this.listen();
    document.fonts?.load("92px Caprasimo", "A").then(() => (this.dirty = true), () => {});
  }
  private at0() {
    super.step(0.02);
  }

  /** Steps up to the mirror. Called again whenever the free part of the screen changes. */
  arrive(secs = 3.2) {
    this.glide(this.frame([0, MIRROR.y + 0.03, MIRROR.z], [0, 0, 1], MIRROR.w + 0.5, MIRROR.h + 0.5, 1.03), secs);
  }
  show(p: Picture) {
    this.pic = p;
    this.dirty = true;
  }
  /** Takes the picture at full size and holds it in the mirror. */
  shoot(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    [c.width, c.height] = [W, H];
    compose(c.getContext("2d")!, { ...this.pic, fit: this.fit(), t: this.clock });
    this.g.drawImage(c, 0, 0, this.c.width, this.c.height);
    this.tex.needsUpdate = true;
    this.held = true;
    this.flash = 1;
    return c;
  }
  again() {
    this.held = false;
    this.dirty = true;
  }

  private last: Fit | null = null;
  private seen = 0;
  /** The face is followed smoothly; for a moment after it is lost the hat stays where it was. */
  private fit(): Fit | null {
    const { video, look, fit } = this.pic;
    if (!video || look.hat === "none") return fit;
    const f = this.o2.track(video);
    if (f) {
      const l = this.last;
      const k = l && performance.now() - this.seen < 400 ? 0.55 : 1;
      this.last = l ? { x: l.x + (f.x - l.x) * k, y: l.y + (f.y - l.y) * k, size: l.size + (f.size - l.size) * k, tilt: l.tilt + (f.tilt - l.tilt) * k } : f;
      this.seen = performance.now();
    } else if (performance.now() - this.seen > 900) this.last = null;
    return this.last ?? fit;
  }
  private get clock() {
    return this.o.still ? 2 : this.time;
  }

  private spot(ray: THREE.Raycaster) {
    const hit = ray.intersectObject(this.glass)[0];
    return hit?.uv ? { x: hit.uv.x * W, y: (1 - hit.uv.y) * H } : null;
  }
  /** The pointer is on the hat, and there is no face for it to follow. */
  private onHat(p: { x: number; y: number } | null) {
    const { fit, look } = this.pic;
    return !!(p && fit && !this.held && !this.last && look.hat !== "none" && Math.hypot(p.x - fit.x, p.y - fit.y + fit.size * 0.35) < fit.size * 0.8);
  }
  protected grab(ray: THREE.Raycaster) {
    const p = this.spot(ray);
    if (!this.onHat(p)) return false;
    this.grip = { dx: this.pic.fit!.x - p!.x, dy: this.pic.fit!.y - p!.y };
    this.canvas.style.cursor = "grabbing";
    this.o2.onHat();
    return true;
  }
  protected drag(ray: THREE.Raycaster) {
    const p = this.spot(ray);
    if (p && this.grip) this.o2.onFit({ x: p.x + this.grip.dx, y: p.y + this.grip.dy });
  }
  protected zoom(k: number) {
    const { fit, look } = this.pic;
    if (fit && look.hat !== "none" && !this.held && !this.last) this.o2.onFit({ size: fit.size * k });
  }
  protected tap() {}
  protected over(ray: THREE.Raycaster | null) {
    this.canvas.style.cursor = ray && this.onHat(this.spot(ray)) ? "grab" : "";
  }

  protected tick(dt: number) {
    this.flash = Math.max(0, this.flash - dt * 1.6);
    this.flashLamp.material.color.set("#ffe9c4").multiplyScalar(0.7 + this.flash * 9);
    const { video, look } = this.pic;
    const alive = video || (!this.o.still && (look.snow || look.lights || look.hat !== "none"));
    // thirty pictures a second is what the camera gives
    if (this.held || !(this.dirty || (alive && ++this.odd % 2 === 0))) return;
    this.dirty = false;
    compose(this.g, { ...this.pic, fit: this.fit(), t: this.clock });
    this.tex.needsUpdate = true;
  }
}

function shell(k: Kit, b: Build) {
  const { x, back, front, h } = ROOM;
  const [paper, stripe, wood] = ["#1f4a3b", "#265645", "#5b3824"];
  boards(k, -x, x, back, front, ["#6b4128", "#74492e", "#5f3a24", "#7c5033"]);
  const deep = front - back;
  const mid = (front + back) / 2;
  facing(k, move(0, 0, back), () => wall(k, x * 2, h, paper, stripe, wood));
  facing(k, move(-x, 0, mid, Math.PI / 2), () => {
    wall(k, deep, h, paper, stripe, wood, [WINDOW]);
    sash(k, b, WINDOW);
    outside(k, 4);
  });
  facing(k, move(x, 0, mid, -Math.PI / 2), () => {
    wall(k, deep, h, paper, stripe, wood);
    // other people's Christmases, framed
    for (const [px, py, w, ph, c] of [[-1.3, 2.35, 0.5, 0.62, "#c9a878"], [-0.6, 2.5, 0.42, 0.42, "#9fb2c9"], [-0.62, 1.88, 0.46, 0.56, "#c9948a"], [-1.3, 1.62, 0.4, 0.4, "#a8bfa0"], [0.3, 2.2, 0.72, 0.9, "#d8bf94"], [1.15, 2.4, 0.44, 0.56, "#8fa3c4"], [1.15, 1.72, 0.46, 0.46, "#c9a878"]] as const) {
      k.box(w, ph, 0.035, px, py, 0.03, HUE.brass, S.brass, 0.01).box(w - 0.07, ph - 0.07, 0.01, px, py, 0.05, "#f3ead6", S.matt).box(w - 0.18, ph - 0.18, 0.01, px, py, 0.054, c, S.satin);
      // a small tree, a star over it
      k.add(new THREE.ConeGeometry(w * 0.17, ph * 0.34, 3).scale(1, 1, 0.08), "#1f5a3a", S.matt, [px, py - ph * 0.08, 0.064]).add(facetStar(w * 0.05, 0.003), HUE.gold, S.foil, [px, py + ph * 0.15, 0.064]);
    }
    swag(k, b, [[-1.9, 3.35, 0.08], [-0.9, 3.05, 0.1], [0.1, 3.3, 0.08], [1.1, 3.05, 0.1], [2.1, 3.35, 0.08]], 0.13, 0.18);
    for (const s of [-1, 1]) sconce(k, b, s * 2.6, 2.15);
  });
  facing(k, move(0, 0, front, Math.PI), () => sheet(k, x * 2, h, paper, S.cloth, [0, h / 2, 0], undefined, 0.6));
  ceiling(k, b, x * 2, deep, h, "#4a2d1c", [-1.5, 1.2, 3.6]);
  hanging(k, b, -1.9, 2.95, -1.5, 0.45, 0.8);
  hanging(k, b, 1.9, 2.95, -1.5, 0.45, 0.8);
  hanging(k, b, 0, 3, 1.2, 0.4, 0.8);
  rug(k, 0, -0.9, 1.9, "#7d1523", "#1f4a3b", 0.82);
}
export function sconce(k: Kit, b: Build, x: number, y: number, power = 0.75) {
  k.add(facetStar(0.07, 0.02, 0.6), HUE.brass, S.brass, [x, y - 0.12, 0.03]).add(rod([[x, y - 0.12, 0.03], [x, y - 0.18, 0.12], [x, y - 0.1, 0.17], [x, y - 0.03, 0.17]], 0.012, 14, 7), HUE.brass, S.brass);
  k.add(lathe([[0.045, 0], [0.07, 0.02], [0.095, 0.1], [0.075, 0.18], [0.06, 0.21]], 16), "#ffdca0", lit(0.95), [x, y - 0.03, 0.17]);
  const p = new THREE.Vector3(x, y + 0.08, 0.28).applyMatrix4(k.frame);
  b.bulbs.push({ p: p.toArray() as V3, c: "#ffc070", t: 0, size: 0.09 });
  b.lamps.push({ x: p.x, y: p.y, z: p.z, k: power, reach: 3.4 });
}

/** The set: red velvet, the stage, and the mirror with its ring of lamps. */
function set(k: Kit, b: Build) {
  const { w, h, y, z } = MIRROR;
  const red = "#9c1f2e";
  k.tube(0.03, 0.03, 5.9, 0, 3.52, -3.72, HUE.brass, S.brass, 12, [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) k.ball(0.07, s * 2.98, 3.52, -3.72, HUE.brass, S.brass, [1, 1, 1], 14);
  drape(k, 5.6, 3.42, "#7d1523", [0, 1.77, -3.82], [0, 0, 0], 0, 17);
  drape(k, 1.35, 3.42, red, [-2.2, 1.77, -3.62], [0, 0, 0], -1, 6);
  drape(k, 1.35, 3.42, red, [2.2, 1.77, -3.62], [0, 0, 0], 1, 6);
  for (const s of [-1, 1]) {
    k.add(new THREE.TorusGeometry(0.2, 0.03, 8, seg(24)).rotateX(Math.PI / 2).scale(1.35, 1, 0.7), HUE.gold, S.cloth, [s * 2.62, 1.36, -3.58]);
    k.add(lathe([[0, 0], [0.035, 0.01], [0.03, 0.14], [0.018, 0.17], [0.028, 0.2], [0, 0.23]], 10), HUE.gold, S.cloth, [s * 2.42, 1.04, -3.4]);
  }
  // scalloped pelmet with a fringe
  for (let i = 0; i < 7; i++) {
    const x = -2.4 + i * 0.8;
    const g = new THREE.CylinderGeometry(0.42, 0.42, 0.06, seg(24), 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(0.97, 0.95, 1);
    k.add(g, i % 2 ? red : "#8a1a28", S.cloth, [x, 3.5, -3.5 + (i % 2) * 0.03]);
    for (let j = 0; j <= 12; j++) {
      const a = Math.PI + (j / 12) * Math.PI;
      k.ball(0.02, x + Math.cos(a) * 0.42, 3.5 + Math.sin(a) * 0.41, -3.47 + (i % 2) * 0.03, HUE.gold, S.foil, [1, 1.5, 1], 7);
    }
  }
  // two low steps up to the mirror
  k.add(new THREE.CylinderGeometry(1.75, 1.8, 0.1, seg(56), 2).scale(1, 1, 0.52), "#6b4128", S.varnish, [0, 0.05, z + 0.12]).add(new THREE.TorusGeometry(1.76, 0.014, 6, seg(60)).rotateX(Math.PI / 2).scale(1, 1, 0.52), HUE.brass, S.brass, [0, 0.1, z + 0.12]);
  k.add(new THREE.CylinderGeometry(1.45, 1.48, 0.1, seg(50), 2).scale(1, 1, 0.46), "#7d1523", S.cloth, [0, 0.15, z + 0.08]).add(new THREE.TorusGeometry(1.46, 0.012, 6, seg(56)).rotateX(Math.PI / 2).scale(1, 1, 0.46), HUE.brass, S.brass, [0, 0.2, z + 0.08]);

  // the frame: three mouldings, one inside the other
  k.box(w + 0.5, h + 0.5, 0.06, 0, y, z - 0.06, "#5b3824", S.varnish, 0.02);
  for (const [t, off, d, c] of [[0.2, 0.13, 0.12, "#c98f36"], [0.06, 0.03, 0.15, "#f0c873"], [0.05, 0.225, 0.17, "#e0ac4e"]] as const) {
    for (const s of [-1, 1]) {
      k.box(t, h + off * 2 + t, d, s * (w / 2 + off), y, z + d / 2 - 0.03, c, GILT, 0.022);
      k.box(w + off * 2 + t, t, d + 0.002, 0, y + s * (h / 2 + off), z + d / 2 - 0.03, c, GILT, 0.022);
    }
  }
  const [bw, bh] = [w / 2 + 0.13, h / 2 + 0.13];
  const round: V3[] = [];
  for (let i = 0; i <= 10; i++) for (const s of [-1, 1]) round.push([-bw + (i / 10) * bw * 2, y + s * bh, z + 0.11]);
  for (let i = 1; i < 12; i++) for (const s of [-1, 1]) round.push([s * bw, y - bh + (i / 12) * bh * 2, z + 0.11]);
  marquee(k, b, round, 0.034);
  // the crest: a gold star in evergreen
  const top = y + h / 2 + 0.28;
  fir(k, (f) => [-1.15 + f * 2.3, top + 0.05 - Math.abs(f - 0.5) * 0.24, z + 0.1], some(230), 0.2, 0.13);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) holly(k, s * (0.32 + i * 0.24), top + 0.08 - i * 0.045, z + 0.2, 0.15), k.ball(0.045, s * (0.44 + i * 0.22), top - 0.01 - i * 0.03, z + 0.2, i % 2 ? HUE.red : HUE.gold, [0.14, 0.72, 0], [1, 1, 1], 12);
  k.add(facetStar(0.21, 0.07), "#ffd98a", lit(0.75), [0, top + 0.16, z + 0.17]);
  b.bulbs.push({ p: [0, top + 0.16, z + 0.28], c: "#ffd98a", t: 0, size: 0.14 });
  bow(k, 0, top - 0.09, z + 0.2, 0.34, HUE.red);
  for (const s of [-1, 1]) {
    k.box(0.16, 0.42, 0.3, s * 0.92, 0.38, z, "#5b3824", S.varnish, 0.02).ball(0.075, s * 0.92, 0.24, z + 0.17, HUE.brass, S.brass, [1, 1, 1], 14);
    k.add(rod([[s * 1.42, 0.2, z + 0.1], [s * 1.36, 0.5, z + 0.06], [s * 1.26, 0.52, z + 0.04]], 0.02, 12, 7), HUE.brass, S.brass);
  }
  b.lamps.push({ x: 0, y: 3, z: z + 1.4, k: 1.1, reach: 4.4 }, { x: -1.5, y: 1.5, z: z + 1, k: 0.6, reach: 3 }, { x: 1.5, y: 1.5, z: z + 1, k: 0.6, reach: 3 }, { x: 0, y: 0.7, z: z + 1.3, k: 0.6, reach: 3 });
}

/** The photographer's things. */
function props(k: Kit, b: Build, name: string) {
  // the old bellows camera on its wooden legs, looking at whoever comes in
  facing(k, move(-2.35, 0, -1.5, 0.62), () => {
    const wood = "#8a5a35";
    for (const a of [0.5, 2.6, 4.7]) {
      const [cx, cz] = [Math.sin(a), Math.cos(a)];
      k.add(rod([[cx * 0.09, 1.18, cz * 0.09], [cx * 0.52, 0.02, cz * 0.52]], 0.024, 4, 8), wood, S.varnish).ball(0.032, cx * 0.52, 0.025, cz * 0.52, HUE.brass, S.brass, [1, 0.8, 1], 10).ball(0.034, cx * 0.27, 0.68, cz * 0.27, HUE.brass, S.brass, [1, 0.7, 1], 10);
    }
    k.tube(0.13, 0.15, 0.06, 0, 1.2, 0, HUE.brass, S.brass, 20).box(0.16, 0.03, 0.62, 0, 1.25, 0.03, wood, S.varnish, 0.008);
    k.box(0.42, 0.46, 0.1, 0, 1.5, -0.2, wood, S.varnish, 0.012).box(0.36, 0.4, 0.06, 0, 1.5, 0.26, wood, S.varnish, 0.012);
    for (let i = 0; i < 9; i++) k.box(0.37 - i * 0.014, 0.41 - i * 0.014, 0.026, 0, 1.5, -0.13 + i * 0.043, i % 2 ? "#6d1420" : "#8f1d2c", S.cloth, 0.008);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(0.05, 0.05, 0.012, s * 0.155, 1.5 + t * 0.175, 0.294, HUE.brass, S.brass, 0.004);
    k.add(lathe([[0.075, 0], [0.09, 0.01], [0.09, 0.05], [0.075, 0.06], [0.075, 0.13], [0.095, 0.15], [0.095, 0.19], [0.08, 0.19], [0.072, 0.13]], 26).rotateX(Math.PI / 2), HUE.brass, S.brass, [0, 1.5, 0.29]);
    k.add(new THREE.SphereGeometry(0.075, 20, 10, 0, 6.29, 0, 0.9).rotateX(Math.PI / 2), "#26324d", S.glass, [0, 1.5, 0.375]);
    // the flash dish on its arm
    k.add(rod([[0.2, 1.62, -0.18], [0.32, 1.7, -0.1], [0.27, 1.98, 0]], 0.012, 12, 6), HUE.brass, S.brass);
    k.add(lathe([[0.02, 0], [0.09, 0.03], [0.15, 0.09], [0.165, 0.12], [0.15, 0.115], [0.02, 0.02]], 26).rotateX(Math.PI / 2), HUE.steel, S.mirror, [0.27, 1.98, 0]);
    // the cloth to hide under
    drape(k, 0.5, 0.6, "#23262f", [0, 1.44, -0.27], [0.1, Math.PI, 0], 0, 5);
    k.box(0.48, 0.03, 0.2, 0, 1.745, -0.19, "#23262f", S.cloth, 0.012);
    k.add(rod([[0.21, 1.4, -0.15], [0.3, 1.2, -0.05], [0.26, 1.02, 0.05]], 0.006, 12, 5), HUE.dark, S.matt).ball(0.035, 0.26, 0.98, 0.05, "#7d1523", S.satin, [1, 1.25, 1], 12);
    holly(k, 0, 1.77, -0.12, 0.13);
  });
  // a studio lamp under a white umbrella
  facing(k, move(2.35, 0, -2.55, -0.5), () => {
    for (let i = 0; i < 3; i++) k.add(rod([[0, 0.42, 0], [Math.sin(i * 2.09) * 0.36, 0.015, Math.cos(i * 2.09) * 0.36]], 0.014, 3, 6), HUE.dark, S.iron);
    k.tube(0.013, 0.017, 2.05, 0, 1.24, 0, HUE.dark, S.iron, 8).tube(0.055, 0.055, 0.22, 0, 2.26, -0.02, HUE.dark, S.iron, 14, [Math.PI / 2, 0, 0]);
    k.add(new THREE.SphereGeometry(0.46, seg(32), 10, 0, 6.29, 0, 0.92).scale(1, 0.62, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.36), "#d8c4a0", S.cloth, [0, 2.36, -0.42]);
    const inner = new THREE.SphereGeometry(0.453, seg(32), 10, 0, 6.29, 0, 0.92).scale(1, 0.62, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.36);
    inner.index!.array.reverse(); // seen from inside
    k.add(inner, "#e8d6b4", S.cloth, [0, 2.36, -0.42]);
    k.tube(0.006, 0.006, 0.66, 0, 2.36, -0.36, HUE.steel, S.iron, 6, [Math.PI / 2, 0, 0]);
  });
  b.lamps.push({ x: 1.7, y: 2.2, z: -1.1, k: 0.8, reach: 4 });
  // the dressing table: hats to try
  facing(k, move(-3.75, 0, -2.9, 0.85), () => {
    k.box(1.3, 0.05, 0.55, 0, 0.86, 0, "#7a4a2c", S.varnish, 0.012).box(1.2, 0.14, 0.48, 0, 0.77, 0, "#6b4128", S.varnish, 0.01);
    for (const s of [-1, 1]) {
      k.box(0.36, 0.09, 0.012, s * 0.3, 0.77, 0.245, "#7c5033", S.varnish, 0.004).ball(0.017, s * 0.3, 0.77, 0.262, HUE.brass, S.brass, [1, 1, 1], 9);
      for (const t of [-1, 1]) k.add(lathe([[0.02, 0], [0.028, 0.04], [0.018, 0.1], [0.03, 0.4], [0.02, 0.5], [0.034, 0.56], [0.034, 0.72]], 12), "#6b4128", S.varnish, [s * 0.55, 0, t * 0.19]);
    }
    const stand = (x: number, h: number) => k.add(lathe([[0, 0], [0.09, 0], [0.09, 0.015], [0.02, 0.03], [0.014, h - 0.05], [0.07, h], [0.055, h + 0.05], [0, h + 0.06]], 16), HUE.brass, S.brass, [x, 0.885, 0]);
    stand(-0.36, 0.2);
    stand(0.36, 0.22);
    santa(k, -0.36, 1.12, 0);
    ears(k, 0.36, 1.15, 0);
  });
  b.lamps.push({ x: -3.2, y: 1.7, z: -2.2, k: 0.55, reach: 2.4 });
  makeTree(k, b, { x: 3.4, z: -3.0, h: 2.75, r: 0.66 });
  for (const [x, z, w, h, t, c, r] of [[2.55, -2.35, 0.42, 0.3, 0.3, HUE.red, HUE.gold], [3.05, -2.05, 0.34, 0.42, -0.4, HUE.blue, HUE.cream], [3.62, -2.0, 0.48, 0.24, 0.2, HUE.gold, HUE.red], [2.62, -2.36, 0.26, 0.18, 0.9, HUE.cream, HUE.green]] as const) parcel(k, x, x === 2.62 ? 0.3 : 0.02, z, w, h, t, c, r);
  b.boards.push({ text: name, tint: "#7d1523", m: move(0, 3.72, ROOM.back + 0.36), w: 2.6, h: 0.3 });
  k.box(2.7, 0.38, 0.06, 0, 3.72, ROOM.back + 0.32, HUE.brass, S.brass, 0.016);
  for (const s of [-1, 1]) ringWreath(k, s * 3.55, 2.55, ROOM.back + 0.08, 0.3);
}
function santa(k: Kit, x: number, y: number, z: number) {
  k.add(rod([[x, y, z], [x, y + 0.14, z], [x + 0.05, y + 0.24, z], [x + 0.14, y + 0.24, z + 0.02], [x + 0.19, y + 0.13, z + 0.03]], 0.05, 18, 10), "#b3222f", S.cloth);
  k.add(lathe([[0.135, 0], [0.12, 0.08], [0.075, 0.17], [0.045, 0.22], [0, 0.23]], 20), "#b3222f", S.cloth, [x, y, z]);
  k.add(new THREE.TorusGeometry(0.135, 0.036, 10, 24).rotateX(Math.PI / 2), HUE.snow, S.sugar, [x, y + 0.01, z]).ball(0.05, x + 0.195, y + 0.09, z + 0.03, HUE.snow, S.sugar, [1, 1, 1], 14);
}
function ears(k: Kit, x: number, y: number, z: number) {
  k.add(new THREE.TorusGeometry(0.11, 0.014, 8, 24, Math.PI), "#a92332", S.cloth, [x, y - 0.04, z]);
  for (const s of [-1, 1]) {
    k.add(rod([[x + s * 0.05, y + 0.06, z], [x + s * 0.09, y + 0.18, z], [x + s * 0.17, y + 0.24, z], [x + s * 0.17, y + 0.36, z]], 0.014, 14, 7), HUE.wood, S.wood).add(rod([[x + s * 0.12, y + 0.21, z], [x + s * 0.21, y + 0.25, z], [x + s * 0.24, y + 0.32, z]], 0.011, 8, 6), HUE.wood, S.wood).add(rod([[x + s * 0.075, y + 0.14, z], [x + s * 0.06, y + 0.22, z], [x + s * 0.075, y + 0.28, z]], 0.01, 8, 6), HUE.wood, S.wood);
    k.ball(0.05, x + s * 0.14, y + 0.03, z + 0.01, "#8a5f3f", S.cloth, [1.5, 0.62, 0.4], 12).ball(0.032, x + s * 0.14, y + 0.028, z + 0.026, "#e2a79a", S.cloth, [1.4, 0.55, 0.3], 10);
  }
}
/** A few things straight from the market's stalls. */
function models() {
  const put = (id: string, x: number, y: number, z: number, turn: number, s: number) => PRODUCTS[id]().solid.clone().applyMatrix4(move(x, y, z, turn).multiply(new THREE.Matrix4().makeScale(s, s, s)));
  return [put("teddy", 1.5, 0.1, -2.75, -0.3, 1.7), put("poinsettia", -ROOM.x + 0.22, 1.13, 0.4, 1.57, 0.9)];
}
