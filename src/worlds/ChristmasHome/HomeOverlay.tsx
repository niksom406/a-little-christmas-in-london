"use client";

import "@fontsource/caprasimo";
import "@fontsource-variable/figtree";
import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { PaperDialog } from "@/components/PaperDialog";
import { Bar, Icon, goTo } from "@/components/WorldControls";
import { christmasConfig } from "@/config/christmas-config";
import { MANTEL_CANDLES } from "@/features/fireplace/Fireplace";
import { HOOKS, useStockings } from "@/features/stockings/stocking-store";
import { useGiftReveal } from "@/features/gifts/Gift";
import { FilmTree } from "@/film/FilmTree";
import { useFilm } from "@/film/film-store";
import { stockingDone, useExperience } from "@/store/experience-store";
import { audio } from "@/lib/audio";
import { useStage } from "@/store/stage-store";
import { actions } from "./actions";
import { gaze, useHome } from "./home-store";
import { SignButtons } from "./Signs";
import { GIFTS, type Place } from "./plan";

const { home } = christmasConfig;
const FANCY = { fontFamily: "Caprasimo, Georgia, serif" };
const FONT = { fontFamily: '"Figtree Variable", system-ui, sans-serif' };

const carry = (carried: string | null) => useHome.setState({ carried }); // one function for good: FilmTree reports whenever it changes

