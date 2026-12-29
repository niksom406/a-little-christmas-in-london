"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { audio } from "@/lib/audio";
import { transitionTo } from "@/components/TransitionManager";
import type { SceneId } from "@/store/experience-store";
import { useLondon } from "@/store/london-store";
import { detectQuality, prefersReducedMotion } from "@/lib/device";
import { useExperience } from "@/store/experience-store";
import { useGiftReveal } from "@/features/gifts/Gift";
import { useStockings } from "@/features/stockings/stocking-store";
import { Alive } from "./Alive";
import { Candles } from "./Candles";
import { Fire, FIRE, SnowGlobe, Label, Presents, SPOTS, Stockings } from "./FilmRoom";
import { LiveTree } from "./LiveTree";
import type { TreeScene } from "./three/tree3d";

/**
 * The living room: one very sharp picture (films/room.mjs) that never moves by itself. Tree and presents are 3D, drawn with
 * the picture's own camera; everything else is pinned to it. Walking closer moves the whole thing at once, so nothing
 * can slide or shake against anything else.
 */
type Place = "hub" | "window" | "fire" | "tree" | "globe";
type View = { x: number; y: number; k: number };
const VIEWS: Record<Place, View> = {
  hub: { x: 0.5, y: 0.5, k: 1.07 },
  window: { x: 0.385, y: 0.37, k: 1.75 },
  fire: { x: 0.85, y: 0.55, k: 1.6 },
  tree: { x: 0.584, y: 0.42, k: 1.45 },
  globe: { x: 0.541, y: 0.664, k: 7 }, // right up to the glass, and through it
};
const NAMES = { window: "Window", tree: "Tree", fire: "Fireplace" };
const SECONDS = 1.5;

/** How far the picture is shifted so (x, y) sits in the middle, never showing past its edges. */
const shift = (at: number, k: number) => Math.min(0, Math.max(1 - k, 0.5 - at * k));
/** Which part of the frame narrow screens should face, per place. */
const face = (p: Place) => (p === "hub" ? 0.58 : VIEWS[p].x * VIEWS[p].k + shift(VIEWS[p].x, VIEWS[p].k));

export const roomPicture = () => (detectQuality() === "high" ? "/scenes/room.webp" : "/scenes/room_small.webp");

