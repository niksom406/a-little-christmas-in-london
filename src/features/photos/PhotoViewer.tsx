"use client";

import { AnimatePresence } from "motion/react";
import { PaperDialog } from "@/components/PaperDialog";
import { useFilm } from "@/film/film-store";
import { useStage } from "@/store/stage-store";
import { usePhotos, type PhotoStyle } from "./photo-store";

const STYLES: { id: PhotoStyle; label: string }[] = [
  { id: "bauble", label: "Bauble" },
  { id: "polaroid", label: "Polaroid" },
  { id: "frame", label: "Gold frame" },
];

/** A photo ornament, taken down from the tree for a closer look. */
export function PhotoViewer() {
  const { photos, viewing, view, update, remove } = usePhotos();
  const onTree = useFilm((s) => !!viewing && s.ornaments.some((o) => o.photo === viewing));
  const photo = photos.find((p) => p.id === viewing);
  const close = () => {
    view(null);
    useStage.getState().setShot(null);
  };
  return (
    <AnimatePresence>
      {photo && (
        <PaperDialog key={photo.id} label={photo.caption || "Photograph"} onClose={close} className="max-w-md p-5 sm:p-7">
          <div className="gold-frame mx-auto">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local blob, nothing to optimise */}
            <img src={photo.url} alt={photo.caption || "Your photograph"} className="max-h-[46dvh] w-full object-contain" />
          </div>
          <input
            value={photo.caption}
            onChange={(e) => update(photo.id, { caption: e.target.value })}
            placeholder="Write a caption…"
            aria-label="Caption"
            maxLength={120}
            className="mt-5 w-full border-b border-[#A92332]/30 bg-transparent pb-1 text-center font-serif text-xl italic outline-none focus:border-[#A92332]"
          />
          <div className="mt-5 flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Ornament style">
            {STYLES.map((s) => (
              <button
                key={s.id}
                role="radio"
                aria-checked={photo.style === s.id}
                onClick={() => update(photo.id, { style: s.id })}
                className={`paper-choice ${photo.style === s.id ? "is-on" : ""}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
            {onTree && (
              <button
                className="paper-link"
                onClick={() => {
                  useFilm.getState().removePhoto(photo.id);
                  close();
                }}
              >
                Take off the tree
              </button>
            )}
            <button
              className="paper-link"
              onClick={() => {
                if (!confirm("Delete this photo from this device?")) return;
                remove(photo.id);
                close();
              }}
            >
              Delete photo
            </button>
            <button className="xmas-chip-light" onClick={close}>
              Close
            </button>
          </div>
        </PaperDialog>
      )}
    </AnimatePresence>
  );
}
