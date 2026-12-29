"use client";

import { forwardRef, useEffect, useState, type ReactNode } from "react";

/**
 * A 16:9 box that covers the whole window, like object-fit: cover, but keeps `focus` (0..1 across the frame)
 * in view on narrow screens. Children use % positions, so overlays stay pinned to the picture underneath.
 */
export const Stage = forwardRef<HTMLDivElement, { focus?: number; children: ReactNode; className?: string }>(function Stage(
  { focus = 0.5, children, className = "" },
  ref
) {
  const [vp, setVp] = useState({ w: 1280, h: 720 });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const w = Math.max(vp.w, (vp.h * 16) / 9);
  const h = (w * 9) / 16;
  const left = Math.min(0, Math.max(vp.w - w, vp.w / 2 - focus * w));
  return (
    <div
      ref={ref}
      className={`absolute overflow-hidden ${className}`}
      style={{ width: w, height: h, left, top: (vp.h - h) / 2, transition: "left 0.9s cubic-bezier(0.4,0,0.2,1)" }}
    >
      {children}
    </div>
  );
});
