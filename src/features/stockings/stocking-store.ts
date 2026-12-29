"use client";

import { create } from "zustand";
import { audio } from "@/lib/audio";
import { now } from "@/lib/motion";
import { useStage } from "@/store/stage-store";
import { fromFire } from "@/worlds/ChristmasHome/plan";

/** Hook positions along the mantelpiece, in fireplace space. */
export const HOOKS = [-1.2, -0.4, 0.4, 1.2];
export const HOOK_Y = 2.42;
/** Seconds after a shake: first treat falls, then one every 0.12 s; each flies for `flight`. */
export const SPILL = { first: 0.55, gap: 0.12, flight: 0.95, back: 4.6 };

/** Transient state for the stockings activity. */
interface StockingState {
  editing: number | null; // hook being dressed
  surprise: number | null; // hook whose surprise card is open
  shakeAt: Record<number, number>;
  roarAt: number; // when the last stocking was finished: the fire answers
  edit: (hook: number | null) => void;
  shake: (hook: number, treats: number) => void;
  closeSurprise: () => void;
  roar: () => void;
}

const frame = (hook: number, close: boolean) =>
  useStage.getState().setShot({
    at: fromFire([HOOKS[hook] * (close ? 0.8 : 0.5), close ? 1.72 : 1.3, 0.7]),
    from: [close ? 2.5 : 3.4, close ? 0.12 : 0.45, -0.15],
    dim: 0.6,
    key: 16,
  });

export const useStockings = create<StockingState>((set, get) => ({
  editing: null,
  surprise: null,
  shakeAt: {},
  roarAt: -100,
  edit: (editing) => {
    set({ editing });
    if (editing === null) useStage.getState().setShot(null);
    else frame(editing, true);
  },
  shake: (hook, treats) => {
    if (now() - (get().shakeAt[hook] ?? -100) < SPILL.back) return;
    set({ editing: null, shakeAt: { ...get().shakeAt, [hook]: now() } });
    frame(hook, false);
    audio.play("swish");
    window.setTimeout(() => audio.play("swish"), 280);
    for (let i = 0; i < treats; i++)
      window.setTimeout(() => audio.play("thud", 0.45), (SPILL.first + i * SPILL.gap + SPILL.flight) * 1000);
    window.setTimeout(() => {
      // only if the visitor is still here watching it
      if (useStage.getState().shot) {
        set({ surprise: hook });
        audio.play("sparkle");
      }
    }, 2500);
  },
  closeSurprise: () => {
    set({ surprise: null });
    useStage.getState().setShot(null);
  },
  roar: () => set({ roarAt: now() }),
}));
