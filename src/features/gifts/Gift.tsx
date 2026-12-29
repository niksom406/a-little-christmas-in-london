"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { create } from "zustand";
import { useExperience } from "@/store/experience-store";
import { magic, useStage } from "@/store/stage-store";
import { christmasConfig, type GiftConfig } from "@/config/christmas-config";
import { audio } from "@/lib/audio";
import { glow, radialTexture, rng, wrapTexture } from "@/lib/materials";
import { beat, clamp01, ease, mix, now, settle, windUp } from "@/lib/motion";
import { useAction } from "@/worlds/ChristmasHome/actions";
import { READING, SOFA } from "@/worlds/ChristmasHome/plan";
import { prefersReducedMotion } from "@/lib/device";
import { Surprise } from "./Surprise";

/** Which gift's contents are currently shown in the reveal card. */
export const useGiftReveal = create<{ open: GiftConfig | null; show: (g: GiftConfig | null) => void }>((set) => ({
  open: null,
  show: (open) => {
    set({ open });
    if (!open) useStage.getState().setShot(null);
    // all but the note about the village fill the screen, with the whole room behind them
    else if (open.type !== "village") useStage.getState().setShot(READING[window.innerWidth < window.innerHeight * 0.85 ? "tall" : "wide"]);
  },
}));

/** The opening, beat by beat (seconds). Mirrors docs/DIRECTION.md; sounds are cued from the same numbers. */
const T = { shiver: 0, untie: 0.55, press: 1.25, launch: 1.6, land: 2.4, rise: 1.75, card: 3.1 };
let opening = false; // one present at a time: they share the camera

