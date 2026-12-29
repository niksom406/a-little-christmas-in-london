/**
 * The plan of the living room: where everything stands. World units; the furniture is about one and a half times life size,
 * as the presents, the stockings and the fireplace always were. x runs right, z runs towards the visitor. No three.js, no DOM.
 *
 * It is the pictured room (public/scenes/room.webp) as a real one, seen as the brief asks: fireplace on the left, window and
 * curtains behind, tree on the right, sofa in the foreground. In the picture itself the fire is on the right and the sofa on the left.
 */
export type V3 = [number, number, number];
export const ROOM = { x0: -6.6, x1: 6.6, z0: -6.2, z1: 7.4, h: 5.5 };
/** Openings in the wall that looks onto the street. */
export const WINDOW = { x0: -0.55, x1: 2.75, y0: 1.36, y1: 4.72 };
export const DOOR = { x: -3.55, w: 1.75, h: 3.45, fan: 0.62 };
/** The chimney breast, and the fireplace against it (its own front looks along its +z). */
export const BREAST = { x: -5.9, z0: -4.05, z1: 0.85 };
export const FIRE = { x: -5.62, z: -1.6, turn: Math.PI / 2 };
/** A place given in the fireplace's own space, in the room. */
export const fromFire = ([x, y, z]: V3): V3 => [FIRE.x + z, y, FIRE.z - x];
export const TREE = { x: 4.3, z: -3.95, scale: 1.44 };
export const TABLE = { x: -0.35, z: 0.75, r: 1.12, h: 0.8 };
export const GLOBE: V3 = [TABLE.x + 0.36, TABLE.h, TABLE.z - 0.3];
export const SOFA = { x: 3.75, z: 1.55, turn: -Math.PI / 2 + 0.13, w: 4.1, d: 1.62 };
export const RUG = { x: 0.1, z: 0.85, w: 7.2, d: 5.1 };
export const LAMP = { x: 4.35, z: 4.5 };
/** Bookcases built into the walls: middle of the front, width, and the way they look. */
export const BOOKCASES = [
  { x: -6.0, z: -5.1, w: 1.9, turn: Math.PI / 2 },
  { x: -6.0, z: 2.55, w: 3.1, turn: Math.PI / 2 },
  { x: 6.0, z: 1.4, w: 5.2, turn: -Math.PI / 2 },
];
/** Presents by the tree, in the order of `christmasConfig.gifts`. */
export const GIFTS: { pos: V3; size: V3; rot: number }[] = [
  { pos: [2.35, 0, -3.15], size: [0.75, 0.55, 0.75], rot: 0.3 },
  { pos: [2.95, 0, -2.1], size: [0.6, 0.42, 0.6], rot: -0.2 },
  { pos: [4.15, 0, -1.72], size: [0.85, 0.4, 0.6], rot: 0.35 },
  { pos: [1.55, 0, -3.75], size: [0.5, 0.65, 0.5], rot: 0.1 },
  { pos: [0.62, 0, -3.35], size: [0.6, 0.5, 0.6], rot: 0.25 },
];

/** Where you can stand. `look` is what you look at; `turn` and `tilt` say how far you may look round from there (radians). */
export type Place = "hub" | "fire" | "tree" | "window" | "gifts" | "globe" | "door";
export interface View { eye: V3; look: V3; turn: number; tilt: number }
export const VIEWS: Record<Place, View> = {
  hub: { eye: [-0.35, 2.55, 6.95], look: [0.1, 1.55, -2.6], turn: 1.5, tilt: 0.42 },
  fire: { eye: [-1.65, 2.1, -0.75], look: [-5.6, 1.55, -1.6], turn: 1, tilt: 0.5 },
  tree: { eye: [0.35, 2.3, 1.75], look: [4.35, 2.0, -3.95], turn: 0, tilt: 0 },
  window: { eye: [1.1, 2.45, -2.1], look: [1.1, 2.7, -6.2], turn: 1.1, tilt: 0.5 },
  gifts: { eye: [1.15, 2.7, 1.35], look: [2.45, 0.35, -2.75], turn: 0.7, tilt: 0.35 },
  globe: { eye: [0.3, 1.75, 2.4], look: [GLOBE[0], 1.0, GLOBE[2]], turn: 0.8, tilt: 0.4 },
  door: { eye: [-2.75, 2.3, -1.9], look: [DOOR.x, 2.1, -6.2], turn: 1.1, tilt: 0.4 },
};
/** On an upright phone the room does not fit across: from further along, a little closer to what matters. */
export const TALL: Partial<Record<Place, Partial<View>>> = {
  hub: { eye: [-0.2, 2.55, 7.0], look: [0.1, 1.7, -2.6], turn: 1.6 },
  tree: { eye: [0.05, 2.2, 3.1], look: [4.35, 1.35, -3.95] },
};

/** Behind the Christmas card, the jokes and the heart of photographs. Wide: the whole room, fire on one side and tree on the other. Upright: the tree, all round the card. */
export const READING = {
  wide: { at: [0, 2.1, 1] as V3, from: [-0.3, 0.5, 4.6] as V3, dim: 0.8, key: 0 },
  tall: { at: [4.1, 0.1, -3.9] as V3, from: [-3.1, 1.6, 5.4] as V3, dim: 0.8, key: 0 },
};

/** Solid things a camera must never be inside: [x0, x1, z0, z1, height]. */
export const SOLIDS: [number, number, number, number, number][] = [
  [ROOM.x0, BREAST.x, BREAST.z0, BREAST.z1, ROOM.h],
  ...BOOKCASES.map(({ x, z, w }): [number, number, number, number, number] => [Math.min(x, Math.sign(x) * 6.6), Math.max(x, Math.sign(x) * 6.6), z - w / 2, z + w / 2, 4.4]),
  [SOFA.x - SOFA.d / 2 - 0.2, SOFA.x + SOFA.d / 2 + 0.2, SOFA.z - SOFA.w / 2 - 0.1, SOFA.z + SOFA.w / 2 + 0.1, 1.7],
  [TABLE.x - TABLE.r, TABLE.x + TABLE.r, TABLE.z - TABLE.r, TABLE.z + TABLE.r, 1.45],
  [TREE.x - 1.75, TREE.x + 1.75, TREE.z - 1.75, TREE.z + 1.75, 4.4],
];