/** Everything drawn over the living room. Every single thing in the room can also be done from "What to do". */
export function HomeOverlay() {
  const { place, go, tree, leaving } = useHome();
  const { transitioning, stockings, openedGifts, completed, hintsOn } = useExperience();
  const candles = useFilm((s) => s.candles);
  const shot = useStage((s) => s.shot);
  const editing = useStockings((s) => s.editing);
  const reading = useGiftReveal((s) => s.open);
  const [open, setOpen] = useState(false);
  const act = (id: string, first?: Place) => {
    setOpen(false);
    if (first && first !== place) go(first);
    // let the visitor see where it happens before it does
    window.setTimeout(() => actions.get(id)?.(), first ? 900 : 0);
  };
  const stand = (p: Place) => {
    setOpen(false);
    go(p);
  };
  const quiet = transitioning || leaving !== null || !!shot || editing !== null || !!reading;
  const free = HOOKS.findIndex((_, i) => !stockingDone(stockings[i]));
  const shut = christmasConfig.gifts.slice(0, GIFTS.length).find((g) => !openedGifts.includes(g.id));
  const lit = MANTEL_CANDLES.every((c) => candles.includes(c.id));

  return (
    <>
      <AnimatePresence>
        {place === "tree" && tree && (
          <motion.div key="tree" className="fixed inset-0 z-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
            <FilmTree standing={tree} onCarry={carry} onBack={() => go("hub")} />
          </motion.div>
        )}
      </AnimatePresence>
      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden text-[#fff3d8] [&_button]:pointer-events-auto" style={FONT} role="group" aria-label={home.name}>
        <SignButtons away={!hintsOn || quiet || place !== "hub"} />
        <AnimatePresence>
          {completed.includes("presents") && !quiet && place !== "tree" && (
            <motion.div key="last" className="absolute inset-x-0 top-[76px] flex justify-center" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }}>
              <button
                className="xmas-label flex min-h-12 items-center gap-2.5 rounded-full border border-[#F4D9A0]/80 bg-[#101A32]/85 px-6 font-serif text-[20px] italic text-[#FFF1D0] hover:bg-[#1d2a4d]"
                onClick={() => {
                  audio.play("bell");
                  goTo("finale");
                }}
              >
                <span aria-hidden="true" className="xmas-breathe h-2.5 w-2.5 rounded-full bg-[#FFD074] shadow-[0_0_10px_#FFB53E]" />
                {christmasConfig.finale.begin}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {!quiet && place !== "tree" && (
            <motion.nav key="bar" aria-label="Room controls" className="village-bar village-bar-night absolute bottom-[max(24px,env(safe-area-inset-bottom))] left-1/2 flex items-center gap-1 rounded-full p-1.5" initial={{ opacity: 0, x: "-50%", y: 14 }} animate={{ opacity: 1, x: "-50%", y: 0 }} exit={{ opacity: 0, y: 14 }}>
              <Bar label={home.labels.door} icon={<Icon d="M6 20.5V4.5l9-1.5v18L6 20.5ZM15 5h3v15.5h-3M12 12h.01" />} onClick={() => actions.get("door")?.()} />
              {place === "hub" ? (
                <Bar
                  label={home.straight}
                  icon={<Icon d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4" />}
                  onClick={() => {
                    gaze.yaw = gaze.pitch = 0;
                  }}
                />
              ) : (
                <Bar label={home.back} icon={<Icon d="M10 6l-6 6 6 6M4 12h16" />} onClick={() => go("hub")} keys="Escape" />
              )}
              <button className="village-main" onClick={() => setOpen(true)}>
                {home.what}
              </button>
              {place === "fire" && (
                <button className="village-main !bg-[#24407a] hover:!bg-[#2f5296]" onClick={() => actions.get("fire")?.()}>
                  {home.labels.fire}
                </button>
              )}
              {place === "fire" && free >= 0 && (
                <button className="village-main !bg-[#24407a] hover:!bg-[#2f5296]" onClick={() => actions.get(`stocking-${free}`)?.()}>
                  {home.labels.stockings}
                </button>
              )}
              {place === "gifts" && shut && (
                <button className="village-main !bg-[#24407a] hover:!bg-[#2f5296]" onClick={() => actions.get(`gift-${shut.id}`)?.()}>
                  {home.next}
                </button>
              )}
            </motion.nav>
          )}
        </AnimatePresence>
        {createPortal(
          <div style={FONT}>
            <AnimatePresence>
              {open && (
                <PaperDialog key="things" label={home.what} onClose={() => setOpen(false)} className="pointer-events-auto max-w-xl px-5 pb-6 pt-6 sm:px-7">
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="text-[28px] leading-none text-[#9B1C32]" style={FANCY}>
                      {home.what}
                    </h2>
                    <button className="-mr-2 grid h-11 w-11 place-items-center rounded-full text-[#3b2a1a]/75 hover:text-[#9B1C32]" aria-label="Close" onClick={() => setOpen(false)}>
                      <Icon d="M7 7l10 10M17 7 7 17" />
                    </button>
                  </div>
                  <div className="grid gap-x-7 gap-y-4 text-left sm:grid-cols-2">
                    <Part name="In the room">
                      <Row name={home.labels.tree} done={completed.includes("tree")} onClick={() => stand("tree")} />
                      <Row name={home.labels.fire} onClick={() => act("fire", "fire")} />
                      <Row
                        name={lit ? "Blow out the candles" : "Light the candles"}
                        onClick={() => act("candles", "fire")}
                      />
                      <Row name="Ring the hearth bell" onClick={() => act("bell", "fire")} />
                      <Row name="Try the hot chocolate" onClick={() => act("mug", "globe")} />
                      <Row name="Look at the snow globe" onClick={() => stand("globe")} />
                      <Row name="Look out of the window" onClick={() => stand("window")} />
                    </Part>
                    <Part name="Out of the room">
                      <Row name={home.labels.window} note="window" onClick={() => act("window")} />
                      <Row name={home.labels.globe} note="snow globe" onClick={() => act("globe")} />
                      <Row name={home.labels.door} note="front door" onClick={() => act("door")} />
                    </Part>
                    <Part name="Stockings">
                      {HOOKS.map((_, i) => {
                        const s = stockings[i];
                        return <Row key={i} name={s?.name.trim() || `Hook ${i + 1}`} note={!s ? "empty" : stockingDone(s) ? "shake it" : "not full yet"} onClick={() => act(`stocking-${i}`, "fire")} />;
                      })}
                    </Part>
                    <Part name="Presents">
                      {christmasConfig.gifts.slice(0, GIFTS.length).map((g) => (
                        <Row key={g.id} name={openedGifts.includes(g.id) ? g.title : `The ${home.papers[g.id] ?? "next"} present`} note={openedGifts.includes(g.id) ? "opened" : "wrapped"} onClick={() => act(`gift-${g.id}`, "gifts")} />
                      ))}
                    </Part>
                  </div>
                </PaperDialog>
              )}
            </AnimatePresence>
          </div>,
          document.body
        )}
      </div>
    </>
  );
}

const Part = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <section>
    <h3 className="border-b border-[#3b2a1a]/20 pb-1 text-[15px] font-semibold">{name}</h3>
    <ul>{children}</ul>
  </section>
);
function Row({ name, note, done, onClick }: { name: string; note?: string; done?: boolean; onClick: () => void }) {
  return (
    <li>
      <button className="flex min-h-11 w-full items-center justify-between gap-3 py-1 text-left text-[16px] hover:text-[#9B1C32] focus-visible:outline-2 focus-visible:outline-[#9B1C32]" onClick={onClick}>
        {name}
        {(note || done) && <span className="text-[14px] text-[#3b2a1a]/70">{done ? "done" : note}</span>}
      </button>
    </li>
  );
}
