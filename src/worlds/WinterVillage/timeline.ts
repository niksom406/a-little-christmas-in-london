import { LOTS, TREE, seeded, type Lot } from "./plan";

/**
 * When everything happens while the village builds itself, in seconds. No three.js, no DOM.
 * Every building goes through the same stages; its lot says when each one starts. Shapes know nothing about the clock.
 */
export const OPENING = {
  /** Roads, kerbs and the ice come up out of the snow. */
  emerge: [1.2, 4.6],
  /** Foundations push up, main street first. */
  ground: 2.2,
  /** The first block falls; the farthest house starts `spread` later. */
  build: 4.6,
  spread: 11,
  /** The big tree rises and unfurls. */
  tree: 22,
  /** Railway, lamps, stalls, garlands, small things, then people. */
  dress: 25.5,
  /** The market square comes up out of the snow, all in one. */
  market: 28.6,
  dusk: 31,
  lights: 35.5,
  santa: 37,
  end: 42.5,
} as const;

/** Seconds after the first brush of paint until snow settles, and how long it takes. */
export const SNOW_AFTER = 1.9;
export const SNOW_FOR = 1.9;
/** Garlands, bows and flower boxes go up house by house over this long. */
export const GARLANDS = { from: OPENING.dress + 1.4, over: 2.4, each: 0.9 } as const;

/** The parts of a building, in the order they arrive. Each piece of a building belongs to one. */
export type Stage = "foundation" | "walls" | "joinery" | "roof" | "dress";
export interface LotTimes {
  foundation: number;
  /** Walls, joinery and roof count from here. */
  build: number;
  dress: number;
}

/** One entry per lot: the main street first, then outwards. */
export const SCHEDULE: LotTimes[] = (() => {
  const r = seeded(77);
  let stalls = 0;
  return LOTS.map((l: Lot) => {
    const far = Math.min(1, Math.hypot((l.x - TREE.x) * 0.85, l.z - 49) / 128) ** 0.9;
    const late = r() * 0.5;
    const dress = OPENING.dress + 2.2 + far * 2 + late;
    if (l.kind === "stall") {
      const at = OPENING.dress + 1 + stalls++ * 0.22;
      return { foundation: at, build: at, dress };
    }
    return { foundation: OPENING.ground + far * 3 + late * 0.4, build: OPENING.build + OPENING.spread * far + late, dress };
  });
})();

/** The second a piece starts to move. `t` counts from the start of its stage. */
export const startOf = (lot: number, stage: Stage, t: number) => {
  const s = SCHEDULE[lot];
  return (stage === "foundation" ? s.foundation : stage === "dress" ? s.dress : s.build) + t;
};
