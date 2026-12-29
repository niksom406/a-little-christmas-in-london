"use client";

import { useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { goTo } from "@/components/WorldControls";
import { christmasConfig } from "@/config/christmas-config";
import { Letter } from "@/features/gifts/GiftReveal";
import { useExperience } from "@/store/experience-store";
import { useFinale } from "@/store/finale-store";

const { finale, finalMessage, signatureLine, gifts } = christmasConfig;
const SOFT = "[text-shadow:0_2px_18px_rgba(10,6,4,0.95),0_0_40px_rgba(10,6,4,0.7)]";

/** The words over the ending. The room, the city and the globe are FinaleScene. */
export function FinaleOverlay() {
  const { engine, beat } = useFinale();
  const openedGifts = useExperience((s) => s.openedGifts);
  const opened = useMemo(() => gifts.filter((g) => openedGifts.includes(g.id)), [openedGifts]);
  const line = beat === "tree" ? finale.tree : beat === "photos" ? finale.photos : beat === "gifts" ? finale.gifts : null;
  const home = () => goTo("livingRoom");

  // Escape: past the walk round the room, then home
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !engine) return;
      const now = useFinale.getState().beat;
      if (now === "letter") engine.next();
      else if (now === "last") home();
      else engine.skip();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [engine]);

  if (!engine) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden font-serif text-[#FFF4DC] [&_button]:pointer-events-auto" role="group" aria-label="The ending">
      {/* it opens out of the dark, also when it is seen once more; with reduced motion every picture does */}
      <div key={beat} className={`absolute inset-0 bg-[#0a0705] ${beat === "warm" ? "" : "hidden motion-reduce:block"}`} style={{ animation: "arrive 1.1s ease-out reverse forwards" }} />

      <AnimatePresence>
        {line && (
          <motion.div key={line} role="status" className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0a0705]/90 via-[#0a0705]/60 to-transparent px-5 pb-[max(84px,9vh)] pt-24 text-center ${SOFT}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.5 } }} transition={{ duration: 1.1, delay: 1 }}>
            <p className="text-[clamp(28px,3.6vw,48px)] font-medium italic leading-tight">{line}</p>
            {beat === "gifts" && (
              <ul className="mx-auto mt-3 flex max-w-3xl flex-wrap justify-center gap-x-5 gap-y-1 text-[clamp(17px,1.5vw,21px)] font-medium">
                {opened.map((g) => (
                  <li key={g.id} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-[2px] border" style={{ background: g.wrapColor, borderColor: g.ribbonColor }} aria-hidden="true" />
                    {g.title}
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {beat === "letter" && (
          <motion.section
            key="letter"
            role="dialog"
            aria-label="A letter for you"
            className="journal-paper pointer-events-auto absolute inset-x-4 bottom-4 top-4 m-auto flex h-fit max-h-[calc(100dvh-32px)] max-w-[600px] flex-col overflow-y-auto rounded-md px-7 pb-7 pt-3 text-center text-[#3b2a1a] shadow-[0_30px_90px_rgba(0,0,0,0.65)] sm:px-12 sm:pb-9"
            initial={{ opacity: 0, y: 70, rotate: -2.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: 90, rotate: 2, transition: { duration: 0.7 } }}
            transition={{ duration: 1.1, delay: 1.6, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <Letter text={finalMessage} last={signatureLine} />
            <motion.button className="paper-choice is-on mx-auto mt-6 shrink-0" onClick={() => engine.next()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.4, duration: 0.8 }}>
              {finale.fold}
            </motion.button>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {beat === "last" && (
          <motion.div key="last" className="absolute inset-0 flex flex-col items-center justify-between px-5 pb-[max(28px,5vh)] pt-[max(56px,8vh)] text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.8, delay: 0.5 }}>
            <h1 className={`xmas-gold max-w-[16em] pb-[0.2em] text-balance text-[clamp(36px,5.4vw,76px)] italic leading-[1.08]`}>{signatureLine}</h1>
            <motion.div className="flex flex-wrap justify-center gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4, duration: 1 }}>
              <button className="village-main !h-12 !bg-[#9b1c32]" onClick={home}>
                {finale.home}
              </button>
              <button className="village-main !h-12 !bg-[#24407a] hover:!bg-[#2f5296]" onClick={() => engine.play()}>
                {finale.again}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {beat !== "letter" && beat !== "last" && (
        <button className="absolute bottom-5 right-5 min-h-11 rounded-full bg-[#120b08]/60 px-5 text-[17px] italic text-[#FFF4DC] hover:bg-[#120b08]/85" onClick={() => engine.skip()}>
          Skip ahead
        </button>
      )}
      {beat !== "last" && (
        <button className="absolute left-4 top-4 min-h-11 rounded-full bg-[#120b08]/60 px-5 text-[17px] italic text-[#FFF4DC] hover:bg-[#120b08]/85" onClick={home}>
          {finale.home}
        </button>
      )}
    </div>
  );
}
