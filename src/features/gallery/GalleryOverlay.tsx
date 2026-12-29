"use client";

import "@fontsource/caprasimo";
import "@fontsource-variable/figtree";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bar, Icon, goTo } from "@/components/WorldControls";
import { christmasConfig } from "@/config/christmas-config";
import { AddPhotos } from "@/features/photos/AddPhotos";
import { usePhotos } from "@/features/photos/photo-store";
import { audio } from "@/lib/audio";
import { useExperience } from "@/store/experience-store";
import { useLondon } from "@/store/london-store";
import { useGallery } from "./gallery-store";

const { gallery, memories, enablePhotoUploads } = christmasConfig;
const FANCY = { fontFamily: "Caprasimo, Georgia, serif" };
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** The controls of the memory gallery: going from picture to picture, captions, adding and taking down. */
export function GalleryOverlay() {
  const { engine, at, hover, asked } = useGallery();
  const { photos, load, update, remove, notice } = usePhotos();
  const setPrompt = useExperience((s) => s.setPrompt);
  const all = useMemo(() => [...memories.map((m, i) => ({ id: `memory-${i}`, url: m.src, caption: m.caption, mine: null })), ...photos.map((p) => ({ id: p.id, url: p.url, caption: p.caption, mine: p }))], [photos]);
  const one = at === null ? null : all[at];

  useEffect(() => void load(), [load]);
  useEffect(() => void engine?.hang(all), [engine, all]);
  const see = useCallback((i: number | null) => useGallery.setState({ at: i }), []);
  const step = useCallback(
    (d: 1 | -1) => {
      const { at } = useGallery.getState();
      if (!all.length) return;
      audio.play("swish", 0.5);
      see(at === null ? (d > 0 ? 0 : all.length - 1) : (at + d + all.length) % all.length);
    },
    [all.length, see]
  );

  // the picture stays clear of the card under it
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!engine) return;
    const place = () => {
      const r = card.current?.getBoundingClientRect();
      engine.free = r && at !== null ? { left: 0, right: 0, top: 0.08, bottom: Math.min(0.6, (window.innerHeight - r.top) / window.innerHeight) } : { left: 0, right: 0, top: 0, bottom: 0 };
    };
    place();
    void engine.visit(at);
    const again = () => (place(), engine.settle());
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [engine, at]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.("input,textarea,[role=dialog]")) return;
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Escape") see(null);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, see]);

  useEffect(() => {
    setPrompt(at !== null || hover === undefined ? null : hover === null ? (enablePhotoUploads ? "Hang a photograph here" : null) : all[hover]?.caption || "Look closer");
    return () => setPrompt(null);
  }, [hover, at, all, setPrompt]);

  // pressing an empty frame opens the same picker as the button
  const picker = useRef<HTMLDivElement>(null);
  const before = useRef(asked);
  useEffect(() => {
    if (asked !== before.current) picker.current?.querySelector("input")?.click();
    before.current = asked;
  }, [asked]);
  const added = (n: number) => {
    if (!n) return;
    audio.play("bell", 0.6);
    see(memories.length + usePhotos.getState().photos.length - n);
  };
  const leave = (to: "london" | "selfie" | "livingRoom") => {
    if (to === "london") useLondon.setState({ from: "gallery" });
    goTo(to);
  };
  const takeDown = () => {
    if (!one?.mine || !confirm("Delete this photo from this device?")) return;
    const left = all.length - 1;
    remove(one.mine.id);
    see(left ? Math.min(at!, left - 1) : null);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 text-[#eef3ff]" style={{ fontFamily: '"Figtree Variable", system-ui, sans-serif' }}>
      <AnimatePresence>
        {engine && !all.length && (
          <motion.div key="empty" className="absolute inset-x-6 top-[11%] text-center" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, delay: 0.6 }}>
            <h2 className="text-[clamp(34px,5.4vw,68px)] leading-none text-[#fff3d8] [text-shadow:0_3px_26px_rgba(8,12,30,0.95)]" style={FANCY}>
              {gallery.empty}
            </h2>
            <p className="mx-auto mt-3 max-w-[34ch] text-[clamp(15px,1.4vw,19px)] font-medium text-[#ffdf9f] [text-shadow:0_2px_14px_rgba(8,12,30,1)]">{gallery.emptyLine}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div ref={card} className="absolute inset-x-3 bottom-[92px] flex justify-center">
        {one && (
          <section aria-label="Photograph" className="pointer-events-auto w-full max-w-[560px] rounded-2xl bg-[#0d1632]/90 px-3 py-3 shadow-[0_12px_40px_rgba(6,8,20,0.55)]">
            <div className="flex items-center gap-1">
              <button className={ARROW} aria-label="Previous photograph" aria-keyshortcuts="ArrowLeft" disabled={all.length < 2} onClick={() => step(-1)}>
                <Icon d="M14.5 5.5 8 12l6.5 6.5" />
              </button>
              <div className="min-w-0 flex-1 text-center">
                {one.mine ? (
                  <input
                    key={one.id}
                    value={one.caption}
                    maxLength={120}
                    aria-label="Caption"
                    placeholder="Write a caption…"
                    onChange={(e) => update(one.mine!.id, { caption: e.target.value })}
                    className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-center font-serif text-[18px] italic text-white sm:text-[21px] outline-none placeholder:text-[#aebbe4] hover:border-white/20 focus:border-[#ffdf9f]"
                  />
                ) : (
                  <p className="px-2 py-1 font-serif text-[21px] italic leading-snug">{one.caption}</p>
                )}
                <p className="text-[13px] tabular-nums text-[#aebbe4]">
                  <span role="status">
                    {at! + 1} of {all.length}
                  </span>
                  {one.mine && <span>, hung on {day.format(one.mine.createdAt)}</span>}
                </p>
              </div>
              <button className={ARROW} aria-label="Next photograph" aria-keyshortcuts="ArrowRight" disabled={all.length < 2} onClick={() => step(1)}>
                <Icon d="M9.5 5.5 16 12l-6.5 6.5" />
              </button>
            </div>
            {one.mine && (
              <button className="mx-auto mt-0.5 block min-h-9 px-3 text-[13.5px] text-[#ffc9b4] underline decoration-[#ffc9b4]/40 underline-offset-4 hover:text-white" onClick={takeDown}>
                Delete this photograph
              </button>
            )}
          </section>
        )}
        {!one && notice && (
          <p role="status" className="max-w-[min(520px,90vw)] rounded-2xl bg-[#101b3a]/90 px-4 py-2 text-center text-sm font-medium">
            {notice}
          </p>
        )}
      </div>

      {engine && (
        <nav aria-label="Gallery controls" className="village-bar village-bar-night pointer-events-auto absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full p-1.5">
          <Bar label="Back to the living room" icon={<Icon d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5" />} onClick={() => leave("livingRoom")} />
          <Bar label="Back out to the street" icon={<Icon d="M13 4.5h6v15h-6M4.5 12H14M8 8.2 4.2 12 8 15.8" />} onClick={() => leave("london")} />
          <Bar label="To the photo studio" icon={<Icon d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4V8ZM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6Z" />} onClick={() => leave("selfie")} />
          {all.length > 0 && (
            <button className="village-main !bg-[#24407a] hover:!bg-[#2f5296]" onClick={() => (one ? see(null) : see(0))}>
              {one ? "Whole room" : "Look round"}
            </button>
          )}
          {enablePhotoUploads && (
            <div ref={picker}>
              <AddPhotos className="village-main grid place-items-center" onAdded={(p) => added(p.length)}>
                Add photos
              </AddPhotos>
            </div>
          )}
        </nav>
      )}
    </div>
  );
}
const ARROW = "grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/10 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#ffdf9f]";