export function WalkRoom({ from, look, onLook, onTree }: { from: Place; look: number; onLook: (f: number) => void; onTree: () => void }) {
  const done = useExperience((s) => s.completed);
  const setPrompt = useExperience((s) => s.setPrompt);
  const beenToLondon = useLondon((s) => s.lit.length > 0) || done.includes("lightUpLondon");
  const [place, setPlace] = useState<Place | null>(from === "tree" ? null : from); // null while walking
  const calm = useState(prefersReducedMotion)[0];
  const src = useState(roomPicture)[0];
  const world = useRef<HTMLDivElement>(null);
  const scene = useRef<TreeScene | null>(null);
  const stoke = useRef<(() => void) | null>(null);
  const drag = useRef<{ x: number; y: number; look: number; moved: boolean } | null>(null);
  const w = useRef({ place: (from === "tree" ? null : from) as Place | null, to: (from === "tree" ? "hub" : from) as Place, start: VIEWS[from], t: from === "tree" ? 0 : 1 });
  const eye = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const cb = useRef({ onTree, onLook });
  useEffect(() => void (cb.current = { onTree, onLook }));

  const viewNow = (): View => {
    const { start: a, to, t } = w.current;
    const b = VIEWS[to];
    const e = t * t * t * (t * (6 * t - 15) + 10); // sets off and arrives gently
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, k: a.k * Math.pow(b.k / a.k, e) };
  };
  const walkTo = (to: Place) => {
    const s = w.current;
    if (s.to === to && s.t < 1) return;
    if (s.place === to) return;
    w.current = { place: null, to, start: viewNow(), t: 0 };
    audio.play("swish", 0.4);
    setPlace(null);
    setPrompt(null);
    cb.current.onLook(face(to));
  };
  // into the snow globe: the flakes whirl, the room falls away, and the golden veil closes just as we reach the glass
  const enterGlobe = (to: SceneId = "winterVillage") => {
    if (w.current.place === null || useExperience.getState().transitioning) return;
    audio.play("sparkle");
    audio.play("whoosh", 0.7);
    useExperience.getState().complete("snowGlobe");
    if (!calm) walkTo("globe");
    window.setTimeout(() => transitionTo(to), calm ? 0 : 600);
  };
  // out through the window, to the square down the road
  const visitMarket = () => {
    if (w.current.place === null || useExperience.getState().transitioning) return;
    audio.play("whoosh", 0.7);
    if (!calm) walkTo("window");
    window.setTimeout(() => transitionTo("christmasMarket"), calm || w.current.place === "window" ? 0 : 500);
  };
  const forward = () => {
    if (w.current.place === "hub") walkTo(eye.current.tx < -0.3 ? "window" : eye.current.tx > 0.4 ? "fire" : "tree");
  };
  const back = () => walkTo("hub");
  const act = useRef({ forward, back });
  useEffect(() => void (act.current = { forward, back }));

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = w.current;
      const el = world.current;
      if (s.t < 1) {
        s.t = calm ? 1 : Math.min(1, s.t + dt / SECONDS);
        if (s.t === 1) {
          s.place = s.to;
          if (s.to === "tree") cb.current.onTree();
          else if (s.to !== "globe") setPlace(s.to);
          useExperience.getState().setPrompt(null); // "Walk to the fire" is old news once there
        }
      }
      const e = eye.current;
      if (!calm) {
        const k = 1 - Math.exp(-dt * 4);
        e.x += (e.tx - e.x) * k;
        e.y += (e.ty - e.y) * k;
      }
      if (el) {
        const v = viewNow();
        const lean = 0.034 / v.k;
        const x = shift(v.x + e.x * lean, v.k);
        const y = shift(v.y + e.y * lean, v.k);
        const to = `translate(${(x * 100).toFixed(3)}%, ${(y * 100).toFixed(3)}%) scale(${v.k.toFixed(4)})`;
        if (el.style.transform !== to) el.style.transform = to;
        el.style.setProperty("--inv", (1 / v.k).toFixed(3));
        // only while walking: a layer kept for later is drawn once at its first size and turns soft when enlarged
        el.style.willChange = s.t < 1 ? "transform" : "auto";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [calm]);

  // keyboard: up / W walks where you are looking, down / S steps back, left and right turn the head
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input, textarea, [role=dialog], [role=radiogroup]") || useGiftReveal.getState().open || useStockings.getState().editing !== null) return;
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") act.current.forward();
      else if (k === "arrowdown" || k === "s") act.current.back();
      else if (k === "arrowleft" || k === "a") eye.current.tx = Math.max(-1, eye.current.tx - 0.5);
      else if (k === "arrowright" || k === "d") eye.current.tx = Math.min(1, eye.current.tx + 0.5);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const atFire = place === "fire";
  const fire = () => (w.current.place === "fire" ? stoke.current?.() : walkTo("fire"));
  return (
    <div
      className="absolute inset-0 touch-none"
      onWheel={(e) => {
        if (Math.abs(e.deltaY) < 6) return;
        if (e.deltaY > 0) forward();
        else back();
      }}
      onPointerDown={(e) => (drag.current = { x: e.clientX, y: e.clientY, look, moved: false })}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") {
          eye.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
          eye.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
        }
        const d = drag.current;
        if (!d || e.buttons === 0) return;
        const dx = e.clientX - d.x;
        if (Math.hypot(dx, e.clientY - d.y) > 8) d.moved = true;
        if (!d.moved || e.pointerType === "mouse") return;
        const wide = Math.max(window.innerWidth, (window.innerHeight * 16) / 9);
        onLook(Math.min(1, Math.max(0, d.look - (dx * 1.4) / wide)));
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        // a swipe up walks on, a swipe down steps back
        if (d && e.pointerType !== "mouse" && Math.abs(e.clientY - d.y) > 70 && Math.abs(e.clientY - d.y) > Math.abs(e.clientX - d.x) * 1.4) {
          if (e.clientY > d.y) back();
          else if (w.current.place === "hub") walkTo(look < 0.42 ? "window" : look > 0.72 ? "fire" : "tree");
        }
        window.setTimeout(() => (drag.current = null));
      }}
      onClickCapture={(e) => drag.current?.moved && e.stopPropagation()}
    >
      <div ref={world} className="absolute inset-0 origin-top-left" style={{ transform: "scale(1.07)" }}>
        <div
          className="absolute inset-0"
          onClick={(e) => {
            if (w.current.place !== "hub") return;
            const r = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width;
            walkTo(x < 0.44 ? "window" : x < 0.73 ? "tree" : "fire");
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- the room itself */}
          <img src={src} alt="A warm living room at Christmas: a tree by a snowy window, and a stone fireplace" draggable={false} className="absolute inset-0 h-full w-full" />
          <Alive calm={calm} />
        </div>
        <LiveTree view="room" scene={scene} />
        {/* the table with its candle and snow globe again, in front of the tree */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full" style={{ clipPath: TABLE }} />

        <Fire stokeRef={stoke} />
        <button
          className="absolute focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D9A0]"
          style={{ left: `${FIRE.x * 100}%`, top: `${(FIRE.y + 0.06) * 100}%`, width: `${FIRE.w * 100}%`, height: `${(FIRE.h - 0.06) * 100}%` }}
          onClick={fire}
          onMouseEnter={() => setPrompt(w.current.place === "fire" ? "Click to stoke the fire" : "Walk to the fire")}
          onMouseLeave={() => setPrompt(null)}
          aria-label={atFire ? "Stoke the fire" : "Walk to the fire"}
        />
        <Presents scene={scene} />
        <Stockings onFocus={() => walkTo("fire")} />
        <Candles />
        <SnowGlobe onEnter={() => enterGlobe()} calm={calm} />
        <div className={`transition-opacity duration-300 ${place === null ? "pointer-events-none opacity-0" : ""}`}>
          <Label at={SPOTS.tree} icon="🎄" text="Decorate Tree" done={done.includes("tree")} onClick={() => walkTo("tree")} />
          {(place === "hub" || place === "window") && <Label at={SPOTS.market} icon="🎪" text="Christmas Market" done={done.includes("market")} onClick={visitMarket} />}
          {place === "hub" && (
            <>
              <Label at={SPOTS.globe} icon="❄" text="Enter the Snow Globe" done={done.includes("snowGlobe")} onClick={() => enterGlobe()} />
              {/* the globe remembers the way once a light has been lit in the city deeper inside it */}
              {beenToLondon && <Label at={SPOTS.london} icon="🎡" text="On to Little London" done={done.includes("lightUpLondon")} onClick={() => enterGlobe("london")} />}
              <Label at={SPOTS.gifts} icon="🎁" text="Open Gifts" done={done.includes("presents")} onClick={() => walkTo("fire")} />
              <Label at={SPOTS.stockings} icon="🧦" text="Hang Stockings" done={done.includes("stockings")} onClick={() => walkTo("fire")} />
            </>
          )}
          <Label at={SPOTS.fire} icon="🔥" text="Stoke Fire" onClick={fire} />
        </div>
      </div>
      {createPortal(<Steps place={place} onWalk={walkTo} />, document.body)}
    </div>
  );
}

