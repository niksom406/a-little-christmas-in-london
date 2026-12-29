"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { christmasConfig, type GiftConfig } from "@/config/christmas-config";
import { stockingDone, useExperience, type Stocking, type TreatKind } from "@/store/experience-store";
import { useGiftReveal } from "@/features/gifts/Gift";
import { SPILL, useStockings } from "@/features/stockings/stocking-store";
import { COLORS } from "@/features/stockings/StockingPanel";
import { audio } from "@/lib/audio";
import { GIFTS, widthAt } from "./room-view";
import type { TreeScene } from "./three/tree3d";

/**
 * Everything you can touch in the filmed living room, drawn over the picture in WalkRoom.tsx.
 * All positions are fractions of the 16:9 frame (x across, y down), measured on room.webp.
 */
export const SPOTS = {
  tree: { x: 0.584, y: 0.42 },
  gifts: { x: 0.715, y: 0.625 },
  stockings: { x: 0.862, y: 0.3 },
  fire: { x: 0.885, y: 0.79 },
  globe: { x: 0.541, y: 0.795 },
  london: { x: 0.405, y: 0.795 },
  market: { x: 0.385, y: 0.4 },
};

const pct = (v: number) => `${v * 100}%`;

/** A glowing label pinned to something in the picture. */
export function Label({ at, icon, text, done, onClick }: { at: { x: number; y: number }; icon: string; text: string; done?: boolean; onClick: () => void }) {
  const hintsOn = useExperience((s) => s.hintsOn);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => audio.play("pop", 0.3)}
      className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
      style={{ left: pct(at.x), top: pct(at.y), scale: "var(--inv, 1)" }}
      aria-label={text}
    >
      <span className="xmas-ring absolute left-1/2 top-1/2 h-[6vw] w-[6vw] -translate-x-1/2 -translate-y-1/2 rounded-full" />
      <span
        className={`xmas-label relative flex items-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-[#F4D9A0]/90 bg-[#1a100a]/70 px-4 py-2 font-serif text-[clamp(14px,1.2vw,18px)] text-[#FFF4DC] backdrop-blur-sm transition group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-[#F4D9A0] ${
          hintsOn ? "" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
        }`}
      >
        <span aria-hidden="true">{icon}</span> {text} {done && <span className="text-[#E8BD75]">✓</span>}
      </span>
    </button>
  );
}

/* ───────────── presents: 3D, on the floor by the tree (three/tree3d.ts); these are their buttons ───────────── */

export function Presents({ scene }: { scene: RefObject<TreeScene | null> }) {
  const { openedGifts, completed, complete } = useExperience();
  // every ordinary present opened → "presents" complete
  useEffect(() => {
    if (christmasConfig.gifts.every((g) => openedGifts.includes(g.id)) && !completed.includes("presents")) {
      complete("presents");
      audio.play("bell");
      useExperience.getState().setPrompt("Every present is open! 🎁");
    }
  }, [openedGifts, completed, complete]);
  // back row first so the front row is on top
  return christmasConfig.gifts.slice(0, GIFTS.length).map((g, i) => <Present key={g.id} gift={g} spot={GIFTS[i]} scene={scene} />);
}

let opening = false; // one present at a time

