"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MeshReflectorMaterial, Stars } from "@react-three/drei";
import { AnimatePresence, motion } from "motion/react";
import * as THREE from "three";
import { create } from "zustand";
import { Snowfall } from "@/components/Snowfall";
import { transitionTo } from "@/components/TransitionManager";
import { Buildings, Bus, ClockTower, LampPosts, LondonEye, PhoneBox, StreetTree, StringLights, Taxi, makeStreet } from "@/worlds/LondonChristmas/StreetProps";
import { Bulbs, Sprigs, Wreath } from "@/features/fireplace/Fireplace";
import { glow, radialTexture, rng, skyMaterial } from "@/lib/materials";
import { useExperience } from "@/store/experience-store";
import { FestiveGarland, GoldTitle } from "@/components/Invitation";
import { audio } from "@/lib/audio";
import { christmasConfig, palette } from "@/config/christmas-config";
import type { Quality } from "@/lib/device";

type Phase = "drift" | "entering";
export const useIntro = create<{ phase: Phase; setPhase: (p: Phase) => void }>((set) => ({
  phase: "drift",
  setPhase: (phase) => set({ phase }),
}));

const HOUSE_Z = -6;
const DOOR = new THREE.Vector3(-6.0, 1.8, HOUSE_Z);

// ─────────────────────────── 3D ───────────────────────────
export function IntroScene({ quality }: { quality: Quality }) {
  const specs = useMemo(() => makeStreet(11, 30, -88, [[-0.5, -11.5]]), []);
  const sky = useMemo(() => skyMaterial("#060b1c", "#1d2647", "#4a3a5a"), []);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    useIntro.getState().setPhase("drift");
  }, []);

  return (
    <>
      <color attach="background" args={[palette.midnight]} />
      <fogExp2 attach="fog" args={["#1a1d38", 0.0105]} />
      <CameraRig reduced={reduced} />

      <mesh material={sky} scale={400}>
        <sphereGeometry args={[1, 32, 16]} />
      </mesh>
      <Stars radius={180} depth={40} count={quality === "high" ? 3000 : 1200} factor={4} fade speed={0.4} />
      <mesh position={[-60, 70, -180]}>
        <sphereGeometry args={[5, 24, 16]} />
        <meshBasicMaterial color={glow("#F7F5F0", 1.6)} toneMapped={false} fog={false} />
      </mesh>

      {/* lighting: cool moonlight vs warm golden street & windows */}
      <ambientLight intensity={0.5} color="#8a7fb0" />
      <hemisphereLight args={["#5569a8", "#241810", 0.5]} />
      <directionalLight position={[-30, 50, -40]} intensity={0.65} color="#a8bcff" />
      <pointLight position={[-4.2, 3.4, HOUSE_Z + 1.5]} intensity={16} distance={14} color={palette.amber} decay={1.8} />
      <pointLight position={[0, 6.5, 10]} intensity={18} distance={24} color="#FFC27A" decay={1.8} />
      <pointLight position={[0, 6.5, -16]} intensity={18} distance={24} color="#FFC27A" decay={1.8} />
      <pointLight position={[0, 6.5, -42]} intensity={16} distance={24} color="#FFB869" decay={1.8} />
      {/* the hero tree at the end of the street lights the snow around it */}
      <pointLight position={[1, 5, -55]} intensity={30} distance={22} color="#FFC27A" decay={1.6} />

      {/* road, kerbs and snowy pavements */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -30]}>
        <planeGeometry args={[9, 140]} />
        {quality === "high" ? (
          <MeshReflectorMaterial
            blur={[400, 80]}
            resolution={512}
            mixBlur={1}
            mixStrength={7.5}
            roughness={0.78}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#0c1224"
            metalness={0.65}
            mirror={0.68}
          />
        ) : (
          <meshStandardMaterial color="#0e1428" roughness={0.35} metalness={0.6} />
        )}
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 5.25, 0.08, -30]} receiveShadow>
            <boxGeometry args={[1.5, 0.16, 140]} />
            <meshStandardMaterial color="#e4e9f2" roughness={1} />
          </mesh>
          <mesh position={[s * 4.48, 0.1, -30]}>
            <boxGeometry args={[0.08, 0.2, 140]} />
            <meshStandardMaterial color="#9aa3b5" roughness={1} />
          </mesh>
        </group>
      ))}
      {/* centre line dashes */}
      {Array.from({ length: 28 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 26 - i * 5]}>
          <planeGeometry args={[0.12, 2]} />
          <meshBasicMaterial color="#c9c3b0" />
        </mesh>
      ))}

      <Buildings specs={specs} />
      <WarmHouse />
      <StringLights from={24} to={-78} step={8} />
      <LampPosts from={19} to={-78} step={13} />
      <PhoneBox position={[-4.95, 0.16, 13.5]} rotation={0.18} />
      <PhoneBox position={[5.05, 0.16, -24]} rotation={-0.15} />
      <StreetTree position={[5.2, 0.16, 10]} scale={0.95} />
      <StreetTree position={[-5.2, 0.16, -20]} scale={0.95} />
      <StreetTree position={[5.2, 0.16, -34]} scale={0.95} />
      <StreetTree position={[-5.2, 0.16, -48]} scale={0.9} />
      {/* buses appear and vanish behind the big tree */}
      <Bus lane={2.1} speed={3.4} from={-58} to={36} />
      <Bus lane={-2.1} speed={-2.6} from={36} to={-58} offset={14} />
      <Taxi position={[3.6, 0, -6]} />
      <Taxi position={[-3.6, 0, -14]} rotation={Math.PI} />
      <Taxi position={[3.6, 0, -30]} />
      <StreetTree position={[1, 0, -62]} scale={2.7} />
      <WetGlow />
      <ClockTower position={[-3, 0, -102]} scale={1.05} />
      <LondonEye position={[20, 0, -120]} scale={0.9} />

      <Snowfall count={quality === "high" ? 6500 : 2200} area={[24, 18, 70]} center={[0, 9, -5]} size={1.2} />
      {quality === "high" && <Snowfall count={160} area={[10, 6, 16]} center={[0, 3, 12]} size={1.5} speed={0.6} opacity={0.65} />}
    </>
  );
}

