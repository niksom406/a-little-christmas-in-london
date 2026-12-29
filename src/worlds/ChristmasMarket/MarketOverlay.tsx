"use client";

import "@fontsource/caprasimo";
import "@fontsource-variable/figtree";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { PaperDialog } from "@/components/PaperDialog";
import { Bar, Icon, goTo } from "@/components/WorldControls";
import { christmasConfig } from "@/config/christmas-config";
import { audio } from "@/lib/audio";
import { useExperience } from "@/store/experience-store";
import { useMarket, type MarketMode } from "@/store/market-store";
import { useVillage } from "@/store/village-store";
import { GOODS, RENTAL_KEEPER, STALLS, TIP, stallsVisited } from "./goods";
import { FAIR } from "./plan";


const { market } = christmasConfig;
const FANCY = { fontFamily: "Caprasimo, Georgia, serif" };

/** The words for a place: what its button says. */
const doing = (id: string) => (id.startsWith("stall-") ? `Visit the ${STALLS[+id.slice(6)].name}` : FAIR.find((f) => f.id === id)!.do);
const coins = (n: number) => `${n} coin${n === 1 ? "" : "s"}`;

type Way = Exclude<MarketMode, "arrive" | "stall"> | "skate";
const HINT: Record<Way, [string, string]> = {
  walk: ["Arrow keys or WASD to walk, or click where to go. Drag to look around.", "Use the thumb stick, or tap where to go. Drag to look around."],
  skate: ["Hold W to push off, steer with A and D, S to brake. A whole lap pays coins.", "Push the thumb stick to skate, pull it back to brake. A whole lap pays coins."],
  carousel: ["Twice round. Drag to look about, Esc to climb off.", "Twice round. Drag to look about."],
  train: ["Once round the square. Drag to look about, Esc to get off.", "Once round the square. Drag to look about."],
  seat: ["Drag to look around, Esc to get up.", "Drag to look around."],
};
const STOP: Partial<Record<MarketMode, string>> = { stall: "Step back", carousel: "Climb off", train: "Get off here", seat: "Get up" };