function Present({ gift, spot, scene }: { gift: GiftConfig; spot: (typeof GIFTS)[number]; scene: RefObject<TreeScene | null> }) {
  const { openedGifts, openGift, setPrompt } = useExperience();
  const show = useGiftReveal((s) => s.show);
  const isOpen = openedGifts.includes(gift.id);
  const timers = useRef<number[]>([]);
  useEffect(
    () => () => {
      timers.current.forEach(window.clearTimeout);
      opening = false;
    },
    []
  );
  const at = (s: number, f: () => void) => timers.current.push(window.setTimeout(f, s * 1000));

  const click = () => {
    setPrompt(null);
    if (isOpen) return show(gift); // read it again
    if (opening) return;
    opening = true;
    scene.current?.playGift(gift.id, "open");
    audio.play("swish");
    at(0.35, () => audio.play("ribbon"));
    at(0.7, () => {
      audio.play("pop");
      audio.play("whoosh", 0.7);
    });
    at(0.85, () => audio.play("sparkle"));
    at(1.6, () => {
      openGift(gift.id);
      show(gift);
      opening = false;
    });
  };

  return (
    <button
      onClick={click}
      onMouseEnter={() => setPrompt(isOpen ? `Read "${gift.title}" again` : gift.type === "village" ? gift.title : "Open this present")}
      onMouseLeave={() => setPrompt(null)}
      className="absolute -translate-x-1/2 -translate-y-full rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D9A0]"
      style={{ left: pct(spot.x), top: pct(spot.y + 0.022), width: pct(widthAt(spot.w * 1.25, spot.y)), height: pct(widthAt(spot.w * 1.2, spot.y) * (16 / 9)) }}
      aria-label={isOpen ? `${gift.title} (opened)` : gift.type === "village" ? `Open the present: ${gift.title}` : `Open the ${gift.id} present`}
    >
      {/* its tag, so nobody walks past the way to the village */}
      {gift.type === "village" && (
        <span aria-hidden="true" className="xmas-label absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#F4D9A0]/80 bg-[#1a100a]/75 px-3 py-1 font-serif text-[clamp(12px,1vw,15px)] text-[#FFF4DC]">
          To the Winter Village ❄
        </span>
      )}
    </button>
  );
}

/* ───────────── the snow globe on the table: the way into the winter village ───────────── */

/** Where each flake sits in the glass, as angle, distance from the middle and pace. */
const FLAKES = Array.from({ length: 22 }, (_, i) => ({ turn: i * 137.5, out: 14 + ((i * 29) % 30), pace: 2.6 + (i % 5) * 0.7 }));

export function SnowGlobe({ onEnter, calm }: { onEnter: () => void; calm: boolean }) {
  const setPrompt = useExperience((s) => s.setPrompt);
  const [near, setNear] = useState(false);
  const on = (v: boolean) => {
    setNear(v);
    setPrompt(v ? "Step inside the snow globe" : null);
  };
  return (
    <button
      onClick={onEnter}
      onMouseEnter={() => on(true)}
      onMouseLeave={() => on(false)}
      onFocus={() => setNear(true)}
      onBlur={() => setNear(false)}
      aria-label="Step inside the snow globe, to the winter village"
      className="absolute aspect-square w-[6%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D9A0]"
      style={{ left: "54.1%", top: "66.4%" }}
    >
      <span className={`absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,226,160,0.42),transparent_68%)] transition-opacity duration-500 ${near ? "opacity-100" : "opacity-40"}`} />
      {!calm &&
        FLAKES.map((f, i) => (
          <span key={i} className="globe-flake absolute inset-0" style={{ rotate: `${f.turn}deg`, animationDuration: `${near ? f.pace : f.pace * 4}s` }}>
            <span className="absolute left-1/2 aspect-square w-[2.6%] rounded-full bg-white/90" style={{ top: `${f.out}%` }} />
          </span>
        ))}
    </button>
  );
}

/* ───────────── stockings on the mantel ───────────── */

/** The iron hooks under the mantel shelf: where a loop sits in each, and how wide a stocking looks there. */
const HOOKS = [
  { x: 0.8098, y: 0.4185, w: 0.042 },
  { x: 0.8431, y: 0.4134, w: 0.0435 },
  { x: 0.8821, y: 0.4085, w: 0.045 },
  { x: 0.9202, y: 0.403, w: 0.0465 },
];
/** Where the loop is in the stocking's picture (490 x 700). */
const LOOP = { x: 0.386, y: 0.028 };
const TREAT_ICON: Record<TreatKind, string> = { candy: "🍬", orange: "🍊", bear: "🧸", present: "🎁" };

