/** The ending as a plan: what happens, when, and where the camera stands. No three.js, no DOM. docs/DIRECTION.md has the same beats in words. */

export type V = [number, number, number];
export interface Shot { eye: V; aim: V }
export type BeatId = "warm" | "tree" | "photos" | "gifts" | "letter" | "away" | "last";
export type Cue = "fire" | "candles" | "city" | "move" | "photo" | "gift" | "leave" | "glass" | "last";
export interface Beat {
  id: BeatId;
  /** Seconds, or null: it waits for the visitor. */
  secs: number | null;
  cues: [number, Cue][];
}

export const LOOK = 2.7; // seconds with each photograph
export const MOST = 3; // photographs shown one by one; the rest are on the tree all the same

/** The beats for this visitor. Only the letter and what is around it are always there: nothing optional is waited for. */
export function beats(has: { ornaments: number; photos: number; gifts: number }): Beat[] {
  const photos = Math.min(MOST, has.photos);
  const list: (Beat | false)[] = [
    { id: "warm", secs: 9.5, cues: [[1.2, "fire"], [3, "candles"], [5.6, "city"]] },
    has.ornaments > 0 && { id: "tree", secs: 7, cues: [[0, "move"]] },
    photos > 0 && { id: "photos", secs: photos * LOOK + 0.6, cues: Array.from({ length: photos }, (_, i): [number, Cue] => [i * LOOK + 0.9, "photo"]) },
    has.gifts > 0 && { id: "gifts", secs: 5.6, cues: [[0, "move"], [1.6, "gift"]] },
    { id: "letter", secs: null, cues: [[0, "move"]] },
    { id: "away", secs: 19, cues: [[0.2, "leave"], [14.2, "glass"]] },
    { id: "last", secs: null, cues: [[0.4, "last"]] },
  ];
  return list.filter((b): b is Beat => !!b);
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const ease = (t: number) => ((t = clamp(t)), t * t * t * (t * (6 * t - 15) + 10));
/** 0 to 1 between two moments, setting off and arriving gently. */
export const between = (t: number, a: number, b: number) => ease((t - a) / (b - a));

/** What the lights do while the room wakes up: the fire first, then outwards from it, then the city behind the window. 0 to 1. */
export const warmth = (t: number) => ({ fire: between(t, 1.0, 2.6), room: clamp((t - 2) / 4.6), city: between(t, 4.6, 9) });

/** Where things are in the room, in its own metres: +z is the open side. */
export const TREE_AT: V = [0.25, 0, -2.05];
export const WIDE: Shot = { eye: [0.15, 1.62, 3.3], aim: [0.15, 1.6, -3.7] };
const TALL: Shot = { eye: [0.7, 1.7, 3.5], aim: [0.95, 1.62, -3.7] };

const mix = (a: V, b: V, k: number) => a.map((v, i) => v + (b[i] - v) * k) as V;
export const blend = (a: Shot, b: Shot, k: number): Shot => ({ eye: mix(a.eye, b.eye, k), aim: mix(a.aim, b.aim, k) });

/** Where the camera wants to be, `t` seconds into a beat inside the room. */
export function shot(id: BeatId, t: number, tall: boolean): Shot {
  const wide = tall ? TALL : WIDE;
  if (id === "warm") {
    // the dark city in the window first; then back, and the whole room is there
    const at: Shot = { eye: [-1.75, 1.7, 0.1], aim: [-2.35, 2.12, -3.7] };
    return blend(at, wide, between(t, 2.2, 8.6));
  }
  if (id === "tree") {
    const a = -0.42 + 0.075 * t;
    return { eye: [TREE_AT[0] + Math.sin(a) * (tall ? 3.9 : 3.35), 1.75, TREE_AT[2] + Math.cos(a) * (tall ? 3.9 : 3.35)], aim: [TREE_AT[0], 1.58, TREE_AT[2]] };
  }
  if (id === "gifts") return { eye: [1.75 - t * 0.07, 1.6, tall ? 1.6 : 0.95], aim: [1.35 - t * 0.03, 0.32, -1.35] };
  return wide;
}
/** Seconds the camera takes to get to a beat's first place. */
export const GLIDE: Record<BeatId, number> = { warm: 0, tree: 3.2, photos: 1.8, gifts: 2.6, letter: 2.8, away: 0, last: 0 };

/**
 * One continuous move from the room to the globe on its foot, 0 to 1. The distance grows by the same share every second,
 * so the room, the streets and the whole globe each get their time.
 */
export function pullBack(k: number, from: { aim: V; dist: number; az: number; el: number }, to: { aim: V; dist: number; az: number; el: number }) {
  const e = 0.55 * ease(k) + 0.45 * clamp(k) ** 1.15;
  const dist = from.dist * (to.dist / from.dist) ** e;
  // the eye stays on the hearth for as long as it can be made out
  const w = clamp((dist - from.dist) / (to.dist - from.dist)) ** 1.25;
  const turn = between(e, 0.3, 1);
  const [az, el] = [from.az + (to.az - from.az) * turn, from.el + (to.el - from.el) * between(e, 0.18, 0.75)];
  const aim = mix(from.aim, to.aim, w);
  return { aim, eye: [aim[0] + Math.sin(az) * Math.cos(el) * dist, aim[1] + Math.sin(el) * dist, aim[2] + Math.cos(az) * Math.cos(el) * dist] as V };
}
