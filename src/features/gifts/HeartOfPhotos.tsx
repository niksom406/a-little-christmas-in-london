"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useDialog } from "@/components/PaperDialog";
import { christmasConfig } from "@/config/christmas-config";
import { AddPhotos } from "@/features/photos/AddPhotos";
import { usePhotos } from "@/features/photos/photo-store";
import { audio } from "@/lib/audio";
import { prefersReducedMotion } from "@/lib/device";
import { Motes } from "./ChristmasCard";
import { OUTLINE, heartTiles } from "./heart";

const MOST = 36; // photographs in one heart: on a phone each can still be pressed with a thumb
const upright = "(max-aspect-ratio: 1/1)";
const watch = (f: () => void) => {
  const m = window.matchMedia(upright);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};

/**
 * The blue present: the photographs fly out of the box and settle into a heart, with fairy lights round it and snow all over.
 * One that is pressed comes forward. `text`: the line under the heart, and on a second line what is said once a whole heart was looked at.
 */
export function HeartOfPhotos({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const calm = useState(prefersReducedMotion)[0];
  const tall = useSyncExternalStore(watch, () => window.matchMedia(upright).matches) ? 1.3 : 0.92;
  const { photos, notice, load } = usePhotos();
  useEffect(() => void load(), [load]);
  const all = useMemo(() => [...christmasConfig.memories, ...photos.map((p) => ({ src: p.url, small: p.url, caption: p.caption }))], [photos]);
  const [page, setPage] = useState(0);
  const [at, setAt] = useState<number | null>(null); // the photograph in front
  const [seen, setSeen] = useState<string[]>([]);

  const hearts = Math.max(1, Math.ceil(all.length / MOST));
  const start = (p: number) => Math.round((p * all.length) / hearts);
  const here = all.slice(start(page), start(page + 1));
  const tiles = useMemo(() => heartTiles(here.length, tall), [here.length, tall]);
  const full = here.length > 0 && here.every((p) => seen.includes(p.src));
  const [line, whole] = text.split("\n");

  const see = (i: number) => {
    setAt(i);
    setPage(Array.from({ length: hearts }, (_, p) => p).findLast((p) => start(p) <= i) ?? 0);
    setSeen((s) => (s.includes(all[i].src) ? s : [...s, all[i].src]));
  };
  const step = (d: number) => {
    audio.play("rustle", 0.6);
    see((at! + d + all.length) % all.length);
  };
  const turn = (d: number) => {
    audio.play("sparkle", 0.5);
    setPage((page + d + hearts) % hearts);
  };
  const sheet = useDialog(() => (at === null ? onClose() : setAt(null)));

  useEffect(() => audio.play("sparkle", 0.7), []);
  useEffect(() => {
    if (full && at === null) audio.play("bell", 0.7);
  }, [full, at]);
  // back at the heart: the focus returns to the photograph that was in front. The next one either way is fetched ahead.
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (at === null) {
      if (last.current !== null) sheet.current?.querySelector<HTMLElement>(`[data-photo="${last.current}"]`)?.focus();
      return;
    }
    last.current = at;
    for (const d of [1, -1]) new Image().src = all[(at + d + all.length) % all.length].src;
  }, [at, all, sheet]);

  const onKey = (e: React.KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    if (at !== null) step(d);
    else if (hearts > 1) turn(d);
  };

  return (
    <motion.div
      ref={sheet}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onKeyDown={onKey}
      className="card-room fixed inset-0 z-50 overflow-hidden text-[#FFF4DC] outline-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="absolute inset-0 bg-[#070d1f]/35" aria-hidden="true" />
      <Motes n={80} seed={7} />
      <div className="relative flex h-full flex-col items-center justify-center gap-[max(22px,3.4dvh)] pb-[max(12px,env(safe-area-inset-bottom))] pt-[max(26px,4dvh)]" inert={at !== null}>
        {all.length ? (
          <div key={page} className={`heart ${full ? "is-full" : ""}`} style={{ width: `min(86vw, ${tall > 1 ? 50 : 76}dvh)`, aspectRatio: `1 / ${tall}`, marginBottom: "2.5dvh" }} role="group" aria-label={hearts > 1 ? `Heart ${page + 1} of ${hearts}` : undefined}>
            <Lights tall={tall} />
            {here.map((p, i) => {
              const t = tiles[i];
              return (
                <motion.button
                  key={p.src}
                  data-photo={start(page) + i}
                  aria-label={p.caption || `Photograph ${start(page) + i + 1}`}
                  className={`heart-tile ${seen.includes(p.src) ? "is-seen" : ""} ${t.y === 0 ? "has-snow" : ""}`}
                  style={{ left: `${t.x * 100}%`, top: `${t.y * 100}%`, width: `${t.w * 100}%`, height: `${t.h * 100}%` }}
                  // out of the box, at the foot of the tree
                  initial={calm ? false : { opacity: 0, scale: 0.15, x: `${(0.5 - t.x) * 500}%`, y: `${(1.15 - t.y) * 700}%`, rotate: (i % 2 ? 1 : -1) * 50 }}
                  animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }}
                  transition={{ type: "spring", damping: 17, stiffness: 75, delay: 0.25 + i * 0.045 }}
                  onClick={() => {
                    audio.play("swish", 0.6);
                    see(start(page) + i);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local files and blobs */}
                  <img src={p.small ?? p.src} alt="" draggable={false} />
                </motion.button>
              );
            })}
          </div>
        ) : (
          <p className="font-serif text-2xl italic">This heart is waiting for its first picture.</p>
        )}
        <div className={`flex flex-col items-center gap-3 px-4 text-center transition-opacity duration-300 ${at === null ? "" : "opacity-0"}`}>
          <p key={String(full)} role="status" className={`font-serif italic ${full ? "xmas-gold text-[clamp(24px,3vw,34px)]" : "text-[clamp(19px,2vw,24px)]"}`} style={{ animation: "arrive 0.9s ease-out" }}>
            {(full && whole) || line}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hearts > 1 && (
              <>
                <button className={BAR} aria-label="The heart before" onClick={() => turn(-1)}>
                  ←
                </button>
                <span className="min-w-12 font-serif text-[18px] tabular-nums" aria-hidden="true">
                  {page + 1} / {hearts}
                </span>
                <button className={BAR} aria-label="The next heart" onClick={() => turn(1)}>
                  →
                </button>
              </>
            )}
            {christmasConfig.enablePhotoUploads && (
              <AddPhotos className={`${BAR} inline-flex items-center`} onAdded={(a) => a.length && setPage(Math.ceil((all.length + a.length) / MOST) - 1)}>
                Add a photo
              </AddPhotos>
            )}
            <button className={BAR} onClick={onClose}>
              Close
            </button>
          </div>
          {christmasConfig.enablePhotoUploads && <p className="text-xs opacity-60">{notice ?? "Photos you add here stay on this device."}</p>}
        </div>
      </div>
      <Motes n={30} seed={91} />

      <AnimatePresence>
        {at !== null && all[at] && (
          <motion.div key="front" className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[#070d1f]/70 p-4" onClick={() => setAt(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <motion.figure
              key={all[at].src}
              className="polaroid flex max-w-[92vw] touch-pan-y flex-col !pb-3 text-[#3b2a1a]"
              onClick={(e) => e.stopPropagation()}
              initial={calm ? { opacity: 0 } : { opacity: 0, scale: 0.5, rotate: -8 }}
              animate={{ opacity: 1, scale: 1, rotate: at % 2 ? 1.2 : -1.2 }}
              transition={calm ? { duration: 0.2 } : { type: "spring", damping: 18, stiffness: 140 }}
              drag={all.length > 1 ? "x" : false}
              dragSnapToOrigin
              onDragEnd={(_, info) => Math.abs(info.offset.x) > 60 && step(info.offset.x < 0 ? 1 : -1)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local files and blobs */}
              <img src={all[at].src} alt={all[at].caption || `Photograph ${at + 1}`} draggable={false} className="block max-h-[68dvh] min-h-0 max-w-full object-contain" />
              <figcaption className="min-h-6 pt-2 text-center font-serif text-xl italic">{all[at].caption}</figcaption>
            </motion.figure>
            <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
              <button className={BAR} aria-label="Previous photo" onClick={() => step(-1)}>
                ←
              </button>
              <button className={BAR} onClick={() => setAt(null)}>
                Back to the heart
              </button>
              <button className={BAR} aria-label="Next photo" autoFocus onClick={() => step(1)}>
                →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const BAR = "xmas-chip-sm !min-h-11 !border-[#F4D9A0]/60 bg-[#0e1529]/80 !px-5 font-serif !text-[17px] whitespace-nowrap";

/** A string of warm bulbs, evenly spaced round the heart, a little outside it. */
function Lights({ tall }: { tall: number }) {
  const line = OUTLINE.map(([x, y]) => [0.5 + (x - 0.5) * 1.13, 0.46 + (y - 0.46) * 1.13]);
  const run = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], (line[i][1] - line[i - 1][1]) * tall));
  const N = 48;
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={`M${line.map((p) => p.map((v) => v.toFixed(4)).join()).join("L")}`} fill="none" stroke="#2f4a3a" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: N }, (_, i) => {
        const [x, y] = line[run.findIndex((r) => r >= (i / N) * run[run.length - 1])];
        return <span key={i} className="heart-bulb" style={{ left: `${x * 100}%`, top: `${y * 100}%`, animationDelay: `${-((i * 1.7) % 3.2)}s` }} />;
      })}
    </div>
  );
}
