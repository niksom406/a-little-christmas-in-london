import * as THREE from "three";
import { drift, lantern, ringWreath, swag, type Build } from "../ChristmasMarket/stalls";
import { HUE, S, bow, lathe, lit } from "../ChristmasMarket/surface";
import { Kit, move, solid, type V3 } from "../WinterVillage/kit";
import { ASHLAR, BRICK } from "./city";
import { course, mansard, railings, sash, shell, stack } from "./houses";
import { TOWNHOUSE } from "./plan";
import { PAVED } from "./street";

/**
 * The Christmas home: the one house in the city whose door opens on the living room. Red brick with white stone, a porch
 * on columns, a deep red door. The front looks towards +z and stands on z = 0, like every other house. Its lights belong to
 * the zone that is never dark. The door itself is separate, because it opens.
 */
const CREAM = "#f1eadb";
const STONE = "#d8d0c0";
/** The doorway: how high its step is, and the size of the leaf. The hinge is on the left. */
export const LEAF = { step: 0.51, w: 1.2, h: 2.34, hinge: -0.6, z: -0.1 };
const HALL = { w: 2.0, h: 2.42, d: 4.2 };
const TOP = 10.3;
/** Somebody is always at home here: every window is lit, unlike the city's, where some are dark. */
const LIGHT = { c: "#ffb55c", mask: lit(0.84) };