export function Gift({
  gift,
  position,
  size = [0.7, 0.5, 0.7],
  rotation = 0,
}: {
  gift: GiftConfig;
  position: [number, number, number];
  size?: [number, number, number];
  rotation?: number;
}) {
  const [w, h, d] = size;
  const body = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const bow = useRef<THREE.Group>(null);
  const bands = useRef<THREE.Group>(null);
  const surprise = useRef<THREE.Group>(null);
  const inside = useRef<THREE.MeshBasicMaterial>(null);
  const seam = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.MeshBasicMaterial>(null);
  const portrait = useThree((s) => s.size.width < s.size.height);
  const { openedGifts, openGift, completed, complete, setPrompt } = useExperience();
  const show = useGiftReveal((s) => s.show);
  const isOpen = openedGifts.includes(gift.id);
  const [hot, setHot] = useState(false);
  const hover = useRef(0);
  const shakeAt = useRef(-100);
  const openAt = useRef(isOpen ? -100 : Infinity);
  const timers = useRef<number[]>([]);

  const wrap = useMemo(() => wrapTexture(gift.id, gift.wrapColor, gift.ribbonColor), [gift]);
  const halogen = useMemo(() => radialTexture(), []);
  const paper = <meshPhysicalMaterial map={wrap} roughness={0.38} metalness={0.08} clearcoat={0.35} clearcoatRoughness={0.4} />;
  const satin = <meshPhysicalMaterial color={gift.ribbonColor} roughness={0.3} metalness={0.35} sheen={1} side={THREE.DoubleSide} />;

  // every present opened → "presents" adventure complete, and the way to the ending
  useEffect(() => {
    if (christmasConfig.gifts.every((g) => openedGifts.includes(g.id)) && !completed.includes("presents")) complete("presents");
  }, [openedGifts, completed, complete]);

  // "Start again" wraps the present back up
  useEffect(() => {
    if (!isOpen && openAt.current < now() - T.card - 1) openAt.current = Infinity;
  }, [isOpen]);

  // leaving the room mid-opening must not fire a card in the next world
  useEffect(
    () => () => {
      timers.current.forEach(window.clearTimeout);
      if (timers.current.length) opening = false;
    },
    []
  );

  useFrame(({ clock }, dt) => {
    const time = clock.elapsedTime;
    const t = now() - openAt.current; // -Infinity while wrapped
    const s = now() - shakeAt.current;
    hover.current = THREE.MathUtils.damp(hover.current, hot && !isOpen ? 1 : 0, 7, dt);

    // the box: hovers in anticipation, shivers, squashes as the lid presses down, springs back
    const b = body.current!;
    b.rotation.z = settle(s, 34, 5) * 0.07;
    b.rotation.x = settle(s - 0.04, 29, 5) * 0.04;
    b.position.y = hover.current * (0.025 + Math.sin(time * 3.2) * 0.01) + Math.abs(settle(s, 17, 5)) * 0.05;
    const press = beat(t, T.press, T.launch, ease.soft) * (1 - beat(t, T.launch, T.launch + 0.12, ease.out));
    b.scale.y = 1 - press * 0.07 + settle(t - T.launch, 22, 7) * 0.05;

    // the bow: loops shrink, then it slides off the side and drops; the bands collapse after it
    const pull = beat(t, T.untie, T.untie + 0.45);
    const drop = beat(t, T.untie + 0.35, T.untie + 0.85, ease.fall);
    bow.current!.scale.set(1 + pull * 0.35, 1 - pull * 0.55, 1 - pull * 0.3);
    bow.current!.position.set(pull * w * 0.42 + drop * w * 0.3, h + 0.085 - drop * (h + 0.03), drop * d * 0.35);
    bow.current!.rotation.set(0, pull * 0.6, -pull * 0.25 - drop * 0.9);
    const slack = beat(t, T.untie + 0.3, T.untie + 0.8, ease.fall);
    bands.current!.scale.set(1 + slack * 0.12, Math.max(0.025, 1 - slack), 1 + slack * 0.12);

    // the lid: presses down (wind-up), leaves in one go, lands behind the box
    const p = clamp01((t - T.press) / (T.land - T.press));
    const go = clamp01((t - T.launch) / (T.land - T.launch));
    const l = lid.current!;
    l.position.set(0, h + (t < T.launch ? windUp(p, 0.03, 1) : 0) + Math.sin(go * Math.PI) * 0.75 - go * go * (h - 0.09), -beat(t, T.launch, T.land, ease.out) * d * 1.25);
    l.rotation.x = -beat(t, T.launch, T.land, ease.io) * Math.PI + settle(t - T.land, 26, 9) * 0.12;

    // light: a gold line under the lid, a flood, then a steady glow
    const flood = beat(t, T.launch, T.launch + 0.18, ease.out) * mix(1, 0.4, beat(t, T.launch + 0.3, T.card, ease.soft));
    seam.current!.opacity = beat(t, T.untie + 0.5, T.launch) * (1 - beat(t, T.launch, T.launch + 0.15));
    inside.current!.opacity = flood;
    if (t > T.launch && useStage.getState().shot?.at[0] === position[0]) {
      magic.at = [position[0], h + 0.35, position[2]];
      magic.power = flood * 8;
    }

    // the surprise rises, overshoots, settles, and keeps gently turning
    const up = clamp01((t - T.rise) / 0.7);
    const g = surprise.current!;
    g.visible = up > 0 && !(gift.type === "card" && useGiftReveal.getState().open === gift); // the card is in the reader's hands
    const rise = ease.out(up) + settle(t - T.rise - 0.35, 9, 3) * 0.2;
    g.position.y = h - 0.42 + rise * 0.55 + (up >= 1 ? Math.sin(time * 1.4) * 0.018 : 0);
    g.scale.setScalar(mix(0.35, 1, ease.out(up)));
    g.rotation.y = -rotation + (1 - ease.out(up)) * -2.6 + Math.sin(time * 0.7) * 0.28;
    g.rotation.z = settle(t - T.rise - 0.3, 11, 2) * 0.22;

    halo.current!.opacity = hover.current * 0.3;
  });

  const skip = useRef(0);
  const at = (seconds: number, fn: () => void) => seconds >= skip.current && timers.current.push(window.setTimeout(fn, (seconds - skip.current) * 1000));

  const frame = () => {
    // from the visitor's side of the room, a little above; a present in front of the sofa is seen from beside it, not through it
    const out = new THREE.Vector3(0.6 - position[0], 0, (position[0] > SOFA.x ? 1.2 : 7) - position[2]).normalize().multiplyScalar(portrait ? 2.9 : 2.3);
    useStage.getState().setShot({ at: [position[0], h + 0.22, position[2]], from: [out.x, 1.05, out.z], dim: 0.38, key: 26 });
  };

  const unwrap = () => {
    if (opening) return;
    if (isOpen) {
      frame();
      audio.play("swish");
      show(gift);
      return;
    }
    if (!prefersReducedMotion()) shakeAt.current = now();
    audio.play("rustle");
    opening = true;
    setPrompt(null);
    // reduced motion: no shaking and no flying lid, the present is simply open
    skip.current = prefersReducedMotion() ? T.land : 0;
    openAt.current = now() - skip.current;
    timers.current = [];
    frame();
    at(T.untie, () => audio.play("ribbon"));
    at(T.press, () => audio.duck(2.2));
    at(T.launch, () => {
      audio.play("pop");
      audio.play("whoosh", 0.7);
    });
    at(T.rise + 0.1, () => audio.play("sparkle"));
    at(T.land, () => audio.play("thud"));
    at(T.card, () => {
      opening = false;
      openGift(gift.id);
      show(gift);
    });
  };

  useAction(`gift-${gift.id}`, unwrap);

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <group
        ref={body}
        onClick={(e) => {
          e.stopPropagation();
          unwrap();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (opening) return;
          setHot(true);
          document.body.style.cursor = "pointer";
          setPrompt(isOpen ? `Look inside “${gift.title}” again` : "Click to open");
        }}
        onPointerOut={() => {
          setHot(false);
          document.body.style.cursor = "auto";
          setPrompt(null);
        }}
      >
        <RoundedBox args={[w, h, d]} radius={0.018} smoothness={3} position={[0, h / 2, 0]} castShadow receiveShadow>
          {paper}
        </RoundedBox>
        {/* the open box: dark tissue, then light */}
        <mesh position={[0, h + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w * 0.9, d * 0.9]} />
          <meshStandardMaterial color="#24140c" roughness={1} />
        </mesh>
        <mesh position={[0, h + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w * 0.9, d * 0.9]} />
          <meshBasicMaterial ref={inside} map={halogen} color={glow("#FFD08A", 2.6)} transparent opacity={0} toneMapped={false} depthWrite={false} />
        </mesh>
        <mesh position={[0, h - 0.003, 0]}>
          <boxGeometry args={[w * 1.075, 0.008, d * 1.075]} />
          <meshBasicMaterial ref={seam} color={glow("#FFD08A", 4)} transparent opacity={0} toneMapped={false} />
        </mesh>

        <group ref={bands}>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w * 0.15, h + 0.004, d + 0.012]} />
            {satin}
          </mesh>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w + 0.012, h + 0.004, d * 0.15]} />
            {satin}
          </mesh>
        </group>

        <group ref={surprise} visible={false}>
          <Surprise type={gift.type} />
        </group>

        <group ref={lid} position={[0, h, 0]}>
          <RoundedBox args={[w * 1.07, 0.1, d * 1.07]} radius={0.018} smoothness={3} position={[0, 0.035, 0]} castShadow>
            {paper}
          </RoundedBox>
        </group>
        <group ref={bow} position={[0, h + 0.085, 0]}>
          <Bow w={w} d={d} satin={satin} />
        </group>

        {/* a warm pool around the present when you come close */}
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[w * 2.8, d * 2.8]} />
          <meshBasicMaterial ref={halo} map={halogen} color={glow("#F4D9A0", 1.2)} transparent opacity={0} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
      <GiftBurst openAt={openAt} y={h} />
    </group>
  );
}