/** Wet tarmac: long warm smears under every lamp and shop window, like reflections in the storyboard. */
function WetGlow() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const map = useMemo(radialTexture, []);
  const spots = useMemo(() => {
    const r = rng(5);
    const out: [number, number, number, number][] = [];
    for (let z = 4; z > -80; z -= 4) {
      for (const s of [-1, 1]) out.push([s * (2.6 + r() * 1.6), z + r() * 3, 0.5 + r() * 0.5, 0.6 + r() * 0.7]);
      if (r() > 0.4) out.push([(r() - 0.5) * 3, z, 0.35 + r() * 0.3, 0.4 + r() * 0.5]); // string lights overhead
    }
    out.push([1, -55, 5, 1.6]); // under the big tree
    return out;
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    spots.forEach(([x, z, w, k], i) => {
      o.position.set(x, 0.03, z);
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.scale.set(w, w * 7, 1);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
      ref.current!.setColorAt(i, new THREE.Color("#ffb45c").multiplyScalar(k));
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.instanceColor!.needsUpdate = true;
  }, [spots]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, spots.length]} raycast={() => null}>
      <planeGeometry />
      <meshBasicMaterial map={map} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
    </instancedMesh>
  );
}

/** The warmly lit townhouse the visitor walks into — with snowy fence, lantern path, and a door that swings open. */
function WarmHouse() {
  const x = -10.4; // set slightly back for a front garden path & wrought-iron fence
  const phase = useIntro((s) => s.phase);
  const doorPivot = useRef<THREE.Group>(null);
  const interiorGlow = useRef<THREE.PointLight>(null);
  const enterAt = useRef<number | null>(null);
  const halo = useMemo(radialTexture, []);

  useEffect(() => {
    enterAt.current = phase === "entering" ? performance.now() / 1000 : null;
  }, [phase]);

  useFrame(({ clock }) => {
    const targetAngle =
      enterAt.current !== null && performance.now() / 1000 - enterAt.current > 0.95 ? -1.42 : 0;
    if (doorPivot.current) {
      doorPivot.current.rotation.y = THREE.MathUtils.lerp(doorPivot.current.rotation.y, targetAngle, 0.08);
    }
    if (interiorGlow.current) {
      const open = targetAngle < -0.1;
      interiorGlow.current.intensity = THREE.MathUtils.lerp(interiorGlow.current.intensity, open ? 12 : 4, 0.08);
    }
    void clock;
  });

  // evergreen swags (same sprigs as the mantel garland): over the portico, down the columns, along both railings
  const garland = useMemo(() => {
    const r = rng(57);
    const paths: ((t: number) => [number, number, number])[] = [
      (t) => [4.42, 3.66 - Math.sin(t * Math.PI * 3) ** 2 * 0.18, -1.7 + t * 3.4],
      (t) => [4.45, 3.6 - t * 3.3, -1.32 - Math.sin(t * 9) * 0.05],
      (t) => [4.45, 3.6 - t * 3.3, 1.32 + Math.sin(t * 9) * 0.05],
      (t) => [5.86, 1.0 - Math.sin(t * Math.PI * 3) ** 2 * 0.16, -4.6 + t * 3.55],
      (t) => [5.86, 1.0 - Math.sin(t * Math.PI * 3) ** 2 * 0.16, 1.05 + t * 3.55],
    ];
    const counts = [700, 380, 380, 520, 520];
    const sprigs = paths.flatMap((f, k) =>
      Array.from({ length: counts[k] }, (_, i) => {
        const [x, y, z] = f(i / (counts[k] - 1));
        return { p: [x + (r() - 0.5) * 0.12, y + (r() - 0.5) * 0.12, z + (r() - 0.5) * 0.1] as [number, number, number], r: [r() * 6, r() * 6, r() * 6] as [number, number, number], s: 0.8 + r() * 0.5 };
      })
    );
    const bulbs = paths.flatMap((f, k) =>
      Array.from({ length: [30, 12, 12, 18, 18][k] }, (_, i) => {
        const [x, y, z] = f((i + 0.5) / [30, 12, 12, 18, 18][k]);
        return [x + 0.1, y + (i % 2 ? 0.04 : -0.04), z] as [number, number, number];
      })
    );
    return { sprigs, bulbs };
  }, []);

  return (
    <group position={[x, 0, HOUSE_Z]}>
      {/* snowy front garden + stone path */}
      <mesh position={[5.1, 0.09, 0]}>
        <boxGeometry args={[2.3, 0.18, 9.6]} />
        <meshStandardMaterial color="#e8edf5" roughness={1} />
      </mesh>
      <mesh position={[5.1, 0.19, 0]}>
        <boxGeometry args={[2.35, 0.02, 2.0]} />
        <meshStandardMaterial color="#b9b2a4" roughness={0.9} />
      </mesh>

      {/* wrought-iron fence with snow caps & gate-post lanterns */}
      {[-4.6, -3.4, -2.2, -1.05, 1.05, 2.2, 3.4, 4.6].map((z) => (
        <mesh key={z} position={[5.82, 0.68, z]}>
          <boxGeometry args={[0.1, 1.1, 0.1]} />
          <meshStandardMaterial color="#181c22" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {[-1.05, 1.05].map((z) => (
        <group key={`gate-${z}`} position={[5.82, 1.35, z]}>
          <mesh>
            <boxGeometry args={[0.24, 0.34, 0.24]} />
            <meshBasicMaterial color={glow("#FFC982", 4.5)} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <coneGeometry args={[0.2, 0.18, 4]} />
            <meshStandardMaterial color="#14181e" />
          </mesh>
          <sprite scale={[1.6, 1.6, 1]} raycast={() => null}>
            <spriteMaterial map={halo} color="#ffb35c" transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      ))}
      {[-2.85, 2.85].map((z) => (
        <mesh key={`rail-${z}`} position={[5.82, 0.95, z]}>
          <boxGeometry args={[0.05, 0.06, 3.5]} />
          <meshStandardMaterial color="#181c22" metalness={0.6} />
        </mesh>
      ))}

      {/* path lanterns */}
      {[-0.95, 0.95].flatMap((z) =>
        [4.75, 5.4].map((px) => (
          <mesh key={`${px}-${z}`} position={[px, 0.36, z]}>
            <boxGeometry args={[0.14, 0.26, 0.14]} />
            <meshBasicMaterial color={glow("#FFD08A", 4)} toneMapped={false} />
          </mesh>
        ))
      )}

      {/* townhouse shell with hollow foyer behind the door */}
      <mesh position={[-0.6, 6.5, 0]}>
        <boxGeometry args={[6.8, 13, 9.4]} />
        <meshStandardMaterial color="#59352f" roughness={0.85} />
      </mesh>
      {/* front facade flanks around the doorway */}
      <mesh position={[3.4, 6.5, -2.75]}>
        <boxGeometry args={[1.2, 13, 3.9]} />
        <meshStandardMaterial color="#e6dcc8" roughness={0.85} />
      </mesh>
      <mesh position={[3.4, 6.5, 2.75]}>
        <boxGeometry args={[1.2, 13, 3.9]} />
        <meshStandardMaterial color="#e6dcc8" roughness={0.85} />
      </mesh>
      <mesh position={[3.4, 8.2, 0]}>
        <boxGeometry args={[1.2, 9.6, 1.6]} />
        <meshStandardMaterial color="#e6dcc8" roughness={0.85} />
      </mesh>
      {/* snow-dusted roof cornice */}
      <mesh position={[0, 13.2, 0]}>
        <boxGeometry args={[8.4, 0.42, 9.7]} />
        <meshStandardMaterial color="#f5f3ef" roughness={1} />
      </mesh>

      {/* warm glowing foyer visible as the door swings open */}
      {/* the hallway: dark wood with a pool of firelight, and a little lit tree waiting inside */}
      <mesh position={[2.82, 1.85, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.8, 3.4]} />
        <meshBasicMaterial color="#2a160c" />
      </mesh>
      <mesh position={[2.84, 1.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.6, 2.6]} />
        <meshBasicMaterial map={halo} color={glow("#ff9a4a", 1.6)} transparent depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <StreetTree position={[3.3, 0.25, 0.4]} scale={0.42} />
      <pointLight ref={interiorGlow} position={[3.3, 1.9, 0]} intensity={6} distance={8} color="#FFB869" />

      {/* glowing windows (three floors) */}
      {[4.5, 7.7, 10.7].flatMap((y) =>
        [-2.75, 0, 2.75].map((z) => (
          <group key={`${y}${z}`} position={[4.01, y, z]} rotation={[0, Math.PI / 2, 0]}>
            <mesh>
              <planeGeometry args={[1.38, 2.05]} />
              <meshBasicMaterial color={glow(y < 5 ? "#FF9B45" : "#FFC27A", y < 5 ? 3.4 : 2.3)} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, 0.01]}>
              <planeGeometry args={[0.07, 2.05]} />
              <meshBasicMaterial color="#3a2a1a" />
            </mesh>
            <mesh position={[0, 0, 0.01]}>
              <planeGeometry args={[1.38, 0.07]} />
              <meshBasicMaterial color="#3a2a1a" />
            </mesh>
            {/* window sill snow + frame */}
            <mesh position={[0, -1.06, 0.06]}>
              <boxGeometry args={[1.54, 0.12, 0.14]} />
              <meshStandardMaterial color="#f2f3f6" roughness={0.9} />
            </mesh>
          </group>
        ))
      )}

      {/* ground floor bay windows */}
      {[-2.75, 2.75].map((z) => (
        <group key={`gf-${z}`} position={[4.02, 2.0, z]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <planeGeometry args={[1.6, 2.3]} />
            <meshBasicMaterial color={glow("#FF9B45", 3.5)} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <planeGeometry args={[0.07, 2.3]} />
            <meshBasicMaterial color="#3a2a1a" />
          </mesh>
          <mesh position={[0, 0.2, 0.01]}>
            <planeGeometry args={[1.6, 0.07]} />
            <meshBasicMaterial color="#3a2a1a" />
          </mesh>
          <Wreath position={[0, 1.42, 0.1]} scale={0.42} />
        </group>
      ))}

      {/* steps, columns, garlanded portico */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[4.25 + i * 0.3, 0.12, 0]}>
          <boxGeometry args={[0.9 - i * 0.3, 0.24 + (2 - i) * 0.24, 2.3]} />
          <meshStandardMaterial color="#d4cdbf" />
        </mesh>
      ))}
      {[-1.15, 1.15].map((z) => (
        <group key={z}>
          <mesh position={[4.25, 1.9, z]}>
            <cylinderGeometry args={[0.14, 0.16, 3.2, 12]} />
            <meshStandardMaterial color="#f2efe8" />
          </mesh>
          {/* potted mini lit Christmas trees flanking the steps */}
          <group position={[4.9, 0.2, z * 1.32]}>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.2, 0.16, 0.36, 10]} />
              <meshStandardMaterial color="#7a1a24" />
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <coneGeometry args={[0.36, 0.95, 10]} />
              <meshStandardMaterial color="#174730" />
            </mesh>
            <mesh position={[0, 1.24, 0]}>
              <octahedronGeometry args={[0.07]} />
              <meshBasicMaterial color={glow("#FFE2A8", 4.5)} toneMapped={false} />
            </mesh>
          </group>
        </group>
      ))}
      <mesh position={[4.2, 3.62, 0]}>
        <boxGeometry args={[0.56, 0.32, 3.0]} />
        <meshStandardMaterial color="#f2efe8" />
      </mesh>
      {/* lush evergreen garland over the portico, down the columns and along the railings */}
      <Sprigs at={garland.sprigs} />
      <Bulbs at={garland.bulbs} />
      {/* illuminated fanlight */}
      <mesh position={[4.03, 3.45, 0]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.7, 24, 0, Math.PI]} />
        <meshBasicMaterial color={glow("#FFC27A", 3.2)} toneMapped={false} />
      </mesh>

      {/* glossy red front door on a hinge pivot (swings inward on Enter!) */}
      <group ref={doorPivot} position={[4.02, 1.95, -0.75]}>
        <group position={[0, 0, 0.75]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[1.5, 2.75, 0.09]} />
            <meshPhysicalMaterial color="#8a1220" roughness={0.18} metalness={0.1} clearcoat={1} clearcoatRoughness={0.12} />
          </mesh>
          {/* raised panels: two tall above, two short below */}
          {[-0.34, 0.34].flatMap((z) =>
            [
              [0.45, 1.05],
              [-0.8, 0.75],
            ].map(([y, h]) => (
              <mesh key={`${z}${y}`} position={[0.055, y, z]} rotation={[0, Math.PI / 2, 0]}>
                <boxGeometry args={[0.5, h, 0.03]} />
                <meshPhysicalMaterial color="#9a1626" roughness={0.2} clearcoat={1} />
              </mesh>
            ))
          )}
          <group position={[0.1, 0.35, 0]} rotation={[0, Math.PI / 2, 0]}>
            <Wreath position={[0, 0, 0]} scale={0.55} />
          </group>
          {/* brass letterbox */}
          <mesh position={[0.075, -0.2, 0]}>
            <boxGeometry args={[0.03, 0.08, 0.42]} />
            <meshStandardMaterial color="#E8BD75" metalness={0.9} roughness={0.25} />
          </mesh>
          {/* brass handle */}
          <mesh position={[0.09, -0.05, 0.54]}>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshStandardMaterial color="#E8BD75" metalness={0.9} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* door lanterns */}
      {[-1.5, 1.5].map((z) => (
        <group key={z} position={[4.3, 2.9, z]}>
          <mesh>
            <boxGeometry args={[0.24, 0.38, 0.24]} />
            <meshBasicMaterial color={glow("#FFC27A", 5)} toneMapped={false} />
          </mesh>
          <sprite scale={[1.8, 1.8, 1]} raycast={() => null}>
            <spriteMaterial map={halo} color="#ffb35c" transparent opacity={0.42} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      ))}

    </group>
  );
}

