"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OrnamentKind } from "@/store/experience-store";
import type { TreeLights } from "./tree-lights";

/** An ornament on the 3D tree: angle round the trunk (0 faces the room) and height (0 foot, 1 tip). */
export interface FilmOrnament {
  id: string;
  kind: OrnamentKind;
  photo?: string;
  a: number;
  h: number;
}
type Flat = Omit<FilmOrnament, "a" | "h"> & { x: number; y: number };

/** Version 1 stored places on a cropped close-up of the tree: put them on the picture of the whole tree. */
function fromCloseUp(o: Flat): Flat {
  const y = 0.2 + o.y * 0.42;
  const u = Math.max(-1, Math.min(1, (2 * (o.x - 0.03)) / (0.4 + 0.17 * o.y) - 1));
  const x = 0.583 + u * 0.85 * 0.13 * ((y - 0.1) / 0.58);
  return { ...o, x: 1.2229 * x - 0.1293, y: 1.2229 * y - 0.1038 };
}
/** Version 2 stored places on that picture: wrap them round the front of the 3D tree. */
export function fromPicture({ x, y, ...o }: Flat): FilmOrnament {
  const u = (x - 0.586) / (0.018 + 0.23 * Math.max(0, y - 0.02));
  return { ...o, a: Math.asin(Math.max(-0.95, Math.min(0.95, u))), h: Math.max(0.15, Math.min(0.97, 0.05 + 0.94 * ((0.76 - y) / 0.74))) };
}
export function migrate(old: unknown, version: number) {
  const s = (old ?? {}) as { ornaments?: Flat[] };
  if (version >= 3) return s as unknown as FilmState;
  const flat = s.ornaments ?? [];
  return { ...s, ornaments: (version < 2 ? flat.map(fromCloseUp) : flat).map(fromPicture) } as unknown as FilmState;
}

interface FilmState {
  ornaments: FilmOrnament[];
  hang: (o: FilmOrnament) => void;
  remove: (id: string) => void;
  removePhoto: (photo: string) => void;
  clear: () => void;
  /** Which way the tree is turned: the side you leave facing you is the side the room sees. */
  turn: number;
  setTurn: (turn: number) => void;
  lights: TreeLights;
  setLights: (patch: Partial<TreeLights>) => void;
  /** Candles that are burning. */
  candles: string[];
  toggleCandle: (id: string) => void;
}

export const useFilm = create<FilmState>()(
  persist(
    (set) => ({
      ornaments: [],
      hang: (o) => set((s) => ({ ornaments: [...s.ornaments.filter((p) => p.id !== o.id), o] })),
      remove: (id) => set((s) => ({ ornaments: s.ornaments.filter((p) => p.id !== id) })),
      removePhoto: (photo) => set((s) => ({ ornaments: s.ornaments.filter((p) => p.photo !== photo) })),
      clear: () => set({ ornaments: [] }),
      turn: 0,
      setTurn: (turn) => set({ turn }),
      lights: { on: true, theme: "warm", mode: "twinkle", speed: 1 },
      setLights: (patch) => set((s) => ({ lights: { ...s.lights, ...patch } })),
      candles: [],
      toggleCandle: (id) => set((s) => ({ candles: s.candles.includes(id) ? s.candles.filter((c) => c !== id) : [...s.candles, id] })),
    }),
    { name: "christmas-in-london:film", version: 3, migrate }
  )
);

/** Ornaments needed (with no star or lights step in the filmed tree) for the tree to count as done. */
export const FILM_TREE_GOAL = 10;

/** The turn the room should show: the one you left it at, unless that side is nearly bare; then the most decorated side. */
export function sideForRoom(turn: number, ornaments: Pick<FilmOrnament, "a">[]) {
  const seen = (t: number) => ornaments.reduce((n, o) => n + Math.max(0, Math.cos(o.a + t)), 0);
  let best = turn;
  for (let i = 1; i < 24; i++) if (seen(turn + (i / 24) * Math.PI * 2) > seen(best)) best = turn + (i / 24) * Math.PI * 2;
  return seen(turn) >= 0.5 * seen(best) ? turn : best;
}