/** Crossed ribbon over the lid, four satin loops, two tails and a knot. */
function Bow({ w, d, satin }: { w: number; d: number; satin: React.ReactElement }) {
  const tail = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.028, 0);
    s.lineTo(0.028, 0);
    s.lineTo(0.036, -0.2);
    s.lineTo(0, -0.165); // the snipped V
    s.lineTo(-0.036, -0.2);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);
  return (
    <group>
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[w * 0.15, 0.104, d * 1.085]} />
        {satin}
      </mesh>
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[w * 1.085, 0.104, d * 0.15]} />
        {satin}
      </mesh>
      {[0.35, Math.PI - 0.35, Math.PI + 0.5, -0.5].map((a, i) => (
        <group key={i} rotation={[0, a, 0]}>
          <mesh position={[0.092, 0.05, 0]} rotation={[0, 0, 0.42]} scale={[1.25, 0.72, 2.6]} castShadow>
            <torusGeometry args={[0.066, 0.0095, 8, 26]} />
            {satin}
          </mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={tail} position={[s * 0.03, 0.02, 0.04]} rotation={[-1.32, 0, s * 0.55]}>
          {satin}
        </mesh>
      ))}
      <mesh position={[0, 0.035, 0]} scale={[1.1, 0.8, 1.1]}>
        <sphereGeometry args={[0.035, 16, 12]} />
        {satin}
      </mesh>
    </group>
  );
}

/** Gold dust thrown up as the lid goes, drifting down around the box. */
function GiftBurst({ openAt, y }: { openAt: React.RefObject<number>; y: number }) {
  const N = 170;
  const { geo, vel } = useMemo(() => {
    const r = rng(5);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const vel = Array.from({ length: N }, () => {
      const a = r() * Math.PI * 2;
      const s = 0.15 + r() * 0.75;
      return new THREE.Vector3(Math.sin(a) * s, 0.7 + r() * 2.1, Math.cos(a) * s);
    });
    return { geo, vel };
  }, []);
  const m = useRef<THREE.PointsMaterial>(null);
  const map = useMemo(() => radialTexture(), []);
  useFrame(() => {
    const age = now() - openAt.current - T.launch;
    const on = age >= 0 && age < 3.6;
    m.current!.opacity = on ? 1 - ease.in(age / 3.6) : 0;
    if (!on) return;
    const p = geo.attributes.position as THREE.BufferAttribute;
    // air drag: a quick burst that slows, then floats down
    const k = (1 - Math.exp(-age * 2.4)) / 2.4;
    for (let i = 0; i < N; i++) {
      p.setXYZ(i, vel[i].x * k * 1.7 + Math.sin(age * 2 + i) * 0.03, Math.max(0.02, y + vel[i].y * k * 1.5 - 0.16 * age * age), vel[i].z * k * 1.7 + Math.cos(age * 1.7 + i) * 0.03);
    }
    p.needsUpdate = true;
  });
  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <pointsMaterial ref={m} map={map} size={0.045} color={glow("#F4D9A0", 4)} transparent opacity={0} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}
