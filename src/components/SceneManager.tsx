"use client";

import dynamic from "next/dynamic";
import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor, Preload } from "@react-three/drei";
import { EffectComposer, Bloom, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { WORLDS, useExperience } from "@/store/experience-store";
import { LivingRoomScene } from "@/scenes/LivingRoomScene";
import { HomeOverlay } from "@/worlds/ChristmasHome/HomeOverlay";
import { useHome } from "@/worlds/ChristmasHome/home-store";
import { useFilm } from "@/film/film-store";
import { useStage } from "@/store/stage-store";
import { useStockings } from "@/features/stockings/stocking-store";
import { GiftReveal } from "@/features/gifts/GiftReveal";
import { PhotoViewer } from "@/features/photos/PhotoViewer";
import { StockingPanel } from "@/features/stockings/StockingPanel";
import { Navigation } from "./Navigation";
import { ProgressJournal } from "./ProgressJournal";
import { detectQuality, hasWebGL, type Quality } from "@/lib/device";
import { christmasConfig } from "@/config/christmas-config";

// big worlds: their code only loads when somebody goes there
const WinterVillageScene = lazy(() => import("@/scenes/WinterVillageScene"));
const VillageOverlay = dynamic(() => import("@/worlds/WinterVillage/VillageOverlay").then((m) => m.VillageOverlay), { ssr: false });
const LondonScene = lazy(() => import("@/scenes/LondonScene"));
const LondonOverlay = dynamic(() => import("@/worlds/MiniatureLondon/LondonOverlay").then((m) => m.LondonOverlay), { ssr: false });

const StudioScene = lazy(() => import("@/scenes/StudioScene"));
const StudioOverlay = dynamic(() => import("@/features/selfie/StudioOverlay").then((m) => m.StudioOverlay), { ssr: false });
const GalleryScene = lazy(() => import("@/scenes/GalleryScene"));
const GalleryOverlay = dynamic(() => import("@/features/gallery/GalleryOverlay").then((m) => m.GalleryOverlay), { ssr: false });

const FinaleScene = lazy(() => import("@/scenes/FinaleScene"));
const FinaleOverlay = dynamic(() => import("@/worlds/Finale/FinaleOverlay").then((m) => m.FinaleOverlay), { ssr: false });

/**
 * Owns the single WebGL canvas and swaps the active 3D world inside it. It opens over Little London.
 * Heavy worlds are lazy (see WinterVillageScene).
 */
export function SceneManager() {
  const scene = useExperience((s) => s.scene);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [webgl, setWebgl] = useState(true);
  const down = useRef({ x: 0, y: 0 });
  const [maxDpr, setMaxDpr] = useState(1.75); // steps down on machines that can't keep up

  useEffect(() => {
    // ?debug exposes the store for automated tests; ?quality=high|low forces a tier
    const q = new URLSearchParams(window.location.search);
    if (q.has("debug")) Object.assign(window, { __xmas: useExperience, __home: useHome, __film: useFilm, __stage: useStage, __stockings: useStockings });
    const forced = q.get("quality");
    if (forced === "high" || forced === "low") {
      setQuality(forced);
      setWebgl(hasWebGL());
      return;
    }
    setQuality(detectQuality());
    setWebgl(hasWebGL());
  }, []);
  // nothing will ever be drawn: the veil must not wait for it
  useEffect(() => {
    if (!webgl) useExperience.getState().setTransitioning(false);
  }, [webgl]);

  const village = scene === "winterVillage" || scene === "christmasMarket"; // the market is a square in the village
  const world = scene !== "livingRoom" && Object.values(WORLDS).includes(scene); // brings its own engine and controls
  if (!webgl) return <NoWebGLFallback />;
  if (!quality) return <LoadingVeil />;

  return (
    <>
      <div
        className="fixed inset-0"
        aria-label="Interactive 3D Christmas world"
        role="application"
        // a look-around drag or an ornament drop that ends on an object is not a click on it
        onPointerDownCapture={(e) => (down.current = { x: e.clientX, y: e.clientY })}
        onClickCapture={(e) => {
          if (Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 8) e.stopPropagation();
        }}
      >
        <Mend>
        <Canvas
          shadows={quality === "high" || village}
          dpr={[1, quality === "high" && !village ? maxDpr : Math.min(maxDpr, 1.5)]}
          gl={{ antialias: quality === "high", powerPreference: "high-performance" }}
          camera={{ fov: 50, near: 0.1, far: 600, position: [0, 2, 30] }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.05;
            // a phone that runs short of memory takes the picture away: say so, rather than show nothing
            gl.domElement.addEventListener("webglcontextlost", () => gl.domElement.isConnected && useExperience.setState({ broken: true }));
          }}
          onPointerMissed={() => useExperience.getState().setPrompt(null)}
        >
          <Suspense fallback={null}>
            {scene === "livingRoom" && <LivingRoomScene quality={quality} />}
            {village && <WinterVillageScene quality={quality} />}
            {scene === "london" && <LondonScene quality={quality} />}
            {scene === "selfie" && <StudioScene quality={quality} />}
            {scene === "gallery" && <GalleryScene quality={quality} />}
            {scene === "finale" && <FinaleScene quality={quality} />}
            {!world && <Preload all />}
            <LiftVeil key={scene} />
          </Suspense>
          {/* the village draws itself with passes of its own */}
          {!village && <EffectComposer multisampling={quality === "high" ? 4 : 2} enableNormalPass={false}>
            <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={quality === "high" ? 1.1 : 0.8} radius={0.75} />
            {/* indoors the light of a fire falls on everything: colours roll off softly instead of clipping to orange */}
            {scene === "livingRoom" ? <ToneMapping mode={ToneMappingMode.ACES_FILMIC} /> : <></>}
            <Vignette eskil={false} offset={0.25} darkness={scene === "livingRoom" ? 0.6 : 0.75} />
          </EffectComposer>}
          {/* a steady 30 is what a phone saving power allows, not a struggle: going blurry would not make it faster */}
          <PerformanceMonitor key={scene} bounds={world ? () => [27, 50] : undefined} onDecline={() => setMaxDpr((d) => Math.max(1, d - 0.25))} />
        </Canvas>
        </Mend>
      </div>

      {scene === "livingRoom" && (
        <>
          <HomeOverlay />
          <StockingPanel />
          <PhotoViewer />
        </>
      )}
      {village && <VillageOverlay />}
      {scene === "london" && <LondonOverlay />}
      {scene === "selfie" && <StudioOverlay />}
      {scene === "gallery" && <GalleryOverlay />}
      {scene === "finale" && <FinaleOverlay />}
      <Navigation />
      <GiftReveal />
      <ProgressJournal />
    </>
  );
}

