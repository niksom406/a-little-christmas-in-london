"use client";

import { create } from "zustand";

type Vec3 = [number, number, number];

/** A directed close-up: the camera pushes in, the room dims and one key light lands on the hero. */
export interface Shot {
  at: Vec3; // what we look at (world space)
  from: Vec3; // camera offset from it
  dim: number; // room light while the shot holds (1 = normal)
  key: number; // key-light strength on the hero
}

/**
 * One roaming warm light, shared by whatever is having its moment (an open present, the ornament in hand).
 * Adding and removing real lights would recompile every shader in the room; moving one is free.
 * Whoever wants it writes here each frame; it fades by itself when nobody does.
 */
export const magic = { at: [0, 1, 0] as Vec3, power: 0 };

export const useStage = create<{ shot: Shot | null; setShot: (s: Shot | null) => void }>((set) => ({
  shot: null,
  setShot: (shot) => set({ shot }),
}));
