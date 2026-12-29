"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { useDrag } from "@use-gesture/react";
import { christmasConfig } from "@/config/christmas-config";
import { useExperience } from "@/store/experience-store";
import { AddPhotos } from "@/features/photos/AddPhotos";
import { usePhotos } from "@/features/photos/photo-store";
import { handlePieceDrag, ORNAMENT_KINDS, RIBBONS, TREE_GOAL, useDecorate, type Piece } from "./ornament-store";
import { audio } from "@/lib/audio";

/** Contextual tray shown only while decorating the tree. */
export function DecorateTray() {
  const { decorating, selected, select, setDecorating } = useDecorate();
  const { ornaments, starPlaced, lightsOn, ribbon, setStar, setLights, setRibbon, resetTree, completed } = useExperience();
  const { photos, notice, load } = usePhotos();
  const done = completed.includes("tree");
  useEffect(() => void load(), [load]);

  // sideways scrolls the tray, any other direction picks the ornament up
  const bind = useDrag((s) => handlePieceDrag(s, s.args[0] as Piece), { filterTaps: true, threshold: 6 });
  const pick = (piece: Piece, isOn: boolean) => ({
    ...bind(piece),
    style: { touchAction: "pan-x" },
    role: "radio",
    "aria-checked": isOn,
    onClick: () => {
      select(piece);
      audio.play("pop");
    },
    className: `relative flex h-12 w-12 shrink-0 cursor-grab select-none items-center justify-center rounded-full border transition md:h-[72px] md:w-full md:rounded-xl md:bg-gradient-to-b md:from-[#3a2418]/70 md:to-[#160d08]/80 ${
      isOn ? "scale-110 border-[#F4D9A0] shadow-[0_0_18px_rgba(244,217,160,0.6)] md:scale-100" : "border-white/15 md:border-[#E8BD75]/30"
    }`,
  });

  return (
    <AnimatePresence>
      {decorating && (
        <motion.div
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 60, opacity: 0 }}
          transition={{ type: "spring", damping: 24, stiffness: 200 }}
          className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-0 md:right-5 md:top-0 md:items-center md:px-0 md:pb-4 md:pt-20"
        >
          {/* phones: a bar along the bottom · wider screens: the storyboard's "Decorations" panel on the right */}
          <div className="w-full max-w-2xl rounded-2xl border border-[#E8BD75]/35 bg-[#0e1529]/85 p-3 text-[#F0E6D4] shadow-2xl backdrop-blur-md md:max-h-full md:w-[264px] md:overflow-y-auto md:border-[#E8BD75]/55 md:bg-[#1a100a]/80 md:p-4 md:shadow-[0_0_40px_rgba(232,189,117,0.18)]">
            <h2 className="mb-3 hidden items-center gap-2 border-b border-[#E8BD75]/25 pb-3 font-serif text-xl text-[#F4D9A0] md:flex">
              <span aria-hidden="true">🎄</span> Decorations
            </h2>
            <div className="mb-2 flex items-center justify-between gap-2 px-1 md:flex-col md:items-start">
              <p className="font-serif text-[15px] italic text-[#F4D9A0]">
                {notice ??
                  (done
                    ? "Your tree is glowing ✨ Keep going if you like"
                    : "Drag one onto the tree, or tap a glowing spot")}
              </p>
              <span className="text-xs tabular-nums text-[#E8BD75]/80">
                {Math.min(ornaments.length, TREE_GOAL)}/{TREE_GOAL} {starPlaced ? "· ★" : ""} {lightsOn ? "· ✦" : ""}
              </span>
            </div>
            <div className="tray-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 pt-1.5 md:mx-0 md:grid md:grid-cols-2 md:gap-2.5 md:overflow-visible md:px-0" role="radiogroup" aria-label="Ornaments">
              {ORNAMENT_KINDS.map((o) => (
                <button
                  key={o.kind}
                  aria-label={o.label}
                  title={o.label}
                  {...pick({ kind: o.kind }, selected?.kind === o.kind)}
                >
                  <OrnamentIcon kind={o.kind} swatch={o.swatch} />
                </button>
              ))}
              {photos.map((p) => (
                <button
                  key={p.id}
                  aria-label={`Photo ornament: ${p.caption || "untitled"}`}
                  title={p.caption || "Your photo"}
                  {...pick({ kind: "photo", photo: p.id }, selected?.photo === p.id)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local blob */}
                  <img src={p.url} alt="" draggable={false} className="h-10 w-10 rounded-full object-cover md:h-14 md:w-14 md:rounded-md md:border-2 md:border-[#f3ead8]" />
                </button>
              ))}
              {christmasConfig.enablePhotoUploads && (
                <AddPhotos
                  className="flex h-12 shrink-0 items-center justify-center rounded-full border border-dashed border-[#E8BD75]/60 px-4 text-xs text-[#F4D9A0] md:col-span-2 md:rounded-xl"
                  onAdded={(added) => added[0] && select({ kind: "photo", photo: added[0].id })}
                >
                  + Your photos
                </AddPhotos>
              )}
            </div>
            {photos.length > 0 && <p className="px-1 pb-1 text-[11px] text-[#F0E6D4]/60">Your photos stay on this device.</p>}
            <div className="mt-1 flex flex-wrap gap-2 md:mt-3">
              <button
                className={`xmas-chip-sm ${starPlaced ? "is-on" : ""}`}
                aria-pressed={starPlaced}
                onClick={() => {
                  setStar(!starPlaced);
                  audio.play(starPlaced ? "pop" : "sparkle");
                }}
              >
                ★ {starPlaced ? "Star on top" : "Add the star"}
              </button>
              <button
                className={`xmas-chip-sm ${lightsOn ? "is-on" : ""}`}
                aria-pressed={lightsOn}
                onClick={() => {
                  setLights(!lightsOn);
                  audio.play(lightsOn ? "pop" : "sparkle");
                }}
              >
                ✦ {lightsOn ? "Lights on" : "Fairy lights"}
              </button>
              <button
                className={`xmas-chip-sm ${ribbon ? "is-on" : ""}`}
                style={ribbon ? { background: ribbon, color: ribbon === RIBBONS[0] ? "#fff6e3" : "#101a32" } : undefined}
                onClick={() => {
                  // red → gold → silver → none
                  setRibbon(RIBBONS[ribbon ? RIBBONS.indexOf(ribbon) + 1 : 0] ?? null);
                  audio.play("ribbon");
                }}
              >
                🎀 {ribbon ? "Change ribbon" : "Ribbon"}
              </button>
              <button
                className="xmas-chip-sm"
                onClick={() => {
                  if (ornaments.length === 0 || confirm("Take all the decorations off the tree?")) resetTree();
                }}
              >
                Clear
              </button>
              <button className="xmas-chip-sm ml-auto !border-[#E8BD75] md:ml-0 md:w-full md:justify-center" onClick={() => setDecorating(false)}>
                ← Back to the room
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Small drawn icon for each ornament in the tray. */
export function OrnamentIcon({ kind, swatch, className = "h-8 w-8 md:h-12 md:w-12" }: { kind: string; swatch: string; className?: string }) {
  const svg = (children: React.ReactNode) => (
    <svg viewBox="0 0 40 40" className={`${className} drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)]`} aria-hidden="true">
      {children}
    </svg>
  );
  switch (kind) {
    case "snowflake":
      return svg(
        <g stroke="#f7f5f0" strokeWidth="2.4" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 3px #bcd7ff)" }}>
          {[0, 60, 120].map((a) => (
            <g key={a} transform={`rotate(${a} 20 20)`}>
              <line x1="20" y1="4" x2="20" y2="36" />
              <path d="M15 8 L20 12 L25 8 M15 32 L20 28 L25 32" fill="none" />
            </g>
          ))}
        </g>
      );
    case "bow":
      return svg(
        <g fill="#c41f33">
          <path d="M20 18 C10 6 2 14 8 22 C12 26 18 22 20 18 Z" />
          <path d="M20 18 C30 6 38 14 32 22 C28 26 22 22 20 18 Z" />
          <path d="M18 20 L12 36 L17 33 L20 22 Z M22 20 L28 36 L23 33 L20 22 Z" fill="#8e1222" />
          <circle cx="20" cy="19" r="3.6" fill="#e0384b" />
        </g>
      );
    case "candy":
      return svg(
        <g fill="none" strokeLinecap="round">
          <path d="M24 36 L24 14 A6 6 0 0 0 12 14" stroke="#fbf7f0" strokeWidth="6" />
          <path d="M24 36 L24 14 A6 6 0 0 0 12 14" stroke="#d6283a" strokeWidth="6" strokeDasharray="4 4" />
        </g>
      );
    case "star":
      return svg(<path d="M20 3 L24.7 14.6 L37 15.4 L27.6 23.4 L30.6 35.6 L20 29 L9.4 35.6 L12.4 23.4 L3 15.4 L15.3 14.6 Z" fill="#F4D9A0" stroke="#c99a4a" strokeWidth="1" style={{ filter: "drop-shadow(0 0 4px #ffd590)" }} />);
    case "pinecone":
      return svg(
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx="20" cy={10 + i * 5.5} rx={9 - Math.abs(i - 1.5) * 1.6} ry="4" fill={i % 2 ? "#7a4a2a" : "#5e3820"} stroke="#3b2414" strokeWidth="0.8" />
          ))}
          <ellipse cx="20" cy="8" rx="7" ry="2.5" fill="#f7f5f0" opacity="0.85" />
        </g>
      );
    case "bell":
      return svg(
        <g>
          <path d="M12 28 C12 16 14 9 20 9 C26 9 28 16 28 28 L31 31 L9 31 Z" fill="#E8BD75" stroke="#a87a32" strokeWidth="1" />
          <circle cx="20" cy="33" r="2.6" fill="#a87a32" />
        </g>
      );
    case "present":
      return svg(
        <g>
          <rect x="8" y="14" width="24" height="20" rx="2" fill="#A92332" />
          <rect x="18" y="14" width="4" height="20" fill="#E8BD75" />
          <rect x="8" y="21" width="24" height="4" fill="#E8BD75" />
          <path d="M20 14 C14 6 10 12 20 14 C30 12 26 6 20 14" fill="none" stroke="#E8BD75" strokeWidth="2" />
        </g>
      );
    default:
      // baubles: red, gold, silver, glass
      return svg(
        <g>
          <rect x="17" y="4" width="6" height="5" rx="1" fill="#c9a25a" />
          <circle cx="20" cy="23" r="13" fill={`url(#orn-${kind})`} />
          <defs>
            <radialGradient id={`orn-${kind}`} cx="0.35" cy="0.3">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="0.35" stopColor={swatch} />
              <stop offset="1" stopColor="#000" stopOpacity="0.55" />
            </radialGradient>
          </defs>
        </g>
      );
  }
}