function CameraRig({ reduced }: { reduced: boolean }) {
  const { camera, size } = useThree();
  const phase = useIntro((s) => s.phase);
  const look = useRef(new THREE.Vector3(0.5, 3, -60));
  const t0 = useRef<number | null>(null);
  const fromPos = useRef(new THREE.Vector3());
  const fromLook = useRef(new THREE.Vector3());
  const pointer = useRef({ x: 0, y: 0 });
  const portrait = size.width < size.height;

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    camera.position.set(0.6, 2.2, 30);
    return () => window.removeEventListener("pointermove", onMove);
  }, [camera]);

  useEffect(() => {
    if (phase === "entering") {
      t0.current = null;
      fromPos.current.copy(camera.position);
      fromLook.current.copy(look.current);
    }
  }, [phase, camera]);

  useFrame(({ clock }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const targetFov = portrait ? 68 : 50;
    if (Math.abs(cam.fov - targetFov) > 0.1) {
      cam.fov = targetFov;
      cam.updateProjectionMatrix();
    }
    if (phase === "drift") {
      // slow forward dolly with a gentle sway
      const t = clock.elapsedTime;
      const k = reduced ? 0 : 1 - Math.exp(-t / 22);
      const z = 30 - k * 20;
      const p = pointer.current;
      camera.position.lerp(
        new THREE.Vector3(0.6 + Math.sin(t * 0.15) * 0.3 * (reduced ? 0 : 1) + p.x * 0.4, 2.2 + Math.sin(t * 0.3) * 0.05 - p.y * 0.2, z),
        Math.min(1, dt * 2)
      );
      look.current.lerp(new THREE.Vector3(p.x * 2, 3.2 - p.y * 0.8, -60), Math.min(1, dt * 2));
    } else {
      // swing down the street, onto the snowy path, and step through the opening front door
      if (t0.current === null) t0.current = clock.elapsedTime;
      const u = Math.min(1, (clock.elapsedTime - t0.current) / 3.4);
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const endPos = new THREE.Vector3(-4.5, 1.8, HOUSE_Z + 0.1);
      const mid = new THREE.Vector3(0.5, 2.3, HOUSE_Z + 10);
      const a = fromPos.current.clone().lerp(mid, e);
      const b = mid.clone().lerp(endPos, e);
      camera.position.copy(a.lerp(b, e));
      look.current.copy(fromLook.current).lerp(DOOR, Math.min(1, e * 1.4));
    }
    camera.lookAt(look.current);
  });
  return null;
}

