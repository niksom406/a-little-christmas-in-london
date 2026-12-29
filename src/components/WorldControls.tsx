"use client";

import { useState, type PointerEvent, type ReactNode } from "react";
import { audio } from "@/lib/audio";
import { WORLDS, useExperience, type SceneId } from "@/store/experience-store";
import { transitionTo } from "./TransitionManager";

/** Controls shared by the worlds you can walk about in. */

/** Leaves a world for another one. */
export function goTo(scene: SceneId) {
  if (useExperience.getState().transitioning) return;
  audio.play("whoosh");
  // a direct link would otherwise bring them straight back here
  const url = new URL(window.location.href);
  if ((url.searchParams.get("world") ?? "") in WORLDS) {
    url.searchParams.delete("world");
    window.history.replaceState(null, "", url);
  }
  transitionTo(scene);
}

export const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function Bar({ label, icon, onClick, keys, on }: { label: string; icon: ReactNode; onClick: () => void; keys?: string; on?: boolean }) {
  return (
    <button className="village-tool group" aria-label={label} aria-pressed={on} aria-keyshortcuts={keys} onClick={onClick}>
      {icon}
      <span className="village-tip" aria-hidden="true">
        {label}
        {keys && <kbd>{keys}</kbd>}
      </span>
    </button>
  );
}

const REACH = 42; // pixels from the middle to full speed

/** Walking with one thumb: push it the way you want to go. */
export function ThumbStick({ onMove, dark }: { onMove: (x: number, y: number) => void; dark: boolean }) {
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const b = e.currentTarget.getBoundingClientRect();
    const [dx, dy] = [e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2];
    const k = Math.min(1, REACH / (Math.hypot(dx, dy) || 1));
    setAt([dx * k, dy * k]);
    onMove((dx * k) / REACH, (-dy * k) / REACH);
  };
  const rest = () => {
    setAt([0, 0]);
    onMove(0, 0);
  };
  return (
    <div
      aria-hidden="true"
      data-stick
      className={`pointer-events-auto absolute bottom-28 left-6 grid h-32 w-32 touch-none place-items-center rounded-full border-2 ${dark ? "border-white/45 bg-[#101b3a]/35" : "border-white/80 bg-[#26385e]/20"}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={rest}
      onPointerCancel={rest}
    >
      <span className="h-14 w-14 rounded-full bg-white/90 shadow-[0_4px_16px_rgba(10,18,44,0.4)]" style={{ transform: `translate(${at[0]}px, ${at[1]}px)` }} />
    </div>
  );
}
