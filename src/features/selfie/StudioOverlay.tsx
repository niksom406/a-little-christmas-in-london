"use client";

import "@fontsource/caprasimo";
import "@fontsource-variable/figtree";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bar, Icon, goTo } from "@/components/WorldControls";
import { christmasConfig } from "@/config/christmas-config";
import { usePhotos } from "@/features/photos/photo-store";
import { audio } from "@/lib/audio";
import { prefersReducedMotion } from "@/lib/device";
import { useExperience } from "@/store/experience-store";
import { useLondon } from "@/store/london-store";
import { canAsk, openCamera, type Camera, type Trouble } from "./camera";
import { H, W, cardFit, compose, type CardId, type Hat, type Look } from "./draw";
import { hold, useStudio } from "./studio-store";
import { canTrack, startTracker } from "./tracker";

const { studio } = christmasConfig;
const FANCY = { fontFamily: "Caprasimo, Georgia, serif" };
const CARDS = Object.keys(studio.cards) as CardId[];
const PLAIN: Look = { hat: "santa", snow: true, lights: false, holly: true, words: studio.words };
/** Where a hat starts when nothing follows the face: over somebody in the middle of the picture. */
const MIDDLE = { x: W / 2, y: H * 0.3, size: 380, tilt: 0 };

const SORRY: Record<Trouble, string> = {
  unsupported: "This browser has no camera to offer. The postcards work just as well.",
  insecure: "A browser only lends its camera to a secure (https) page. The postcards work just as well.",
  denied: "No camera then, that’s quite all right. If you change your mind, allow it for this page in your browser’s settings. Or make a postcard.",
  missing: "No camera was found on this device. The postcards work just as well.",
  busy: "The camera is busy, perhaps in another app. Close that and try again, or make a postcard.",
};