// ─────────────────────────── HTML overlay ───────────────────────────
export function IntroOverlay() {
  const phase = useIntro((s) => s.phase);
  const setPhase = useIntro((s) => s.setPhase);
  const { setAudioUnlocked, setEntered, hasEntered } = useExperience();
  const { intro, recipientName } = christmasConfig;
  const named = recipientName && recipientName !== "FRIEND_NAME";

  const unlockAudio = () => {
    audio.unlock();
    setAudioUnlocked();
  };

  const enter = () => {
    unlockAudio();
    audio.play("bell");
    window.setTimeout(() => audio.play("whoosh"), 700);
    setEntered();
    setPhase("entering");
    window.setTimeout(() => transitionTo("livingRoom"), 2600);
  };

  const skip = () => {
    unlockAudio();
    setEntered();
    transitionTo("livingRoom");
  };

  return (
    <AnimatePresence>
      {phase === "drift" && (
        <motion.div
          className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
          exit={{ opacity: 0, transition: { duration: 0.8 } }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,15,30,0.58)_0%,transparent_68%)]" />
          {/* pine garland with bows and lights across the top, a snowy branch in the corner */}
          <FestiveGarland />
          {/* Floating golden bokeh motes */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {[
              { left: "14%", top: "24%", size: 10, delay: "0s" },
              { left: "82%", top: "22%", size: 12, delay: "1.2s" },
              { left: "24%", top: "68%", size: 8, delay: "0.7s" },
              { left: "76%", top: "64%", size: 11, delay: "2.1s" },
              { left: "48%", top: "18%", size: 7, delay: "1.6s" },
              { left: "34%", top: "40%", size: 6, delay: "0.4s" },
              { left: "66%", top: "42%", size: 7, delay: "1.9s" },
            ].map((b, i) => (
              <span
                key={i}
                className="xmas-bokeh"
                style={{ left: b.left, top: b.top, width: b.size, height: b.size, animationDelay: b.delay }}
              />
            ))}
          </div>
          {named && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.85 }}
              transition={{ delay: 0.4, duration: 2 }}
              className="relative mb-3 text-xs uppercase tracking-[0.4em] text-[#E8BD75]"
            >
              For {recipientName}
            </motion.p>
          )}
          <motion.h1
            initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.8, duration: 2.2, ease: "easeOut" }}
            className="relative font-serif text-2xl tracking-wide text-[#F7F5F0] drop-shadow-[0_2px_18px_rgba(0,0,0,0.8)] sm:text-4xl"
          >
            {intro.line1}
          </motion.h1>
          <GoldTitle text={intro.line2} />
          <motion.div
            initial={{ opacity: 0, scaleX: 0.4 }}
            animate={{ opacity: 0.95, scaleX: 1 }}
            transition={{ delay: 3.9, duration: 1.4 }}
            className="relative mt-4 flex items-center gap-3 text-[#F4D9A0] drop-shadow-[0_0_8px_rgba(244,217,160,0.8)]"
            aria-hidden="true"
          >
            <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#E8BD75]" />
            <span className="text-[8px]">◆</span>
            <span className="text-xl">❄</span>
            <span className="text-[8px]">◆</span>
            <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#E8BD75]" />
          </motion.div>
          <motion.button
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 4.6, duration: 1.4, ease: "easeOut" }}
            onClick={enter}
            className="xmas-enter pointer-events-auto relative mt-7"
            aria-label={intro.enterLabel}
          >
            <span className="relative z-10 flex items-center gap-2.5">
              <span>{hasEntered ? "Return to the Christmas World" : intro.enterLabel}</span>
              <span className="text-[#FFE6AE]" aria-hidden="true">✦</span>
            </span>
          </motion.button>
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.65 }}
            transition={{ delay: 2.5, duration: 1 }}
            onClick={skip}
            className="pointer-events-auto fixed bottom-6 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.3em] text-[#F0E6D4] hover:opacity-100"
          >
            Skip intro
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

