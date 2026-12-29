"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { transitionTo } from "@/components/TransitionManager";
import { goTo } from "@/components/WorldControls";
import { christmasConfig } from "@/config/christmas-config";
import { audio } from "@/lib/audio";
import { prefersReducedMotion, type Quality } from "@/lib/device";
import { useFirstTouchSound } from "@/lib/first-touch";
import { useAvatar } from "@/features/avatar/avatar-store";
import { useExperience } from "@/store/experience-store";
import { LONDON_START, useLondon } from "@/store/london-store";
import { London, type LondonSound } from "@/worlds/MiniatureLondon/London";

const { london } = christmasConfig;
const play: Record<LondonSound, (level: number) => void> = {
  step: (l) => audio.play("step", l),
  bell: (l) => audio.play("bell", l),
  lever: () => (audio.play("thud"), window.setTimeout(() => audio.play("whoosh", 0.7), 380)),
  lights: (l) => audio.play("sparkle", l),
  finale: () => (audio.play("bell"), [900, 1700, 2500].forEach((t) => window.setTimeout(() => audio.play(t === 1700 ? "sparkle" : "bell", 0.8), t))),
  ring: () => [0, 260, 900, 1160].forEach((t) => window.setTimeout(() => audio.play("bell", 0.4), t)),
  turn: (l) => audio.play("swish", l),
  horn: () => audio.play("jingle", 0.6),
  dim: () => audio.play("whoosh", 0.5),
  latch: () => audio.play("pop", 0.45),
  door: () => (audio.play("thud", 0.5), window.setTimeout(() => audio.play("jingle", 0.45), 220)),
  shut: () => audio.play("thud", 0.35),
};

/** London inside the snow globe. The engine brings its own camera and is drawn by the shared London effects. */
export default function LondonScene({ quality }: { quality: Quality }) {
  const { gl, scene, size, set, get } = useThree();
  const dpr = useThree((s) => s.viewport.dpr);
  const [engine, setEngine] = useState<London | null>(null);
  const high = quality === "high";

  useEffect(() => {
    const before = get().camera;
    const { lit, from } = useLondon.getState();
    useLondon.setState(LONDON_START);
    const e = new London(gl, scene, {
      quality,
      still: prefersReducedMotion(),
      lit,
      from,
      who: useAvatar.getState().who,
      names: { shops: london.shops, carnaby: london.districts.carnaby.name, studio: london.places.studio.name, gallery: london.places.gallery.name, huts: london.huts },
      onChange: (s) => useLondon.setState(s),
      onLight: (id) => useLondon.getState().lightUp(id),
      onSound: (n, level = 0.8) => play[n](level),
      onEnter: (id) => {
        if (useExperience.getState().transitioning) return;
        if (id === "home") return goTo("livingRoom");
        audio.play("whoosh");
        useLondon.setState({ from: id });
        transitionTo(id === "studio" ? "selfie" : "gallery");
      },
    });
    set({ camera: e.camera });
    setEngine(e);
    useLondon.setState({ engine: e });
    if (new URLSearchParams(window.location.search).has("debug")) Object.assign(window, { __london: e, __londonState: useLondon });
    return () => {
      useLondon.setState({ engine: null });
      set({ camera: before });
      e.dispose();
    };
  }, [gl, scene, quality, set, get]);

  useFirstTouchSound(true);
  useEffect(() => engine?.resize(size.width, size.height, dpr), [engine, size, dpr]);

  const frames = useRef(0);
  useFrame((_, dt) => {
    // the door they came out of has been used by now; the next visit starts from outside again
    if (frames.current === 1) useLondon.setState({ from: null });
    if (++frames.current === 3 || frames.current === 20) gl.shadowMap.needsUpdate = true;
    // everything holds still behind the veil, except the way in at home: we are still walking as it closes
    engine?.step(useExperience.getState().transitioning && useLondon.getState().mode !== "home" ? 0 : Math.min(dt, 0.05));
  });

  return <LondonLight high={high} />;
}

/** Dusk over the city: the same light whether you walk through it or watch the ending. */
export function LondonLight({ high }: { high: boolean }) {
  return (
    <>
      <color attach="background" args={["#0a0508"]} />
      <fogExp2 attach="fog" args={["#161b36", 0.0066]} />
      <ambientLight intensity={0.3} color="#7f86b8" />
      <hemisphereLight args={["#6478c0", "#2a2438", 0.52]} />
      <directionalLight
        position={[-60, 70, 38]}
        intensity={0.6}
        color="#a8bcff"
        castShadow={high}
        shadow-mapSize={[3072, 3072]}
        shadow-camera-left={-92}
        shadow-camera-right={92}
        shadow-camera-top={92}
        shadow-camera-bottom={-92}
        shadow-camera-near={5}
        shadow-camera-far={230}
        shadow-bias={-0.0008}
        shadow-normalBias={0.09}
      />
    </>
  );
}
