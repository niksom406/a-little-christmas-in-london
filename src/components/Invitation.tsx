"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { rng } from "@/lib/materials";

/** "Christmas is waiting for you…": the first word large, all of it in glowing gold italic. */
export function GoldTitle({ text }: { text: string }) {
  const cut = text.indexOf(" ");
  const head = cut > 0 ? text.slice(0, cut) : text;
  const tail = cut > 0 ? text.slice(cut + 1) : "";
  return (
    <motion.p
      initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ delay: 2.2, duration: 2.2, ease: "easeOut" }}
      className="xmas-gold relative mt-2 font-serif italic leading-[0.95]"
    >
      <span className="block text-[4.4rem] font-semibold sm:text-[7.5rem]">{head}</span>
      {tail && <span className="block text-3xl font-semibold sm:text-5xl">{tail}</span>}
    </motion.p>
  );
}

/** Lush SVG garland: hundreds of needles, baubles, warm bulbs and two satin bows. Deterministic. */
export function FestiveGarland({ branch = true }: { branch?: boolean }) {
  const art = useMemo(() => {
    const r = rng(404);
    const path = (t: number) => {
      const x = -40 + t * 1080;
      return [x, 18 + Math.sin(t * Math.PI * 2) ** 2 * 46 + Math.sin(t * 31) * 3] as const;
    };
    const greens = ["#0f3524", "#14422d", "#1b5538", "#236444", "#0b2a1c"];
    const needles = Array.from({ length: 900 }, () => {
      const [x, y] = path(r());
      const a = r() * Math.PI * 2;
      const l = 14 + r() * 18;
      const ox = x + (r() - 0.5) * 30;
      const oy = y + (r() - 0.5) * 26;
      return { x1: ox, y1: oy, x2: ox + Math.cos(a) * l, y2: oy + Math.sin(a) * l, c: greens[Math.floor(r() * greens.length)], w: 2 + r() * 2.5 };
    });
    const bulbs = Array.from({ length: 26 }, (_, i) => {
      const [x, y] = path((i + 0.5) / 26);
      return { x, y: y + (i % 2 ? 10 : -6), red: i % 4 === 1 };
    });
    const baubles = Array.from({ length: 9 }, (_, i) => {
      const [x, y] = path((i + 0.3) / 9);
      return { x: x + 12, y: y + 22, c: i % 2 ? "#E8BD75" : "#b3182b", r: 9 + (i % 3) * 3 };
    });
    // a snowy branch for the lower corner
    const branch = Array.from({ length: 160 }, () => {
      const t = r();
      const x = 1000 - t * 300;
      const y = 380 - t * 70 + (r() - 0.5) * 20;
      const a = -Math.PI / 2 + (r() - 0.5) * 2.6;
      const l = 12 + r() * 14;
      return { x1: x, y1: y, x2: x + Math.cos(a) * l, y2: y + Math.sin(a) * l, c: greens[Math.floor(r() * 4)], w: 2 + r() * 2 };
    });
    return { needles, bulbs, baubles, branch, bows: [path(0.25), path(0.75)] };
  }, []);
  return (
    <>
    <motion.svg
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 1.8, ease: "easeOut" }}
      viewBox="0 0 1000 400"
      className="pointer-events-none fixed left-1/2 top-0 z-10 w-[max(100vw,760px)] -translate-x-1/2 drop-shadow-[0_6px_14px_rgba(0,0,0,0.6)]"
      style={{ height: "auto", maxHeight: "100vh" }}
      preserveAspectRatio="xMidYMin meet"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="xg-bulb">
          <stop offset="0" stopColor="#fff6dc" />
          <stop offset="0.25" stopColor="#ffd590" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff9b45" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="xg-red" cx="0.35" cy="0.3">
          <stop offset="0" stopColor="#ff9aa3" />
          <stop offset="0.4" stopColor="#b3182b" />
          <stop offset="1" stopColor="#4a0610" />
        </radialGradient>
        <radialGradient id="xg-gold" cx="0.35" cy="0.3">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset="0.45" stopColor="#E8BD75" />
          <stop offset="1" stopColor="#6b4a14" />
        </radialGradient>
      </defs>
      <g strokeLinecap="round">
        {art.needles.map((n, i) => (
          <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke={n.c} strokeWidth={n.w} />
        ))}
      </g>
      {art.baubles.map((b, i) => (
        <g key={i}>
          <line x1={b.x} y1={b.y - b.r - 10} x2={b.x} y2={b.y - b.r} stroke="#E8BD75" strokeWidth="1" />
          <circle cx={b.x} cy={b.y} r={b.r} fill={b.c === "#E8BD75" ? "url(#xg-gold)" : "url(#xg-red)"} />
        </g>
      ))}
      {art.bulbs.map((b, i) => (
        <g key={i} className="xmas-twinkle" style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}>
          <circle cx={b.x} cy={b.y} r="16" fill="url(#xg-bulb)" opacity="0.7" />
          <circle cx={b.x} cy={b.y} r="3.6" fill={b.red ? "#ff9aa3" : "#fff3d0"} />
        </g>
      ))}
      {art.bows.map(([x, y], i) => (
        <g key={i} transform={`translate(${x},${y + 4}) scale(1.25)`}>
          <path d="M0,0 C-26,-18 -42,6 -15,12 Z" fill="#A92332" />
          <path d="M0,0 C26,-18 42,6 15,12 Z" fill="#A92332" />
          <path d="M-3,4 L-17,38 L-5,30 Z" fill="#7e1420" />
          <path d="M3,4 L17,38 L5,30 Z" fill="#7e1420" />
          <circle cx="0" cy="2" r="6" fill="#c92d3e" stroke="#E8BD75" strokeWidth="1" />
        </g>
      ))}
    </motion.svg>
    {/* snowy branch reaching into the lower corner (wide screens) */}
    {branch && <motion.svg
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 1.2, duration: 2, ease: "easeOut" }}
      viewBox="690 270 330 140"
      className="pointer-events-none fixed bottom-0 right-0 z-10 hidden w-[34vw] drop-shadow-[0_6px_14px_rgba(0,0,0,0.6)] landscape:block"
      aria-hidden="true"
    >
      <g strokeLinecap="round">
        {art.branch.map((n, i) => (
          <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke={n.c} strokeWidth={n.w} />
        ))}
      </g>
      {[0.08, 0.17, 0.3, 0.42, 0.55, 0.7, 0.82].map((t, i) => (
        <ellipse key={t} cx={1000 - t * 300} cy={366 - t * 70 + (i % 2) * 4} rx={8 + (i % 3) * 5} ry={4 + (i % 2) * 2} fill="#f6f8fc" opacity="0.95" />
      ))}
      {[0.2, 0.24, 0.55].map((t, i) => (
        <circle key={i} cx={1000 - t * 300 + i * 4} cy={384 - t * 70} r="5" fill="url(#xg-red2)" />
      ))}
      <defs>
        <radialGradient id="xg-red2" cx="0.35" cy="0.3">
          <stop offset="0" stopColor="#ff9aa3" />
          <stop offset="0.4" stopColor="#b3182b" />
          <stop offset="1" stopColor="#4a0610" />
        </radialGradient>
      </defs>
    </motion.svg>}
    </>
  );
}
