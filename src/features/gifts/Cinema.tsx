"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useDialog } from "@/components/PaperDialog";
import { audio } from "@/lib/audio";
import { useExperience } from "@/store/experience-store";

/** The silver present: the room goes dark and the film plays, whole and in its own shape. `text`: its title, and on a second line what is said at the end. */
export function Cinema({ src, text, onClose }: { src: string; text: string; onClose: () => void }) {
  const [title, after] = text.split("\n");
  const { sfxOn, volume } = useExperience();
  const film = useRef<HTMLVideoElement>(null);
  const [waits, setWaits] = useState(false); // the browser wants a press before it plays a film with sound
  const [over, setOver] = useState(false);
  const sheet = useDialog(onClose);
  const play = () => film.current?.play().then(() => setWaits(false), (e: Error) => setWaits(e.name === "NotAllowedError"));

  // the site's own music is silent while the film plays, and comes back whenever it stops
  const music = () => useExperience.getState().musicOn && audio.startMusic();
  useEffect(() => {
    if (film.current) film.current.volume = useExperience.getState().volume;
    void play();
    return () => void music();
  }, []);
  useEffect(() => {
    if (film.current) film.current.volume = volume;
  }, [volume]);

  return (
    <motion.div
      ref={sheet}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[#05060c]/95 p-[max(12px,2vmin)] text-center text-[#FFF4DC] outline-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
    >
      <div className="relative flex min-h-0 max-w-full">
        <video
          ref={film}
          className="min-h-0 max-h-[78dvh] max-w-full rounded-md shadow-[0_0_90px_rgba(255,190,110,0.16)]"
          src={src}
          poster={src.replace(/\.\w+$/, ".jpg")}
          playsInline
          controls
          muted={!sfxOn}
          onPlay={() => {
            setOver(false);
            setWaits(false);
            audio.stopMusic();
          }}
          onPause={music}
          onEnded={() => setOver(true)}
          aria-label={title}
        />
        {waits && (
          <button className="village-main absolute left-1/2 top-1/2 !h-14 -translate-x-1/2 -translate-y-1/2 !px-8 !text-[19px]" onClick={play}>
            ▶ Play our film
          </button>
        )}
      </div>
      <p role="status" className={`font-serif italic ${over && after ? "xmas-gold text-[clamp(24px,3vw,36px)]" : "text-[clamp(19px,2vw,25px)]"}`}>
        {(over && after) || title}
      </p>
      <div className="flex gap-2">
        {over && (
          <button className={BAR} onClick={play}>
            Watch it again
          </button>
        )}
        <button className={BAR} onClick={onClose}>
          Close
        </button>
      </div>
    </motion.div>
  );
}

const BAR = "xmas-chip-sm !min-h-11 !border-[#F4D9A0]/60 bg-[#0e1529]/80 !px-5 font-serif !text-[17px] whitespace-nowrap";
