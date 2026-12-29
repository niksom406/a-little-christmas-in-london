"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PaperDialog } from "@/components/PaperDialog";
import { christmasConfig } from "@/config/christmas-config";
import { audio } from "@/lib/audio";
import { transitionTo } from "@/components/TransitionManager";
import { ChristmasCard } from "./ChristmasCard";
import { Cinema } from "./Cinema";
import { HeartOfPhotos } from "./HeartOfPhotos";
import { Jokes } from "./Jokes";
import { useGiftReveal } from "./Gift";

/** What was inside the present. Content comes from christmas-config. */
export function GiftReveal() {
  const { open, show } = useGiftReveal();
  // the card's handwriting is there before the card is
  useEffect(() => void document.fonts?.load('40px "Great Vibes"'), []);
  return (
    <AnimatePresence>
      {open?.type === "card" && <ChristmasCard key={open.id} onClose={() => show(null)} />}
      {open?.type === "funny" && <Jokes key={open.id} title={open.title} text={open.message} onClose={() => show(null)} />}
      {open?.type === "photos" && <HeartOfPhotos key={open.id} title={open.title} text={open.message} onClose={() => show(null)} />}
      {open?.type === "animation" && open.film && <Cinema key={open.id} src={open.film} text={open.message} onClose={() => show(null)} />}
      {open?.type === "village" && (
        <PaperDialog key={open.id} label={open.title} onClose={() => show(null)} className="max-w-sm p-7">
          <div className="mx-auto mb-4 h-1.5 w-16 rounded-full" style={{ background: open.wrapColor }} />
          <p className="text-[11px] uppercase tracking-[0.35em] text-[#A92332]">A gift for {christmasConfig.recipientName}</p>
          <h3 className="mt-2 font-serif text-3xl italic">{open.title}</h3>
          <VillageTrip text={open.message} />
          <button onClick={() => show(null)} className="xmas-chip-light !mx-auto mt-7 !flex">
            Close
          </button>
        </PaperDialog>
      )}
    </AnimatePresence>
  );
}

/** The way to the Christmas winter village: the room fades away, and the village begins to build itself. */
function VillageTrip({ text }: { text: string }) {
  return (
    <>
      <p className="mt-5 whitespace-pre-line font-serif text-lg leading-relaxed">{text}</p>
      <button
        className="paper-choice mt-5"
        onClick={() => {
          audio.play("whoosh");
          audio.play("jingle", 0.6);
          useGiftReveal.getState().show(null);
          transitionTo("winterVillage");
        }}
      >
        Take me there
      </button>
    </>
  );
}

/** The letter at the ending writes itself, a paragraph at a time. */
export function Letter({ text, last }: { text: string; last?: string }) {
  const lines = [...text.split("\n").filter(Boolean), ...(last ? [last] : [])];
  return (
    <div className="mt-6 space-y-4 text-left font-serif text-lg leading-relaxed">
      {[`Dear ${christmasConfig.recipientName},`, ...lines, `With love,\n${christmasConfig.senderName}`].map((l, i, a) => (
        <motion.p
          key={i}
          className={`whitespace-pre-line ${i === a.length - 1 ? "text-right italic" : ""}`}
          initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: 0.5 + i * 0.55, duration: 0.9, ease: "easeOut" }}
        >
          {l}
        </motion.p>
      ))}
      <motion.div
        className="wax-seal mx-auto"
        aria-hidden
        initial={{ scale: 2.2, opacity: 0, rotate: -20 }}
        animate={{ scale: 1, opacity: 1, rotate: -6 }}
        transition={{ delay: 1.1 + (lines.length + 1) * 0.55, duration: 0.35, ease: [0.5, 0, 0.9, 0.6] }}
      >
        ★
      </motion.div>
    </div>
  );
}
