"use client";

import { useEffect, useRef } from "react";
import bulbSpots from "./room-bulbs.json";

/** Window panes with a view of the sky: x, y, width, height. */
const PANES = [[0.283, 0.14, 0.095, 0.39], [0.404, 0.16, 0.083, 0.37]];
/** The flames, looping, and a soft edge so they melt into the picture. */
const FLAMES = { left: "81.5%", top: "47%", width: "13.44%", height: "33.06%" };
const MASK = "radial-gradient(ellipse 50% 50% at 50% 52%, #000 62%, transparent 100%)";

/** What keeps moving in the room: flames, the bulbs on the shelves and mantel, snow beyond the glass. The picture itself never moves. */
export function Alive({ calm }: { calm: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (calm) return;
    const c = ref.current!;
    const g = c.getContext("2d")!;
    c.width = 1920;
    c.height = 1080;
    const bulbs = bulbSpots.map(([x, y]) => ({ x: x * 1920, y: y * 1080, a: Math.random() * 7, s: 0.7 + Math.random() * 1.8 }));
    const panes = PANES.map((p) => ({ x: p[0] * 1920, y: p[1] * 1080, w: p[2] * 1920, h: p[3] * 1080, f: Array.from({ length: 38 }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 1.6, v: 0.05 + Math.random() * 0.07, d: Math.random() * 6 })) }));
    const dot = document.createElement("canvas");
    dot.width = dot.height = 48;
    const dg = dot.getContext("2d")!;
    const q = dg.createRadialGradient(24, 24, 0, 24, 24, 24);
    q.addColorStop(0, "rgba(255,236,190,1)");
    q.addColorStop(0.25, "rgba(255,190,100,0.55)");
    q.addColorStop(1, "rgba(255,150,60,0)");
    dg.fillStyle = q;
    dg.fillRect(0, 0, 48, 48);
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      g.clearRect(0, 0, 1920, 1080);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "#fff";
      for (const p of panes)
        for (const f of p.f) {
          f.y = (f.y + f.v * dt) % 1;
          g.globalAlpha = 0.75 * Math.min(1, f.y * 8, (1 - f.y) * 5);
          g.beginPath();
          g.arc(p.x + ((f.x + Math.sin(t * 0.6 + f.d) * 0.02 + 1) % 1) * p.w, p.y + f.y * p.h, f.r, 0, 7);
          g.fill();
        }
      g.globalCompositeOperation = "lighter";
      for (const b of bulbs) {
        const k = Math.max(0, Math.sin(t * b.s + b.a)) ** 3;
        g.globalAlpha = k * 0.8;
        const r = 12 + k * 12;
        g.drawImage(dot, b.x - r, b.y - r, r * 2, r * 2);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [calm]);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <video src="/scenes/fire.mp4" autoPlay={!calm} loop muted playsInline className="xmas-arrive absolute object-fill" style={{ ...FLAMES, maskImage: MASK, WebkitMaskImage: MASK }} />
      <div className="xmas-firelight absolute inset-0 mix-blend-soft-light" style={{ background: "radial-gradient(circle at 88% 64%, rgba(255,170,80,0.7), rgba(255,140,50,0) 45%)" }} />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
