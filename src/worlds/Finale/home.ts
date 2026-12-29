import * as THREE from "three";
import type { Build } from "../ChristmasMarket/stalls";
import { ringWreath, swag } from "../ChristmasMarket/stalls";
import { HUE, S, facetStar, lathe, lit } from "../ChristmasMarket/surface";
import { pack } from "../ChristmasMarket/material";
import { ROOM as THERE, chair, fire, hearth } from "../Interiors/Gallery";
import { boards, candle, ceiling, facing, hanging, rug, sash, wall, type Opening } from "../Interiors/joinery";
import { sconce } from "../Interiors/Studio";
import { BRICK, bakeZones, cityBulbs, copies, type ZoneLamp } from "../MiniatureLondon/city";
import { HOME, KERB, ZONE } from "../MiniatureLondon/plan";
import { Kit, move, solid } from "../WinterVillage/kit";
import { TREE_AT } from "./timeline";

/** The living room as a real place: a brick house in Little London with its front left open, like a doll's house. */
const X = 4.4, BACK = -3.7, FRONT = 3.7, H = 3.9;
const HEARTH_X = 2.8;
const WINDOW: Opening = { x: -2.35, w: 2.1, y0: 0.98, y1: 3.2 };

function inside(k: Kit, b: Build) {
  const [paper, stripe, wood] = ["#c08a52", "#cb975f", "#6e4327"];
  boards(k, -X, X, BACK, FRONT, ["#7a4a2c", "#83512f", "#6d4127", "#8c5a37"]);
  facing(k, move(0, 0, BACK), () => {
    wall(k, X * 2, H, paper, stripe, wood, [WINDOW]);
    sash(k, b, WINDOW);
    swag(k, b, Array.from({ length: 9 }, (_, i) => [-X + i * 1.1, i % 2 ? H - 0.62 : H - 0.36, 0.14]), 0.14, 0.17);
    sconce(k, b, -3.85, 2.05, 0.8);
  });
  for (const s of [-1, 1]) facing(k, move(s * X, 0, 0, (-s * Math.PI) / 2), () => {
    wall(k, FRONT - BACK, H, paper, stripe, wood);
    swag(k, b, Array.from({ length: 7 }, (_, i) => [-3.7 + i * 1.23, i % 2 ? H - 0.62 : H - 0.36, 0.14]), 0.14, 0.2);
    for (const x of [-1.6, 1.6]) sconce(k, b, x, 2.1, 0.8);
    ringWreath(k, 0, 2.35, 0.08, 0.36);
  });
  ceiling(k, b, X * 2, FRONT - BACK, H, "#5a361f", [-1.9, 0.3, 2.5]);
  hanging(k, b, -2.2, 2.75, 0.4, 0.55, 0.7);
  hanging(k, b, 2.4, 2.75, 0.4, 0.55, 0.7);
  facing(k, move(HEARTH_X, 0, BACK - THERE.back), () => hearth(k, b));
  ringWreath(k, HEARTH_X, 2.5, BACK + 0.08, 0.42);
  rug(k, 0.5, 0.3, 1.75, "#8a1a28", "#1f4a3b", 0.75);
  chair(k, -2.75, -0.9, 1.0, "#7d1523");
  chair(k, 3.35, -0.35, -1.25, "#1f5a3a");
  // the little table, with the snow globe that everything began in
  facing(k, move(-1.5, 0, -0.55), () => {
    k.add(lathe([[0.2, 0], [0.21, 0.03], [0.06, 0.07], [0.03, 0.14], [0.05, 0.3], [0.03, 0.46], [0.09, 0.56], [0, 0.57]], 20), "#6b4128", S.varnish).add(lathe([[0, 0.56], [0.31, 0.56], [0.325, 0.575], [0.31, 0.595], [0, 0.595]], 32), "#7a4a2c", S.varnish);
    k.add(lathe([[0, 0.6], [0.13, 0.6], [0.135, 0.62], [0.115, 0.65], [0.105, 0.69], [0, 0.69]], 24), "#5a2f1c", S.varnish).add(lathe([[0.112, 0.655], [0.12, 0.665], [0.112, 0.675]], 24), HUE.gold, S.brass);
    k.add(lathe([[0, 0.72], [0.09, 0.71], [0.105, 0.69]], 20), HUE.snow, S.sugar);
    k.box(0.05, 0.05, 0.05, -0.02, 0.745, 0.01, "#b5423a", S.satin).add(new THREE.ConeGeometry(0.047, 0.035, 4).rotateY(Math.PI / 4), HUE.snow, S.sugar, [-0.02, 0.787, 0.01]).box(0.014, 0.018, 0.004, -0.02, 0.745, 0.036, "#ffd27a", lit(1.2));
    k.add(new THREE.ConeGeometry(0.022, 0.08, 7), "#27683f", S.leaf, [0.045, 0.76, 0.0]);
    candle(k, b, 0.2, 0.595, 0.12, 0.13, 0.35);
  });
}

