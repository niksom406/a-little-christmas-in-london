"use client";

import { create } from "zustand";
import type { OrnamentKind } from "@/store/experience-store";

/** A decoration that can be picked up: from the tray, or (with `from`) off the tree itself. */
export interface Piece {
  kind: OrnamentKind;
  photo?: string;
  from?: string; // id of the placed ornament being moved
}

/** Transient (non-persisted) state for the tree-decorating activity. */
interface DecorateState {
  decorating: boolean;
  selected: Piece; // tap-to-hang choice
  drag: Piece | null; // in the visitor's hand right now
  dropped: boolean; // released; the 3D side decides where it lands
  shakeAt: number; // timestamp of last shake (s, from performance.now)
  celebrateAt: number;
  setDecorating: (v: boolean) => void;
  select: (p: Piece) => void;
  pickUp: (p: Piece | null) => void;
  drop: () => void;
  shake: () => void;
  celebrate: () => void;
}

export const useDecorate = create<DecorateState>((set) => ({
  decorating: false,
  selected: { kind: "red" },
  drag: null,
  dropped: false,
  shakeAt: -100,
  celebrateAt: -100,
  setDecorating: (decorating) => set({ decorating, drag: null, dropped: false }),
  select: (selected) => set({ selected }),
  pickUp: (drag) => set({ drag, dropped: false }),
  drop: () => set({ dropped: true }),
  shake: () => set({ shakeAt: performance.now() / 1000 }),
  celebrate: () => set({ celebrateAt: performance.now() / 1000 }),
}));

/** Pointer position of the current drag (client px). Read every frame, so it stays out of React state. */
export const dragXY = { x: 0, y: 0 };

/** Shared by the tray and the ornaments on the tree: feed it @use-gesture drag states. */
export function handlePieceDrag(
  s: { xy: [number, number]; first: boolean; last: boolean; tap: boolean; canceled: boolean },
  piece: Piece
) {
  if (s.tap) return;
  [dragXY.x, dragXY.y] = s.xy;
  const d = useDecorate.getState();
  if (s.first) d.pickUp(piece);
  if (s.last && useDecorate.getState().drag) s.canceled ? d.pickUp(null) : d.drop();
}

/** Storyboard order: red, gold, snowflake, bow, candy cane, star, pinecone, then the rest. */
export const ORNAMENT_KINDS: { kind: OrnamentKind; label: string; swatch: string }[] = [
  { kind: "red", label: "Red bauble", swatch: "#A92332" },
  { kind: "gold", label: "Gold bauble", swatch: "#E8BD75" },
  { kind: "snowflake", label: "Snowflake", swatch: "#F7F5F0" },
  { kind: "bow", label: "Red bow", swatch: "#A92332" },
  { kind: "candy", label: "Candy cane", swatch: "#ff6b6b" },
  { kind: "star", label: "Little star", swatch: "#F4D9A0" },
  { kind: "pinecone", label: "Pinecone", swatch: "#7a4a2a" },
  { kind: "bell", label: "Bell", swatch: "#d4a64a" },
  { kind: "silver", label: "Silver bauble", swatch: "#C9CED6" },
  { kind: "glass", label: "Glass bauble", swatch: "#8fd3e8" },
  { kind: "present", label: "Tiny present", swatch: "#A92332" },
];

export const RIBBONS = ["#A92332", "#E8BD75", "#dfe3ea"];

/** Minimum ornaments (plus star + lights) for the tree to count as complete. */
export const TREE_GOAL = 10;