/** The controls of the photo studio. The camera opens when “Use camera” is pressed, and at no other time. */
export function StudioOverlay() {
  const { engine, fit, tracker, moved } = useStudio();
  const [card, setCard] = useState<CardId>("clock");
  const [look, setLook] = useState<Look>(PLAIN);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [asking, setAsking] = useState(false);
  const [sorry, setSorry] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [shot, setShot] = useState<{ url: string; blob: Blob } | null>(null);
  const [kept, setKept] = useState<"no" | "busy" | "yes">("no");
  const [flash, setFlash] = useState(0);
  const [adjust, setAdjust] = useState(false);
  const notice = usePhotos((s) => s.notice);
  const change = (l: Partial<Look>) => setLook((o) => ({ ...o, ...l }));

  /* ── the camera: opened by one button, closed by everything else ── */
  const cam = useRef<Camera | null>(null);
  const turn = useRef(0); // an answer that comes after they have left or changed their mind is not used
  const stop = useCallback((why: string | null = null) => {
    turn.current++;
    cam.current?.close();
    cam.current = null;
    useStudio.getState().tracker?.close();
    useStudio.setState({ tracker: null });
    setCamera(null);
    setAsking(false);
    setCount(0);
    setSorry(why);
  }, []);
  useEffect(() => {
    const hide = () => document.hidden && cam.current && stop("The camera was turned off while you were away.");
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", hide);
      stop();
    };
  }, [stop]);
  const start = async () => {
    const mine = ++turn.current;
    setSorry(null);
    setAsking(true);
    try {
      const c = await openCamera(() => mine === turn.current && stop("The camera was disconnected."));
      if (mine !== turn.current) return c.close();
      cam.current = c;
      setCamera(c);
      setAsking(false);
      useStudio.setState({ fit: MIDDLE });
      if (!(await canTrack())) return;
      const t = await startTracker().catch(() => null); // the hat can still be placed by hand
      if (mine !== turn.current) return t?.close();
      useStudio.setState({ tracker: t });
    } catch (e) {
      if (mine !== turn.current) return;
      setAsking(false);
      setSorry(SORRY[e as Trouble] ?? SORRY.unsupported);
    }
  };

  /* ── the mirror ── */
  useEffect(() => {
    if (!camera) useStudio.setState({ fit: cardFit(card) });
  }, [camera, card]);
  useEffect(() => engine?.show({ video: camera?.video ?? null, card, look, fit }), [engine, camera, card, look, fit]);

  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!engine) return;
    let first = true;
    // the mirror stays in whatever part of the window the controls leave free
    const place = () => {
      const r = panel.current?.getBoundingClientRect();
      const wide = window.innerWidth >= 768;
      engine.free = !r ? { left: 0, right: 0, top: 0, bottom: 0 } : wide ? { left: 0, right: (window.innerWidth - r.left) / window.innerWidth, top: 0.02, bottom: 0.1 } : { left: 0, right: 0, top: 0.075, bottom: (window.innerHeight - r.top) / window.innerHeight };
      engine.arrive(first ? 3.4 : 0.7);
      first = false;
    };
    const w = new ResizeObserver(place);
    if (panel.current) w.observe(panel.current);
    window.addEventListener("resize", place);
    return () => {
      w.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [engine]);

  /* ── the picture ── */
  const shoot = useCallback(() => {
    if (!engine) return;
    const c = engine.shoot();
    audio.play("pop");
    window.setTimeout(() => audio.play("sparkle", 0.6), 260);
    setFlash((n) => n + 1);
    setKept("no");
    c.toBlob((blob) => {
      if (!blob) return;
      setShot({ blob, url: URL.createObjectURL(blob) });
      useExperience.getState().complete("selfie");
    }, "image/png");
  }, [engine]);
  useEffect(() => {
    if (!count) return;
    audio.play("step", 0.9);
    const t = window.setTimeout(() => (count === 1 ? (setCount(0), shoot()) : setCount(count - 1)), 850);
    return () => clearTimeout(t);
  }, [count, shoot]);
  useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);
  const again = () => {
    setShot(null);
    engine?.again();
  };
  const keep = async () => {
    if (!shot || kept !== "no") return;
    setKept("busy");
    const [p] = await usePhotos.getState().add([new File([shot.blob], "winter-studio.png", { type: "image/png" })]);
    if (!p) return setKept("no");
    usePhotos.getState().update(p.id, { caption: look.words.trim() });
    audio.play("bell", 0.6);
    setKept("yes");
  };
  const leave = (to: "london" | "gallery" | "livingRoom") => {
    stop();
    // back out through the door they came in by
    if (to === "london") useLondon.setState({ from: "studio" });
    goTo(to);
  };

  const hats: [Hat, string][] = [["none", "No hat"], ["santa", "Santa hat"], ["antlers", "Reindeer ears"]];
  return (
    <div className="pointer-events-none fixed inset-0 z-20 text-[#eef3ff]" style={{ fontFamily: '"Figtree Variable", system-ui, sans-serif' }}>
      {flash > 0 && <motion.div key={flash} aria-hidden="true" className="absolute inset-0 bg-[#fff8ea]" initial={{ opacity: prefersReducedMotion() ? 0.25 : 0.95 }} animate={{ opacity: 0 }} transition={{ duration: 0.75, ease: "easeOut" }} />}
      <AnimatePresence>
        {count > 0 && (
          <motion.p key={count} role="status" className="absolute left-1/2 top-[30%] -translate-x-1/2 text-[clamp(110px,22vw,220px)] leading-none text-[#fff3d8] [text-shadow:0_6px_50px_rgba(8,12,30,0.8)] md:left-[35%]" style={FANCY} initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }}>
            {count}
          </motion.p>
        )}
      </AnimatePresence>

      {engine && (
        <section
          ref={panel}
          aria-label="Photo studio"
          className="pointer-events-auto absolute inset-x-0 bottom-0 max-h-[52dvh] overflow-y-auto rounded-t-3xl bg-[#0d1632]/92 px-4 pb-[92px] pt-4 shadow-[0_-10px_40px_rgba(6,8,20,0.5)] md:inset-x-auto md:bottom-auto md:right-6 md:top-1/2 md:max-h-[calc(100dvh-170px)] md:w-[340px] md:-translate-y-1/2 md:rounded-3xl md:px-6 md:pb-6 md:pt-6"
        >
          {shot ? (
            <div role="status">
              <h2 className="text-[26px] leading-tight text-[#ffdf9f] md:text-[30px]" style={FANCY}>
                {kept === "yes" ? "It’s on the wall" : "There you are"}
              </h2>
              <p className="mt-1.5 text-[15px] leading-snug text-[#ccd6f5]">{kept === "yes" ? (notice ?? "Kept on this device only, in your gallery.") : (notice && kept === "no" ? notice : "It isn’t kept anywhere yet. That’s up to you.")}</p>
              <div className="mt-4 grid gap-2.5">
                <a className="village-main grid place-items-center" href={shot.url} download="christmas-in-london.png" onClick={() => audio.play("bell", 0.5)}>
                  Save to this device
                </a>
                {kept === "yes" ? (
                  <button className={CALM} onClick={() => leave("gallery")}>
                    See it in the gallery
                  </button>
                ) : (
                  <button className={CALM} disabled={kept === "busy"} onClick={keep}>
                    Hang it in my gallery
                  </button>
                )}
                <button className="h-11 rounded-full text-[15px] font-medium text-[#ccd6f5] underline decoration-[#ccd6f5]/40 underline-offset-4 hover:text-white" onClick={again}>
                  Take another
                </button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="hidden text-[30px] leading-tight text-[#ffdf9f] md:block" style={FANCY}>
                {studio.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 md:mt-4" role="group" aria-label="Who is in the picture">
                {CARDS.map((id) => (
                  <button key={id} aria-label={studio.cards[id]} aria-pressed={!camera && card === id} title={studio.cards[id]} onClick={() => (stop(), setCard(id))} className={`h-[60px] w-12 shrink-0 overflow-hidden rounded-lg border-2 md:h-[76px] md:w-[61px] ${!camera && card === id ? "border-[#ffdf9f]" : "border-white/20 hover:border-white/60"}`}>
                    <Thumb id={id} />
                  </button>
                ))}
                {christmasConfig.enableCamera && (
                  <button className={`flex h-11 items-center gap-2 rounded-full border px-4 text-[15px] font-semibold max-md:ml-auto md:mt-3 md:w-full md:justify-center ${camera ? "border-[#ffdf9f] bg-[#ffdf9f] text-[#0d1632]" : "border-white/35 hover:bg-white/10"}`} aria-pressed={!!camera} disabled={asking} onClick={() => (camera ? stop() : void start())}>
                    <Icon d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4V8ZM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6Z" />
                    {asking ? "Asking…" : camera ? "Turn camera off" : "Use camera"}
                  </button>
                )}
              </div>
              <p role="status" className={`mt-2.5 text-[13.5px] leading-snug ${sorry ? "text-[#ffd0a8]" : "text-[#aebbe4]"}`}>
                {sorry ?? (camera ? "Camera on. The picture stays in this mirror and is never sent anywhere." : christmasConfig.enableCamera && !canAsk() ? "Pick a postcard, or use your camera to be in it yourself. Your browser will ask first, and nothing is sent anywhere." : "Pick a postcard and dress it up.")}
              </p>

              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Decorations">
                <Chip on={look.snow} onClick={() => change({ snow: !look.snow })}>Snow</Chip>
                <Chip on={look.lights} onClick={() => change({ lights: !look.lights })}>Fairy lights</Chip>
                <Chip on={look.holly} onClick={() => change({ holly: !look.holly })}>Holly frame</Chip>
              </div>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Hat">
                {hats.map(([id, label]) => (
                  <Chip key={id} on={look.hat === id} onClick={() => change({ hat: id })}>
                    {label}
                  </Chip>
                ))}
              </div>
              {look.hat !== "none" && fit && !tracker && (
                <div className="mt-1">
                  <button className="min-h-9 text-[13.5px] text-[#ccd6f5] underline decoration-[#ccd6f5]/40 underline-offset-4 hover:text-white" aria-expanded={adjust} onClick={() => setAdjust(!adjust)}>
                    {adjust ? "Done with the hat" : moved ? "Move the hat" : "Drag the hat to move it, or use sliders"}
                  </button>
                  {adjust && (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 pb-1">
                      {([["Left and right", "x", 60, 1020, 5], ["Up and down", "y", 120, 1250, 5], ["Size", "size", 110, 760, 5], ["Tilt", "tilt", -0.8, 0.8, 0.02]] as const).map(([label, key, min, max, step]) => (
                        <label key={key} className="text-[13px] text-[#ccd6f5]">
                          {label}
                          <input type="range" className="block h-7 w-full accent-[#ffcf6a]" min={min} max={max} step={step} value={fit[key]} onChange={(e) => useStudio.setState({ fit: hold({ ...fit, [key]: +e.target.value }) })} />
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <label className="mt-2 block text-[13px] text-[#aebbe4]">
                Words on the picture
                <input value={look.words} maxLength={42} onChange={(e) => change({ words: e.target.value })} className="mt-1 h-11 w-full rounded-xl border border-white/25 bg-white/[0.07] px-3.5 text-base text-white outline-none focus:border-[#ffdf9f]" />
              </label>
            </>
          )}
        </section>
      )}

      {engine && (
        <nav aria-label="Studio controls" className="village-bar village-bar-night pointer-events-auto absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full p-1.5 md:left-[calc(50%-182px)]">
          <Bar label="Back to the living room" icon={<Icon d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5" />} onClick={() => leave("livingRoom")} />
          <Bar label="Back out to Regent Street" icon={<Icon d="M13 4.5h6v15h-6M4.5 12H14M8 8.2 4.2 12 8 15.8" />} onClick={() => leave("london")} />
          <Bar label="To the memory gallery" icon={<Icon d="M4 5h16v14H4V5Zm3 11 3.5-4.5 2.5 3 2-2.2L18 16M15.5 9.3h.01" />} onClick={() => leave("gallery")} />
          {!shot && (
            <button className="village-main" disabled={count > 0} onClick={() => (camera ? setCount(3) : shoot())}>
              Take the picture
            </button>
          )}
        </nav>
      )}
    </div>
  );
}

const CALM = "village-main !bg-[#24407a] hover:!bg-[#2f5296] disabled:opacity-60";
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) => (
  <button aria-pressed={on} onClick={onClick} className={`h-10 rounded-full border px-3.5 text-[14.5px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffdf9f] ${on ? "border-[#ffdf9f] bg-[#ffdf9f] text-[#0d1632]" : "border-white/30 hover:bg-white/10"}`}>
    {children}
  </button>
);
/** The postcard itself, small. */
function Thumb({ id }: { id: CardId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => compose(ref.current!.getContext("2d")!, { video: null, card: id, look: { hat: "none", snow: false, lights: false, holly: false, words: "" }, fit: null, t: 0 }), [id]);
  return <canvas ref={ref} width={144} height={180} className="h-full w-full object-cover" aria-hidden="true" />;
}
