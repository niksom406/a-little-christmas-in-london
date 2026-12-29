"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { christmasConfig } from "@/config/christmas-config";
import { useExperience, type OrnamentKind } from "@/store/experience-store";
import { ORNAMENT_KINDS } from "@/features/ornaments/ornament-store";
import { AddPhotos } from "@/features/photos/AddPhotos";
import { usePhotos } from "@/features/photos/photo-store";
import { audio } from "@/lib/audio";
import { newId } from "@/lib/device";
import { FILM_TREE_GOAL, sideForRoom, useFilm } from "./film-store";
import { Ornament } from "./Ornament";
import type { TreeScene } from "./three/tree3d";
import { MODES, THEMES } from "./tree-lights";

type Piece = { kind: OrnamentKind; photo?: string };
/** A pointer that went down on the tree page: carrying a piece, or turning the tree. */
type Grab = { piece?: Piece; from?: string; x: number; y: number; sx: number; sy: number; moved: boolean };

/**
 * Decorating: a 3D tree to turn and dress all round. `standing` is the tree in the 3D living room, which somebody else draws. `onCarry` hears which hung ornament is in the hand.
 */
export function FilmTree({ onBack, standing, onCarry }: { onBack: () => void; standing: TreeScene; onCarry?: (id: string | null) => void }) {
  const scene = useRef<TreeScene | null>(standing);
  useEffect(() => {
    scene.current = standing;
  }, [standing]);
  const panel = useRef<HTMLDivElement>(null);
  const { ornaments, hang, remove, clear } = useFilm();
  const photos = usePhotos((s) => s.photos);
  const { completed, complete, setPrompt } = useExperience();
  const [selected, setSelected] = useState<Piece>({ kind: "red" });
  const [grab, setGrab] = useState<Grab | null>(null);
  const live = useRef<Grab | null>(null);

  // the tree stands in the middle of whatever the panel leaves free
  const fit = () => {
    const r = panel.current?.getBoundingClientRect();
    if (!r) return;
    const beside = window.innerWidth >= 768;
    scene.current?.resize(beside ? r.width + 40 : 0, beside ? 0 : r.height + 24);
  };
  useEffect(() => {
    const o = new ResizeObserver(fit);
    o.observe(panel.current!);
    window.addEventListener("resize", fit);
    return () => {
      o.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  const place = (piece: Piece, at: { a: number; h: number }, id: string = newId()) => {
    hang({ id, kind: piece.kind, photo: piece.photo, ...at });
    audio.play("ornament");
    window.setTimeout(() => audio.play("sparkle", 0.6), 250);
    scene.current?.burst(at.a, at.h);
  };

  // the tree counts as decorated at FILM_TREE_GOAL ornaments
  useEffect(() => {
    if (ornaments.length < FILM_TREE_GOAL || completed.includes("tree")) return;
    complete("tree");
    scene.current?.fountain();
    audio.duck(3);
    window.setTimeout(() => audio.play("bell"), 400);
    setPrompt("Your tree is glowing ✨");
    window.setTimeout(() => setPrompt(null), 4000);
  }, [ornaments.length, completed, complete, setPrompt]);

  const start = (e: React.PointerEvent, piece?: Piece, from?: string) => {
    if (live.current) return; // one finger at a time
    live.current = { piece, from, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    setGrab(live.current);
    if (!piece && scene.current) scene.current.held = true;
  };
  const latest = useRef({ place, selected });
  useEffect(() => void (latest.current = { place, selected }));
  useEffect(() => {
    if (!grab) return;
    const move = (e: PointerEvent) => {
      const g = live.current!;
      const moved = g.moved || Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 6;
      if (moved && !g.piece) scene.current?.rotate((e.clientX - g.x) * 0.0075);
      live.current = { ...g, x: e.clientX, y: e.clientY, moved };
      setGrab(live.current);
    };
    const end = (e: PointerEvent) => {
      const g = live.current!;
      live.current = null;
      setGrab(null);
      if (scene.current) scene.current.held = false;
      if (e.type === "pointercancel") return; // the tray was scrolled
      const onPanel = !!document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-panel]");
      const spot = onPanel ? null : (scene.current?.spotAt(e.clientX, e.clientY) ?? null);
      if (!g.piece) {
        if (!g.moved && spot) latest.current.place(latest.current.selected, spot);
      } else if (!g.moved) {
        if (g.from) {
          audio.play("jingle", 0.5);
          if (g.piece.photo) usePhotos.getState().view(g.piece.photo);
        }
        else {
          setSelected(g.piece); // a tap on the panel picks
          audio.play("pop");
        }
      } else if (spot) latest.current.place(g.piece, spot, g.from);
      else if (g.from) {
        remove(g.from);
        audio.play("pop");
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one set of listeners per grab
  }, [!!grab]);

  // left and right arrows turn the tree
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input, textarea, [role=radiogroup], [role=dialog]")) return;
      const by = e.key === "ArrowLeft" ? -0.05 : e.key === "ArrowRight" ? 0.05 : 0;
      if (by) scene.current?.rotate(by);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  /** Keyboard route: hang the chosen piece on a free branch on the side facing us. */
  const hangSomewhere = () => {
    for (let i = 0; i < 80; i++) {
      const h = 0.15 + 0.79 * (1 - Math.sqrt(Math.random()));
      const a = (Math.random() - 0.5) * 2.2 - (scene.current?.turn ?? 0);
      const free = ornaments.every((o) => Math.hypot(Math.sin((o.a - a) / 2) * 2 * 1.2 * (1 - h), (o.h - h) * 3) > (i < 60 ? 0.24 : 0));
      if (free) return place(selected, { a, h });
    }
  };

  const carried = grab?.moved ? grab.piece : undefined;
  const away = (grab?.moved && grab.from) || null;
  useEffect(() => onCarry?.(away), [away, onCarry]);
  return (
    <div className="absolute inset-0">
      <div
        className={`absolute inset-0 touch-none ${grab && !grab.piece && grab.moved ? "cursor-grabbing" : "cursor-grab"}`}
        role="img"
        aria-label={`A 3D Christmas tree with ${ornaments.length} decorations. Drag to turn it, tap to hang the chosen decoration.`}
        onPointerDown={(e) => {
          const id = scene.current?.ornamentAt(e.clientX, e.clientY);
          const o = id && ornaments.find((k) => k.id === id);
          if (o) start(e, { kind: o.kind, photo: o.photo }, o.id);
          else start(e);
        }}
      />
      {carried && (
        <div className="pointer-events-none fixed z-50 w-14 -translate-x-1/2 -translate-y-1/4 drop-shadow-[0_8px_8px_rgba(0,0,0,0.6)]" style={{ left: grab!.x, top: grab!.y }}>
          <Ornament kind={carried.kind} photoUrl={photos.find((p) => p.id === carried.photo)?.url} />
        </div>
      )}
      <Panel
        box={panel}
        selected={selected}
        count={ornaments.length}
        done={completed.includes("tree")}
        photos={photos.map((p) => ({ id: p.id, url: p.url, caption: p.caption }))}
        onPick={(e, p) => start(e, p)}
        onSelect={(p) => {
          setSelected(p);
          audio.play("pop");
        }}
        onHang={hangSomewhere}
        onClear={() => (ornaments.length === 0 || confirm("Take all the decorations off the tree?")) && clear()}
        onBack={() => {
          useFilm.getState().setTurn(sideForRoom(scene.current?.turn ?? 0, ornaments));
          onBack();
        }}
      />
    </div>
  );
}

function Panel(props: {
  box: React.Ref<HTMLDivElement>;
  selected: Piece;
  count: number;
  done: boolean;
  photos: { id: string; url: string; caption: string }[];
  onPick: (e: React.PointerEvent, p: Piece) => void;
  onSelect: (p: Piece) => void;
  onHang: () => void;
  onClear: () => void;
  onBack: () => void;
}) {
  const { selected, count, done, photos, onPick } = props;
  const [tab, setTab] = useState<"pieces" | "lights">("pieces");
  const tile = (on: boolean) =>
    `flex h-12 w-12 shrink-0 touch-pan-x cursor-grab select-none items-center justify-center rounded-full border transition md:h-16 md:w-full md:touch-none md:rounded-xl md:bg-gradient-to-b md:from-[#3a2418]/80 md:to-[#160d08]/85 ${
      on ? "border-[#F4D9A0] shadow-[0_0_16px_rgba(244,217,160,0.6)]" : "border-white/15 md:border-[#E8BD75]/30"
    }`;
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, type: "spring", damping: 24, stiffness: 200 }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] md:inset-x-auto md:right-5 md:top-0 md:items-center md:px-0 md:pb-4 md:pt-20"
    >
      <div ref={props.box} data-panel className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[#E8BD75]/45 bg-[#1a100a]/85 p-3 text-[#F0E6D4] shadow-2xl backdrop-blur-md md:max-h-full md:w-[270px] md:overflow-y-auto md:p-4">
        <div className="mb-2 flex gap-1 rounded-full bg-black/30 p-1" role="tablist" aria-label="Dress the tree">
          {(["pieces", "lights"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => {
                setTab(t);
                audio.play("pop", 0.5);
              }}
              className={`flex-1 rounded-full py-1.5 font-serif text-[15px] transition ${tab === t ? "bg-[#E8BD75] text-[#1a100a]" : "text-[#F4D9A0] hover:bg-white/5"}`}
            >
              {t === "pieces" ? "Decorations" : "Lights"}
            </button>
          ))}
        </div>
        {tab === "lights" ? (
          <LightsPanel />
        ) : (
          <>
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <p className="font-serif text-[15px] italic leading-snug text-[#F4D9A0]">{done ? "Your tree is glowing ✨ Keep going" : "Drag one onto the tree, or tap a branch. Drag the tree to turn it"}</p>
              <span className="text-xs tabular-nums text-[#E8BD75]/80">
                {Math.min(count, FILM_TREE_GOAL)}/{FILM_TREE_GOAL}
              </span>
            </div>
            <div className="tray-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 pt-1.5 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0" role="radiogroup" aria-label="Decorations">
              {ORNAMENT_KINDS.map((o) => (
                <button
                  key={o.kind}
                  role="radio"
                  aria-checked={selected.kind === o.kind}
                  aria-label={o.label}
                  title={o.label}
                  className={tile(selected.kind === o.kind)}
                  onPointerDown={(e) => onPick(e, { kind: o.kind })}
                  onClick={(e) => e.detail === 0 && props.onSelect({ kind: o.kind })} // keyboard: Enter / Space picks
                >
                  <Ornament kind={o.kind} className="pointer-events-none w-9 md:w-[52px]" />
                </button>
              ))}
              {photos.map((p) => (
                <button
                  key={p.id}
                  role="radio"
                  aria-checked={selected.photo === p.id}
                  aria-label={`Photo ornament: ${p.caption || "your photo"}`}
                  className={tile(selected.photo === p.id)}
                  onPointerDown={(e) => onPick(e, { kind: "photo", photo: p.id })}
                  onClick={(e) => e.detail === 0 && props.onSelect({ kind: "photo", photo: p.id })}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local blob */}
                  <img src={p.url} alt="" draggable={false} className="pointer-events-none h-10 w-10 rounded-full object-cover md:h-14 md:w-14 md:rounded-md md:border-2 md:border-[#f3ead8]" />
                </button>
              ))}
              {christmasConfig.enablePhotoUploads && (
                <AddPhotos
                  className="flex h-12 shrink-0 items-center justify-center rounded-full border border-dashed border-[#E8BD75]/60 px-4 text-xs text-[#F4D9A0] md:col-span-3 md:rounded-xl"
                  onAdded={(added) => added[0] && props.onSelect({ kind: "photo", photo: added[0].id })}
                >
                  + Your photos
                </AddPhotos>
              )}
            </div>
          </>
        )}
        <div className="mt-1 flex flex-wrap gap-2 md:mt-3">
          {tab === "pieces" && (
            <>
              <button className="xmas-chip-sm" onClick={props.onHang}>
                ✦ Hang it
              </button>
              <button className="xmas-chip-sm" onClick={props.onClear}>
                Clear
              </button>
            </>
          )}
          <button className="xmas-chip-sm ml-auto !border-[#E8BD75] md:ml-0 md:w-full md:justify-center" onClick={props.onBack}>
            ← Back to the room
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/** Colour, flicker and speed of the fairy lights; the room's tree follows. */
function LightsPanel() {
  const { lights, setLights } = useFilm();
  const chip = (on: boolean) => `xmas-chip-sm justify-center whitespace-nowrap ${on ? "is-on" : ""}`;
  return (
    <div className="space-y-3 px-1 pb-1">
      <button
        role="switch"
        aria-checked={lights.on}
        onClick={() => {
          setLights({ on: !lights.on });
          audio.play(lights.on ? "pop" : "sparkle", 0.6);
        }}
        className="flex w-full items-center justify-between font-serif text-[15px] text-[#F4D9A0]"
      >
        Fairy lights
        <span className={`flex h-6 w-11 items-center rounded-full border border-[#E8BD75]/50 p-0.5 transition ${lights.on ? "bg-[#E8BD75]" : "bg-black/40"}`}>
          <span className={`h-4 w-4 rounded-full bg-[#FFF4DC] shadow transition ${lights.on ? "translate-x-5" : ""}`} />
        </span>
      </button>
      <div className={lights.on ? "space-y-3" : "pointer-events-none space-y-3 opacity-40"} inert={!lights.on}>
        <div className="tray-scroll -mx-1 flex gap-2 overflow-x-auto p-1 md:grid md:grid-cols-4" role="radiogroup" aria-label="Light colour">
          {THEMES.map((t) => (
            <button key={t.id} role="radio" aria-checked={lights.theme === t.id} onClick={() => setLights({ theme: t.id })} className="flex w-14 shrink-0 flex-col items-center gap-1 text-center text-[10px] leading-tight text-[#F0E6D4]/85 md:w-auto">
              <span
                className={`h-9 w-9 rounded-full border-2 transition ${lights.theme === t.id ? "scale-110 border-[#FFF4DC] shadow-[0_0_14px_rgba(244,217,160,0.7)]" : "border-white/20"}`}
                style={{ background: t.colors.length === 1 ? t.colors[0] : `conic-gradient(${t.colors.map((c, i) => `${c} ${(i / t.colors.length) * 360}deg ${((i + 1) / t.colors.length) * 360}deg`).join(",")})` }}
              />
              {t.label}
            </button>
          ))}
        </div>
        <div className="tray-scroll -mx-1 flex gap-2 overflow-x-auto p-1 md:grid md:grid-cols-2" role="radiogroup" aria-label="Flicker">
          {MODES.map((m) => (
            <button key={m.id} role="radio" aria-checked={lights.mode === m.id} className={chip(lights.mode === m.id)} onClick={() => setLights({ mode: m.id })}>
              {m.label}
            </button>
          ))}
        </div>
        <label className={`flex items-center gap-3 text-xs ${lights.mode === "steady" ? "opacity-40" : ""}`}>
          Speed
          <input type="range" min={0.4} max={2} step={0.1} value={lights.speed} disabled={lights.mode === "steady"} onChange={(e) => setLights({ speed: Number(e.target.value) })} className="flex-1 accent-[#E8BD75]" />
        </label>
      </div>
    </div>
  );
}
