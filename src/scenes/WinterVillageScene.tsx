"use client";

import { useEffect, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { christmasConfig } from "@/config/christmas-config";
import { audio } from "@/lib/audio";
import { prefersReducedMotion, type Quality } from "@/lib/device";
import { useFirstTouchSound } from "@/lib/first-touch";
import { useExperience } from "@/store/experience-store";
import { MARKET_START, useMarket } from "@/store/market-store";
import { START, useVillage } from "@/store/village-store";
import type { MarketSound } from "@/worlds/ChristmasMarket/Market";
import { Village } from "@/worlds/WinterVillage/Village";

const { village } = christmasConfig;
const SOUND = { lights: "sparkle", gift: "jingle", land: "jingle", knock: "pop", star: "bell", block: "thud", paint: "swish", tree: "whoosh", step: "step", whistle: "whistle" } as const;
const MARKET_SOUND: Record<MarketSound, (level: number) => void> = {
  step: (l) => audio.play("step", l),
  glide: (l) => audio.play("glide", l),
  pop: (l) => audio.play("pop", l),
  bell: (l) => audio.play("bell", l),
  sparkle: (l) => audio.play("sparkle", l),
  whistle: (l) => audio.play("whistle", l),
  lid: () => (audio.play("ribbon"), window.setTimeout(() => audio.play("sparkle"), 480)),
  hats: () => audio.play("swish"),
  lantern: () => audio.play("flare", 0.6),
  music: () => audio.carol(),
  turn: (l) => audio.play("swish", l),
};

/**
 * The winter village as a world of the shared canvas, with the Christmas market inside it. The engine brings its own
 * camera and its own finishing passes (soft contact shadows, bloom), so it draws the frame itself: priority 1 below.
 * `christmasMarket` and `winterVillage` are two places in this one world: which of them the site thinks it is at follows the visitor.
 */
export default function WinterVillageScene({ quality }: { quality: Quality }) {
  const { gl, scene, size, set, get } = useThree();
  const dpr = useThree((s) => s.viewport.dpr);
  const [engine, setEngine] = useState<Village | null>(null);

  useEffect(() => {
    const before = get().camera;
    const toMarket = useExperience.getState().scene === "christmasMarket";
    useVillage.setState(START);
    useMarket.setState(MARKET_START);
    const v = new Village(gl, scene, {
      quality,
      calm: toMarket || useVillage.getState().built, // it builds itself once; later visits find it standing
      still: prefersReducedMotion(),
      signs: { shops: village.shops.map((s) => s.name), inn: village.places.inn.name, workshop: village.places.workshop.name, station: village.name },
      onChange: (s) => {
        useVillage.setState(s);
        // whoever came straight to the market has not seen the village build itself yet
        if (!s.opening && !toMarket) useVillage.setState({ built: true });
        const here = s.mode === "market" ? "christmasMarket" : "winterVillage";
        const at = useExperience.getState().scene;
        if (at !== here && (at === "winterVillage" || (at === "christmasMarket" && useVillage.getState().engine))) useExperience.getState().goTo(here);
      },
      onSound: (n, level) => audio.play(SOUND[n], level ?? (n === "gift" ? 0.4 : 0.8)),
      onRode: () => useExperience.getState().complete("train"),
      market: {
        onChange: (s) => useMarket.setState(s),
        onSound: (n, level = 0.8) => MARKET_SOUND[n](level),
        onRode: (r) => {
          useMarket.getState().rode(r);
          audio.play("coin");
        },
        onSay: (who) => useMarket.setState({ says: who }),
      },
    });
    set({ camera: v.camera });
    if (toMarket) v.toMarket(true);
    setEngine(v);
    useVillage.setState({ engine: v });
    useMarket.setState({ engine: v.market });
    if (new URLSearchParams(window.location.search).has("debug")) Object.assign(window, { __village: v, __villageState: useVillage, __market: v.market, __marketState: useMarket });
    return () => {
      useVillage.setState({ engine: null });
      useMarket.setState({ engine: null, says: null });
      set({ camera: before });
      v.dispose();
    };
  }, [gl, scene, quality, set, get]);

  useFirstTouchSound(true);

  useEffect(() => engine?.resize(size.width, size.height, dpr), [engine, size, dpr]);

  useFrame((_, dt) => {
    // time stands still behind the veil, so nobody misses the first blocks
    engine?.step(useExperience.getState().transitioning ? 0 : Math.min(dt, 0.05));
    engine?.draw(dt);
  }, 1);
  return null;
}
