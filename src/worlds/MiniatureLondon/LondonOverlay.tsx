"use client";

import "@fontsource/caprasimo";
import "@fontsource-variable/figtree";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { PaperDialog } from "@/components/PaperDialog";
import { Bar, Icon, ThumbStick, goTo } from "@/components/WorldControls";
import { christmasConfig } from "@/config/christmas-config";
import { useExperience } from "@/store/experience-store";
import { useLondon, type LondonMode } from "@/store/london-store";
import { Welcome } from "./Welcome";
import { AvatarChooser } from "./avatar/AvatarChooser";
import { useAvatar } from "@/features/avatar/avatar-store";
import { finished, isDistrict } from "./lighting";
import { DISTRICTS, type DistrictId } from "./plan";

const { london, intro } = christmasConfig;
const FANCY = { fontFamily: "Caprasimo, Georgia, serif" };
type Place = keyof typeof london.places;
const PLACES = Object.entries(london.places) as [Place, (typeof london.places)[Place]][];
const nameOf = (id: string) => (isDistrict(id) ? london.districts[id].name : london.places[id as Place].name);

const HINT: Partial<Record<LondonMode, [string, string]>> = {
  look: ["Drag to turn the city, scroll to come closer. Follow a gold light down to the street.", "Drag to turn the city, pinch to come closer. Follow a gold light down to the street."],
  walk: ["Arrow keys or WASD to walk, or click where to go. Drag to look around.", "Use the thumb stick, or tap where to go. Drag to look around."],
  bus: ["Once round the whole city. Drag to look about, Esc to get off.", "Once round the whole city. Drag to look about."],
  eye: ["Once round. Drag to look about, Esc to step out.", "Once round. Drag to look about."],
};