/** Lives in the canvas beside each world: lifts the veil once that world is drawing smoothly, not on a guess. */
function LiftVeil() {
  const seen = useRef({ frames: 0, smooth: 0, time: 0 });
  useFrame((_, dt) => {
    const s = seen.current;
    if (!useExperience.getState().transitioning) return void (s.frames = s.smooth = s.time = 0);
    s.frames++;
    s.time += dt;
    s.smooth = dt < 0.3 ? s.smooth + 1 : 0;
    // a slow device never gets smooth; once it has really been drawing for a while, let them in
    if (s.smooth >= 8 || (s.frames >= 6 && s.time > 4)) useExperience.getState().setTransitioning(false);
  });
  return null;
}

/** A world that cannot be loaded or built must not leave the visitor behind the veil: TransitionManager offers another try. */
class Mend extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    useExperience.setState({ broken: true });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function LoadingVeil() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#101A32]">
      <div className="xmas-loader" aria-label="Loading" />
    </div>
  );
}

/** Graceful fallback for devices that cannot run WebGL. */
function NoWebGLFallback() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#101A32] px-6 text-center text-[#F0E6D4]">
      <p className="font-serif text-4xl italic text-[#F7F5F0]">{christmasConfig.intro.line1}</p>
      <p className="mt-3 font-serif text-2xl text-[#F4D9A0]">{christmasConfig.intro.line2}</p>
      <p className="mx-auto mt-10 max-w-md whitespace-pre-line font-serif text-lg leading-relaxed">{christmasConfig.finalMessage}</p>
      <p className="mt-10 text-sm opacity-70">
        This device can’t show the 3D Christmas world. Try opening it on a recent phone, tablet or computer browser.
      </p>
    </main>
  );
}
