"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { christmasConfig } from "@/config/christmas-config";
import { OrnamentShape } from "@/features/ornaments/ChristmasTree";
import { stockingDone, useExperience, type Stocking, type TreatKind } from "@/store/experience-store";
import { audio } from "@/lib/audio";
import { knitTexture, rng } from "@/lib/materials";
import { beat, clamp01, ease, now, settle } from "@/lib/motion";
import { useAction } from "@/worlds/ChristmasHome/actions";
import { HOOKS, HOOK_Y, SPILL, useStockings } from "./stocking-store";

/** Hooks along the mantel, and whatever the visitor has hung on them. Lives inside the fireplace group. */
export function Stockings() {
  const { stockings, completed, complete } = useExperience();
  const { editing, roar } = useStockings();

  // judged once the visitor steps back, not halfway through typing a name
  const allDone = HOOKS.every((_, i) => stockingDone(stockings[i]));
  useEffect(() => {
    if (!allDone || editing !== null || completed.includes("stockings")) return;
    complete("stockings");
    roar();
    audio.duck(3);
    audio.play("flare");
    const rings = [250, 950, 1650].map((ms) => window.setTimeout(() => audio.play("bell"), ms));
    useExperience.getState().setPrompt("Every stocking is full. The fire is roaring!");
    return () => rings.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- completing must not cancel its own bells
  }, [allDone, editing]);

  return HOOKS.map((x, i) => (
    <group key={i} position={[x, HOOK_Y, 0.83]}>
      <Reach hook={i} />
      <mesh geometry={hookGeometry()} position={[-0.1, 0, -0.02]} raycast={() => null}>
        <meshStandardMaterial color="#2a2320" metalness={0.75} roughness={0.45} />
      </mesh>
      {stockings[i] ? <Hung hook={i} stocking={stockings[i]} /> : <EmptyHook hook={i} />}
    </group>
  ));
}

/** Hangs a stocking on an empty hook, opens an unfinished one, shakes a full one. */
function touchStocking(hook: number) {
  const { stockings, setStocking, setPrompt } = useExperience.getState();
  const st = useStockings.getState();
  const s = stockings[hook];
  setPrompt(null);
  if (s && stockingDone(s) && st.editing === null) return st.shake(hook, s.treats.length);
  if (!s) {
    const c = christmasConfig.stockings[hook];
    setStocking(hook, { name: c?.name ?? "", color: c?.color ?? "#A92332", pattern: "plain", treats: [] });
    audio.play("swish");
  }
  st.edit(hook);
}
/** The same for a button. */
function Reach({ hook }: { hook: number }) {
  useAction(`stocking-${hook}`, () => touchStocking(hook));
  return null;
}
let iron: THREE.BufferGeometry | null = null;
/** A hand-forged hook under the shelf. */
const hookGeometry = () =>
  (iron ??= new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.1, -0.1], [0, 0.09, 0.02], [0, 0.03, 0.05], [0, -0.05, 0.02], [0, -0.075, 0.05], [0, -0.05, 0.09], [0, -0.02, 0.095]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 28, 0.013, 8));

