"use client";

import { motion } from "motion/react";
import { FestiveGarland, GoldTitle } from "@/components/Invitation";
import { christmasConfig } from "@/config/christmas-config";
import { audio } from "@/lib/audio";
import { useExperience } from "@/store/experience-store";

const { intro } = christmasConfig;

/** The invitation, over the living city. Its button is also what allows the site to make a sound. */
export function Welcome({ onWalk, onSkip }: { onWalk: () => void; onSkip: () => void }) {
  const enter = (go: () => void) => () => {
    audio.unlock();
    const { setAudioUnlocked, setEntered } = useExperience.getState();
    setAudioUnlocked();
    setEntered();
    audio.play("bell");
    go();
  };
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-between px-6 pb-7 text-center">
      <div className="absolute inset-x-0 top-0 h-[62vh] bg-[linear-gradient(to_bottom,rgba(8,12,28,0.62),rgba(8,12,28,0.3)_55%,transparent)]" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-[34vh] bg-[linear-gradient(to_top,rgba(8,12,28,0.7),transparent)]" aria-hidden="true" />
      <FestiveGarland branch={false} />
      <div className="relative pt-[max(17vh,120px)]">
        <motion.h1
          initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: 0.6, duration: 2, ease: "easeOut" }}
          className="font-serif text-2xl tracking-wide text-[#F7F5F0] [text-shadow:0_2px_18px_rgba(0,0,0,0.85)] sm:text-4xl"
        >
          {intro.line1}
        </motion.h1>
        <GoldTitle text={intro.line2} />
      </div>
      <motion.div className="relative flex flex-col items-center gap-3" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 1.2, ease: "easeOut" }}>
        <button onClick={enter(onWalk)} className="xmas-enter pointer-events-auto relative">
          <span className="relative z-10 flex items-center gap-2.5">
            <span>{intro.walkLabel}</span>
            <span className="text-[#FFE6AE]" aria-hidden="true">✦</span>
          </span>
        </button>
        <button onClick={enter(onSkip)} className="pointer-events-auto min-h-11 px-4 text-[15px] text-[#F0E6D4] underline decoration-[#E8BD75]/60 underline-offset-4 [text-shadow:0_1px_8px_rgba(0,0,0,0.9)] hover:text-white">
          {intro.skipLabel}
        </button>
      </motion.div>
    </div>
  );
}
