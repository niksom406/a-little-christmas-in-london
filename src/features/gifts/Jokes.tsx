"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useDialog } from "@/components/PaperDialog";
import { audio } from "@/lib/audio";
import { prefersReducedMotion } from "@/lib/device";

const LEAN = [-2.5, 3, -4, 2, -1]; // so the notes underneath still show

/** The red present: one note per line of `text`, dropped on a pile one by one, with the live room and its tree behind them. */
export function Jokes({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const calm = useState(prefersReducedMotion)[0];
  const [at, setAt] = useState(0);
  const jokes = text.trim().split("\n");
  const last = at >= jokes.length - 1;
  const sheet = useDialog(onClose);
  const next = () => {
    if (last) return;
    if (at + 2 === jokes.length) sheet.current?.focus(); // "Next one" is about to go: keep the focus in here
    setAt(at + 1);
  };
  useEffect(() => {
    audio.play("rustle", 0.7);
    const landed = window.setTimeout(() => audio.play("thud", 0.6), calm ? 0 : 260);
    return () => window.clearTimeout(landed);
  }, [at, calm]);

  return (
    <motion.div
      ref={sheet}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="card-room fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 overflow-hidden p-6 text-[#3b2a1a] outline-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="grid w-full max-w-[420px] cursor-pointer" aria-live="polite" onClick={next}>
        {jokes.slice(0, at + 1).map((joke, i) => (
          <motion.div
            key={i}
            aria-hidden={i < at}
            className="journal-paper flex min-h-[min(340px,56dvh)] flex-col items-center justify-center rounded-md px-7 py-8 text-center shadow-[0_18px_50px_rgba(0,0,0,0.5)] [grid-area:1/1]"
            initial={calm ? { opacity: 0, rotate: LEAN[i % LEAN.length] } : { opacity: 0, y: "-70vh", rotate: LEAN[i % LEAN.length] * 6 }}
            animate={{ opacity: 1, y: 0, rotate: LEAN[i % LEAN.length] }}
            transition={calm ? { duration: 0.3 } : { type: "spring", damping: 17, stiffness: 150 }}
          >
            <p className="font-serif text-[clamp(1.4rem,5.6vw,1.8rem)] leading-snug">{joke}</p>
            <p className="mt-6 text-xs tracking-[0.3em] text-[#A92332]">
              {i + 1} / {jokes.length}
            </p>
          </motion.div>
        ))}
      </div>
      <div className="relative flex gap-3">
        {!last && (
          <button className={`${BAR} !bg-[#A92332]`} onClick={next}>
            Next one
          </button>
        )}
        <button className={BAR} onClick={onClose}>
          Close
        </button>
      </div>
    </motion.div>
  );
}

const BAR = "xmas-chip-sm !min-h-11 !border-[#F4D9A0]/60 bg-[#0e1529]/80 !px-5 font-serif !text-[17px] whitespace-nowrap";
