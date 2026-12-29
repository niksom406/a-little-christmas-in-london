"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { palette } from "@/config/christmas-config";
import { GoldenBell } from "@/features/gifts/Surprise";
import { Stockings } from "@/features/stockings/Stockings";
import { useStockings } from "@/features/stockings/stocking-store";
import { useExperience } from "@/store/experience-store";
import { audio } from "@/lib/audio";
import { glow, radialTexture, rng } from "@/lib/materials";
import { beat, ease, now, settle } from "@/lib/motion";
import type { Quality } from "@/lib/device";
import { useFilm } from "@/film/film-store";
import { useAction } from "@/worlds/ChristmasHome/actions";

/** The candles on the shelf that can be lit: the names they are saved under, and where their wax stands (some have a candlestick, see architecture.ts). */
export const MANTEL_CANDLES: { id: string; at: [number, number, number]; h: number }[] = [
  { id: "left", at: [-1.62, 2.885, 0.22], h: 0.34 },
  { id: "front", at: [-1.42, 2.585, 0.34], h: 0.24 },
  { id: "back", at: [-1.2, 2.745, 0.22], h: 0.36 },
  { id: "tall", at: [1.36, 2.925, 0.34], h: 0.36 },
  { id: "glass", at: [1.6, 2.785, 0.22], h: 0.22 },
];

/** Pointer handlers every small hearth object shares. */
const touchable = (prompt: string, onTap: () => void) => ({
  onClick: (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onTap();
  },
  onPointerOver: (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    useExperience.getState().setPrompt(prompt);
    document.body.style.cursor = "pointer";
  },
  onPointerOut: () => {
    useExperience.getState().setPrompt(null);
    document.body.style.cursor = "auto";
  },
});

