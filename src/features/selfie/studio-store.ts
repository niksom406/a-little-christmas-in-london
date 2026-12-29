"use client";

import { create } from "zustand";
import type { Studio } from "@/worlds/Interiors/Studio";
import type { Fit } from "./draw";
import type { Tracker } from "./tracker";

/** What the studio's room and its controls tell each other. Nothing here is kept between visits. */
interface StudioState {
  engine: Studio | null;
  /** Follows the face, when there is a camera and a face model. */
  tracker: Tracker | null;
  /** Where the visitor put the hat by hand; null is the usual place. */
  fit: Fit | null;
  /** They have found out that the hat can be dragged. */
  moved: boolean;
}
export const useStudio = create<StudioState>(() => ({ engine: null, tracker: null, fit: null, moved: false }));

/** Keeps a hat on the picture and a sensible size. */
export function hold(f: Fit): Fit {
  const c = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  return { x: c(f.x, 60, 1020), y: c(f.y, 120, 1250), size: c(f.size, 110, 760), tilt: c(f.tilt, -0.8, 0.8) };
}
