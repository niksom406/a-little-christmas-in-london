"use client";

import { create } from "zustand";
import type { TreeScene } from "@/film/three/tree3d";
import { goTo } from "@/components/WorldControls";
import { useStockings } from "@/features/stockings/stocking-store";
import { useFilm } from "@/film/film-store";
import { audio } from "@/lib/audio";
import { useExperience } from "@/store/experience-store";
import { useLondon } from "@/store/london-store";
import { useStage } from "@/store/stage-store";
import { fromOld } from "../Finale/keepsakes";
import type { Place } from "./plan";

/** Where the head is turned from the way a place looks, in radians. Changed every frame, so it is not in the store. */
export const gaze = { yaw: 0, pitch: 0 };

interface HomeState {
  /** Where the visitor stands. At "tree" the decorations panel is open. */
  place: Place;
  go: (place: Place) => void;
  /** Seconds (performance clock) since when they are on their way out of the front door, or null. */
  leaving: number | null;
  /** The tree, once it has grown; and the ornament that is in the visitor's hand just now. */
  tree: TreeScene | null;
  carried: string | null;
}
export const useHome = create<HomeState>((set, get) => ({
  place: "hub",
  go: (place) => {
    if (get().leaving !== null) return;
    gaze.yaw = gaze.pitch = 0;
    if (useStockings.getState().editing !== null) useStockings.getState().edit(null);
    useStage.getState().setShot(null);
    useExperience.getState().setPrompt(null);
    set({ place });
  },
  leaving: null,
  tree: null,
  carried: null,
}));

/** Out of the front door: it swings out over the snow, and you stand below the steps of the same house in London. */
export function leaveByDoor() {
  const { leaving, go } = useHome.getState();
  if (leaving !== null || useExperience.getState().transitioning) return;
  go("door");
  useHome.setState({ leaving: performance.now() / 1000 });
  window.setTimeout(() => audio.play("thud", 0.5), 700);
  window.setTimeout(() => audio.play("jingle", 0.45), 900);
  window.setTimeout(() => {
    useLondon.setState({ from: "home" });
    goTo("london");
  }, 1700);
}
/** Through the window: the whole city from above, and down into its streets. */
export function throughWindow() {
  if (useExperience.getState().transitioning) return;
  useHome.getState().go("window");
  if (!useExperience.getState().stars.includes("window-snow")) useExperience.getState().collectStar("window-snow");
  audio.play("sparkle");
  useLondon.setState({ from: null });
  window.setTimeout(() => goTo("london"), 900);
}

/** The older 3D room kept a tree of its own. What hangs there moves, once, to the tree both rooms share. */
export function adoptOldTree() {
  const old = useExperience.getState();
  if (!old.ornaments.length && !old.starPlaced) return;
  const { ornaments } = useFilm.getState();
  const mine = new Set(ornaments.map((o) => o.id));
  const moved = [...old.ornaments.map(fromOld), ...(old.starPlaced ? [{ id: "old-star", kind: "star" as const, a: 0, h: 0.97 }] : [])];
  useFilm.setState({ ornaments: [...ornaments, ...moved.filter((o) => !mine.has(o.id))] });
  old.resetTree();
}
