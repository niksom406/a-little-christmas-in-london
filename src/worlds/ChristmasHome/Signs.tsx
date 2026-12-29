"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { christmasConfig } from "@/config/christmas-config";
import { useExperience, type ActivityId } from "@/store/experience-store";
import { actions } from "./actions";
import { useHome } from "./home-store";
import { DOOR, GLOBE, ROOM, TREE, WINDOW, fromFire, type V3 } from "./plan";

const { labels } = christmasConfig.home;
/** Small gold signs on what can be done, and where in the room each one hangs. HomeOverlay draws them. */
export const LABELS: { at: V3; text: string; icon: string; tap: () => void; done?: ActivityId }[] = [
  { at: [TREE.x - 0.75, 2.85, TREE.z + 1.3], text: labels.tree, icon: "🎄", tap: () => useHome.getState().go("tree"), done: "tree" },
  { at: fromFire([0, 2.05, 0.95]), text: labels.stockings, icon: "🧦", tap: () => useHome.getState().go("fire"), done: "stockings" },
  { at: fromFire([0, 0.75, 0.9]), text: labels.fire, icon: "🔥", tap: () => actions.get("fire")?.() },
  { at: [2.5, 0.85, -2.4], text: labels.gifts, icon: "🎁", tap: () => useHome.getState().go("gifts"), done: "presents" },
  { at: [GLOBE[0], GLOBE[1] + 0.95, GLOBE[2]], text: labels.globe, icon: "❄", tap: () => actions.get("globe")?.(), done: "snowGlobe" },
  { at: [(WINDOW.x0 + WINDOW.x1) / 2, 3.2, ROOM.z0 + 0.3], text: labels.window, icon: "🎡", tap: () => actions.get("window")?.(), done: "lightUpLondon" },
  { at: [DOOR.x, 3.1, ROOM.z0 + 0.3], text: labels.door, icon: "🚪", tap: () => actions.get("door")?.() },
];
const signs: (HTMLButtonElement | null)[] = [];
const P = new THREE.Vector3();

/** In the canvas: keeps each sign over its place in the room. */
export function Signs() {
  useFrame(({ camera, size }) => {
    LABELS.forEach((l, i) => {
      const el = signs[i];
      if (!el) return;
      P.set(...l.at).project(camera);
      const out = P.z > 1 || Math.abs(P.x) > 0.98 || Math.abs(P.y) > 0.95;
      el.style.visibility = out ? "hidden" : "visible";
      if (out) return;
      // a sign near the edge stays whole
      const half = el.offsetWidth / 2 + 8;
      const x = Math.min(size.width - half, Math.max(half, ((P.x + 1) / 2) * size.width));
      el.style.transform = `translate(-50%, -50%) translate(${x}px, ${((1 - P.y) / 2) * size.height}px)`;
    });
  });
  return null;
}

/** The signs themselves. They are real buttons: a tap on the sign is a tap on the thing. */
export function SignButtons({ away }: { away: boolean }) {
  const completed = useExperience((s) => s.completed);
  return LABELS.map((s, i) => {
    const done = s.done && completed.includes(s.done);
    return (
      <button
        key={s.text}
        ref={(el) => void (signs[i] = el)}
        tabIndex={away ? -1 : 0}
        aria-hidden={away}
        onClick={s.tap}
        className={`${away ? "!pointer-events-none opacity-0" : "opacity-100"} xmas-label absolute left-0 top-0 flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border-[1.5px] px-3.5 py-1.5 font-serif text-[15px] tracking-wide transition-[opacity,background-color] duration-500 hover:bg-[#26375f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4D9A0] max-sm:px-3 max-sm:text-[14px] ${
          done ? "border-[#E8BD75]/45 bg-[#101A32]/70 text-[#F4D9A0]/85" : "border-[#F4D9A0]/80 bg-[#101A32]/80 text-[#FFF4DC]"
        }`}
      >
        <span aria-hidden="true">{s.icon}</span>
        <span>{s.text}</span>
        {done && <span className="text-[#E8BD75]">✓</span>}
      </button>
    );
  });
}