export function townhouse(k: Kit, b: Build) {
  const { w, d } = TOWNHOUSE;
  const { step } = LEAF;
  /* walls, with room for a hall behind the door */
  const side = (w - HALL.w) / 2;
  shell(k, w, d, TOP, BRICK, "#ffffff", false);
  k.box(w, TOP, d - HALL.d, 0, TOP / 2, -HALL.d - (d - HALL.d) / 2, "#ffffff", BRICK);
  for (const s of [-1, 1]) k.box(side, TOP, HALL.d, s * (HALL.w / 2 + side / 2), TOP / 2, -HALL.d / 2, "#ffffff", BRICK);
  k.box(HALL.w, TOP - step - HALL.h, HALL.d, 0, (TOP + step + HALL.h) / 2, -HALL.d / 2, "#ffffff", BRICK).box(HALL.w, step, HALL.d, 0, step / 2, -HALL.d / 2, STONE, S.matt);
  // white corner stones
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) k.box(i % 2 ? 0.36 : 0.56, 0.5, 0.1, s * (w / 2 - (i % 2 ? 0.17 : 0.27)), 0.75 + i * 0.66, 0.02, CREAM, S.matt, 0.02);
  k.box(w + 0.1, 0.5, 0.12, 0, 0.25, 0.02, CREAM, ASHLAR);

  /* the hall you see when the door opens, and walk into: tiles and a runner, coats on their hooks, and the glow of the living room behind glass doors */
  const [hx, hy, hz] = [HALL.w / 2, step, -HALL.d];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) k.box(0.4, 0.03, 0.4, (i - 2) * 0.4, hy + 0.01, -0.3 - j * 0.41, (i + j) % 2 ? "#e6dac2" : "#54373a", S.gloss);
  k.box(0.86, 0.012, HALL.d - 0.75, 0, hy + 0.032, hz / 2 - 0.25, "#d9a441", S.cloth).box(0.78, 0.016, HALL.d - 0.75, 0, hy + 0.034, hz / 2 - 0.25, "#8f1722", S.cloth);
  k.box(HALL.w, HALL.h, 0.04, 0, hy + HALL.h / 2, hz + 0.03, "#d8a868", S.matt).box(HALL.w, 0.04, HALL.d - 0.1, 0, hy + HALL.h - 0.03, hz / 2 - 0.05, "#f2e2c4", S.matt);
  for (const s of [-1, 1]) {
    k.box(0.04, HALL.h, HALL.d - 0.1, s * (hx - 0.02), hy + HALL.h / 2, hz / 2 - 0.05, "#d8a868", S.matt).box(0.05, 0.86, HALL.d - 0.14, s * (hx - 0.03), hy + 0.43, hz / 2 - 0.05, "#5d3a22", S.satin);
    k.box(0.08, 0.05, HALL.d - 0.14, s * (hx - 0.05), hy + 0.88, hz / 2 - 0.05, "#7a4e2c", S.varnish).box(0.08, 0.1, HALL.d - 0.14, s * (hx - 0.05), hy + HALL.h - 0.09, hz / 2 - 0.05, CREAM, S.matt);
    for (let i = 0; i < 6; i++) k.box(0.02, 0.56, 0.44, s * (hx - 0.06), hy + 0.46, -0.5 - i * 0.62, "#6d4529", S.satin, 0.008);
  }
  // the glass doors at the end, with the room's tree behind them
  const gz = hz + 0.08;
  k.box(1.36, 2.0, 0.02, 0, hy + 1.02, gz, "#ffb765", lit(0.8));
  k.add(new THREE.ConeGeometry(0.3, 1.25, 12).scale(1, 1, 0.05), "#2c5a34", S.matt, [0.36, hy + 0.98, gz + 0.02]);
  for (let i = 0; i < 12; i++) k.ball(0.022, 0.36 + Math.sin(i * 2.3) * (0.24 - i * 0.018), hy + 0.44 + i * 0.092, gz + 0.045, ["#ffd890", "#ff7058", "#ffe9b8"][i % 3], lit(1.5), [1, 1, 0.5], 6);
  k.ball(0.05, 0.36, hy + 1.65, gz + 0.045, "#ffe6a4", lit(1.6), [1, 1.2, 0.4], 6);
  for (const s of [-1, 1]) {
    k.box(0.14, 2.14, 0.1, s * 0.74, hy + 1.07, gz + 0.04, CREAM, S.satin, 0.01).box(0.07, 2.0, 0.06, s * 0.045, hy + 1.02, gz + 0.05, CREAM, S.satin).box(0.05, 2.0, 0.05, s * 0.645, hy + 1.02, gz + 0.05, CREAM, S.satin);
    k.box(0.62, 0.34, 0.05, s * 0.35, hy + 0.2, gz + 0.045, CREAM, S.satin).box(0.46, 0.18, 0.06, s * 0.35, hy + 0.2, gz + 0.05, "#e2d6bd", S.satin);
    k.box(0.022, 1.66, 0.03, s * 0.35, hy + 1.2, gz + 0.05, CREAM, S.satin).ball(0.03, s * 0.1, hy + 1.0, gz + 0.11, HUE.brass, S.brass, [1, 1, 1], 8);
    for (const y of [0.78, 1.18, 1.58]) k.box(0.6, 0.022, 0.03, s * 0.35, hy + y, gz + 0.05, CREAM, S.satin);
  }
  k.box(1.66, 0.16, 0.14, 0, hy + 2.1, gz + 0.05, CREAM, S.satin, 0.01);
  swag(k, b, [[-0.86, hy + 1.72, gz + 0.14], [-0.8, hy + 2.12, gz + 0.16], [0, hy + 2.02, gz + 0.18], [0.8, hy + 2.12, gz + 0.16], [0.86, hy + 1.72, gz + 0.14]], 0.09, 0.13);
  // on the right: coats, scarves, boots. On the left, past the open door: a table with a lamp, parcels under it, a looking glass
  k.box(0.04, 0.12, 1.5, hx - 0.06, hy + 1.72, -1.9, "#7a4e2c", S.varnish);
  ["#2d4a63", "#8f1722", "#54613a"].forEach((c, i) => {
    const z = -1.42 - i * 0.48;
    k.ball(0.025, hx - 0.12, hy + 1.71, z, HUE.brass, S.brass, [1, 1, 1], 8).box(0.12, 0.8 - i * 0.12, 0.3, hx - 0.13, hy + 1.28 + i * 0.05, z, c, S.cloth, 0.05).box(0.05, 0.6, 0.07, hx - 0.21, hy + 1.38, z + 0.05, ["#d9a441", "#efe6d4", "#a92332"][i], S.cloth, 0.02);
    k.box(0.22, 0.09, 0.1, hx - 0.17, hy + 0.08, z, "#3a241a", S.satin, 0.03).box(0.1, 0.24, 0.1, hx - 0.12, hy + 0.17, z, "#3a241a", S.satin, 0.03);
  });
  k.box(0.3, 0.04, 0.95, -hx + 0.2, hy + 0.8, -2.55, "#7a4e2c", S.varnish, 0.01);
  for (const z of [-2.12, -2.98]) k.box(0.24, 0.78, 0.04, -hx + 0.2, hy + 0.4, z, "#6b4327", S.varnish);
  k.box(0.24, 0.24, 0.3, -hx + 0.22, hy + 0.15, -2.36, "#1f5a44", S.satin, 0.01).box(0.25, 0.25, 0.05, -hx + 0.22, hy + 0.15, -2.36, HUE.gold, S.foil).box(0.22, 0.18, 0.26, -hx + 0.22, hy + 0.12, -2.72, "#a92332", S.satin, 0.01).box(0.23, 0.19, 0.05, -hx + 0.22, hy + 0.12, -2.72, CREAM, S.satin);
  k.tube(0.035, 0.06, 0.2, -hx + 0.2, hy + 0.92, -2.78, HUE.brass, S.brass, 12).tube(0.07, 0.13, 0.17, -hx + 0.2, hy + 1.1, -2.78, "#ffd28a", lit(1.05), 16);
  k.box(0.03, 0.74, 0.54, -hx + 0.055, hy + 1.4, -2.4, HUE.gold, S.foil, 0.01).box(0.035, 0.62, 0.42, -hx + 0.058, hy + 1.4, -2.4, "#8fa0b4", S.gloss);
  // the lantern under the ceiling
  k.tube(0.008, 0.008, 0.1, 0, hy + 2.35, -1.5, HUE.dark, S.iron, 5).box(0.17, 0.2, 0.17, 0, hy + 2.19, -1.5, "#ffcf82", lit(1.2)).box(0.21, 0.03, 0.21, 0, hy + 2.3, -1.5, HUE.brass, S.brass).box(0.21, 0.03, 0.21, 0, hy + 2.08, -1.5, HUE.brass, S.brass);
  b.lamps.push({ x: 0, y: hy + 1.95, z: -1.4, k: 1.5, reach: 3.4 }, { x: 0, y: hy + 1.2, z: hz + 0.9, k: 1.1, reach: 2.6 }, { x: -0.6, y: hy + 1.2, z: -2.7, k: 0.8, reach: 1.8 });

  /* door case: white posts, narrow lights either side, a fan of glass above */
  for (const s of [-1, 1]) {
    k.box(0.12, HALL.h, 0.24, s * 0.66, hy + HALL.h / 2, 0.02, CREAM, S.satin).box(0.14, HALL.h + 0.06, 0.26, s * 1.02, hy + HALL.h / 2, 0.02, CREAM, S.satin);
    k.box(0.24, 1.5, 0.04, s * 0.84, hy + 1.6, -0.02, LIGHT.c, LIGHT.mask).box(0.24, 0.8, 0.12, s * 0.84, hy + 0.42, 0, CREAM, S.satin);
    for (const y of [1.2, 1.6, 2.0]) k.box(0.24, 0.03, 0.07, s * 0.84, hy + y, 0.01, CREAM, S.satin);
  }
  const fy = hy + HALL.h + 0.06;
  k.box(2.2, 0.14, 0.3, 0, fy - 0.02, 0.05, CREAM, S.satin);
  const arc = (r: number): [number, number][] => Array.from({ length: 15 }, (_, i) => [Math.cos((i / 14) * Math.PI) * r, Math.sin((i / 14) * Math.PI) * r * 0.62]);
  k.add(solid(arc(0.94), 0.05), LIGHT.c, LIGHT.mask, [0, fy + 0.05, 0.04]);
  k.add(new THREE.TorusGeometry(0.98, 0.075, 6, 22, Math.PI).scale(1, 0.62, 1), CREAM, S.satin, [0, fy + 0.05, 0.08]);
  for (let i = 1; i < 7; i++) {
    const a = (i / 7) * Math.PI;
    const l = Math.hypot(Math.cos(a) * 0.92, Math.sin(a) * 0.57);
    k.box(l, 0.028, 0.04, (Math.cos(a) * 0.92) / 2, fy + 0.05 + (Math.sin(a) * 0.57) / 2, 0.09, CREAM, S.satin, 0, [0, 0, Math.atan2(Math.sin(a) * 0.57, Math.cos(a) * 0.92)]);
  }
  k.ball(0.13, 0, fy + 0.07, 0.09, CREAM, S.satin, [1, 0.8, 0.4], 12);

  /* the porch */
  const pz = 0.98;
  const py = fy + 0.78;
  for (const s of [-1, 1]) {
    k.box(0.44, 0.16, 0.44, s * 1.24, hy + 0.08, pz, CREAM, S.satin, 0.02);
    k.add(lathe([[0.17, 0], [0.19, 0.05], [0.155, 0.1], [0.155, 0.2], [0.13, py - hy - 0.5], [0.16, py - hy - 0.44], [0.13, py - hy - 0.4], [0.2, py - hy - 0.32], [0, py - hy - 0.32]], 18), CREAM, S.satin, [s * 1.24, hy + 0.16, pz]);
    k.box(0.46, 0.12, 0.46, s * 1.24, py - 0.1, pz, CREAM, S.satin, 0.02).box(0.3, py - hy, 0.14, s * 1.24, (py + hy) / 2, 0.06, CREAM, S.satin);
  }
  k.box(3.06, 0.3, 1.42, 0, py + 0.11, 0.56, CREAM, S.satin, 0.02).box(3.24, 0.1, 1.54, 0, py + 0.3, 0.56, CREAM, S.satin, 0.02).box(3.06, 0.04, 1.42, 0, py - 0.03, 0.56, "#e9ddc2", S.matt);
  k.add(solid([[-1.56, 0], [1.56, 0], [0, 0.66]], 1.3, 0.02), CREAM, S.satin, [0, py + 0.35, 0.6]);
  k.add(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 20).rotateX(Math.PI / 2), HUE.gold, S.foil, [0, py + 0.6, 1.25]);
  const slope = Math.atan2(0.66, 1.56);
  for (const s of [-1, 1]) k.box(1.86, 0.15, 1.5, s * 0.82, py + 0.79, 0.6, HUE.snow, S.sugar, 0.05, [0, 0, -s * slope]);
  lantern(k, b, 0, py - 0.66, 0.75, 1.5, 0.12, 1.5);

  /* three steps, swept but still white at the sides */
  for (let i = 0; i < 3; i++) k.box(3.1 - (2 - i) * -0.24, 0.17, 1.36 + (2 - i) * 0.3, 0, 0.085 + i * 0.17, (1.36 + (2 - i) * 0.3) / 2, "#c9c4ba", S.matt, 0.02);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) drift(k, 0.5, 0.08, 0.3, s * (1.32 + (2 - i) * 0.12), 0.17 + i * 0.17, 1.2 + (2 - i) * 0.3);
  k.box(1.25, 0.03, 0.62, 0, hy + 0.02, 0.52, "#5a2a1c", S.cloth);

  /* windows, a candle in each */
  const candle = (x: number, y: number) => {
    k.tube(0.02, 0.022, 0.2, x, y + 0.12, 0.2, "#f7ecd6", S.satin, 6).ball(0.032, x, y + 0.26, 0.2, "#ffc870", lit(1.7), [0.8, 1.6, 0.8], 6);
    b.bulbs.push({ p: [x, y + 0.27, 0.2], c: "#ffb866", t: 0, size: 0.075 });
  };
  for (const s of [-1, 1]) {
    const x = s * 2.45;
    // the room behind: curtains drawn back
    sash(k, x, 1.3, 0, 1.3, 2.1, CREAM, [3, 4], false, 1.0, true, LIGHT);
    for (const e of [-1, 1]) k.box(0.2, 2.0, 0.02, x + e * 0.53, 2.35, 0.052, "#8d1f2a", S.cloth);
    // the living room, seen from the street: its tree on one side, a lamp on the other
    if (s < 0) {
      for (let i = 0; i < 3; i++) k.add(new THREE.ConeGeometry(0.34 - i * 0.08, 0.6, 12).scale(1, 1, 0.06), "#2b5a35", S.matt, [x, 1.95 + i * 0.34, 0.048]);
      for (let i = 0; i < 14; i++) k.ball(0.021, x + Math.sin(i * 2.3) * (0.27 - i * 0.016), 1.75 + i * 0.085, 0.066, ["#ffe2a6", "#ff7058", "#ffd06a"][i % 3], lit(1.5), [1, 1, 0.5], 6);
      k.ball(0.05, x, 3.0, 0.066, "#ffeab0", lit(1.7), [1, 1.2, 0.4], 6);
    } else k.tube(0.13, 0.23, 0.26, x + 0.1, 2.42, 0.046, "#ffe2ac", lit(1.25), 16).box(0.03, 0.5, 0.012, x + 0.1, 2.06, 0.05, "#8a5a1c", S.brass);
    k.box(1.62, 0.34, 0.16, x, 3.62, 0.07, CREAM, S.matt, 0.02).box(0.26, 0.44, 0.22, x, 3.62, 0.09, CREAM, S.matt, 0.02).box(1.62, 0.07, 0.2, x, 3.83, 0.08, HUE.snow, S.sugar, 0.03);
    k.box(1.5, 0.26, 0.3, x, 1.1, 0.24, "#23402c", S.satin, 0.02);
    swag(k, b, [[x - 0.72, 1.28, 0.3], [x, 1.24, 0.36], [x + 0.72, 1.28, 0.3]], 0.13, 0.2);
    candle(x, 1.36);
    ringWreath(k, x, 3.02, 0.13, 0.24);
  }
  for (const x of [-2.45, 0, 2.45]) {
    sash(k, x, 5.0, 0, 1.16, 2.1, CREAM, [2, 4], false, 0.95, true, LIGHT);
    k.box(1.5, 0.3, 0.16, x, 7.3, 0.07, CREAM, S.matt, 0.02).box(1.5, 0.07, 0.2, x, 7.49, 0.08, HUE.snow, S.sugar, 0.03);
    k.box(1.5, 0.09, 0.44, x, 4.86, 0.22, STONE, S.matt);
    railings(k, x - 0.7, 0.42, x + 0.7, 0.42, 4.9, 0.5);
    swag(k, b, [[x - 0.72, 5.4, 0.46], [x, 5.16, 0.52], [x + 0.72, 5.4, 0.46]], 0.12, 0.17);
    sash(k, x, 8.05, 0, 1.06, 1.45, CREAM, [2, 2], false, 0.9, true, LIGHT);
    candle(x, 5.06);
    candle(x, 8.11);
  }
  course(k, w, 4.5, 0.18, 0.14, CREAM);
  course(k, w, TOP - 0.12, 0.34, 0.46, CREAM);
  if (!Kit.light) for (let i = 0; i < 18; i++) k.box(0.17, 0.16, 0.36, ((i + 0.5) / 18 - 0.5) * w, TOP - 0.34, 0.16, CREAM, S.matt);
  // lights along the eaves
  const n = Kit.light ? 18 : 34;
  for (let i = 0; i <= n; i++) b.bulbs.push({ p: [(i / n - 0.5) * w, TOP - 0.42 - Math.abs(Math.sin((i / n) * Math.PI * 4)) * 0.12, 0.5], c: "#ffd792", t: 0, size: 0.06 });

  /* roof */
  mansard(k, w, d, TOP + 0.1, 2.1, 3);
  for (const s of [-1, 1]) stack(k, s * (w / 2 - 0.8), TOP + 1.1, -d / 2, 2.1, "#8a4a3a", 4);

  /* railings round the front, a lamp and a clipped tree on either side of the steps */
  for (const s of [-1, 1]) {
    railings(k, s * 1.72, 1.66, s * 3.72, 1.66);
    railings(k, s * 3.72, 0.1, s * 3.72, 1.66);
    railings(k, s * 1.72, 0.2, s * 1.72, 1.66);
    swag(k, b, [[s * 1.76, 1.0, 1.72], [s * 2.25, 0.76, 1.76], [s * 2.74, 1.0, 1.72], [s * 3.23, 0.76, 1.76], [s * 3.7, 1.0, 1.72]], 0.13, 0.2);
    bow(k, s * 2.74, 1.02, 1.82, 0.34, HUE.red);
    drift(k, 1.9, 0.14, 1.3, s * 2.72, 0, 0.85);
    drift(k, 1.4, 0.06, 0.28, s * 2.45, 1.22, 0.24);
    k.tube(0.19, 0.15, 0.34, s * 1.05, hy + 0.17, 1.02 - 0.42, "#2b2f38", S.satin, 10);
    k.add(new THREE.ConeGeometry(0.21, 0.95, 10), HUE.green, S.leaf, [s * 1.05, hy + 0.8, 0.6]);
    k.ball(0.19, s * 1.05, hy + 0.35, 0.6, HUE.snow, S.sugar, [1, 0.3, 1], 12).add(new THREE.ConeGeometry(0.115, 0.36, 10), HUE.snow, S.sugar, [s * 1.05, hy + 1.115, 0.6]);
    for (let i = 0; i < 12; i++) b.bulbs.push({ p: [s * 1.05 + Math.cos(i * 2.4) * (0.2 - i * 0.014), hy + 0.44 + i * 0.068, 0.6 + Math.sin(i * 2.4) * (0.2 - i * 0.014)], c: "#ffd792", t: 0, size: 0.03 });
    k.box(0.14, 1.9, 0.14, s * 1.72, 0.95, 1.66, HUE.dark, S.iron);
    lantern(k, b, s * 1.72, 1.92, 1.66, 1.5, 0, 1.2);
    // up one column, over the porch, down the other
    swag(k, b, Array.from({ length: 25 }, (_, i): V3 => [s * 1.24 + Math.cos(i * 0.785) * 0.18, hy + 0.36 + i * 0.105, pz + Math.sin(i * 0.785) * 0.18]), 0.1, 0.19);
  }
  swag(k, b, [[-1.5, py + 0.12, 1.32], [-0.75, py - 0.12, 1.4], [0, py + 0.1, 1.36], [0.75, py - 0.12, 1.4], [1.5, py + 0.12, 1.32]], 0.17, 0.15);
  bow(k, 0, py + 0.08, 1.5, 0.42, HUE.red);
  // a small tree in the front garden, in its own tub, lit and snowed on
  const [tx, tz] = [-3.16, 1.0];
  k.tube(0.24, 0.19, 0.32, tx, 0.26, tz, "#6b4327", S.wood, 14).tube(0.25, 0.25, 0.04, tx, 0.34, tz, HUE.brass, S.brass, 14).ball(0.23, tx, 0.42, tz, HUE.snow, S.sugar, [1, 0.3, 1], 12);
  for (let i = 0; i < 4; i++) k.add(new THREE.ConeGeometry(0.5 - i * 0.11, 0.56, 11), i % 2 ? HUE.pine : HUE.green, S.leaf, [tx, 0.72 + i * 0.32, tz]).add(new THREE.ConeGeometry(0.27 - i * 0.055, 0.2, 11), HUE.snow, S.sugar, [tx, 0.915 + i * 0.32, tz]);
  for (let i = 0; i < 26; i++) b.bulbs.push({ p: [tx + Math.cos(i * 2.4) * (0.47 - i * 0.0155), 0.54 + i * 0.051, tz + Math.sin(i * 2.4) * (0.47 - i * 0.0155)], c: i % 5 === 2 ? "#ff6a55" : "#ffd792", t: 0, size: 0.036 });
  k.ball(0.075, tx, 2.02, tz, "#ffe3a0", lit(1.6), [1, 1.2, 0.5], 8);
  // the way to the steps, swept: wet flagstones with snow in the corners
  k.box(2.7, 0.02, 4.9, 0, 0.004, 4.4, "#626262", PAVED);
  for (const s of [-1, 1]) drift(k, 0.5, 0.09, 5.0, s * 1.66, 0, 4.5);
  b.lamps.push({ x: 0, y: 2.4, z: 2.4, k: 1.2, reach: 5.5 }, { x: -2.6, y: 2.2, z: 1.6, k: 0.8, reach: 4.2 }, { x: 2.6, y: 2.2, z: 1.6, k: 0.8, reach: 4.2 }, { x: 0, y: 6.4, z: 2.4, k: 0.85, reach: 6.5 }, { x: 0, y: 9.6, z: 1.8, k: 0.5, reach: 5 });
}