export function Fireplace({ quality }: { quality: Quality }) {
  const [level, setLevel] = useState(1); // 1..3
  const light = useRef<THREE.PointLight>(null);
  const flames = useRef<THREE.Group>(null);
  const inner = useRef<THREE.PointLight>(null);
  const smooth = useRef(1);
  const bark = useMemo(barkTexture, []);
  const stokedAt = useRef(-100);
  const roarAt = useStockings((s) => s.roarAt);
  const setPrompt = useExperience((s) => s.setPrompt);

  const flameMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uTime: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          uniform float uTime; varying vec2 vUv;
          float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
          float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
            return mix(mix(n(i),n(i+vec2(1,0)),f.x), mix(n(i+vec2(0,1)),n(i+vec2(1,1)),f.x), f.y); }
          void main(){
            float h = vUv.y, x = (vUv.x - 0.5) * 2.0;
            // tongues: the column wavers more the higher it gets, and narrows to a tip
            x += (noise(vec2(h*3.0, uTime*1.7)) - 0.5) * 0.9 * h;
            float fl = noise(vec2(x*2.2, h*2.6 - uTime*2.6)) * 0.62 + noise(vec2(x*5.0, h*5.5 - uTime*4.6)) * 0.38;
            float shape = 1.0 - smoothstep(0.35 * (1.0 - h), 0.95 * (1.0 - h * 0.85), abs(x));
            float a = shape * smoothstep(h * 0.95 - 0.12, h * 0.95 + 0.28, fl) * smoothstep(0.0, 0.06, h);
            vec3 c = mix(vec3(2.8,0.55,0.08), vec3(3.6,2.0,0.7), clamp(a * 1.3 - h * 0.7, 0.0, 1.0));
            gl_FragColor = vec4(c * a, a);
          }`,
      }),
    []
  );

  useFrame(({ clock }, dt) => {
    const roar = now() - roarAt < 9 ? 1.6 : 0;
    smooth.current = THREE.MathUtils.damp(smooth.current, level + roar, 2.5, dt);
    const since = now() - stokedAt.current;
    // stoked: the flames duck, then leap past where they will settle
    const leap = -0.35 * beat(since, 0, 0.12) * (1 - beat(since, 0.12, 0.3)) + settle(since - 0.12, 6, 2.6) * 0.5;
    const s = Math.max(0.3, smooth.current + leap);
    const t = clock.elapsedTime;
    flameMat.uniforms.uTime.value += dt;
    const flicker = 0.85 + Math.sin(t * 9) * 0.06 + Math.sin(t * 23.7) * 0.05 + Math.sin(t * 3.1) * 0.04;
    light.current!.intensity = 17 * s * flicker;
    inner.current!.intensity = 7 * (0.6 + s * 0.4) * flicker;
    flames.current!.scale.set(0.85 + s * 0.15, 0.6 + s * 0.27, 1);
    flames.current!.children.forEach((c, i) => (c.scale.y = 1 + Math.sin(t * (5 + i * 1.3) + i) * 0.09));
  });

  // a quiet crackle now and then, louder when the fire is high
  useEffect(() => {
    let id = 0;
    const next = () => {
      id = window.setTimeout(() => {
        audio.play("crackle", 0.2 + level * 0.08);
        next();
      }, 1400 + Math.random() * 2600);
    };
    next();
    return () => window.clearTimeout(id);
  }, [level]);

  const stoke = () => {
    const next = level >= 3 ? 1 : level + 1;
    setLevel(next);
    stokedAt.current = now();
    audio.play("crackle");
    if (next > 1) audio.play("flare", 0.6);
    setPrompt(next === 3 ? "A roaring fire!" : next === 2 ? "The fire grows warmer…" : "A gentle, cosy glow");
  };

  useAction("fire", stoke);

  return (
    <group>
      {/* the stone, the iron and the evergreen are part of the house (ChristmasHome/architecture.ts); this is what lives in them */}
      <group {...touchable("Click to stoke the fire", stoke)}>
        <mesh position={[0, 1.05, 0.3]}>
          <boxGeometry args={[2.2, 1.9, 0.5]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {LOGS.map(([x, y, z, a, len, r], i) => (
          <group key={i} position={[x, y, z]} rotation={[0, a, Math.PI / 2 + a * 0.5]}>
            <mesh castShadow={quality === "high"}>
              <cylinderGeometry args={[r * 0.92, r, len, 14]} />
              <meshStandardMaterial map={bark} emissive="#ff4210" emissiveMap={bark} emissiveIntensity={i < 3 ? 1.5 : 0.5} roughness={1} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[0, (s * len) / 2 + s * 0.001, 0]} rotation={[(-s * Math.PI) / 2, 0, 0]}>
                <circleGeometry args={[r * 0.93, 14]} />
                <meshStandardMaterial color="#6b3d1c" emissive="#ff5a18" emissiveIntensity={0.55} roughness={1} />
              </mesh>
            ))}
          </group>
        ))}
        {/* glowing coals under the logs */}
        {COALS.map(([x, y, z, k], i) => (
          <mesh key={`coal-${i}`} position={[x, y, z]} rotation={[i, i * 2, 0]} scale={[1.3, 0.7, 1]}>
            <dodecahedronGeometry args={[0.062, 0]} />
            <meshBasicMaterial color={glow(i % 2 ? "#ff5a18" : "#ff8a35", k)} toneMapped={false} />
          </mesh>
        ))}
        <group ref={flames} position={[0, 0.3, 0]}>
          {FLAMES.map(([x, z, w, h], i) => (
            <mesh key={i} position={[x, h / 2 - 0.05, z]} rotation={[0, x * -0.5, 0]} material={flameMat}>
              <planeGeometry args={[w, h]} />
            </mesh>
          ))}
        </group>
      </group>
      <Embers stokedAt={stokedAt} />
      <pointLight ref={light} position={[0, 0.95, 1.05]} color="#ffa860" distance={15} decay={1.6} castShadow={quality === "high"} shadow-mapSize={[1024, 1024]} shadow-bias={-0.003} shadow-normalBias={0.04} shadow-radius={5} />
      {/* the glow on the bricks themselves */}
      <pointLight ref={inner} position={[0, 0.62, 0.05]} color="#ff8230" distance={2.6} decay={1.4} />

      <Stockings />
      <MantelCandles />
      <HearthBell />
      <LogBasket />
    </group>
  );
}

/** x, y, z, how it lies, length, thickness. */
const LOGS = [
  [-0.24, 0.3, 0.1, 0.16, 0.92, 0.09], [0.26, 0.3, 0.02, -0.2, 0.9, 0.085], [0.02, 0.44, 0.06, 0.08, 0.84, 0.08], [-0.05, 0.3, -0.18, -0.06, 1.0, 0.1], [0.12, 0.56, -0.04, -0.3, 0.6, 0.06],
];
const COALS = Array.from({ length: 22 }, (_, i) => [Math.sin(i * 2.4) * 0.52, 0.17 + (i % 3) * 0.025, 0.02 + Math.cos(i * 1.9) * 0.16, 1.2 + (i % 4) * 0.6]);
/** x, z, width, height: a tall one in the middle, licks all round it, some behind. */
const FLAMES = [[0, 0.02, 0.95, 1.22], [-0.3, 0.08, 0.6, 0.86], [0.3, 0.06, 0.62, 0.94], [-0.52, -0.02, 0.42, 0.58], [0.52, -0.02, 0.42, 0.54], [-0.14, -0.14, 0.7, 1.06], [0.17, 0.15, 0.5, 0.7], [-0.12, 0.18, 0.44, 0.56]];

/** Charred bark, with fire in its cracks. */
function barkTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(8);
  g.fillStyle = "#1a0f0a";
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 90; i++) {
    const hot = r();
    g.strokeStyle = hot > 0.72 ? `rgba(255,${90 + r() * 90},30,${0.4 + r() * 0.6})` : `rgba(${50 + r() * 40},${32 + r() * 20},22,0.8)`;
    g.lineWidth = 1 + r() * 3;
    const [x, y, l] = [r() * 128, r() * 256, 14 + r() * 60];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 12, y + l);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A few embers always drift up; stoking throws a burst of them. */
function Embers({ stokedAt }: { stokedAt: React.RefObject<number> }) {
  const N = 46;
  const m = useRef<THREE.PointsMaterial>(null);
  const map = useMemo(() => radialTexture(), []);
  const roarAt = useStockings((s) => s.roarAt);
  const { geo, seeds } = useMemo(() => {
    const r = rng(77);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return { geo, seeds: Array.from({ length: N }, () => ({ x: (r() - 0.5) * 1.2, ph: r(), sp: 0.3 + r() * 0.4, w: r() * 6 })) };
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const burst = Math.max(1 - (now() - stokedAt.current) / 2.6, now() - roarAt < 9 ? 1 : 0, 0);
    const shown = 9 + burst * (N - 9);
    const p = geo.attributes.position as THREE.BufferAttribute;
    seeds.forEach((s, i) => {
      const k = (t * s.sp + s.ph) % 1;
      if (i < shown) p.setXYZ(i, s.x * (1 - k * 0.4) + Math.sin(t * 2 + s.w) * 0.07, 0.35 + ease.out(k) * 1.35, 0.05 + k * 0.1);
      else p.setXYZ(i, 0, -5, 0);
    });
    p.needsUpdate = true;
    m.current!.opacity = 0.75 + Math.sin(t * 21) * 0.2;
  });
  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <pointsMaterial ref={m} map={map} size={0.035} color={glow("#ff8a3c", 4)} transparent depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function MantelCandles() {
  const { candles, toggleCandle } = useFilm();
  const light = useRef<THREE.PointLight>(null);
  const n = MANTEL_CANDLES.filter((c) => candles.includes(c.id)).length;
  const tap = (id: string) => {
    audio.play(useFilm.getState().candles.includes(id) ? "swish" : "flare", 0.5);
    toggleCandle(id);
    const now = useFilm.getState().candles;
    if (!MANTEL_CANDLES.every((c) => now.includes(c.id)) || useExperience.getState().stars.includes("mantel-candles")) return;
    useExperience.getState().collectStar("mantel-candles");
    audio.play("sparkle");
    useExperience.getState().setPrompt("Every candle is glowing. A star for your journal!");
  };
  // one after another along the shelf: all on, or all out if they were all burning
  useAction("candles", () => {
    const all = n === MANTEL_CANDLES.length;
    MANTEL_CANDLES.filter((c) => candles.includes(c.id) === all).forEach((c, i) => window.setTimeout(() => tap(c.id), i * 220));
  });
  useFrame((_, dt) => (light.current!.intensity = THREE.MathUtils.damp(light.current!.intensity, n * 0.8, 4, dt)));
  return (
    <group>
      {MANTEL_CANDLES.map(({ id, at, h }) => {
        const lit = candles.includes(id);
        return (
          <Candle
            key={id}
            position={at}
            height={h}
            lit={lit}
            onTap={() => tap(id)}
          />
        );
      })}
      <pointLight ref={light} position={[0, 3.2, 0.7]} intensity={0} distance={4} color="#FFC46B" />
    </group>
  );
}

/** A wax candle on a brass dish. With `onTap` it can be lit and snuffed. */
export function Candle({
  position,
  height = 0.3,
  lit = true,
  onTap,
}: {
  position: [number, number, number];
  height?: number;
  lit?: boolean;
  onTap?: () => void;
}) {
  const flame = useRef<THREE.Group>(null);
  const smoke = useRef<THREE.Mesh>(null);
  const wax = useRef<THREE.MeshStandardMaterial>(null);
  const k = useRef(lit ? 1 : 0);
  const changedAt = useRef(-100);
  const ph = position[0] * 7.3 + position[2] * 3.1;
  const profile = useMemo(() => [[0, 0], [0.018, 0.014], [0.021, 0.034], [0.012, 0.075], [0, 0.11]].map(([x, y]) => new THREE.Vector2(x, y)), []);
  const map = useMemo(() => radialTexture(), []);
  useEffect(() => {
    changedAt.current = now();
  }, [lit]);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime + ph;
    const age = now() - changedAt.current;
    k.current = THREE.MathUtils.damp(k.current, lit ? 1 : 0, lit ? 6 : 14, dt);
    const flare = lit && onTap ? settle(age - 0.1, 8, 4) * 0.7 : 0;
    const s = Math.max(0.001, k.current + flare);
    flame.current!.scale.set(s, s * (1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.07), s);
    flame.current!.rotation.z = Math.sin(t * 2.3) * 0.07 + Math.sin(t * 5.1) * 0.04;
    wax.current!.emissiveIntensity = k.current * 0.35;
    if (smoke.current) {
      const out = !lit && age < 1.8;
      smoke.current.visible = out;
      smoke.current.position.set(Math.sin(age * 4) * 0.02, height + 0.05 + age * 0.22, 0);
      smoke.current.scale.setScalar(0.07 + age * 0.1);
      (smoke.current.material as THREE.MeshBasicMaterial).opacity = 0.22 * (1 - age / 1.8);
    }
  });
  return (
    <group position={position} {...(onTap ? touchable(lit ? "Snuff the candle" : "Light the candle", onTap) : {})}>
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.085, 0.06, 0.022, 24]} />
        <meshStandardMaterial color="#c9a25a" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.048, height, 18]} />
        <meshStandardMaterial ref={wax} color="#f3ead8" roughness={0.55} emissive="#ff9a3c" />
      </mesh>
      <mesh position={[0, height + 0.012, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.028, 6]} />
        <meshBasicMaterial color="#1a120c" />
      </mesh>
      <group ref={flame} position={[0, height + 0.014, 0]}>
        <mesh>
          <latheGeometry args={[profile, 16]} />
          <meshBasicMaterial color={glow("#FFB24D", 4)} toneMapped={false} />
        </mesh>
        <sprite scale={0.42} position={[0, 0.05, 0]} raycast={() => null}>
          <spriteMaterial map={map} color="#ff9b45" transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
      {onTap && (
        <>
          <mesh ref={smoke} visible={false} raycast={() => null}>
            <planeGeometry />
            <meshBasicMaterial map={map} color="#cfd6e4" transparent depthWrite={false} />
          </mesh>
          <mesh position={[0, height / 2 + 0.05, 0]}>
            <cylinderGeometry args={[0.1, 0.1, height + 0.2, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** A brass bell on an iron bracket beside the fire. */
function HearthBell() {
  const ref = useRef<THREE.Group>(null);
  const rungAt = useRef(-100);
  const roarAt = useStockings((s) => s.roarAt);
  const ring = () => {
    rungAt.current = now();
    audio.play("bell");
  };
  useAction("bell", ring);
  useFrame(() => {
    const roar = now() - roarAt;
    ref.current!.rotation.z = settle(now() - rungAt.current, 9, 0.9) * 0.6 + (roar < 5 ? settle(roar - 0.2, 9, 0.7) * 0.6 : 0);
  });
  return (
    <group position={[2.3, 1.9, -0.05]}>
      <mesh position={[-0.13, 0.19, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.013, 0.013, 0.36, 8]} />
        <meshStandardMaterial color="#1d1a18" metalness={0.8} roughness={0.4} />
      </mesh>
      <mesh position={[-0.22, 0.1, 0]} rotation={[0, 0, -0.7]}>
        <cylinderGeometry args={[0.009, 0.009, 0.24, 8]} />
        <meshStandardMaterial color="#1d1a18" metalness={0.8} roughness={0.4} />
      </mesh>
      <group
        ref={ref}
        position={[0, 0.18, 0]}
        {...touchable("Ring the bell", ring)}
      >
        <group position={[0, -0.27, 0]}>
          <GoldenBell scale={1.6} />
        </group>
        <mesh position={[0, -0.18, 0]}>
          <sphereGeometry args={[0.2, 8, 6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

const BUCKET = [[0, 0.02], [0.25, 0.02], [0.262, 0.05], [0.3, 0.46], [0.325, 0.49], [0.312, 0.51], [0.288, 0.48], [0.25, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
/** Something is asleep among the logs. */
function LogBasket() {
  const { stars, collectStar, setPrompt } = useExperience();
  const found = stars.includes("log-basket");
  const basket = useRef<THREE.Group>(null);
  const star = useRef<THREE.Mesh>(null);
  const at = useRef(-100);
  const foundAt = useRef(found ? -100 : Infinity);
  useFrame(({ clock }) => {
    const t = now() - at.current;
    basket.current!.rotation.z = settle(t, 26, 4.5) * 0.13;
    basket.current!.position.y = Math.abs(settle(t, 13, 4.5)) * 0.1;
    const f = now() - foundAt.current;
    const s = star.current!;
    s.visible = f > 0.25 && f < 2.6;
    s.position.y = 0.6 + beat(f, 0.25, 1.5, ease.out) * 0.95;
    s.rotation.y = clock.elapsedTime * 2.4;
    s.scale.setScalar(Math.max(0.001, beat(f, 0.25, 0.6, ease.out) * (1 - beat(f, 1.9, 2.6))));
  });
  return (
    <group position={[2.42, 0, 0.72]}>
      <group
        ref={basket}
        {...touchable("A basket of logs…", () => {
          at.current = now();
          audio.play("rustle");
          if (found) return;
          foundAt.current = now();
          window.setTimeout(() => audio.play("sparkle"), 250);
          collectStar("log-basket");
          setPrompt("A star was sleeping in the logs! ⭐");
        })}
      >
        {/* a brass bucket with a rolled rim and two bands */}
        <mesh castShadow>
          <latheGeometry args={[BUCKET, 34]} />
          <meshStandardMaterial color="#d09a48" metalness={1} roughness={0.3} side={THREE.DoubleSide} />
        </mesh>
        {[0.13, 0.42].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.272 + y * 0.1, 0.011, 8, 40]} />
            <meshStandardMaterial color="#b98535" metalness={1} roughness={0.35} />
          </mesh>
        ))}
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * 0.335, 0.44, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.06, 0.01, 8, 20]} />
            <meshStandardMaterial color="#b98535" metalness={1} roughness={0.35} />
          </mesh>
        ))}
        {[
          [-0.12, 0.5, 0.05, 0.25],
          [0.12, 0.52, -0.06, -0.3],
          [0.0, 0.58, 0.12, 0.05],
          [0.02, 0.54, -0.15, 0.5],
          [-0.02, 0.62, -0.02, -0.12],
        ].map(([x, y, z, a], i) => (
          <group key={i} position={[x, y, z]} rotation={[0.2 - a * 0.5, 0, a]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.068, 0.076, 0.6, 12]} />
              <meshStandardMaterial color="#5a3a22" roughness={1} />
            </mesh>
            <mesh position={[0, 0.301, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.068, 16]} />
              <meshStandardMaterial color="#c79a63" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh ref={star} visible={false}>
        <octahedronGeometry args={[0.09]} />
        <meshBasicMaterial color={glow("#E8BD75", 1.7)} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Evergreen sprigs in one instanced draw: used for the garland and the wreath. */
export function Sprigs({ at }: { at: { p: [number, number, number]; r: [number, number, number]; s: number }[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const r = rng(15);
    at.forEach((a, i) => {
      o.position.set(...a.p);
      o.rotation.set(...a.r);
      o.scale.setScalar(a.s);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
      ref.current!.setColorAt(i, c.setHSL(0.4 + r() * 0.03, 0.42, 0.13 + r() * 0.12));
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.instanceColor!.needsUpdate = true;
  }, [at]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, at.length]} raycast={() => null}>
      <coneGeometry args={[0.011, 0.24, 4]} />
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
}

export function Bulbs({ at }: { at: [number, number, number][] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const bulbs = useMemo(() => at.filter((_, i) => i % 3 !== 0), [at]);
  const baubles = useMemo(() => at.filter((_, i) => i % 3 === 0), [at]);
  const tmp = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const m = new THREE.Matrix4();
    bulbs.forEach((p, i) => {
      m.makeTranslation(...p);
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [bulbs]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    bulbs.forEach((p, i) => {
      const k = 2.4 + Math.sin(t * 2.5 + p[0] * 3 + i) * 0.9;
      ref.current!.setColorAt(i, tmp.set("#FFD48A").multiplyScalar(k));
    });
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, bulbs.length]} raycast={() => null}>
        <sphereGeometry args={[0.028, 8, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {baubles.map((p, i) => (
        <mesh key={i} position={p} raycast={() => null}>
          <sphereGeometry args={[0.044, 12, 10]} />
          <meshPhysicalMaterial color={i % 2 ? "#c41b2c" : "#E8BD75"} roughness={0.18} metalness={i % 2 ? 0.2 : 0.75} clearcoat={1} />
        </mesh>
      ))}
    </>
  );
}

export function Wreath({ position = [0, 3.85, -0.1], scale = 1 }: { position?: [number, number, number]; scale?: number }) {
  const { sprigs, bulbs } = useMemo(() => {
    const r = rng(31);
    return {
      sprigs: Array.from({ length: 850 }, (_, i) => {
        const a = (i / 850) * Math.PI * 2 * 3;
        const rad = 0.55 + (r() - 0.5) * 0.2;
        return { p: [Math.cos(a) * rad, Math.sin(a) * rad, (r() - 0.3) * 0.16] as [number, number, number], r: [(r() - 0.5) * 1.2, (r() - 0.5) * 1.2, a + (r() - 0.5) * 1.3] as [number, number, number], s: 0.9 + r() * 0.5 };
      }),
      bulbs: Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const rad = 0.55 + (i % 2 ? 0.05 : -0.05);
        return [Math.cos(a) * rad, Math.sin(a) * rad, 0.15] as [number, number, number];
      }),
    };
  }, []);
  const satin = <meshPhysicalMaterial color="#a3182a" roughness={0.35} sheen={1} side={THREE.DoubleSide} />;
  return (
    <group position={position} scale={scale}>
      <Sprigs at={sprigs} />
      <Bulbs at={bulbs} />
      <group position={[0, -0.55, 0.2]}>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.13, 0.03, 0]} rotation={[0, 0, s * 0.25]} scale={[1.35, 0.85, 3]}>
              <torusGeometry args={[0.085, 0.014, 8, 26]} />
              {satin}
            </mesh>
            <mesh position={[s * 0.08, -0.2, 0]} rotation={[0, 0, s * 0.3]}>
              <planeGeometry args={[0.075, 0.34]} />
              {satin}
            </mesh>
          </group>
        ))}
        <mesh>
          <sphereGeometry args={[0.05, 16, 12]} />
          {satin}
        </mesh>
      </group>
    </group>
  );
}