export function Stockings({ onFocus }: { onFocus: () => void }) {
  const { stockings, completed, complete, setStocking, setPrompt } = useExperience();
  const { editing, roar } = useStockings();
  const allDone = HOOKS.every((_, i) => stockingDone(stockings[i]));
  useEffect(() => {
    if (!allDone || editing !== null || completed.includes("stockings")) return;
    complete("stockings");
    roar();
    audio.duck(3);
    audio.play("flare");
    const rings = [250, 950, 1650].map((ms) => window.setTimeout(() => audio.play("bell"), ms));
    setPrompt("Every stocking is full. The fire is roaring!");
    return () => rings.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- completing must not cancel its own bells
  }, [allDone, editing]);

  return HOOKS.map((_, hook) => {
    const s = stockings[hook];
    const click = () => {
      onFocus();
      setPrompt(null);
      const st = useStockings.getState();
      if (!s) {
        const c = christmasConfig.stockings[hook];
        setStocking(hook, { name: c?.name ?? "", color: c?.color ?? "#A92332", pattern: "plain", treats: [] });
        audio.play("swish");
        st.edit(hook);
      } else if (stockingDone(s) && st.editing === null) st.shake(hook, s.treats.length);
      else st.edit(hook);
    };
    return <Sock key={hook} hook={hook} stocking={s} onClick={click} />;
  });
}

