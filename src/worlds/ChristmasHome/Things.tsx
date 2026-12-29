"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { transitionTo } from "@/components/TransitionManager";
import { christmasConfig } from "@/config/christmas-config";
import { Candle } from "@/features/fireplace/Fireplace";
import { Gift } from "@/features/gifts/Gift";
import { useFilm } from "@/film/film-store";
import { audio } from "@/lib/audio";
import { glow, radialTexture, rng } from "@/lib/materials";
import { beat, ease, now, settle } from "@/lib/motion";
import type { Quality } from "@/lib/device";
import { useExperience } from "@/store/experience-store";
import { useStage } from "@/store/stage-store";
import { useAction } from "./actions";
import { SHADES } from "./furniture";
import { Greenery, discard } from "./greenery";
import { leaveByDoor, throughWindow, useHome } from "./home-store";
import { DOOR, GIFTS, GLOBE, ROOM, TABLE, WINDOW } from "./plan";
import { Joiner } from "./surfaces";

/** Pointer handlers that everything touchable in the room shares. */
export const touch = (prompt: string, onTap: () => void) => ({
  onClick: (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useExperience.getState().setPrompt(null);
    onTap();
  },
  onPointerOver: (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (useStage.getState().shot) return;
    useExperience.getState().setPrompt(prompt);
    document.body.style.cursor = "pointer";
  },
  onPointerOut: () => {
    useExperience.getState().setPrompt(null);
    document.body.style.cursor = "auto";
  },
});
const Unseen = () => <meshBasicMaterial transparent opacity={0} depthWrite={false} />;

/* ───────────── the snow globe: the way into the winter village ───────────── */

