"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { finished, light } from "@/worlds/MiniatureLondon/lighting";
import type { London } from "@/worlds/MiniatureLondon/London";
import type { DistrictId } from "@/worlds/MiniatureLondon/plan";
import { useExperience } from "./experience-store";

/** What the visitor is doing: reading the invitation over the city, coming in through the glass, looking down on the city, walking, watching a district light up, riding, or on the way in at home. */
export type LondonMode = "welcome" | "arrive" | "look" | "walk" | "show" | "bus" | "eye" | "home";
export interface LondonSnapshot {
  mode: LondonMode;
  /** The district being lit just now; "all" is the finale. */
  show: DistrictId | "all" | null;
  /** What is within reach, and what the pointer is on, by id. */
  near: string | null;
  hover: string | null;
  /** Their feet know the way to the Christmas home; any step of their own takes over. */
  led: boolean;
  /** Asking who is walking: the two of them stand before the visitor. */
  choosing: boolean;
}
export const LONDON_START: LondonSnapshot = { mode: "arrive", show: null, near: null, hover: null, led: false, choosing: false };

interface LondonState extends LondonSnapshot {
  engine: London | null;
  /** Districts lit so far. Kept between visits. */
  lit: DistrictId[];
  /** Where to stand on arrival, when coming back out of a building; "welcome" for the opening. */
  from: string | null;
  lightUp: (id: DistrictId) => void;
  /** Dark again, to light it once more. What was finished stays finished. */
  forget: () => void;
}

export const useLondon = create<LondonState>()(
  persist(
    (set, get) => ({
      ...LONDON_START,
      engine: null,
      lit: [],
      from: null,
      lightUp: (id) => {
        const lit = light(get().lit, id);
        if (lit === get().lit) return;
        set({ lit });
        if (finished(lit)) useExperience.getState().complete("lightUpLondon");
      },
      forget: () => set({ lit: [] }),
    }),
    { name: "christmas-in-london:london", version: 1, partialize: ({ lit }) => ({ lit }) }
  )
);
