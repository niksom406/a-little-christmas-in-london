"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { WORLDS, useExperience } from "@/store/experience-store";
import { useLondon } from "@/store/london-store";
import { audio } from "@/lib/audio";
import { useFirstTouchSound } from "@/lib/first-touch";

/** Minimal chrome: sound controls, journal button, contextual prompt. */
export function Navigation() {
  const { musicOn, sfxOn, volume, toggleMusic, toggleSfx, setVolume, audioUnlocked, scene, prompt, setJournalOpen, hintsOn, toggleHints } =
    useExperience();
  const [panel, setPanel] = useState(false);
  const opening = useLondon((s) => s.mode === "welcome") && scene === "london"; // only the invitation, and the sound
  const outdoors = scene !== "livingRoom" && Object.values(WORLDS).includes(scene);

  useFirstTouchSound(false); // here, so that it holds in every world
  useEffect(() => {
    audio.sfxEnabled = sfxOn;
  }, [sfxOn]);
  useEffect(() => {
    audio.setVolume(volume);
  }, [volume]);
  useEffect(() => {
    if (!audioUnlocked) return;
    if (musicOn) audio.startMusic();
    else audio.stopMusic();
  }, [musicOn, audioUnlocked]);

  return (
    <>
      <div className="fixed right-4 top-4 z-30 flex items-center gap-2">
        {scene !== "intro" && scene !== "finale" && !opening && (
          <>
            {!outdoors && <button
              className={`xmas-chip ${hintsOn ? "!border-[#F4D9A0] shadow-[0_0_14px_rgba(232,189,117,0.35)]" : "opacity-75"}`}
              aria-label={hintsOn ? "Hide discovery hints" : "Show discovery hints"}
              aria-pressed={hintsOn}
              title={hintsOn ? "Hide interactive highlights" : "Show interactive highlights"}
              onClick={toggleHints}
            >
              <SparkleIcon />
            </button>}
            <button className="xmas-chip" aria-label="Open Christmas journal" onClick={() => setJournalOpen(true)}>
              <JournalIcon />
            </button>
          </>
        )}
        <button className={`xmas-chip ${musicOn ? "" : "opacity-75"}`} aria-label="Christmas songs" aria-pressed={musicOn} title={musicOn ? "Mute the songs" : "Play the songs"} onClick={toggleMusic}>
          <SongsIcon off={!musicOn} />
        </button>
        <div className="relative">
          <button
            className="xmas-chip"
            aria-label="Sound settings"
            aria-expanded={panel}
            onClick={() => setPanel((p) => !p)}
          >
            {musicOn || sfxOn ? <SoundOnIcon /> : <SoundOffIcon />}
          </button>
          <AnimatePresence>
            {panel && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="absolute right-0 mt-2 w-56 rounded-xl border border-[#E8BD75]/40 bg-[#101A32]/90 p-4 text-sm text-[#F0E6D4] backdrop-blur-md"
              >
                <label className="flex items-center justify-between py-1">
                  Music
                  <input type="checkbox" checked={musicOn} onChange={toggleMusic} className="accent-[#E8BD75]" />
                </label>
                <label className="flex items-center justify-between py-1">
                  Sound effects
                  <input type="checkbox" checked={sfxOn} onChange={toggleSfx} className="accent-[#E8BD75]" />
                </label>
                <label className="block pt-2">
                  <span className="mb-1 block text-xs uppercase tracking-widest text-[#E8BD75]/80">Volume</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={volume}
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    className="w-full accent-[#E8BD75]"
                    aria-label="Volume"
                  />
                </label>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {prompt && (
          <motion.div
            key={prompt}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="pointer-events-none fixed bottom-28 left-1/2 z-20 w-max max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-3xl border border-[#E8BD75]/40 text-center bg-[#101A32]/70 px-5 py-2 font-serif text-base italic text-[#F4D9A0] backdrop-blur-sm"
          >
            {prompt}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const SparkleIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" />
    <path d="M19 3l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" fill="currentColor" stroke="none" />
  </svg>
);
const JournalIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z" />
    <path d="M5 17a3 3 0 0 1 3-3h11" />
    <path d="M11 7.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L8.1 9.6l2-.3z" fill="currentColor" stroke="none" />
  </svg>
);
const SongsIcon = ({ off }: { off: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M9 18V6l11-2v12" />
    <circle cx="6.5" cy="18" r="2.5" />
    <circle cx="17.5" cy="16" r="2.5" />
    {off && <path d="M3.5 3.5l17 17" strokeWidth="2" />}
  </svg>
);
const SoundOnIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M4 9h4l5-4v14l-5-4H4z" />
    <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
  </svg>
);
const SoundOffIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M4 9h4l5-4v14l-5-4H4z" />
    <path d="M17 9l5 6M22 9l-5 6" />
  </svg>
);