function EmptyHook({ hook }: { hook: number }) {
  const ghost = useRef<THREE.MeshBasicMaterial>(null);
  const { setPrompt } = useExperience.getState();
  // a faint stocking that breathes, each hook a beat after the last: "one could hang here"
  useFrame(({ clock }) => (ghost.current!.opacity = useExperience.getState().hintsOn ? 0.3 + Math.sin(clock.elapsedTime * 1.8 - hook * 0.7) * 0.12 : 0));
  return (
    <group>
      <mesh geometry={sockGeometry()} position={[0, -0.12, 0]} raycast={() => null}>
        <meshBasicMaterial ref={ghost} color={christmasConfig.stockings[hook]?.color ?? "#A92332"} transparent depthWrite={false} />
      </mesh>
      <mesh
        position={[0, -0.3, 0]}
        onClick={(e) => {
          e.stopPropagation();
          touchStocking(hook);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPrompt("Hang a stocking here");
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setPrompt(null);
          document.body.style.cursor = "auto";
        }}
      >
        <boxGeometry args={[0.5, 0.75, 0.15]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

let sock: THREE.ExtrudeGeometry | null = null;
function sockGeometry() {
  if (sock) return sock;
  const s = new THREE.Shape();
  s.moveTo(-0.13, 0);
  s.lineTo(0.13, 0);
  s.lineTo(0.125, -0.34);
  s.bezierCurveTo(0.125, -0.43, 0.19, -0.45, 0.26, -0.47);
  s.bezierCurveTo(0.38, -0.5, 0.38, -0.66, 0.26, -0.68);
  s.bezierCurveTo(0.16, -0.7, 0.08, -0.69, 0.02, -0.69);
  s.bezierCurveTo(-0.1, -0.69, -0.16, -0.6, -0.15, -0.49);
  s.closePath();
  sock = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelThickness: 0.045, bevelSize: 0.03, bevelOffset: -0.012, bevelSegments: 5, curveSegments: 18 });
  sock.translate(0, 0, -0.025);
  return sock;
}

/** The name, embroidered on the cuff. */
function useNameTexture(name: string) {
  const [tex] = useState(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 176;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
  useEffect(() => {
    const c = tex.image as HTMLCanvasElement;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, c.width, c.height);
    let px = 118;
    const font = () => (g.font = `italic 600 ${px}px "Cormorant Garamond", Georgia, serif`);
    font();
    const w = g.measureText(name).width;
    if (w > 470) {
      px *= 470 / w;
      font();
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#8f1c29";
    g.fillText(name, 256, 92);
    tex.needsUpdate = true;
  }, [name, tex]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Hung({ hook, stocking }: { hook: number; stocking: Stocking }) {
  const swing = useRef<THREE.Group>(null);
  const hungAt = useRef(useStockings.getState().editing === hook ? now() : -100);
  const dipAt = useRef(-100);
  const shakeAt = useStockings((s) => s.shakeAt[hook] ?? -100);
  const wool = useMemo(() => knitTexture(stocking.color, stocking.pattern), [stocking.color, stocking.pattern]);
  useEffect(() => () => wool.dispose(), [wool]);
  const label = useNameTexture(stocking.name);
  const { setPrompt } = useExperience.getState();
  const done = stockingDone(stocking);

  useFrame(({ clock }) => {
    const t = now();
    const s = t - shakeAt;
    const g = swing.current!;
    // hung: swings in from the side. Shaken: leans back, then two hard swings. A treat landing: a small dip.
    const hang = t - hungAt.current;
    const shaking = s < 1.3 ? beat(s, 0, 0.2) * Math.sin(s * 13) * 0.42 * (1 - beat(s, 0.7, 1.3)) : 0;
    g.rotation.z = shaking + Math.exp(-hang * 2.1) * Math.cos(hang * 7) * 0.75 + Math.sin(clock.elapsedTime * 0.9 + hook * 1.7) * 0.012;
    g.rotation.x = -settle(t - dipAt.current - 0.6, 10, 3) * 0.12;
    g.position.y = -settle(t - dipAt.current - 0.6, 16, 5) * 0.05;
  });

  return (
    <group>
      <group
        ref={swing}
        onClick={(e) => {
          e.stopPropagation();
          touchStocking(hook);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPrompt(done ? `Give ${stocking.name.trim()}’s stocking a shake` : "Finish this stocking");
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setPrompt(null);
          document.body.style.cursor = "auto";
        }}
      >
        <mesh position={[-0.1, -0.02, -0.02]}>
          <torusGeometry args={[0.035, 0.009, 8, 20]} />
          <meshStandardMaterial color={stocking.color} roughness={0.9} />
        </mesh>
        <mesh geometry={sockGeometry()} position={[0, -0.12, 0]} castShadow>
          <meshStandardMaterial map={wool} roughness={0.95} />
        </mesh>
        {/* fleece cuff */}
        <RoundedBox args={[0.35, 0.17, 0.19]} radius={0.06} smoothness={4} position={[0, -0.1, 0]} castShadow>
          <meshStandardMaterial color="#f7f3ea" roughness={1} />
        </RoundedBox>
        <mesh position={[0, -0.1, 0.0965]}>
          <planeGeometry args={[0.32, 0.11]} />
          <meshBasicMaterial map={label} transparent depthWrite={false} />
        </mesh>
      </group>
      {stocking.treats.map((k, i) => (
        <Treat key={i} kind={k} i={i} hook={hook} shakeAt={shakeAt} onLand={() => (dipAt.current = now() - 0.6)} />
      ))}
    </group>
  );
}

/** One treat: hops into the cuff when added, tumbles onto the hearth when shaken, then climbs back in. */
function Treat({ kind, i, hook, shakeAt, onLand }: { kind: TreatKind; i: number; hook: number; shakeAt: number; onLand: () => void }) {
  const ref = useRef<THREE.Group>(null);
  const born = useRef(useStockings.getState().editing === hook ? now() : -100);
  const landed = useRef(born.current < 0);
  const p = useMemo(() => {
    const r = rng(hook * 31 + i * 7 + 3);
    return { x: (r() - 0.5) * 0.9, z: 0.3 + r() * 0.45, spin: (r() - 0.5) * 14 };
  }, [hook, i]);
  const home = [((i % 3) - 1) * 0.088, 0.02 + (i % 2) * 0.02, -0.02 + Math.floor(i / 3) * 0.05];
  const FLOOR = 0.17 - HOOK_Y; // the hearth, seen from the hook

  useFrame(() => {
    const g = ref.current!;
    const t = now() - shakeAt - SPILL.first - i * SPILL.gap;
    if (t > 0 && now() - shakeAt < SPILL.back) {
      // gravity takes it: a small pop upward, then a fall, one bounce, rest
      const u = Math.min(1, t / SPILL.flight);
      const bounce = t > SPILL.flight ? Math.abs(Math.sin(clamp01((t - SPILL.flight) / 0.34) * Math.PI)) * 0.1 : 0;
      g.position.set(home[0] + p.x * u, home[1] + 0.9 * u + (FLOOR - home[1] - 0.9) * u * u + bounce, home[2] + p.z * u);
      g.rotation.z = p.spin * ease.out(u) * 0.5;
      g.scale.setScalar(0.62 + 0.25 * u);
      return;
    }
    const back = beat(now() - shakeAt, SPILL.back + i * 0.06, SPILL.back + 0.35 + i * 0.06, ease.out);
    const a = clamp01((now() - born.current) / 0.6);
    if (a >= 1 && !landed.current) {
      landed.current = true;
      audio.play("thud", 0.5);
      onLand();
    }
    // tossed in from the visitor's side, over the cuff
    g.position.set(home[0] + (1 - a) * 0.25, home[1] + Math.sin(a * Math.PI) * 0.42 - (1 - a) * 0.35, home[2] + (1 - a) * 1.0);
    g.rotation.z = (1 - a) * 4 + home[0] * -2;
    g.scale.setScalar(0.62 * (now() - shakeAt < SPILL.back + 1 ? Math.max(0.001, back) : 1));
  });
  return (
    <group ref={ref}>
      <TreatShape kind={kind} />
    </group>
  );
}

function TreatShape({ kind }: { kind: TreatKind }) {
  if (kind === "candy")
    return (
      <group position={[0, 0.16, 0]}>
        <OrnamentShape kind="candy" />
      </group>
    );
  if (kind === "present") return <OrnamentShape kind="present" />;
  if (kind === "orange")
    return (
      <group>
        <mesh castShadow>
          <sphereGeometry args={[0.1, 24, 18]} />
          <meshStandardMaterial color="#e8821e" roughness={0.55} />
        </mesh>
        <mesh position={[0.03, 0.1, 0]} rotation={[0, 0, -0.5]} scale={[1, 0.25, 0.5]}>
          <sphereGeometry args={[0.045, 12, 8]} />
          <meshStandardMaterial color="#2f6a3c" roughness={0.6} />
        </mesh>
      </group>
    );
  const fur = <meshStandardMaterial color="#a4713f" roughness={1} />;
  return (
    <group>
      <mesh position={[0, 0.03, 0]} castShadow>
        <sphereGeometry args={[0.1, 22, 16]} />
        {fur}
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.075, 0.11, 0]}>
            <sphereGeometry args={[0.036, 14, 10]} />
            {fur}
          </mesh>
          <mesh position={[s * 0.036, 0.055, 0.09]}>
            <sphereGeometry args={[0.01, 10, 8]} />
            <meshStandardMaterial color="#120d0a" roughness={0.2} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.015, 0.085]} scale={[1, 0.8, 0.7]}>
        <sphereGeometry args={[0.042, 14, 10]} />
        <meshStandardMaterial color="#d8b384" roughness={1} />
      </mesh>
      <mesh position={[0, 0.03, 0.115]}>
        <sphereGeometry args={[0.011, 10, 8]} />
        <meshStandardMaterial color="#120d0a" roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.11, 0]}>
        <sphereGeometry args={[0.095, 18, 12]} />
        {fur}
      </mesh>
    </group>
  );
}
