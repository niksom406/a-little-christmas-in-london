"use client";

import { useEffect } from "react";
import { useExperience } from "@/store/experience-store";
import { audio } from "./audio";

/** A visitor who came by a direct link has not pressed Enter yet: their first touch turns the sound on. `air`: this place has the sound of being outdoors. */
export function useFirstTouchSound(air: boolean) {
  const unlocked = useExperience((s) => s.audioUnlocked);
  useEffect(() => {
    if (unlocked) {
      if (!air) return;
      audio.ambience(true);
      return () => audio.ambience(false);
    }
    const go = () => {
      audio.unlock();
      useExperience.getState().setAudioUnlocked();
    };
    // the end of a touch, because phones allow no sound before it; `true`, because some buttons keep the event to themselves
    window.addEventListener("pointerup", go, true);
    window.addEventListener("keydown", go, true);
    return () => {
      window.removeEventListener("pointerup", go, true);
      window.removeEventListener("keydown", go, true);
    };
  }, [unlocked, air]);
}