const HOUSES: [number, number, number, string][] = [[-0.1, 0.05, 0.075, "#a92332"], [0.03, 0.09, 0.085, "#c98f3c"], [0.12, -0.02, 0.07, "#2f6d70"], [-0.03, -0.1, 0.08, "#8a5a35"]];
const FIRS: [number, number, number][] = [[-0.16, -0.05, 0.13], [0.0, -0.01, 0.2], [0.1, 0.12, 0.1], [0.16, 0.06, 0.12], [-0.13, 0.13, 0.1], [0.07, -0.14, 0.13]];
const FLAKES = 170;
export function SnowGlobe() {
  const snow = useRef<THREE.Points>(null);
  const shaken = useRef(-100);
  const [near, setNear] = useState(false);
  const flakes = useMemo(() => {
    const r = rng(109);
    const seed = Array.from({ length: FLAKES }, () => ({ a: r() * 6.28, d: Math.sqrt(r()) * 0.26, y: r(), s: 0.5 + r() }));
    return { seed, g: new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(FLAKES * 3), 3)) };
  }, []);
  const halo = useMemo(radialTexture, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const stir = Math.exp(-Math.max(0, now() - shaken.current) * 0.7);
    const p = flakes.g.attributes.position as THREE.BufferAttribute;
    flakes.seed.forEach((f, i) => {
      const y = 1 - ((f.y + t * 0.05 * f.s + stir * f.s * 0.6) % 1);
      const a = f.a + t * 0.16 * f.s + stir * 5 * f.s;
      const wide = Math.sqrt(Math.max(0, 1 - (y * 2 - 1.05) ** 2));
      p.setXYZ(i, Math.cos(a) * f.d * wide * 1.05, 0.18 + y * 0.5, Math.sin(a) * f.d * wide * 1.05);
    });
    p.needsUpdate = true;
  });
  const enter = () => {
    if (useExperience.getState().transitioning) return;
    shaken.current = now();
    audio.play("sparkle");
    audio.play("whoosh", 0.7);
    const { stars, collectStar, complete } = useExperience.getState();
    if (!stars.includes("coffee-snow-globe")) collectStar("coffee-snow-globe");
    complete("snowGlobe");
    // the snow whirls, the camera leans right in, and the glass opens on the winter village
    useStage.getState().setShot({ at: [GLOBE[0], GLOBE[1] + 0.4, GLOBE[2]], from: [0.12, 0.16, 0.95], dim: 0.4, key: 6 });
    window.setTimeout(() => transitionTo("winterVillage"), 1100);
  };
  useAction("globe", enter);
  const h = touch("Step inside the snow globe", enter);
  return (
    <group position={GLOBE}>
      <group {...h} onPointerOver={(e) => (h.onPointerOver(e), setNear(true))} onPointerOut={() => (h.onPointerOut(), setNear(false))}>
        {/* a red lacquered foot with a brass band and a little plate */}
        <mesh castShadow>
          <latheGeometry args={[FOOT, 40]} />
          <meshStandardMaterial color="#7d1420" roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.262, 0.012, 8, 44]} />
          <meshStandardMaterial color="#d9a441" metalness={1} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.085, 0.283]} rotation={[-0.32, 0, 0]}>
          <boxGeometry args={[0.13, 0.05, 0.008]} />
          <meshStandardMaterial color="#d9a441" metalness={1} roughness={0.25} />
        </mesh>
        {/* a hill of snow with a village on it */}
        <mesh position={[0, 0.17, 0]} scale={[1, 0.32, 1]}>
          <sphereGeometry args={[0.262, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#eef3ff" roughness={0.8} emissive="#9fb6ff" emissiveIntensity={0.12} />
        </mesh>
        {HOUSES.map(([x, z, s, c]) => (
          <group key={c} position={[x, 0.225, z]} rotation={[0, x * 3, 0]} scale={s}>
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[1.1, 1, 0.9]} />
              <meshStandardMaterial color={c} roughness={0.8} />
            </mesh>
            <mesh position={[0, 1.28, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[0.95, 0.72, 4]} />
              <meshStandardMaterial color="#f2f6ff" roughness={0.9} />
            </mesh>
            {[-0.27, 0.27].map((dx) => (
              <mesh key={dx} position={[dx, 0.55, 0.46]}>
                <planeGeometry args={[0.24, 0.34]} />
                <meshBasicMaterial color={glow("#ffb84d", 2)} toneMapped={false} />
              </mesh>
            ))}
          </group>
        ))}
        {FIRS.map(([x, z, s]) => (
          <group key={x} position={[x, 0.215, z]} scale={s}>
            {[0, 1, 2].map((i) => (
              <mesh key={i} position={[0, 0.42 + i * 0.4, 0]}>
                <coneGeometry args={[0.46 - i * 0.12, 0.62, 10]} />
                <meshStandardMaterial color={i === 2 ? "#dfe8f6" : "#235a3e"} roughness={0.9} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 0.435, 0]}>
          <sphereGeometry args={[0.3, 48, 32]} />
          <meshPhysicalMaterial color="#e6efff" transparent opacity={0.13} roughness={0.02} metalness={0} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={2.4} depthWrite={false} />
        </mesh>
        <points ref={snow} geometry={flakes.g} frustumCulled={false} raycast={() => null}>
          <pointsMaterial size={0.012} color="#ffffff" transparent opacity={0.9} depthWrite={false} />
        </points>
      </group>
      <sprite position={[0, 0.42, 0]} scale={near ? 1.7 : 1.25} raycast={() => null}>
        <spriteMaterial map={halo} color="#ffdf9f" transparent opacity={near ? 0.34 : 0.13} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
}
const FOOT = [[0, 0], [0.3, 0], [0.312, 0.02], [0.295, 0.05], [0.27, 0.12], [0.262, 0.17], [0.2, 0.19], [0, 0.19]].map(([x, y]) => new THREE.Vector2(x, y));

/* ───────────── the rest of the table ───────────── */

export function TableThings() {
  const { candles, toggleCandle } = useFilm();
  const [sips, setSips] = useState(0);
  const lit = candles.includes("table");
  const light = () => {
    toggleCandle("table");
    audio.play(lit ? "swish" : "flare", 0.5);
  };
  const sip = () => {
    setSips((n) => n + 1);
    audio.play("sparkle", 0.5);
    useExperience.getState().setPrompt("Hot chocolate, still steaming ☕");
  };
  useAction("table-candle", light);
  useAction("mug", sip);
  return (
    <>
      <group position={[TABLE.x - 0.2, TABLE.h, TABLE.z - 0.42]} scale={[1.9, 1, 1.9]}>
        <Candle position={[0, 0, 0]} height={0.34} lit={lit} onTap={light} />
      </group>
      <group position={[TABLE.x + 0.72, TABLE.h, TABLE.z - 0.02]} rotation={[0, -0.7, 0]} {...touch("Hot chocolate, just poured", sip)}>
        <mesh castShadow>
          <latheGeometry args={[MUG, 32]} />
          <meshStandardMaterial color="#9b1c2a" roughness={0.22} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.115, 0.115, 0]}>
          <torusGeometry args={[0.055, 0.014, 10, 22]} />
          <meshStandardMaterial color="#9b1c2a" roughness={0.22} />
        </mesh>
        {[[0, 0.215, 0, 0.082], [0.03, 0.245, 0.02, 0.05], [-0.034, 0.24, -0.014, 0.046], [0.0, 0.272, 0, 0.034]].map(([x, y, z, r]) => (
          <mesh key={r} position={[x, y, z]} scale={[1, 0.62, 1]}>
            <sphereGeometry args={[r, 16, 12]} />
            <meshStandardMaterial color="#fff6e8" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0.05, 0.3, -0.03]} rotation={[0.25, 0, -0.4]}>
          <cylinderGeometry args={[0.012, 0.012, 0.2, 8]} />
          <meshStandardMaterial color="#d8283a" roughness={0.3} />
        </mesh>
        <Steam boost={sips} />
      </group>
    </>
  );
}
const MUG = [[0, 0], [0.076, 0], [0.09, 0.012], [0.1, 0.1], [0.104, 0.22], [0.096, 0.222], [0.09, 0.1], [0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y));
function Steam({ boost }: { boost: number }) {
  const ref = useRef<THREE.Group>(null);
  const map = useMemo(radialTexture, []);
  const at = useRef(-100);
  useEffect(() => void (boost && (at.current = now())), [boost]);
  useFrame(({ clock }) => {
    const k = 1 + 0.8 * Math.exp(-(now() - at.current) * 0.5);
    ref.current!.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.28 + i / 6) % 1;
      c.position.set(Math.sin(t * 6 + i) * 0.03, 0.29 + t * 0.55 * k, 0);
      c.scale.setScalar((0.12 + t * 0.26) * k);
      (c as THREE.Sprite).material.opacity = Math.sin(t * Math.PI) * 0.15 * k;
    });
  });
  return (
    <group ref={ref}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <sprite key={i} raycast={() => null}>
          <spriteMaterial map={map} color="#fff3e0" transparent depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

/* ───────────── lamps ───────────── */

/** Pleated silk with a bulb behind it: brightest in the middle, and in the folds that face you. */
export function Shades() {
  const g = useMemo(() => {
    const n = 90;
    const pos: number[] = [];
    const col: number[] = [];
    const at = (i: number, v: number) => {
      const a = (i / n) * Math.PI * 2;
      const r = (0.62 + 0.38 * v) * (1 + (i % 2 ? 0.022 : -0.022));
      return [Math.cos(a) * r, 0.5 - v, Math.sin(a) * r];
    };
    const shade = (i: number, v: number) => (1.35 - Math.abs(v - 0.55) * 1.25) * (i % 2 ? 1.08 : 0.78);
    for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) {
      for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) {
        pos.push(...at(a % n, b / 8));
        const s = shade(a % n, b / 8);
        col.push(s * 0.8, s * 0.47, s * 0.17);
      }
    }
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  }, []);
  return SHADES.map(({ at, r }, i) => (
    <group key={i} position={at}>
      <mesh geometry={g} scale={[r, 0.46, r]} raycast={() => null}>
        <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
      </mesh>
      {[[0.62, 0.23], [1, -0.23]].map(([k, y]) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[r * k, 0.011, 6, 50]} />
          <meshStandardMaterial color="#c9973f" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
    </group>
  ));
}

/* ───────────── presents ───────────── */

export function Presents() {
  return christmasConfig.gifts.slice(0, GIFTS.length).map((g, i) => <Gift key={g.id} gift={g} position={GIFTS[i].pos} size={GIFTS[i].size} rotation={GIFTS[i].rot} />);
}

/* ───────────── the way out: window and front door ───────────── */

export function WindowPane() {
  useAction("window", throughWindow);
  return (
    <mesh position={[(WINDOW.x0 + WINDOW.x1) / 2, (WINDOW.y0 + WINDOW.y1) / 2, ROOM.z0 - 0.3]} {...touch(christmasConfig.home.labels.window, throughWindow)}>
      <planeGeometry args={[WINDOW.x1 - WINDOW.x0, WINDOW.y1 - WINDOW.y0]} />
      {/* old glass: it catches the lamps a little */}
      <meshPhysicalMaterial color="#0d1430" transparent opacity={0.1} roughness={0.05} metalness={0} envMapIntensity={1.3} depthWrite={false} />
    </mesh>
  );
}

/** The inside of the red door you came in by. */
export function FrontDoor({ quality }: { quality: Quality }) {
  const high = quality === "high";
  const leaf = useRef<THREE.Group>(null);
  const [hot, setHot] = useState(false);
  const hover = useRef(0);
  const { body, green } = useMemo(() => {
    const [w, h] = [DOOR.w - 0.14, DOOR.h - 0.1];
    const j = new Joiner();
    const red = "#8c121e";
    j.box("lacquer", w, h, 0.09, w / 2, h / 2, 0, red, 0.012);
    for (const [y, ph] of [[0.62, 0.78], [1.62, 0.86], [2.74, 0.94]]) for (const x of [w * 0.27, w * 0.73]) for (const f of [1, -1]) j.box("lacquer", w * 0.38, ph, 0.03, x, y, f * 0.045, "#6d0d17", 0.01).box("lacquer", w * 0.3, ph - 0.13, 0.045, x, y, f * 0.045, red, 0.02);
    // letterbox, lock, handle, bolt, hinges, a brass kick plate
    j.box("brass", 0.46, 0.13, 0.03, w / 2, 1.12, 0.07, "#d9a441", 0.01).box("brass", 0.35, 0.05, 0.04, w / 2, 1.12, 0.075, "#a67a34", 0.008);
    j.box("brass", 0.09, 0.32, 0.03, w - 0.13, 1.52, 0.062, "#d9a441", 0.01).ball("brass", 0.06, w - 0.13, 1.58, 0.14, "#d9a441", [1, 1, 0.85], 16).tube("brass", 0.022, 0.03, 0.09, w - 0.13, 1.58, 0.09, "#d9a441", 10, [Math.PI / 2, 0, 0]);
    j.ball("iron", 0.012, w - 0.13, 1.45, 0.078, "#1a120c", [1, 1.4, 0.4], 8);
    j.box("brass", 0.26, 0.04, 0.03, w - 0.17, 2.35, 0.065, "#d9a441", 0.01);
    j.box("brass", w - 0.12, 0.24, 0.015, w / 2, 0.16, 0.052, "#c9973f", 0.004);
    for (const y of [0.4, 1.7, 3.0]) j.tube("brass", 0.026, 0.026, 0.2, 0.01, y, 0.055, "#c9973f", 10);
    const body = j.build(high);
    // a wreath with a restrained bow
    const g = new Greenery(high);
    g.wreath([w / 2, 2.42, 0.14], 0.4, 0, 0.14);
    return { body, green: g.build() };
  }, [high]);
  useEffect(
    () => () => {
      body.traverse((o) => void (o as THREE.Mesh).geometry?.dispose()); // its materials are the room's
      discard(green.group);
    },
    [body, green]
  );
  useAction("door", leaveByDoor);
  useFrame(({ clock }, dt) => {
    green.tick(clock.elapsedTime);
    const { leaving } = useHome.getState();
    hover.current = THREE.MathUtils.damp(hover.current, hot ? 1 : 0, 6, dt);
    const t = leaving === null ? -1 : now() - leaving;
    // it opens outwards, onto the steps; the leaf keeps clear of its own post as it turns
    const swing = hover.current * 0.05 + beat(t, 0.65, 1.9, ease.io) * 1.52 + settle(t - 1.9, 9, 4) * 0.02;
    leaf.current!.rotation.y = swing;
    leaf.current!.position.x = Math.sin(swing) * 0.05;
  });
  const h = touch(christmasConfig.home.labels.door, leaveByDoor);
  return (
    <group position={[DOOR.x - DOOR.w / 2 + 0.07, 0.02, ROOM.z0 - 0.1]}>
      <group ref={leaf} {...h} onPointerOver={(e) => (h.onPointerOver(e), setHot(true))} onPointerOut={() => (h.onPointerOut(), setHot(false))}>
        <primitive object={body} />
        <primitive object={green.group} />
        <group position={[(DOOR.w - 0.14) / 2, 1.99, 0.27]}>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.1, 0.03, 0]} rotation={[0, 0, s * 0.25]} scale={[1.35, 0.85, 3]} raycast={() => null}>
                <torusGeometry args={[0.065, 0.012, 8, 26]} />
                <meshStandardMaterial color="#a3182a" roughness={0.6} />
              </mesh>
              <mesh position={[s * 0.06, -0.16, 0]} rotation={[0, 0, s * 0.28]} raycast={() => null}>
                <boxGeometry args={[0.06, 0.28, 0.008]} />
                <meshStandardMaterial color="#a3182a" roughness={0.6} />
              </mesh>
            </group>
          ))}
          <mesh raycast={() => null}>
            <sphereGeometry args={[0.04, 16, 12]} />
            <meshStandardMaterial color="#a3182a" roughness={0.6} />
          </mesh>
        </group>
        <mesh position={[(DOOR.w - 0.14) / 2, DOOR.h / 2, 0.06]}>
          <boxGeometry args={[DOOR.w - 0.14, DOOR.h - 0.1, 0.16]} />
          <Unseen />
        </mesh>
      </group>
    </group>
  );
}

/* ───────────── easter egg ───────────── */

/** A star that rolled under the reading chair's table. */
export function HiddenStar() {
  const { stars, collectStar, setPrompt } = useExperience();
  const found = stars.includes("hidden-sofa-star");
  const ref = useRef<THREE.Mesh>(null);
  const foundAt = useRef(-100);
  useFrame(({ clock }) => {
    const age = now() - foundAt.current;
    const m = ref.current!;
    m.rotation.y = clock.elapsedTime * 1.2;
    m.position.y = 0.12 + (found ? Math.min(age, 1.5) * 1.2 : Math.sin(clock.elapsedTime * 2) * 0.02);
    m.scale.setScalar(found ? Math.max(0.0001, 1 - age / 1.5) : 1);
  });
  return (
    <mesh
      ref={ref}
      position={[3.35, 0.12, 3.75]}
      {...touch("Something is glinting…", () => {
        if (found) return;
        foundAt.current = now();
        collectStar("hidden-sofa-star");
        audio.play("sparkle");
        setPrompt("You found a hidden star! ⭐");
      })}
    >
      <octahedronGeometry args={[0.07]} />
      <meshBasicMaterial color={glow("#F4D9A0", 3)} toneMapped={false} />
    </mesh>
  );
}
