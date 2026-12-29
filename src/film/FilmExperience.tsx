"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Navigation } from "@/components/Navigation";
import { transitionTo } from "@/components/TransitionManager";
import { FestiveGarland, GoldTitle } from "@/components/Invitation";
import { useExperience } from "@/store/experience-store";
import { christmasConfig } from "@/config/christmas-config";
import { audio } from "@/lib/audio";
import { prefersReducedMotion } from "@/lib/device";
import { Stage } from "./Stage";
import { useFilm } from "./film-store";

/**
 * The filmed version of the experience: Veo clips played back to back so it feels like walking through London,
 * held stills where the visitor can act, and HTML drawn on top. Clips live in public/scenes. It ends at the front door:
 * the living room itself is real 3D (scenes/LivingRoomScene). The pictured room (WalkRoom, FilmRoom) is kept, but nothing leads there.
 */
const V = (f: string) => `/scenes/${f}`;
const WALK = ["1_street.mp4", "2_side_street.mp4", "3_to_door.mp4", "4_door_opens.mp4"].map(V);

type Scene = "intro" | "walk";

export function FilmExperience() {
  const [scene, setScene] = useState<Scene>("intro");
  const [step, setStep] = useState(0); // which walk clip is playing
  const [waiting, setWaiting] = useState(false); // a clip has ended: the next step is the visitor's
  // over the threshold: the golden veil closes, and lifts on the real room
  const inside = () => !useExperience.getState().transitioning && transitionTo("livingRoom");
  const go = (next: Scene) => {
    setStep(0);
    setWaiting(false);
    setScene(next);
  };

  useEffect(() => {
    useExperience.getState().goTo("intro");
    void import("@/components/SceneManager"); // the room's code arrives while they walk
    if (new URLSearchParams(window.location.search).has("debug")) Object.assign(window, { __xmas: useExperience, __film: useFilm, __filmGo: go });
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#101A32]" role="application" aria-label="A walk through Christmas in London">
      <Stage focus={0.5}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a full-frame still, not a content image */}
        <img src={V("1_street.jpg")} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <AnimatePresence initial={false}>
          <motion.div
            key={scene}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.6 } }}
            transition={{ duration: 1.2 }}
          >
            {scene === "intro" && <StillIntro />}
            {scene === "walk" && (
              <Clips
                srcs={WALK}
                at={step}
                onEnded={(i) => (i < WALK.length - 1 ? setWaiting(true) : inside())}
                onStart={(i) => i === 3 && audio.play("whoosh")}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </Stage>
      {scene === "intro" && <Invitation onEnter={() => go("walk")} onSkip={inside} />}
      <AnimatePresence>
        {scene === "walk" && waiting && (
          <motion.button
            key={step}
            autoFocus
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.3 } }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            onClick={() => {
              audio.play(step === WALK.length - 2 ? "bell" : "pop");
              setWaiting(false);
              setStep(step + 1);
            }}
            className="group fixed bottom-[14vh] left-1/2 z-20 -translate-x-1/2 focus:outline-none"
          >
            <span className="xmas-ring absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full" />
            <span className="xmas-label relative flex items-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-[#F4D9A0]/90 bg-[#1a100a]/70 px-5 py-2.5 font-serif text-[clamp(16px,1.5vw,21px)] text-[#FFF4DC] backdrop-blur-sm transition group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-[#F4D9A0]">
              {christmasConfig.walkSteps[step]} <span aria-hidden="true">{step === WALK.length - 2 ? "🚪" : "›"}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      {scene === "walk" && (
        <button
          onClick={inside}
          className="fixed bottom-6 right-6 z-20 text-xs uppercase tracking-[0.3em] text-[#F0E6D4]/70 hover:text-[#F0E6D4]"
        >
          Skip ›
        </button>
      )}
      <Navigation />
    </div>
  );
}

/** The opening still, drifting slowly closer, with a little live snow in front. */
function StillIntro() {
  const calm = useState(prefersReducedMotion)[0];
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={V("1_street.jpg")} alt="" className={`absolute inset-0 h-full w-full object-cover ${calm ? "" : "xmas-kenburns"}`} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,15,30,0.55)_0%,rgba(10,15,30,0.15)_70%)]" />
      <SnowLayer />
    </>
  );
}

