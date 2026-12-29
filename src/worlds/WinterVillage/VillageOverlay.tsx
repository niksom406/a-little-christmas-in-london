"use client";

import "@fontsource/caprasimo";
import "@fontsource-variable/figtree";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { christmasConfig } from "@/config/christmas-config";
import { Bar, Icon, ThumbStick, goTo } from "@/components/WorldControls";
import { audio } from "@/lib/audio";
import { useExperience } from "@/store/experience-store";
import { useMarket } from "@/store/market-store";
import { useVillage, type CameraMode } from "@/store/village-store";
import { MarketOverlay } from "../ChristmasMarket/MarketOverlay";
import { LOTS, MARKET, PLACES, placeId } from "./plan";

const { village } = christmasConfig;

/** What each building's card says: shops and places by name, houses in turn. */
const cards = (() => {
  let h = 0;
  return LOTS.map((l) => {
    if (l.shop !== undefined) return village.shops[l.shop];
    if (l.kind in village.places) return village.places[l.kind as keyof typeof village.places];
    const i = h++;
    return { name: village.homes[i % village.homes.length], line: village.homeLines[(i * 5) % village.homeLines.length] };
  });
})();

/** What you can do there, by lot. */
const activity = (i: number) => {
  const { kind, shop } = LOTS[i];
  const a = village.activities;
  return shop !== undefined ? a.shop : kind in a ? a[kind as keyof typeof a] : a.home;
};

type Way = Exclude<CameraMode, "market">;
const HINT: Record<Way, [string, string]> = {
  look: ["Drag to turn. Click anywhere to go closer. Pick someone up and throw them.", "Drag to turn, tap to go closer, pinch to zoom. Pick someone up and throw them."],
  walk: ["Arrow keys or WASD to walk, or click where to go. Drag to look around.", "Use the thumb stick, or tap where to go. Drag to look around."],
  ride: ["Once round the village. Drag to look about, Esc to climb off.", "Once round the village. Drag to look about."],
  train: ["The train is pulling in. Drag to look about, Esc to leave.", "The train is pulling in. Drag to look about."],
};

const useTouch = () => useState(() => window.matchMedia("(pointer: coarse)").matches)[0];

/** Everything drawn over the village, or over the market while the visitor is in there. The world itself is WinterVillageScene. */
export function VillageOverlay() {
  const { engine, mode, night } = useVillage();
  const strolling = useMarket((s) => s.mode === "walk");
  const touch = useTouch();
  const market = mode === "market";
  return (
    <>
      {market ? <MarketOverlay /> : <VillageControls />}
      {/* one thumb stick for both, so a thumb that walks through the arch keeps walking */}
      {engine && touch && (mode === "walk" || (market && strolling)) && (
        <div className="pointer-events-none fixed inset-0 z-20">
          <ThumbStick onMove={(x, y) => engine.steer(x, y)} dark={night || market} />
        </div>
      )}
    </>
  );
}