/** Everything drawn over miniature London. The city itself is LondonScene. */
export function LondonOverlay() {
  const { engine, mode, show, near, hover, lit, led, choosing, forget } = useLondon();
  const who = useAvatar((s) => s.who);
  const setPrompt = useExperience((s) => s.setPrompt);
  const [open, setOpen] = useState(false);
  const [card, setCard] = useState<{ name: string; text: string } | null>(null);
  const [hint, setHint] = useState<LondonMode | null>(null);
  const touch = useState(() => window.matchMedia("(pointer: coarse)").matches)[0];
  const all = finished(lit);

  const told = useRef(new Set<LondonMode>());
  useEffect(() => {
    setHint(null);
    if (!HINT[mode] || told.current.has(mode)) return;
    told.current.add(mode);
    setHint(mode);
    const t = window.setTimeout(() => setHint(null), 8000);
    return () => clearTimeout(t);
  }, [mode]);

  useEffect(() => {
    setPrompt(!hover ? null : isDistrict(hover) ? (lit.includes(hover) ? nameOf(hover) : mode === "look" ? `Go to the lever for ${nameOf(hover)}` : `The lever for ${nameOf(hover)}`) : mode === "look" ? `Go to ${nameOf(hover)}` : london.places[hover as Place].do);
    return () => setPrompt(null);
  }, [hover, mode, lit, setPrompt]);

  // a card belongs to where you stand
  useEffect(() => {
    if (mode !== "walk" || (near !== "ben" && near !== "phone")) setCard(null);
  }, [mode, near]);

  // however it was asked for (button, key, or a click on the thing itself), the card follows what the engine does
  useEffect(() => {
    if (!engine) return;
    engine.onUse = (id) => (id === "ben" || id === "phone") && setCard({ name: nameOf(id), text: id === "phone" && finished(useLondon.getState().lit) ? london.phoneAfter : london.places[id].line });
    return () => void (engine.onUse = null);
  }, [engine]);
  const go = (id: string) => {
    setOpen(false);
    engine?.visit(id);
  };
  const doing = near && (isDistrict(near) ? (lit.includes(near) ? null : `Light up ${nameOf(near)}`) : london.places[near as Place].do);
  const district = show && show !== "all" ? london.districts[show] : null;
  // somebody has to walk; only from above, or with somebody chosen before, can they close it
  if (choosing) return engine && <AvatarChooser engine={engine} onClose={who || mode !== "walk" ? () => engine.cancel() : undefined} />;
  if (mode === "welcome") return engine && <Welcome onWalk={() => engine.walkHome()} onSkip={() => engine.visit("home")} />;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden text-[#fff3d8] [&_button]:pointer-events-auto" style={{ fontFamily: '"Figtree Variable", system-ui, sans-serif' }} role="group" aria-label={`${london.name}, a city in a snow globe you can walk around`}>
      <AnimatePresence>
        {engine && (mode === "arrive" || show === "all") && (
          <motion.header key={show ?? "title"} role="status" className="absolute inset-x-6 top-[13%] text-center" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, delay: show ? 1.6 : 0.3 }}>
            <h1 className="text-[clamp(38px,7vw,92px)] leading-none [text-shadow:0_4px_30px_rgba(8,12,30,0.85)]" style={FANCY}>
              {show ? london.finale : london.name}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-[clamp(15px,1.5vw,20px)] font-medium text-[#ffdf9f] [text-shadow:0_2px_12px_rgba(8,12,30,0.95)]">{show ? london.finaleLine : all ? london.finaleLine : london.line}</p>
          </motion.header>
        )}
        {district && (
          <motion.div key={show} role="status" className="absolute inset-x-6 bottom-[104px] text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: 1.5 }}>
            <h2 className="text-[clamp(30px,4.6vw,58px)] leading-none [text-shadow:0_3px_24px_rgba(8,12,30,0.9)]" style={FANCY}>
              {district.name}
            </h2>
            <p className="mt-2 text-[clamp(15px,1.3vw,18px)] font-medium text-[#ffdf9f] [text-shadow:0_2px_12px_rgba(8,12,30,0.95)]">{district.lit}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* five lamps, one for each district */}
      {engine && mode !== "arrive" && mode !== "home" && (
        <button className="absolute left-4 top-4 flex h-11 items-center gap-2.5 rounded-full bg-[#0d1632]/85 pl-3.5 pr-4 text-[15px] font-semibold hover:bg-[#1a2650] focus-visible:outline-2 focus-visible:outline-[#ffdf9f]" onClick={() => setOpen(true)} aria-label={`${lit.length} of ${DISTRICTS.length} districts are lit. Open the list.`}>
          <span className="flex gap-1 max-[359px]:hidden" aria-hidden="true">
            {DISTRICTS.map((d) => (
              <Lamp key={d.id} on={lit.includes(d.id)} />
            ))}
          </span>
          <span className="tabular-nums">
            {lit.length} of {DISTRICTS.length}
          </span>
        </button>
      )}

      <AnimatePresence>
        {card && (
          <motion.section key={card.name} role="status" className="journal-paper pointer-events-auto absolute inset-x-4 top-[76px] rounded-md px-5 py-4 text-[#3b2a1a] shadow-[0_18px_50px_rgba(10,18,44,0.5)] sm:inset-x-auto sm:left-8 sm:top-24 sm:w-[320px] sm:px-6 sm:py-5" initial={{ opacity: 0, y: 12, rotate: -0.8 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0 }}>
            <h2 className="text-[22px] leading-tight text-[#9B1C32]" style={FANCY}>
              {card.name}
            </h2>
            <p className="mt-1.5 text-[16px] leading-snug">{card.text}</p>
          </motion.section>
        )}
        {hint && !hover && (
          <motion.p key={hint} className={`absolute left-1/2 w-max max-w-[calc(100vw-40px)] rounded-2xl bg-[#101b3a]/80 px-4 py-2 text-center text-sm font-medium text-[#e7eeff] ${touch && mode === "walk" ? "top-20" : "bottom-[152px]"}`} initial={{ opacity: 0, x: "-50%" }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {HINT[hint]![touch ? 1 : 0]}
          </motion.p>
        )}
      </AnimatePresence>

      {engine && led && near !== "home" && (
        <button className={`village-main absolute !bg-[#101b3a]/85 hover:!bg-[#1a2650] ${touch ? "bottom-32 right-5" : "bottom-6 right-6"}`} onClick={() => engine.visit("home")}>
          {intro.skipLabel}
        </button>
      )}
      {/* until the threshold they can still change their mind */}
      {engine && mode === "home" && (
        <button className="village-main absolute bottom-6 left-1/2 -translate-x-1/2 !bg-[#101b3a]/85 hover:!bg-[#1a2650]" onClick={() => engine.leave()}>
          Step back
        </button>
      )}

      {engine && mode === "walk" && near && doing && (!led || near === "home") && (
        <button className={`village-main absolute flex items-center gap-2.5 shadow-[0_8px_30px_rgba(8,12,30,0.5)] ${touch ? "bottom-32 right-5 !h-14 !whitespace-normal !px-5 max-w-[190px] leading-tight" : "bottom-[150px] left-[calc(50%+96px)]"}`} onClick={() => engine.use(near)}>
          {doing}
          {!touch && <kbd className="rounded bg-white/20 px-1.5 text-xs">E</kbd>}
        </button>
      )}

      {engine && mode !== "home" && (
        <nav aria-label="London controls" className="village-bar village-bar-night absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full p-1.5">
          <Bar label="Back to the living room" icon={<Icon d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5" />} onClick={() => goTo("livingRoom")} />
          {mode === "arrive" || mode === "show" ? (
            <button className="village-main" onClick={() => engine.skip()}>
              Skip
            </button>
          ) : (
            <>
              <button className="village-main" onClick={() => setOpen(true)}>
                Where to go
              </button>
              {mode === "look" && (
                <button className="village-main !bg-[#24407a] hover:!bg-[#2f5296]" onClick={() => engine.walk()}>
                  Walk the streets
                </button>
              )}
              {mode === "walk" && (
                <button className="village-main !bg-[#24407a] hover:!bg-[#2f5296]" onClick={() => engine.over()}>
                  See London from above
                </button>
              )}
              {(mode === "bus" || mode === "eye") && (
                <button className="village-main !bg-[#24407a] hover:!bg-[#2f5296]" onClick={() => engine.leave()}>
                  {mode === "bus" ? "Get off here" : "Step out"}
                </button>
              )}
            </>
          )}
        </nav>
      )}

      {engine && touch && mode === "walk" && <ThumbStick onMove={(x, y) => engine.steer(x, y)} dark />}

      {createPortal(
        <div style={{ fontFamily: '"Figtree Variable", system-ui, sans-serif' }}>
          <AnimatePresence>
            {open && engine && (
              <PaperDialog key="places" label="Where to go" onClose={() => setOpen(false)} className="pointer-events-auto max-w-lg px-5 pb-6 pt-6 sm:px-7">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-[28px] leading-none text-[#9B1C32]" style={FANCY}>
                    Where to go
                  </h2>
                  <button className="-mr-2 grid h-11 w-11 place-items-center rounded-full text-[#3b2a1a]/75 hover:text-[#9B1C32]" aria-label="Close" onClick={() => setOpen(false)}>
                    <Icon d="M7 7l10 10M17 7 7 17" />
                  </button>
                </div>
                <div className="grid gap-x-7 gap-y-4 text-left sm:grid-cols-2">
                  <section>
                    <h3 className="border-b border-[#3b2a1a]/20 pb-1 text-[15px] font-semibold">Light up London</h3>
                    <ul>
                      {DISTRICTS.map(({ id }) => (
                        <Row key={id} onClick={() => go(id)} name={london.districts[id as DistrictId].name} note={lit.includes(id) ? "lit" : "dark"} on={lit.includes(id)} />
                      ))}
                    </ul>
                    {lit.length > 0 && (
                      <button
                        className="paper-choice mt-3"
                        onClick={() => {
                          setOpen(false);
                          engine.dim();
                          forget();
                        }}
                      >
                        Put the lights out and start again
                      </button>
                    )}
                  </section>
                  <section>
                    <h3 className="border-b border-[#3b2a1a]/20 pb-1 text-[15px] font-semibold">Places</h3>
                    <ul>
                      {PLACES.map(([id, p]) => (
                        <Row key={id} onClick={() => go(id)} name={p.name} />
                      ))}
                    </ul>
                  </section>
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

const Lamp = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 14 20" width="13" height="19">
    <path d="M3 6h8l-1.4 8H4.4L3 6Z" fill={on ? "#ffcf6a" : "#33406b"} stroke={on ? "#fff0c4" : "#7e8cc0"} strokeWidth="1.1" />
    <path d="M2.4 6 7 1.8 11.6 6M7 14v4.4M4.4 18.4h5.2" fill="none" stroke={on ? "#fff0c4" : "#7e8cc0"} strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

function Row({ name, note, on, onClick }: { name: string; note?: string; on?: boolean; onClick: () => void }) {
  return (
    <li>
      <button className="flex min-h-[40px] w-full items-center justify-between py-1 text-left text-[16px] hover:text-[#9B1C32] focus-visible:outline-2 focus-visible:outline-[#9B1C32]" onClick={onClick}>
        {name}
        {note && <span className={`text-[14px] ${on ? "font-semibold text-[#8a5a10]" : "text-[#3b2a1a]/70"}`}>{note}</span>}
      </button>
    </li>
  );
}
