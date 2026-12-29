"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { WORLDS, useExperience, type SceneId } from "@/store/experience-store";

const SLOW = 2500; // from here on the veil says that something is happening
const STUCK = 25000; // and from here on it offers a way out

/** Fades through a calm night blue between worlds, the same as the page before it has loaded. It lifts when the new world is drawing (LiftVeil), and never leaves anybody waiting for good. */
export function TransitionManager() {
  const transitioning = useExperience((s) => s.transitioning);
  const broken = useExperience((s) => s.broken);
  const [wait, setWait] = useState<"" | "slow" | "stuck">("");
  useEffect(() => {
    if (!transitioning) return;
    let a = 0;
    let b = 0;
    const start = () => {
      clearTimeout(a);
      clearTimeout(b);
      setWait("");
      if (document.hidden) return; // a page nobody looks at draws nothing: that is no trouble, so don't count it
      a = window.setTimeout(() => setWait("slow"), SLOW);
      b = window.setTimeout(() => setWait("stuck"), STUCK);
    };
    start();
    document.addEventListener("visibilitychange", start);
    return () => {
      document.removeEventListener("visibilitychange", start);
      clearTimeout(a);
      clearTimeout(b);
      setWait("");
    };
  }, [transitioning]);
  const help = broken || wait === "stuck";
  return (
    <AnimatePresence>
      {(transitioning || broken) && (
        <motion.div
          key="veil"
          className={`fixed inset-0 z-40 flex items-center justify-center bg-[#101A32] px-6 text-center ${help ? "" : "pointer-events-none"}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
        >
          {help ? (
            <div role="alert" className="flex flex-col items-center gap-4 rounded-2xl bg-[#101A32]/85 px-6 py-5 text-[#FFF1D0]">
              <p className="max-w-xs font-serif text-xl leading-snug">{broken ? "The picture has stopped on this device." : "This is taking longer than it should."}</p>
              <button className="village-main" onClick={again}>Try again</button>
            </div>
          ) : (
            <>
              <div className="xmas-loader" aria-hidden="true" />
              <p role="status" className="absolute inset-x-0 top-[calc(50%+44px)] font-serif text-xl italic text-[#FFF1D0]">
                {wait === "slow" && "Lighting the lamps…"}
              </p>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** A fresh start in the same world, or at the opening. What was done so far is saved. */
function again() {
  const name = Object.keys(WORLDS).find((k) => WORLDS[k] === useExperience.getState().scene);
  const url = new URL(window.location.href);
  if (name && name !== "london") url.searchParams.set("world", name);
  if (url.href === window.location.href) window.location.reload();
  else window.location.assign(url);
}

/** Imperative helper: fade out → switch scene → fade in when the new world is ready (see LiftVeil). */
export function transitionTo(scene: SceneId) {
  const { setTransitioning, goTo } = useExperience.getState();
  setTransitioning(true);
  window.setTimeout(() => goTo(scene), 950);
}