/** Outline of the table, its candle and the snow globe, traced on the picture at 1280 x 720. */
const TABLE = (() => {
  const globe = Array.from({ length: 21 }, (_, i) => ((130 + i * 14) * Math.PI) / 180).map((a) => [692.7 + Math.cos(a) * 38, 479.3 + Math.sin(a) * 38]);
  const candle = [[537, 720], [537, 512], [590, 508], [610.4, 504], [610.4, 484.6], [624.6, 484.6], [624.6, 480], [626.4, 480], [626.4, 484.6], [640.2, 484.6], [640.2, 502], [662, 512]];
  const top = [[728, 519], [768, 521.5], [800, 526.5], [827, 533], [844, 539], [852, 546], [854, 550], [851.5, 557], [844, 563.5], [843, 591], [837, 596], [839, 619], [833, 649], [838, 680], [828, 698], [826, 720]];
  return `polygon(${[...candle, ...globe, ...top].map(([x, y]) => `${(x / 12.8).toFixed(2)}% ${(y / 7.2).toFixed(2)}%`).join(",")})`;
})();

/** Where you can go from here. */
function Steps({ place, onWalk }: { place: Place | null; onWalk: (p: Place) => void }) {
  const editing = useStockings((s) => s.editing !== null);
  const reading = useGiftReveal((s) => !!s.open);
  if (place === null || place === "tree" || editing || reading) return null;
  const b = "xmas-chip-sm !px-4 !py-2 font-serif text-[15px] whitespace-nowrap";
  return (
    <nav className="fixed inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] z-20 flex flex-col items-center gap-2" aria-label="Walk around the room">
      <div className="flex gap-2 rounded-full bg-[#0e1529]/70 p-1.5 backdrop-blur-sm">
        {place === "hub" ? (
          (["window", "tree", "fire"] as const).map((p) => (
            <button key={p} className={b} onClick={() => onWalk(p)}>
              {p === "window" ? "← " : p === "tree" ? "↑ " : ""}
              {NAMES[p]}
              {p === "fire" ? " →" : ""}
            </button>
          ))
        ) : (
          <button className={b} onClick={() => onWalk("hub")}>
            ↓ Step back
          </button>
        )}
      </div>
      <p className="hidden text-[11px] tracking-wide text-[#F0E6D4]/80 drop-shadow-[0_1px_4px_#000] md:block">Move the mouse to look around · scroll or use the arrow keys to walk · click the candles</p>
    </nav>
  );
}