function outside(k: Kit, b: Build) {
  const wide = X + 0.3;
  const brick = "#ffffff"; // the shape's own tint is the brick
  k.box(wide * 2 + 0.5, 0.36, FRONT - BACK + 0.9, 0, -0.19, 0.06, "#8d939c", S.matt, 0.04);
  for (const s of [-1, 1]) k.box(0.26, H + 0.3, FRONT - BACK + 0.5, s * (X + 0.17), (H + 0.3) / 2 - 0.02, -0.1, brick, BRICK);
  // the back wall, with the window left open
  const { x, w, y0, y1 } = WINDOW;
  for (const [x0, x1, a, c] of [[-X, x - w / 2 - 0.02, 0, H], [x + w / 2 + 0.02, X, 0, H], [x - w / 2 - 0.02, x + w / 2 + 0.02, 0, y0 - 0.1], [x - w / 2 - 0.02, x + w / 2 + 0.02, y1 + 0.04, H]]) k.box(x1 - x0, c - a, 0.2, (x0 + x1) / 2, (a + c) / 2, BACK - 0.15, brick, BRICK);
  // cream posts and beam round the open front, hung with green
  for (const s of [-1, 1]) k.box(0.42, H + 0.2, 0.34, s * (X + 0.16), H / 2 + 0.08, FRONT + 0.12, "#f0e5cd", S.satin, 0.03).box(0.54, 0.26, 0.44, s * (X + 0.16), 0.13, FRONT + 0.12, "#f0e5cd", S.satin, 0.03);
  k.box(wide * 2 + 0.36, 0.42, 0.4, 0, H + 0.2, FRONT + 0.12, "#f0e5cd", S.satin, 0.03);
  swag(k, b, Array.from({ length: 11 }, (_, i) => [-wide + (i * wide) / 5, i % 2 ? H - 0.2 : H + 0.14, FRONT + 0.4]), 0.24, 0.24);
  for (const s of [-1, 1]) swag(k, b, Array.from({ length: 6 }, (_, i) => [s * (X + 0.16) + (i % 2 ? 0.1 : -0.1), 0.4 + i * 0.66, FRONT + 0.36]), 0.2, 0.26);
  // the gables, and the roof under its snow
  const [half, rise] = [X + 0.62, 2.7];
  for (const z of [FRONT + 0.06, BACK - 0.14]) k.add(solid([[-half + 0.3, 0], [half - 0.3, 0], [0, rise - 0.16]], 0.22), "#c9a273", S.wood, [0, H + 0.4, z]);
  const slope = Math.atan2(rise, half);
  const long = Math.hypot(rise, half) + 0.25;
  for (const s of [-1, 1]) {
    const at = (off: number): [number, number] => [s * (half / 2 + Math.sin(slope) * off), H + 0.4 + rise / 2 + Math.cos(slope) * off];
    const [ax, ay] = at(0.08), [cx, cy] = at(0.27);
    k.box(long, 0.16, FRONT - BACK + 1.0, ax, ay, 0, "#4a3630", S.matt, 0.02, [0, 0, -s * slope]);
    k.box(long + 0.12, 0.26, FRONT - BACK + 1.16, cx, cy, 0, "#eef3fb", S.sugar, 0.11, [0, 0, -s * slope]);
    swag(k, b, Array.from({ length: 5 }, (_, i) => { const f = 0.06 + i * 0.225; return [s * half * (1 - f), H + 0.34 + rise * f, FRONT + 0.34]; }), 0.17, 0.2);
  }
  // a round window in the gable with a star in it
  k.add(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 32).rotateX(Math.PI / 2), "#ffcf80", lit(0.85), [0, H + 1.4, FRONT + 0.19]).add(new THREE.TorusGeometry(0.48, 0.06, 8, 36), "#f0e5cd", S.satin, [0, H + 1.4, FRONT + 0.2]);
  k.add(facetStar(0.3, 0.05, 0.42), HUE.gold, S.foil, [0, H + 1.4, FRONT + 0.24]);
  // the chimney over the hearth
  k.box(0.95, 2.9, 0.75, HEARTH_X, H + 1.75, BACK + 0.5, brick, BRICK).box(1.12, 0.14, 0.92, HEARTH_X, H + 3.22, BACK + 0.5, "#b9a98f", S.matt, 0.03).box(1.04, 0.16, 0.84, HEARTH_X, H + 3.36, BACK + 0.5, "#eef3fb", S.sugar, 0.07);
}