/** The village's name, its cards and its controls. */
function VillageControls() {
  const { engine, opening, build, night, close, lot, hover, found, find, ...now } = useVillage();
  const mode = now.mode as Way;
  const [answered, setAnswered] = useState<number | null>(null);
  const setPrompt = useExperience((s) => s.setPrompt);
  const [awake, setAwake] = useState(true); // the bar hides while the mouse is still
  const [hint, setHint] = useState<Way | null>(null);
  const touch = useTouch();

  // standing before a shop or a landmark finds it
  const place = lot !== null && PLACES.includes(lot) ? placeId(lot) : null;
  useEffect(() => {
    if (!place || useVillage.getState().found.includes(place)) return;
    find(place);
    const all = useVillage.getState().found.length === PLACES.length;
    audio.play(all ? "bell" : "sparkle");
    if (all) useExperience.getState().complete("village");
  }, [place, find]);

  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setAwake(true);
      clearTimeout(timer);
      timer = window.setTimeout(() => setAwake(false), 3200);
    };
    wake();
    const events = ["pointermove", "pointerdown", "keydown", "focusin"] as const;
    events.forEach((e) => window.addEventListener(e, wake));
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, []);

  // a hint the first time each way of looking comes up
  const told = useRef(new Set<Way>());
  useEffect(() => {
    setHint(null);
    if (opening || told.current.has(mode)) return;
    told.current.add(mode);
    setHint(mode);
  }, [opening, mode]);
  useEffect(() => {
    if (!hint) return;
    const t = window.setTimeout(() => setHint(null), 7000);
    return () => clearTimeout(t);
  }, [hint]);

  // the building under the pointer (or the keyboard) names itself
  useEffect(() => {
    setPrompt(hover === null || hover === lot ? null : hover === MARKET.id ? "To the Christmas market" : `Visit ${cards[hover].name}`);
    if (hover !== null) setHint(null);
    return () => setPrompt(null);
  }, [hover, lot, setPrompt]);
  useEffect(() => setAnswered(null), [lot]);

  /** The first button on a card. Each one does what it says. */
  const act = (i: number) => {
    if (!engine) return;
    const { kind } = LOTS[i];
    if (kind === "station") return engine.board();
    if (kind === "workshop") return engine.ride();
    if (kind === "chapel") [0, 700, 1400].forEach((ms) => window.setTimeout(() => audio.play("bell", 0.9), ms));
    else audio.play(LOTS[i].shop !== undefined ? "ornament" : "thud", 0.6);
    engine.greet(i);
    setAnswered(i);
  };

  const home = () => goTo("livingRoom");

  const dark = night;
  const card = lot === null ? null : cards[lot];
  const title = !close && mode === "look" && !!engine;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden [&_button]:pointer-events-auto" style={{ fontFamily: '"Figtree Variable", system-ui, sans-serif' }} role="group" aria-label={`${village.name}, a little winter village you can explore`}>
      <AnimatePresence>
        {title && (
          <motion.header key="title" className="pointer-events-none absolute left-6 top-20 sm:left-10 sm:top-9" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, delay: 0.3 }}>
            <h1 className={`text-[clamp(34px,4.6vw,66px)] leading-none transition-colors duration-1000 ${dark ? "text-[#fff6ea]" : "text-[#9B1C32]"}`} style={{ fontFamily: "Caprasimo, Georgia, serif" }}>
              {village.name}
            </h1>
            <p className={`mt-2 text-[clamp(14px,1.25vw,18px)] font-medium transition-colors duration-1000 ${dark ? "text-[#d5e1ff]" : "text-[#31456b]"}`}>{village.line}</p>
          </motion.header>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {card && lot !== null && (
          <motion.section
            key={lot}
            aria-label={card.name}
            className={`journal-paper pointer-events-auto absolute left-1/2 w-[min(340px,calc(100vw-32px))] rounded-md px-6 pb-5 pt-5 text-[#3b2a1a] shadow-[0_18px_50px_rgba(10,18,44,0.45)] sm:bottom-auto sm:left-10 sm:top-10 ${mode === "walk" ? "top-20" : "bottom-28"}`}
            initial={{ opacity: 0, y: 14, rotate: -1.2, x: window.innerWidth < 640 ? "-50%" : 0 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: 8, transition: { duration: 0.2, delay: 0 } }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            <button className="absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-full text-[#3b2a1a]/70 hover:text-[#a92332]" aria-label="Close this card" onClick={() => engine?.close()}>
              <Icon d="M7 7l10 10M17 7 7 17" />
            </button>
            <div role="status">
              <h2 className="pr-9 text-2xl leading-tight text-[#9B1C32]" style={{ fontFamily: "Caprasimo, Georgia, serif" }}>
                {card.name}
              </h2>
              <p className="mt-1.5 text-[15px] leading-snug">{card.line}</p>
              <p className="mt-2 text-[14px] leading-snug text-[#3b2a1a]/80">{answered === lot ? activity(lot).answer : activity(lot).about}</p>
              {place && (
                <p className="mt-2 text-[13px] font-semibold text-[#9B1C32]">
                  {found.length === PLACES.length ? "★ You have found every place in the village" : `★ ${found.length} of ${PLACES.length} places found`}
                </p>
              )}
            </div>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button className="paper-choice is-on" onClick={() => act(lot)}>
                {activity(lot).button}
              </button>
              {mode === "look" && (
                <button className="paper-choice" onClick={() => engine?.walk(lot)}>
                  Go to the door
                </button>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {hint && !card && hover === null && (
          <motion.p
            key={hint}
            className={`pointer-events-none absolute ${touch && mode === "walk" ? "top-20" : "bottom-24"} left-1/2 w-max max-w-[calc(100vw-40px)] rounded-full px-4 py-2 text-center text-sm font-medium ${dark ? "bg-[#101b3a]/70 text-[#e7eeff]" : "bg-white/75 text-[#26385e]"}`}
            initial={{ opacity: 0, x: "-50%" }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {HINT[hint][touch ? 1 : 0]}
          </motion.p>
        )}
      </AnimatePresence>

      {engine && (
        <nav
          aria-label="Village controls"
          className={`village-bar absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full p-1.5 transition-all duration-500 focus-within:translate-y-0 focus-within:opacity-100 ${dark ? "village-bar-night" : ""} ${awake || touch || opening || mode !== "look" ? "" : "translate-y-3 opacity-0"}`}
        >
          {opening ? (
            <>
              <Bar label="Back to the living room" icon={<Icon d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5" />} onClick={home} />
              <button className="village-main" style={{ backgroundImage: `linear-gradient(90deg, #c4364f ${build * 100}%, transparent 0)` }} onClick={() => engine.finish()}>
                Skip to the finished village
              </button>
            </>
          ) : (
            <>
              <Bar label="Back to the living room" icon={<Icon d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5" />} onClick={home} />
              <Bar label="To the Christmas market" icon={<Icon d="M4 10h16l-1.6-5H5.6L4 10ZM5.5 10v9h13v-9M4 10a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M8 19v-4.5h8V19" />} onClick={() => engine.toMarket()} />
              <Bar label="Watch it build again" keys="R" icon={<Icon d="M5 12a7 7 0 1 0 2.3-5.2M5 4.5v4h4" />} onClick={() => engine.replay()} />
              <Bar label={night ? "Make it day" : "Make it night"} keys="D" icon={night ? <Icon d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 3v1.6M12 19.4V21M3 12h1.6M19.4 12H21M5.6 5.6l1.2 1.2M17.2 17.2l1.2 1.2M18.4 5.6l-1.2 1.2M6.8 17.2l-1.2 1.2" /> : <Icon d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />} onClick={() => engine.toggleNight()} />
              {close && <Bar label={mode === "walk" ? "Stop walking" : "Take a walk"} on={mode === "walk"} icon={<Icon d="M13 4.2a1.3 1.3 0 1 0 0 .1ZM12.5 8 10 13l3 2.5L14 20M10 13l-1.5 3.5L6 19.5M12.5 8 9 9.5 8 12M12.5 8l2 3 2.8 1" />} onClick={() => engine.walk()} />}
              <Bar label={mode === "ride" ? "Climb off the sleigh" : "Ride with Santa"} keys="S" on={mode === "ride"} icon={<Icon d="M5 5c-.6 4 .4 7 3 7h7c2 0 3.2-1.4 3-3.5M4 18.5h13.5c2 0 3-1.2 3-3M8 12.2v6.2M15 12.2v6.2" />} onClick={() => engine.ride()} />
              <button className="village-main" onClick={() => (close ? engine.whole() : engine.walk())}>
                {close ? "Whole village" : "Take a walk"}
              </button>
            </>
          )}
        </nav>
      )}

      {/* the village by keyboard: every building as a button, shown only while it has focus */}
      {engine && !opening && (
        <ul className="contents" aria-label="Buildings">
          {LOTS.map((l, i) => l.kind !== "stall" && (
            <li key={i} className="contents">
              <button className="sr-only focus:not-sr-only focus:absolute focus:right-4 focus:top-20 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-[#1b2a4a]" onFocus={() => engine.point(i)} onBlur={() => engine.point(null)} onClick={() => engine.visit(i)}>
                Visit {cards[i].name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
