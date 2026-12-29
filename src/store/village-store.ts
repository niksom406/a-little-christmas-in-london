"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Village } from "@/worlds/WinterVillage/Village";

/** How the visitor is looking at the village: from above, on foot, from Santa's sleigh, from the train, or from inside the market. */
export type CameraMode = "look" | "walk" | "ride" | "train" | "market";

/** What the engine reports to the page. */
export interface Snapshot {
  /** The village is still building itself. */
  opening: boolean;
  /** How far that has come, 0 to 1. */
  build: number;
  mode: CameraMode;
  night: boolean;
  /** Nearer than the whole-village view. */
  close: boolean;
  /** Which building's card is open. */
  lot: number | null;
  /** Which building is being pointed at. */
  hover: number | null;
}

interface VillageState extends Snapshot {
  engine: Village | null;
  /** Remembered between visits: seen it build once, and the shops and landmarks found so far. */
  built: boolean;
  found: string[];
  find: (place: string) => void;
  forget: () => void;
}

export const START: Snapshot = { opening: true, build: 0, mode: "look", night: false, close: false, lot: null, hover: null };

/** The state of the winter village. The engine writes the snapshot, the page reads it. */
export const useVillage = create<VillageState>()(
  persist(
    (set, get) => ({
      ...START,
      engine: null,
      built: false,
      found: [],
      find: (place) => !get().found.includes(place) && set({ found: [...get().found, place] }),
      forget: () => set({ built: false, found: [] }),
    }),
    { name: "christmas-in-london:village", version: 1, partialize: (s) => ({ built: s.built, found: s.found }) }
  )
);
