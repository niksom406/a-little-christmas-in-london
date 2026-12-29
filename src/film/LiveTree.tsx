"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { christmasConfig } from "@/config/christmas-config";
import { usePhotos } from "@/features/photos/photo-store";
import { useExperience } from "@/store/experience-store";
import { detectQuality, prefersReducedMotion } from "@/lib/device";
import { useFilm } from "./film-store";
import { BOX } from "./room-view";
import type { TreeScene } from "./three/tree3d";

/** The 3D tree with everything the visitor hung on it, the chosen lights and the presents. Same model in the room and on its own page. */
export function LiveTree({ view, scene, hidden, onReady }: { view: "room" | "page"; scene: RefObject<TreeScene | null>; hidden?: string; onReady?: (s: TreeScene) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const [tree, setTree] = useState<TreeScene | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [failed, setFailed] = useState(false);
  const { ornaments, lights } = useFilm();
  const { photos, load } = usePhotos();
  const openedGifts = useExperience((s) => s.openedGifts);
  const ready = useRef(onReady);
  useEffect(() => void load(), [load]);

  useEffect(() => {
    let made: TreeScene | null = null;
    let gone = false;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    canvas.addEventListener("webglcontextlost", () => !gone && setDrawn(false));
    import("./three/tree3d")
      .then(({ TreeScene }) => {
        if (gone || !holder.current) return;
        holder.current.append(canvas);
        made = new TreeScene(canvas, { view, quality: detectQuality(), calm: prefersReducedMotion(), onFirstFrame: () => !gone && setDrawn(true) });
        made.turn = useFilm.getState().turn;
        scene.current = made;
        setTree(made);
        ready.current?.(made);
      })
      .catch(() => !gone && setFailed(true)); // no WebGL: the picture of the tree stays
    const fit = () => view === "room" && made?.resize();
    window.addEventListener("resize", fit);
    return () => {
      gone = true;
      window.removeEventListener("resize", fit);
      scene.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [view, scene]);

  useEffect(() => tree?.setLights(lights), [tree, lights]);
  useEffect(() => tree?.setHung(ornaments, (id) => photos.find((p) => p.id === id)?.url, hidden), [tree, ornaments, photos, hidden]);
  useEffect(() => {
    tree?.setGifts(christmasConfig.gifts.map((g) => ({ id: g.id, wrap: g.wrapColor, ribbon: g.ribbonColor, open: openedGifts.includes(g.id) })));
  }, [tree, openedGifts]);

  const box = view === "room" ? { left: `${BOX.x * 100}%`, top: `${BOX.y * 100}%`, width: `${BOX.w * 100}%`, height: `${BOX.h * 100}%` } : { inset: 0 };
  return (
    <div className="pointer-events-none absolute" style={box}>
      {view === "room" && (
        // eslint-disable-next-line @next/next/no-img-element -- the same tree as a picture, until the live one has drawn
        <img src="/ornaments/tree.webp" alt="" draggable={false} className="absolute inset-0 h-full w-full transition-opacity duration-500" style={{ opacity: drawn ? 0 : 1 }} />
      )}
      {view === "page" && failed && <p className="absolute left-6 top-1/3 max-w-xs font-serif text-lg text-[#F4D9A0]">This browser can’t show the 3D tree. Try turning on graphics acceleration, or another browser.</p>}
      <div ref={holder} className="absolute inset-0 transition-opacity duration-500" style={{ opacity: drawn ? 1 : 0 }} />
    </div>
  );
}