/** The front door by itself, its hinge at x = 0: deep red, six panels, brass, and a wreath with warm lights in it. */
export function homeDoor(k: Kit) {
  const { w, h } = LEAF;
  const red = "#8f1420";
  k.box(w, h, 0.09, w / 2, h / 2, 0, red, S.gloss, 0.012);
  for (const f of [1, -1]) for (const [y, ph] of [[0.4, 0.46], [1.12, 0.62], [1.95, 0.42]]) for (const x of [0.32, 0.88]) k.box(0.4, ph, 0.03, x, y, f * 0.045, "#7a0f1a", S.satin, 0.01).box(0.3, ph - 0.1, 0.05, x, y, f * 0.045, red, S.gloss, 0.012);
  const brass = [HUE.brass, S.brass] as const;
  // letterbox, handle, keyhole, knocker, kick plate
  k.box(0.36, 0.1, 0.035, w / 2, 0.8, 0.075, ...brass, 0.01).box(0.27, 0.035, 0.045, w / 2, 0.8, 0.078, "#7c5a22", S.brass);
  k.ball(0.055, w - 0.11, 1.06, 0.13, ...brass, [1, 1, 0.8], 12).tube(0.02, 0.03, 0.08, w - 0.11, 1.06, 0.08, ...brass, 8, [Math.PI / 2, 0, 0]);
  k.box(0.055, 0.11, 0.02, w - 0.11, 0.87, 0.06, ...brass, 0.008).ball(0.013, w - 0.11, 0.885, 0.073, HUE.dark, S.matt, [1, 1.3, 0.5], 6).box(0.012, 0.035, 0.01, w - 0.11, 0.865, 0.073, HUE.dark, S.matt);
  k.ball(0.05, w / 2, 1.32, 0.09, ...brass, [1, 1, 0.6], 10).ring(0.075, 0.016, w / 2, 1.25, 0.1, ...brass).ball(0.026, w / 2, 1.175, 0.11, ...brass, [1, 1, 1], 7);
  k.box(w - 0.1, 0.16, 0.015, w / 2, 0.11, 0.055, ...brass);
  // the wreath
  const [wx, wy, r] = [w / 2, 1.8, 0.34];
  ringWreath(k, wx, wy, 0.1, r, 0, "#a01425");
  // a second, thicker ring of boughs with frost on some of the tips
  for (let i = 0; i < (Kit.light ? 34 : 60); i++) {
    const a = i * 0.2 + (i % 3) * 0.06;
    const q = r + Math.sin(i * 2.7) * 0.055;
    k.add(new THREE.ConeGeometry(0.026, 0.14, 5), i % 7 === 0 ? "#dfe9e6" : i % 2 ? "#1f5237" : "#2d6a45", S.leaf, [wx + Math.cos(a) * q, wy + Math.sin(a) * q, 0.15 + (i % 4) * 0.014], [0.5, 0, a - 0.6 + (i % 5) * 0.3]);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.1;
    const at = (q: number): V3 => [wx + Math.cos(a) * q, wy + Math.sin(a) * q, 0.21];
    if (i % 4 === 0) k.add(new THREE.ConeGeometry(0.044, 0.1, 8), "#6b4326", S.matt, at(r), [1.2, 0, a]).ball(0.02, at(r)[0], at(r)[1], 0.25, "#f2eee6", S.sugar, [1, 1, 0.5], 6);
    else if (i % 4 === 2) for (const [u, v] of [[0, 0], [0.035, 0.015], [0.01, 0.036]]) k.ball(0.021, at(r)[0] + u, at(r)[1] + v, 0.215, "#c4263a", S.gloss, [1, 1, 1], 8).ball(0.011, at(r)[0] + u, at(r)[1] + v + 0.012, 0.23, "#fbf4f2", S.sugar, [1, 0.6, 0.6], 6);
    else k.ball(0.018, ...at(r + (i % 2 ? 0.03 : -0.03)), "#ffd890", lit(1.7), [1, 1, 1], 6);
  }
  bow(k, wx, wy - r * 0.98, 0.2, 0.36, "#9c0f22");
}
/** The seat of the house in the city. */
export const seat = (y: number) => move(TOWNHOUSE.x, y, TOWNHOUSE.z, TOWNHOUSE.turn);
