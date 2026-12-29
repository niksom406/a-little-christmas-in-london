"use client";

import { useEffect, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGallery } from "@/features/gallery/gallery-store";
import { audio } from "@/lib/audio";
import { prefersReducedMotion, type Quality } from "@/lib/device";
import { useFirstTouchSound } from "@/lib/first-touch";
import { useExperience } from "@/store/experience-store";
import { Gallery } from "@/worlds/Interiors/Gallery";
import { RoomLight } from "./StudioScene";

/** The memory gallery. What hangs in it, and the captions, come from GalleryOverlay. */
export default function GalleryScene({ quality }: { quality: Quality }) {
  const { gl, scene, size, set, get } = useThree();
  const dpr = useThree((s) => s.viewport.dpr);
  const [engine, setEngine] = useState<Gallery | null>(null);

  useEffect(() => {
    const before = get().camera;
    const e = new Gallery(gl, scene, {
      quality,
      still: prefersReducedMotion(),
      onPick: (i) => {
        if (i === null) return useGallery.setState((s) => ({ asked: s.asked + 1 }));
        audio.play("swish", 0.5);
        // pressing the picture they are looking at steps back from it
        useGallery.setState((s) => ({ at: s.at === i ? null : i }));
      },
      onHover: (hover) => useGallery.getState().hover !== hover && useGallery.setState({ hover }),
    });
    set({ camera: e.camera });
    setEngine(e);
    useGallery.setState({ engine: e, at: null });
    if (new URLSearchParams(window.location.search).has("debug")) Object.assign(window, { __gallery: e, __galleryState: useGallery });
    return () => {
      useGallery.setState({ engine: null, at: null, hover: undefined });
      set({ camera: before });
      e.dispose();
    };
  }, [gl, scene, quality, set, get]);

  useFirstTouchSound(false);
  useEffect(() => {
    engine?.resize(size.width, size.height, dpr);
    engine?.settle();
  }, [engine, size, dpr]);
  // the first visit counts once they can see the room
  const seen = useExperience((s) => !s.transitioning);
  useEffect(() => {
    if (engine && seen) useExperience.getState().complete("gallery");
  }, [engine, seen]);
  useFrame((_, dt) => engine?.step(useExperience.getState().transitioning ? 0 : Math.min(dt, 0.05)));
  return <RoomLight />;
}