function Sock({ hook, stocking, onClick }: { hook: number; stocking?: Stocking; onClick: () => void }) {
  const setPrompt = useExperience((s) => s.setPrompt);
  const shakeAt = useStockings((s) => s.shakeAt[hook]);
  const [spill, setSpill] = useState(false);
  useEffect(() => {
    if (!shakeAt) return;
    setSpill(true);
    const t = window.setTimeout(() => setSpill(false), SPILL.back * 1000);
    return () => window.clearTimeout(t);
  }, [shakeAt]);
  const done = stockingDone(stocking);
  const { x, y, w } = HOOKS[hook];
  const tall = w * (700 / 490) * (16 / 9);
  const color = Math.max(0, COLORS.indexOf(stocking?.color ?? ""));
  return (
    <>
      <button
        onClick={onClick}
        onMouseEnter={() => setPrompt(!stocking ? "Hang a stocking here" : done ? `Give ${stocking.name.trim()}’s stocking a shake` : "Finish this stocking")}
        onMouseLeave={() => setPrompt(null)}
        className="group absolute focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D9A0]"
        style={stocking ? { left: pct(x - LOOP.x * w), top: pct(y - LOOP.y * tall), width: pct(w), height: pct(tall) } : { left: pct(x - 0.014), top: pct(y - 0.05), width: "2.8%", height: "8%" }}
        aria-label={!stocking ? `Hang stocking ${hook + 1}` : done ? `Shake ${stocking.name}’s stocking` : `Finish stocking ${hook + 1}`}
      >
        {stocking ? (
          <motion.div
            key={shakeAt ?? 0}
            className="h-full w-full"
            style={{ transformOrigin: `${LOOP.x * 100}% ${LOOP.y * 100}%` }}
            animate={shakeAt ? { rotate: [0, 14, -12, 9, -6, 3, 0] } : { rotate: 0 }}
            transition={{ duration: 0.9 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- baked by films/ornaments; its shadow falls on the stone */}
            <img src={`/ornaments/stocking-${color}-${stocking.pattern}.webp`} alt="" draggable={false} className="h-full w-full" style={{ filter: "brightness(0.86) drop-shadow(-0.25vw 0.3vw 0.22vw rgba(35,12,0,0.7))" }} />
            <svg viewBox="0 0 490 700" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <text x="186" y="126" textAnchor="middle" fontSize={Math.min(74, 440 / Math.max(3, stocking.name.length))} fontFamily="Cormorant Garamond, serif" fontWeight="700" fontStyle="italic" fill={color === 5 ? "#8c1a28" : COLORS[color]}>
                {stocking.name}
              </text>
            </svg>
          </motion.div>
        ) : (
          <span className="xmas-breathe absolute left-1/2 top-[66%] flex h-[1.5vw] min-h-5 w-[1.5vw] min-w-5 -translate-x-1/2 items-center justify-center rounded-full border border-[#F4D9A0] bg-[#1a100a]/70 text-[max(12px,0.9vw)] leading-none text-[#F4D9A0] group-hover:bg-[#1a100a]">+</span>
        )}
      </button>
      <AnimatePresence>
        {spill &&
          stocking?.treats.map((k, i) => (
            <motion.span
              key={`${shakeAt}-${i}`}
              className="pointer-events-none absolute -translate-x-1/2 text-[1.6vw]"
              style={{ left: pct(x + 0.01 + (i - stocking.treats.length / 2) * 0.012), top: pct(y + 0.08) }}
              initial={{ y: 0, opacity: 0, rotate: 0 }}
              animate={{ y: ["0%", "-60%", "900%"], opacity: [0, 1, 1], rotate: [0, -20, (i % 2 ? 1 : -1) * 160] }}
              exit={{ opacity: 0, transition: { duration: 0.4 } }}
              transition={{ delay: SPILL.first + i * SPILL.gap, duration: SPILL.flight, times: [0, 0.25, 1], ease: "easeIn" }}
              aria-hidden="true"
            >
              {TREAT_ICON[k]}
            </motion.span>
          ))}
      </AnimatePresence>
    </>
  );
}

/* ───────────── the fire ───────────── */

/** The fire opening in the frame. */
export const FIRE = { x: 0.82, y: 0.48, w: 0.127, h: 0.27 };

/** Stoke the fire: it flares, sparks fly, and it settles a little brighter each time (three levels). */
export function Fire({ stokeRef }: { stokeRef: React.RefObject<(() => void) | null> }) {
  const roarAt = useStockings((s) => s.roarAt);
  const [level, setLevel] = useState(0);
  const [kick, setKick] = useState(0);
  const roaring = roarAt > 0 && performance.now() / 1000 - roarAt < 9;
  stokeRef.current = () => {
    const next = level >= 3 ? 1 : level + 1;
    setLevel(next);
    setKick((k) => k + 1);
    audio.play("crackle");
    if (next > 1) audio.play("flare", 0.6);
    useExperience.getState().setPrompt(next === 3 ? "A roaring fire!" : next === 2 ? "The fire grows warmer…" : "A gentle, cosy glow");
  };
  const box = { left: pct(FIRE.x), top: pct(FIRE.y), width: pct(FIRE.w), height: pct(FIRE.h) };
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {/* the steady glow on the room, brighter per level */}
      <div
        className="absolute rounded-full mix-blend-screen transition-opacity duration-1000"
        style={{
          left: pct(FIRE.x - 0.12),
          top: pct(FIRE.y - 0.12),
          width: pct(FIRE.w + 0.24),
          height: pct(FIRE.h + 0.3),
          opacity: roaring ? 0.9 : level * 0.2,
          background: "radial-gradient(ellipse at 55% 65%, rgba(255,150,60,0.55), rgba(255,110,40,0) 65%)",
        }}
      />
      {/* the flare: a flash that ducks then leaps */}
      <motion.div
        key={kick}
        className="absolute mix-blend-screen"
        style={{ ...box, background: "radial-gradient(ellipse at 60% 80%, rgba(255,220,140,0.95), rgba(255,140,50,0.4) 45%, rgba(255,100,30,0) 75%)" }}
        initial={{ opacity: 0, scaleY: 0.8 }}
        animate={kick ? { opacity: [0, 0.2, 1, 0], scaleY: [0.8, 0.7, 1.25, 1] } : { opacity: 0 }}
        transition={{ duration: 1.6, times: [0, 0.15, 0.35, 1] }}
      />
      {kick > 0 && <Embers key={`embers-${kick}`} n={12 + level * 8} />}
      {roaring && <Embers key={`roar-${roarAt}`} n={40} />}
    </div>
  );
}

function Embers({ n }: { n: number }) {
  const sparks = useRef(Array.from({ length: n }, () => ({ x: 0.84 + Math.random() * 0.1, d: 0.15 + Math.random() * 0.25, w: (Math.random() - 0.5) * 0.04, t: 1 + Math.random() * 1.4, delay: Math.random() * 0.5 }))).current;
  return sparks.map((s, i) => (
    <motion.span
      key={i}
      className="absolute h-[3px] w-[3px] rounded-full bg-[#FFC56E] shadow-[0_0_6px_2px_rgba(255,140,50,0.9)]"
      style={{ left: pct(s.x), top: pct(0.7) }}
      initial={{ y: 0, x: 0, opacity: 0 }}
      animate={{ y: `-${s.d * 1000}%`, x: `${s.w * 1000}%`, opacity: [0, 1, 0] }}
      transition={{ delay: s.delay, duration: s.t, ease: "easeOut" }}
    />
  ));
}