export function makeHome(low: boolean, still: boolean) {
  const group = new THREE.Group();
  group.scale.setScalar(HOME.scale);
  group.rotation.y = HOME.turn;
  group.position.set(HOME.x, KERB + 0.36 * HOME.scale, HOME.z);
  const b: Build = { bulbs: [], lamps: [], boards: [] };
  const shapes = [inside, outside].map((f) => {
    const k = new Kit();
    f(k, b);
    return k.build();
  });
  // two kinds of light: what glows from the start (embers, the tree), and what the fire wakes
  const lamps: ZoneLamp[] = [
    ...b.lamps.filter((l) => l.c !== "#7f9be0").map((l) => ({ ...l, zone: 0 })), // the blue of the night is the moon's own here
    { x: TREE_AT[0], y: 2, z: TREE_AT[2] + 1.9, k: 0.55, reach: 4.6, zone: 0 },
    { x: HEARTH_X, y: 0.5, z: BACK + 0.9, k: 0.55, reach: 3.4, zone: ZONE.always },
    { x: TREE_AT[0], y: 1.2, z: TREE_AT[2] + 0.9, k: 0.4, reach: 3.4, zone: ZONE.always },
  ];
  for (const g of shapes) group.add(copies(pack(bakeZones(g, lamps, ZONE.home)), [{ m: new THREE.Matrix4(), tint: "#a2553f", zone: ZONE.home }], !low));
  const bulbs = cityBulbs(b.bulbs.map((q) => ({ ...q, size: (q.size ?? 0.06) * HOME.scale * 1.15, zone: ZONE.home })), still);
  const flame = fire();
  const flames = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.8).translate(0, 0.4, 0), flame);
  flames.position.set(HEARTH_X, 0.17, BACK + 0.3);
  flames.renderOrder = 2;
  // the glass of the little globe on the table
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.145, 32, 20), new THREE.MeshStandardMaterial({ color: "#dfeaff", roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false }));
  glass.position.set(-1.5, 0.81, -0.55);
  group.add(bulbs, flames, glass);
  group.updateMatrixWorld(true);
  return { group, bulbs, flame, flames, hearth: new THREE.Vector3(HEARTH_X, 0.5, BACK + 0.4).applyMatrix4(group.matrixWorld), mantel: { x: HEARTH_X, y: 1.34, z: BACK + 0.56 } };
}
