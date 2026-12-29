"use client";

import { useEffect, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { christmasConfig } from "@/config/christmas-config";
import { hold, useStudio } from "@/features/selfie/studio-store";
import { prefersReducedMotion, type Quality } from "@/lib/device";
import { useFirstTouchSound } from "@/lib/first-touch";
import { useExperience } from "@/store/experience-store";
import { Studio } from "@/worlds/Interiors/Studio";

/** The Winter Studio on Regent Street. Its camera button and filters are StudioOverlay. */
export default function StudioScene({ quality }: { quality: Quality }) {
  const { gl, scene, size, set, get } = useThree();
  const dpr = useThree((s) => s.viewport.dpr);
  const [engine, setEngine] = useState<Studio | null>(null);

  useEffect(() => {
    const before = get().camera;
    const e = new Studio(gl, scene, {
      quality,
      still: prefersReducedMotion(),
      name: christmasConfig.london.places.studio.name,
      onFit: (change) => {
        const { fit } = useStudio.getState();
        if (fit) useStudio.setState({ fit: hold({ ...fit, ...change }) });
      },
      onHat: () => useStudio.setState({ moved: true }),
      track: (video) => useStudio.getState().tracker?.fit(video, performance.now()) ?? null,
    });
    set({ camera: e.camera });
    setEngine(e);
    useStudio.setState({ engine: e });
    if (new URLSearchParams(window.location.search).has("debug")) Object.assign(window, { __studio: e, __studioState: useStudio });
    return () => {
      useStudio.setState({ engine: null, moved: false });
      set({ camera: before });
      e.dispose();
    };
  }, [gl, scene, quality, set, get]);

  useFirstTouchSound(false);
  useEffect(() => engine?.resize(size.width, size.height, dpr), [engine, size, dpr]);
  useFrame((_, dt) => engine?.step(useExperience.getState().transitioning ? 0 : Math.min(dt, 0.05)));
  return <RoomLight />;
}

/** What the baked lamps leave over: a little warmth from everywhere, so no corner is black. */
export function RoomLight() {
  return (
    <>
      <color attach="background" args={["#0a0f20"]} />
      <hemisphereLight args={["#ffdcae", "#4a2c22", 0.85]} />
      <directionalLight position={[2, 5, 6]} intensity={0.7} color="#ffd9a8" />
    </>
  );
}