/** Everything drawn over the market: the purse, the counter's cards, the bag, the controls. The market itself is part of the village (WinterVillageScene). */
export function MarketOverlay() {
  const { engine, mode, skating, stall, product, near, hover, says, coins: purse, bag, buy } = useMarket();
  const setPrompt = useExperience((s) => s.setPrompt);
  const [open, setOpen] = useState<"bag" | "places" | null>(null);
  const [toast, setToast] = useState<{ text: string; n: number } | null>(null);
  const [hint, setHint] = useState<Way | null>(null);
  const touch = useState(() => window.matchMedia("(pointer: coarse)").matches)[0];
  const bubble = useRef<HTMLDivElement>(null);
  const count = Object.values(bag).reduce((n, q) => n + q, 0);
  const good = product ? GOODS.get(product)! : null;
  const shop = stall === null ? null : STALLS[stall];

  const tell = (text: string) => setToast((t) => ({ text, n: (t?.n ?? 0) + 1 }));
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // coins that arrive by themselves say where they came from
  const had = useRef(purse);
  useEffect(() => {
    if (purse === had.current + TIP) tell(skating ? `A whole lap! ${TIP} coins for your purse` : `That was lovely. ${TIP} coins for your purse`);
    had.current = purse;
  }, [purse, skating]);

  const way: Way | null = mode === "arrive" || mode === "stall" ? null : mode === "walk" && skating ? "skate" : mode;
  const told = useRef(new Set<Way>());
  useEffect(() => {
    setHint(null);
    if (!way || told.current.has(way)) return;
    told.current.add(way);
    setHint(way);
    const t = window.setTimeout(() => setHint(null), 7500);
    return () => clearTimeout(t);
  }, [way]);

  // what the pointer is on names itself
  useEffect(() => {
    const g = hover && GOODS.get(hover);
    setPrompt(!hover ? null : g ? (g.stall === stall ? `${g.name}, ${coins(g.price)}` : `${g.name} at the ${STALLS[g.stall].name}`) : hover === "person" ? "Say hello" : doing(hover));
    return () => setPrompt(null);
  }, [hover, stall, setPrompt]);

  // whoever is speaking
  const turns = useRef<Record<string, number>>({});
  const [line, setLine] = useState<{ name?: string; text: string } | null>(null);
  useEffect(() => {
    if (!says) return setLine(null);
    if ("keeper" in says) {
      const k = STALLS[says.keeper];
      return setLine(k ? { name: k.keeper, text: k.hello } : RENTAL_KEEPER);
    }
    const lines = market.chatter[says.kind];
    const i = (turns.current[says.kind] = (turns.current[says.kind] ?? -1) + 1);
    setLine({ text: lines[i % lines.length] });
  }, [says]);
  useEffect(() => {
    if (engine) engine.bubble = bubble.current;
  });

  const pay = () => {
    if (!good || !buy(good.id)) return;
    audio.play("coin");
    engine?.thank();
    const all = stallsVisited(useMarket.getState().bag) === STALLS.length;
    tell(all ? "Something from every stall! That’s the whole market." : `${good.name} is in your bag. “${STALLS[good.stall].thanks}”`);
  };
  const go = (id: string) => {
    setOpen(null);
    engine?.visit(id);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden text-[#fff3d8] [&_button]:pointer-events-auto" style={{ fontFamily: '"Figtree Variable", system-ui, sans-serif' }} role="group" aria-label={`${market.name}, a Christmas market you can walk around`}>
      <AnimatePresence>
        {mode === "arrive" && engine && (
          <motion.header key="title" className="absolute inset-x-6 top-[17%] text-center" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
            <h1 className="text-[clamp(40px,7vw,92px)] leading-none text-[#fff3d8] [text-shadow:0_4px_30px_rgba(8,12,30,0.8)]" style={FANCY}>
              {market.name}
            </h1>
            <p className="mt-3 text-[clamp(15px,1.5vw,20px)] font-medium text-[#ffdf9f] [text-shadow:0_2px_12px_rgba(8,12,30,0.9)]">{market.line}</p>
          </motion.header>
        )}
      </AnimatePresence>

      {/* purse and bag */}
      {engine && mode !== "arrive" && (
        <button className="absolute left-4 top-4 flex h-11 items-center gap-3 rounded-full bg-[#0d1632]/85 pl-3.5 pr-4 text-[15px] font-semibold hover:bg-[#1a2650] focus-visible:outline-2 focus-visible:outline-[#ffdf9f]" onClick={() => setOpen("bag")} aria-label={`Open your bag: ${count} thing${count === 1 ? "" : "s"}. You have ${coins(purse)}.`}>
          <span className="flex items-center gap-1.5 tabular-nums">
            <Coin /> {purse}
          </span>
          <span className="flex items-center gap-1.5 tabular-nums">
            <Icon d="M5 9h14l-1.2 10.5H6.2L5 9ZM8.5 9a3.5 3.5 0 0 1 7 0" /> {count}
          </span>
        </button>
      )}

      {/* the counter */}
      <AnimatePresence mode="wait">
        {shop && (
          <motion.section
            key={product ?? shop.id}
            aria-label={good?.name ?? shop.name}
            className="journal-paper pointer-events-auto absolute inset-x-3 bottom-[88px] max-h-[36dvh] overflow-y-auto rounded-md px-5 pb-4 pt-4 text-[#3b2a1a] shadow-[0_18px_50px_rgba(10,18,44,0.5)] sm:inset-x-auto sm:bottom-auto sm:left-8 sm:top-24 sm:max-h-[calc(100dvh-200px)] sm:w-[340px] sm:px-6 sm:pb-5 sm:pt-5"
            initial={{ opacity: 0, y: 12, rotate: -0.8 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.32 }}
          >
            {good ? (
              <>
                <div role="status">
                  <h2 className="text-[22px] leading-tight text-[#9B1C32] sm:text-2xl" style={FANCY}>
                    {good.name}
                  </h2>
                  <p className="mt-1.5 text-[15px] leading-snug">{good.line}</p>
                  <p className="mt-2.5 flex items-center gap-1.5 text-[15px] font-semibold">
                    <Coin /> {coins(good.price)}
                    {bag[good.id] ? <span className="ml-1 font-normal text-[#3b2a1a]/75">You have {bag[good.id]}</span> : null}
                  </p>
                  {good.price > purse && (
                    <p className="mt-1.5 text-[14px] leading-snug text-[#8c1c2e]">
                      {coins(good.price - purse)} short. Every ride at the fair and every lap of the ice pays {TIP}.
                    </p>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button className="paper-choice is-on disabled:cursor-not-allowed disabled:opacity-45" disabled={good.price > purse} onClick={pay}>
                    Buy for {coins(good.price)}
                  </button>
                  <span className="ml-auto flex">
                    <Step label="The one before" d="M14.5 6 8.5 12l6 6" onClick={() => engine?.leaf(-1)} />
                    <Step label="The next one" d="m9.5 6 6 6-6 6" onClick={() => engine?.leaf(1)} />
                    <Step label="Put it back" d="M7 7l10 10M17 7 7 17" onClick={() => engine?.take(null)} />
                  </span>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-[22px] leading-tight text-[#9B1C32] sm:text-2xl" style={FANCY}>
                  {shop.name}
                </h2>
                <p className="mt-1 text-[14px] text-[#3b2a1a]/80">Pick something up from the counter, or from the list.</p>
                <ul className="mt-2.5 border-t border-[#3b2a1a]/15">
                  {shop.goods.map((g) => (
                    <li key={g.id} className="border-b border-[#3b2a1a]/15">
                      <button className="flex min-h-[38px] w-full items-center justify-between gap-3 py-1 text-left text-[15px] hover:text-[#9B1C32] focus-visible:outline-2 focus-visible:outline-[#9B1C32]" onClick={() => engine?.take(g.id)}>
                        <span>
                          {g.name}
                          {bag[g.id] ? <span className="text-[#3b2a1a]/65"> ({bag[g.id]} in your bag)</span> : null}
                        </span>
                        <span className="flex items-center gap-1 tabular-nums">
                          <Coin /> {g.price}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* somebody speaks; the market moves this along with them */}
      <div ref={bubble} className="absolute left-0 top-0 w-max max-w-[min(270px,calc(100vw-24px))]" role="status">
        {line && (
          <div className="relative rounded-2xl bg-[#fffaf0] px-4 py-2.5 text-[15px] leading-snug text-[#2b2030] shadow-[0_8px_30px_rgba(8,12,30,0.45)]">
            {line.name && <strong className="block text-[13px] text-[#9B1C32]">{line.name}</strong>}
            {line.text}
            <span className="absolute -bottom-1.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 bg-[#fffaf0]" />
          </div>
        )}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.p key={toast.n} role="status" className="absolute left-1/2 top-[72px] z-10 w-max max-w-[calc(100vw-32px)] rounded-2xl bg-[#f3cf85] px-5 py-2.5 text-center text-[15px] font-semibold text-[#3a2410] shadow-[0_10px_30px_rgba(8,12,30,0.4)] sm:top-6 sm:max-w-md" initial={{ opacity: 0, y: -12, x: "-50%" }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {toast.text}
          </motion.p>
        )}
        {hint && !hover && (
          <motion.p key={hint} className={`absolute left-1/2 w-max max-w-[calc(100vw-40px)] rounded-2xl bg-[#101b3a]/80 px-4 py-2 text-center text-sm font-medium text-[#e7eeff] ${touch && mode === "walk" ? "top-20" : "bottom-[152px]"}`} initial={{ opacity: 0, x: "-50%" }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {HINT[hint][touch ? 1 : 0]}
          </motion.p>
        )}
      </AnimatePresence>

      {/* the one thing you can do where you stand */}
      {engine && mode === "walk" && near && (
        <button className={`village-main absolute flex items-center gap-2.5 shadow-[0_8px_30px_rgba(8,12,30,0.5)] ${touch ? "bottom-32 right-5 !h-14 !whitespace-normal !px-5 max-w-[190px] leading-tight" : "bottom-[92px] left-1/2 -translate-x-1/2"}`} onClick={() => engine.use(near)}>
          {doing(near)}
          {!touch && <kbd className="rounded bg-white/20 px-1.5 text-xs">E</kbd>}
        </button>
      )}

      {engine && (
        <nav aria-label="Market controls" className="village-bar village-bar-night absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full p-1.5">
          <Bar label="Back to the living room" icon={<Icon d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5" />} onClick={() => goTo("livingRoom")} />
          <Bar label="Out to the winter village" icon={<Icon d="M12 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM7 20.5h10M12 7l-3 4h1.6L8.5 14h7l-2.1-3H15l-3-4Z" />} onClick={() => useVillage.getState().engine?.whole()} />
          {mode === "arrive" ? (
            <button className="village-main" onClick={() => engine.skip()}>
              Skip
            </button>
          ) : (
            <>
              <button className="village-main" onClick={() => setOpen("places")}>
                Where to go
              </button>
              {(STOP[mode] || skating) && (
                <button className="village-main !bg-[#24407a] hover:!bg-[#2f5296]" onClick={() => engine.leave()}>
                  {STOP[mode] ?? "Take skates off"}
                </button>
              )}
            </>
          )}
        </nav>
      )}

      {/* over everything, the sound and journal buttons too */}
      {createPortal(
        <div style={{ fontFamily: '"Figtree Variable", system-ui, sans-serif' }}>
          <AnimatePresence>
            {open === "bag" && engine && (
              <PaperDialog key="bag" label="Your bag" onClose={() => setOpen(null)} className="pointer-events-auto max-w-xl px-5 pb-6 pt-6 sm:px-7">
                <Heading text="Your bag" onClose={() => setOpen(null)} />
                <p className="flex items-center gap-1.5 text-left text-[15px]">
                  <Coin /> {coins(purse)} left. Something from {stallsVisited(bag)} of {STALLS.length} stalls so far.
                </p>
                {count === 0 ? (
                  <p className="py-10 text-[16px]">Nothing in it yet. Walk up to a stall and pick something from the counter.</p>
                ) : (
                  <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {Object.entries(bag).map(([id, n]) => (
                      <li key={id} className="flex flex-col items-center rounded-lg bg-[#22305a] px-2 pb-2.5 pt-2 text-[14px] leading-tight text-[#fff3d8]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={engine.portrait(id)} alt="" width={112} height={112} className="h-24 w-24 sm:h-28 sm:w-28" />
                        <span className="mt-1 text-center font-semibold">{GOODS.get(id)?.name}</span>
                        {n > 1 && <span className="text-[#ffdf9f]">{n} of them</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </PaperDialog>
            )}
            {open === "places" && (
              <PaperDialog key="places" label="Where to go" onClose={() => setOpen(null)} className="pointer-events-auto max-w-lg px-5 pb-6 pt-6 sm:px-7">
                <Heading text="Where to go" onClose={() => setOpen(null)} />
                <div className="grid gap-x-7 gap-y-4 text-left sm:grid-cols-2">
                  <Places title="The market" list={STALLS.map((s, i) => ({ id: `stall-${i}`, name: s.name }))} go={go} />
                  <Places title="The fairground" list={FAIR.filter((f) => f.id !== "rental")} go={go} />
                </div>
              </PaperDialog>
            )}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </div>
  );
}

const Coin = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
    <circle cx="10" cy="10" r="9" fill="#e3a83c" />
    <circle cx="10" cy="10" r="6.8" fill="#f6cd6f" />
    <path d="m10 5.6 1.3 2.8 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4L10 5.6Z" fill="#b97d1d" />
  </svg>
);

function Step({ label, d, onClick }: { label: string; d: string; onClick: () => void }) {
  return (
    <button className="grid h-11 w-10 place-items-center rounded-full text-[#3b2a1a]/80 hover:text-[#9B1C32] focus-visible:outline-2 focus-visible:outline-[#9B1C32]" aria-label={label} title={label} onClick={onClick}>
      <Icon d={d} />
    </button>
  );
}

function Heading({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-[28px] leading-none text-[#9B1C32]" style={FANCY}>
        {text}
      </h2>
      <button className="-mr-2 grid h-11 w-11 place-items-center rounded-full text-[#3b2a1a]/75 hover:text-[#9B1C32]" aria-label="Close" onClick={onClose}>
        <Icon d="M7 7l10 10M17 7 7 17" />
      </button>
    </div>
  );
}

function Places({ title, list, go }: { title: string; list: { id: string; name: string }[]; go: (id: string) => void }) {
  return (
    <section>
      <h3 className="border-b border-[#3b2a1a]/20 pb-1 text-[15px] font-semibold">{title}</h3>
      <ul>
        {list.map((l) => (
          <li key={l.id}>
            <button className="min-h-[40px] w-full py-1 text-left text-[16px] hover:text-[#9B1C32] focus-visible:outline-2 focus-visible:outline-[#9B1C32]" onClick={() => go(l.id)}>
              {l.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
