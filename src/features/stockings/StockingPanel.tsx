"use client";

import { AnimatePresence, motion } from "motion/react";
import { PaperDialog } from "@/components/PaperDialog";
import { christmasConfig } from "@/config/christmas-config";
import { stockingDone, TREATS_GOAL, useExperience, type StockingPattern, type TreatKind } from "@/store/experience-store";
import { audio } from "@/lib/audio";
import { useStockings } from "./stocking-store";

export const COLORS = ["#A92332", "#1d5a49", "#24407A", "#8a5a1f", "#6b2a5b", "#e9dfca"];
const PATTERNS: { id: StockingPattern; label: string }[] = [
  { id: "plain", label: "Knit" },
  { id: "stripes", label: "Stripes" },
  { id: "snowflakes", label: "Snow" },
  { id: "tartan", label: "Tartan" },
];
const TREATS: { id: TreatKind; icon: string; label: string }[] = [
  { id: "candy", icon: "🍬", label: "Candy cane" },
  { id: "orange", icon: "🍊", label: "Clementine" },
  { id: "bear", icon: "🧸", label: "Teddy" },
  { id: "present", icon: "🎁", label: "Tiny present" },
];
const MAX_TREATS = 5;

/** Tray for dressing one stocking, and the card for the surprise that falls out of it. */
export function StockingPanel() {
  const { editing, surprise, edit, shake, closeSurprise } = useStockings();
  const { stockings, setStocking } = useExperience();
  const s = editing === null ? undefined : stockings[editing];
  const card = surprise === null ? undefined : christmasConfig.stockings[surprise]?.surprise;

  return (
    <>
      <AnimatePresence>
        {editing !== null && s && (
          <motion.div
            initial={{ y: 160, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 160, opacity: 0 }}
            transition={{ type: "spring", damping: 24, stiffness: 200 }}
            className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]"
          >
            <div className="w-full max-w-xl space-y-3 rounded-2xl border border-[#E8BD75]/35 bg-[#0e1529]/85 p-4 text-[#F0E6D4] shadow-2xl backdrop-blur-md">
              <div className="flex flex-wrap items-end gap-3">
                <input
                  value={s.name}
                  maxLength={14}
                  onChange={(e) => setStocking(editing, { name: e.target.value })}
                  placeholder="Whose stocking is this?"
                  aria-label="Name on the stocking"
                  className="min-w-0 flex-1 basis-56 border-b border-[#E8BD75]/40 bg-transparent pb-1 font-serif text-xl italic text-[#F7F5F0] outline-none placeholder:text-[#F0E6D4]/50 focus:border-[#F4D9A0]"
                />
                <div className="flex gap-1" role="radiogroup" aria-label="Wool colour">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      role="radio"
                      aria-checked={s.color === c}
                      aria-label={`Colour ${COLORS.indexOf(c) + 1}`}
                      onClick={() => {
                        setStocking(editing, { color: c });
                        audio.play("pop");
                      }}
                      className="p-1"
                    >
                      <span
                        className={`block h-7 w-7 rounded-full border-2 transition ${s.color === c ? "scale-110 border-[#F4D9A0]" : "border-white/20"}`}
                        style={{ background: c }}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Pattern">
                {PATTERNS.map((p) => (
                  <button
                    key={p.id}
                    role="radio"
                    aria-checked={s.pattern === p.id}
                    className={`xmas-chip-sm ${s.pattern === p.id ? "is-on" : ""}`}
                    onClick={() => {
                      setStocking(editing, { pattern: p.id });
                      audio.play("rustle", 0.6);
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-serif text-[15px] italic text-[#F4D9A0]">Tuck in</span>
                {TREATS.map((t) => (
                  <button
                    key={t.id}
                    aria-label={`Add: ${t.label}`}
                    title={t.label}
                    disabled={s.treats.length >= MAX_TREATS}
                    onClick={() => {
                      setStocking(editing, { treats: [...s.treats, t.id] });
                      audio.play("swish");
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-xl transition hover:border-[#F4D9A0] active:scale-90 disabled:opacity-35"
                  >
                    {t.icon}
                  </button>
                ))}
                {s.treats.length > 0 && (
                  <button className="xmas-chip-sm" onClick={() => setStocking(editing, { treats: s.treats.slice(0, -1) })}>
                    Take one out
                  </button>
                )}
                <div className="ml-auto flex gap-2">
                  {stockingDone(s) && (
                    <button className="xmas-chip-sm" onClick={() => shake(editing, s.treats.length)}>
                      Shake it
                    </button>
                  )}
                  <button className="xmas-chip-sm !border-[#E8BD75]" onClick={() => edit(null)}>
                    Done
                  </button>
                </div>
              </div>
              {/* always there, so the panel never changes height under a finger */}
              <p className="text-xs text-[#F0E6D4]/70" aria-live="polite">
                {stockingDone(s) ? "Ready! Something is hiding in the toe…" : `Give it a name and at least ${TREATS_GOAL} treats.`}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {card && (
          <PaperDialog key={surprise} label={card.title} onClose={closeSurprise}>
            <p className="text-[11px] uppercase tracking-[0.35em] text-[#A92332]">
              From {stockings[surprise!]?.name.trim()}’s stocking
            </p>
            <h3 className="mt-2 font-serif text-3xl italic">{card.title}</h3>
            {card.image && (
              // eslint-disable-next-line @next/next/no-img-element -- exported static file
              <img src={card.image} alt="" className="polaroid mx-auto mt-5 max-h-[40dvh]" />
            )}
            <p className="mt-5 whitespace-pre-line font-serif text-lg leading-relaxed">{card.text}</p>
            <button onClick={closeSurprise} className="xmas-chip-light mt-7">
              Close
            </button>
          </PaperDialog>
        )}
      </AnimatePresence>
    </>
  );
}
