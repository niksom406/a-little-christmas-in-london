"use client";

import { audio } from "@/lib/audio";
import { useExperience } from "@/store/experience-store";
import { useFilm } from "./film-store";
import spots from "./room-spots.json";

const pct = (v: number) => `${v * 100}%`;
const NAMES: Record<keyof typeof spots, string> = {
  table: "the candle on the table",
  glass: "the candle in the glass",
  left: "the candle by the mirror",
  front: "the little candle",
  back: "the candle behind it",
  tall: "the tall candle",
};

/** Six candles: click one to light it, click again to put it out. The picture has them unlit; burning wax fades in on top. */
export function Candles() {
  const { candles, toggleCandle } = useFilm();
  const setPrompt = useExperience((s) => s.setPrompt);
  return (Object.keys(spots) as (keyof typeof spots)[]).map((id, i) => {
    const { box, flame, wax } = spots[id];
    const lit = candles.includes(id);
    const hint = (on: boolean) => setPrompt(on ? "Click to put the candle out" : "Click to light the candle");
    const w = flame[2];
    return (
      <div key={id}>
        <div className="pointer-events-none absolute inset-0 transition-opacity duration-500" style={{ opacity: lit ? 1 : 0 }} aria-hidden="true">
          {/* its light on everything around */}
          <div
            className="xmas-candle-glow absolute rounded-full mix-blend-screen"
            style={{ left: pct(flame[0] - w * 11), top: pct(flame[1] - w * 1.78 * 11.5), width: pct(w * 22), height: pct(w * 1.78 * 22), animationDelay: `${-i * 0.7}s`, background: "radial-gradient(circle, rgba(255,190,100,0.55), rgba(255,140,50,0.16) 35%, transparent 68%)" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element -- a patch of the picture */}
          <img src={`/scenes/candle_${id}.webp`} alt="" draggable={false} className="absolute max-w-none" style={{ left: pct(box[0]), top: pct(box[1]), width: pct(box[2]), height: pct(box[3]) }} />
          <div className="xmas-flame absolute" style={{ left: pct(flame[0] - w / 2), top: pct(flame[1] - w * 1.78 * 2.5), width: pct(w), height: pct(w * 1.78 * 2.6), animationDelay: `${-i * 0.37}s` }} />
        </div>
        <button
          className="absolute rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D9A0]"
          style={{ left: pct(wax[0] - 0.003), top: pct(wax[1] - 0.012), width: pct(wax[2] + 0.006), height: pct(wax[3] + 0.014) }}
          aria-pressed={lit}
          aria-label={`${lit ? "Put out" : "Light"} ${NAMES[id]}`}
          onMouseEnter={() => hint(lit)}
          onMouseLeave={() => setPrompt(null)}
          onClick={(e) => {
            e.stopPropagation();
            toggleCandle(id);
            audio.play(lit ? "swish" : "flare", 0.35);
            hint(!lit);
          }}
        />
      </div>
    );
  });
}
