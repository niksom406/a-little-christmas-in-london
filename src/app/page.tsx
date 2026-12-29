"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { TransitionManager } from "@/components/TransitionManager";
import { WORLDS, useExperience } from "@/store/experience-store";
import { useLondon } from "@/store/london-store";

const loading = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-[#101A32]">
    <div className="xmas-loader" aria-label="Loading" />
  </div>
);
const SceneManager = dynamic(() => import("@/components/SceneManager").then((m) => m.SceneManager), { ssr: false, loading });

/** Everything is one 3D world. It opens over Little London; /?world=<name> goes straight to one of the others. */
export default function Home() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("world");
    let scene = asked && Object.hasOwn(WORLDS, asked) ? WORLDS[asked] : null;
    // a link to the ending only works for somebody who has opened every present
    if (scene === "finale" && !useExperience.getState().completed.includes("presents")) scene = null;
    if (!scene) useLondon.setState({ from: "welcome" });
    useExperience.setState({ scene: scene ?? "london", transitioning: true }); // the veil waits for it
    setReady(true);
  }, []);
  if (!ready) return loading();
  return (
    <>
      <SceneManager />
      <TransitionManager />
    </>
  );
}
