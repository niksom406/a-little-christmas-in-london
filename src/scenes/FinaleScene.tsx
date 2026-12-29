"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { christmasConfig } from "@/config/christmas-config";
import { usePhotos } from "@/features/photos/photo-store";
import { useFilm } from "@/film/film-store";
import { audio } from "@/lib/audio";
import { prefersReducedMotion, type Quality } from "@/lib/device";
import { useFirstTouchSound } from "@/lib/first-touch";
import { useExperience } from "@/store/experience-store";
import { useFinale } from "@/store/finale-store";
import { Finale } from "@/worlds/Finale/Finale";
import { myStockings, myTree } from "@/worlds/Finale/keepsakes";
import type { Cue } from "@/worlds/Finale/timeline";
import { LondonLight } from "./LondonScene";

const { london, gifts } = christmasConfig;
const later = (ms: number, f: () => void) => window.setTimeout(f, ms);
const CUES: Record<Cue, () => void> = {
  fire: () => (audio.play("flare", 0.7), audio.play("crackle")),
  candles: () => [0, 420, 900, 1500].forEach((ms, i) => later(ms, () => audio.play(i % 2 ? "pop" : "sparkle", 0.35))),
  city: () => (audio.play("bell", 0.7), later(1400, () => audio.play("sparkle", 0.6)), later(2600, () => audio.play("bell", 0.45))),
  move: () => audio.play("swish", 0.4),
  photo: () => audio.play("sparkle", 0.5),
  gift: () => audio.play("jingle", 0.5),
  leave: () => (audio.play("whoosh", 0.6), later(1200, () => audio.carol())),
  glass: () => audio.play("ornament", 0.8),
  last: () => [0, 900, 1800].forEach((ms) => later(ms, () => audio.play("bell", 0.8))),
};

/** The ending. The engine brings its own camera and is drawn by the shared London effects. */
export default function FinaleScene({ quality }: { quality: Quality }) {
  const { gl, scene, size, set, get } = useThree();
  const dpr = useThree((s) => s.viewport.dpr);
  const [engine, setEngine] = useState<Finale | null>(null);

  useEffect(() => {
    const before = get().camera;
    const me = useExperience.getState();
    const film = useFilm.getState();
    const e = new Finale(gl, scene, {
      quality,
      still: prefersReducedMotion(),
      names: { shops: london.shops, carnaby: london.districts.carnaby.name, studio: london.places.studio.name, gallery: london.places.gallery.name, huts: london.huts },
      tree: { ...myTree(film, me.ornaments), lights: { ...film.lights, on: true } },
      gifts: gifts.map((g) => ({ id: g.id, wrap: g.wrapColor, ribbon: g.ribbonColor, open: me.openedGifts.includes(g.id) })),
      stockings: myStockings(me.stockings),
      onBeat: (beat) => useFinale.setState({ beat }),
      onCue: (c) => CUES[c](),
    });
    set({ camera: e.london.camera });
    setEngine(e);
    useFinale.setState({ engine: e });
    if (new URLSearchParams(window.location.search).has("debug")) Object.assign(window, { __finale: e, __finaleState: useFinale });
    return () => {
      useFinale.setState({ engine: null, beat: null });
      set({ camera: before });
      e.dispose();
    };
  }, [gl, scene, quality, set, get]);

  // a photograph the visitor has deleted since leaves an empty print; the rest is there regardless
  useEffect(() => {
    const { load } = usePhotos.getState();
    if (engine) void load().then(() => useFinale.getState().engine === engine && engine.photosReady((id) => usePhotos.getState().photos.find((p) => p.id === id)?.url));
  }, [engine]);
  useFirstTouchSound(false);
  useEffect(() => engine?.resize(size.width, size.height, dpr), [engine, size, dpr]);

  const frames = useRef(0);
  useFrame((_, dt) => {
    if (++frames.current === 3 || frames.current === 20) gl.shadowMap.needsUpdate = true;
    engine?.step(useExperience.getState().transitioning ? 0 : Math.min(dt, 0.05));
  });
  return <LondonLight high={quality === "high"} />;
}