/** Plays clip `at`; it fades in over the frozen last frame of the one before. The parent decides when to move on. */
function Clips({ srcs, at, onEnded, onStart }: { srcs: string[]; at: number; onEnded: (i: number) => void; onStart?: (i: number) => void }) {
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  useEffect(() => {
    const v = refs.current[at];
    if (!v) return;
    onStart?.(at);
    // a browser that refuses to play (power saving) moves on rather than hanging
    v.play().catch(() => onEnded(at));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  return (
    <>
      {srcs.map((src, i) => (
        <video
          key={src}
          ref={(el) => void (refs.current[i] = el)}
          src={src}
          muted
          playsInline
          preload={i <= at + 1 ? "auto" : "metadata"}
          onEnded={() => onEnded(i)}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700"
          style={{ opacity: i <= at ? 1 : 0 }}
        />
      ))}
    </>
  );
}

function Invitation({ onEnter, onSkip }: { onEnter: () => void; onSkip: () => void }) {
  const { intro } = christmasConfig;
  const { setAudioUnlocked, setEntered, hasEntered } = useExperience();
  const unlock = () => {
    audio.unlock();
    setAudioUnlocked();
    setEntered();
  };
  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
      exit={{ opacity: 0 }}
    >
      <FestiveGarland branch={false} />
      <motion.h1
        initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ delay: 0.6, duration: 2, ease: "easeOut" }}
        className="relative font-serif text-2xl tracking-wide text-[#F7F5F0] drop-shadow-[0_2px_18px_rgba(0,0,0,0.8)] sm:text-4xl"
      >
        {intro.line1}
      </motion.h1>
      <GoldTitle text={intro.line2} />
      <motion.div
        initial={{ opacity: 0, scaleX: 0.4 }}
        animate={{ opacity: 0.95, scaleX: 1 }}
        transition={{ delay: 3.4, duration: 1.4 }}
        className="relative mt-4 flex items-center gap-3 text-[#F4D9A0] drop-shadow-[0_0_8px_rgba(244,217,160,0.8)]"
        aria-hidden="true"
      >
        <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#E8BD75]" />
        <span className="text-xl">❄</span>
        <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#E8BD75]" />
      </motion.div>
      <motion.button
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 4, duration: 1.2, ease: "easeOut" }}
        onClick={() => {
          unlock();
          audio.play("bell");
          onEnter();
        }}
        className="xmas-enter pointer-events-auto relative mt-7"
      >
        <span className="relative z-10 flex items-center gap-2.5">
          <span>{hasEntered ? "Return to the Christmas World" : intro.enterLabel}</span>
          <span className="text-[#FFE6AE]" aria-hidden="true">✦</span>
        </span>
      </motion.button>
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.65 }}
        transition={{ delay: 2.5, duration: 1 }}
        onClick={() => {
          unlock();
          onSkip();
        }}
        className="pointer-events-auto fixed bottom-6 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.3em] text-[#F0E6D4] hover:opacity-100"
      >
        Skip intro
      </motion.button>
    </motion.div>
  );
}

/** Soft flakes drifting in front of the still, so the opening frame is never frozen. */
function SnowLayer() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext("2d")!;
    let raf = 0;
    const flakes = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 2.2, s: 0.02 + Math.random() * 0.05, d: Math.random() * 6 }));
    const tick = (t: number) => {
      c.width = c.clientWidth;
      c.height = c.clientHeight;
      g.fillStyle = "rgba(255,255,255,0.8)";
      for (const f of flakes) {
        f.y += f.s / 60;
        if (f.y > 1.02) f.y = -0.02;
        const x = (f.x + Math.sin(t / 1600 + f.d) * 0.01) * c.width;
        g.globalAlpha = 0.35 + f.r / 5;
        g.beginPath();
        g.arc(x, f.y * c.height, f.r * (c.width / 1280), 0, Math.PI * 2);
        g.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    if (!prefersReducedMotion()) raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" />;
}

