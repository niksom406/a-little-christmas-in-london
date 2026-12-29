"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useDialog } from "@/components/PaperDialog";
import { christmasConfig } from "@/config/christmas-config";
import { useAvatar } from "@/features/avatar/avatar-store";
import { audio } from "@/lib/audio";
import type { London } from "../London";
import { AVATARS, type AvatarId } from "./builds";

const { avatar } = christmasConfig;

/** "Who is walking tonight?" The two windows are really open: behind them stand the two characters themselves, in the city's own canvas. */
export function AvatarChooser({ engine, onClose }: { engine: London; onClose?: () => void }) {
  const { who, choose } = useAvatar();
  const sheet = useDialog(() => onClose?.());
  const panes = useRef<Partial<Record<AvatarId, HTMLElement | null>>>({});
  // until somebody is pointed at, they take turns to show how they walk
  const [turn, setTurn] = useState<AvatarId>(who ?? "her");
  const [over, setOver] = useState<AvatarId | null>(null);
  const on = over ?? turn;
  useEffect(() => {
    const t = window.setInterval(() => setTurn((w) => (w === "her" ? "him" : "her")), 4500);
    return () => clearInterval(t);
  }, []);

  useLayoutEffect(() => {
    const place = () => {
      const [her, him] = AVATARS.map((id) => {
        const { x, y, width: w, height: h } = panes.current[id]!.getBoundingClientRect();
        return { x, y, w, h };
      });
      if (her.h > 0) engine.present({ her, him }, on);
    };
    place();
    const seen = new ResizeObserver(place);
    AVATARS.forEach((id) => seen.observe(panes.current[id]!));
    window.addEventListener("resize", place);
    return () => (seen.disconnect(), window.removeEventListener("resize", place));
  }, [engine, on]);

  return (
    <motion.div className="fixed inset-0 z-30 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
      <div ref={sheet} tabIndex={-1} role="dialog" aria-modal="true" aria-label={avatar.question} className="avatar-card w-full max-w-[620px] outline-none">
        <h2 className="mx-auto max-w-[15em] text-balance px-10 text-center font-serif text-[clamp(23px,3.4vw,34px)] italic leading-tight text-[#F4D9A0]">{avatar.question}</h2>
        {onClose && (
          <button onClick={onClose} aria-label="Close" className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full text-2xl text-[#F4D9A0] hover:bg-white/10">
            ×
          </button>
        )}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
          {AVATARS.map((id) => (
            <button
              key={id}
              className="avatar-choice"
              data-on={on === id}
              aria-current={who === id || undefined}
              aria-label={`${avatar[id].do}. ${avatar[id].about}`}
              onPointerEnter={(e) => e.pointerType === "mouse" && setOver(id)}
              onPointerLeave={() => setOver(null)}
              onFocus={() => setOver(id)}
              onBlur={() => setOver(null)}
              onClick={() => (audio.play("sparkle", 0.7), choose(id))}
            >
              <span className="avatar-pane" ref={(e) => void (panes.current[id] = e)} />
              <span className="avatar-do">{avatar[id].do}</span>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
