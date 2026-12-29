"use client";

import { newId } from "@/lib/device";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useDrag } from "@use-gesture/react";
import * as THREE from "three";
import { useExperience, type OrnamentKind, type PlacedOrnament } from "@/store/experience-store";
import { magic, useStage } from "@/store/stage-store";
import { usePhotos } from "@/features/photos/photo-store";
import { PhotoOrnament } from "@/features/photos/PhotoOrnament";
import { dragXY, handlePieceDrag, useDecorate, TREE_GOAL, type Piece } from "./ornament-store";
import { envelope, SLOTS, TIERS, TOP_Y, type Vec3 } from "./tree-geometry";
import { audio } from "@/lib/audio";
import { glow, radialTexture, rng } from "@/lib/materials";
import { beat, clamp01, ease, now, settle } from "@/lib/motion";
import type { Quality } from "@/lib/device";

// ─────────────────────── foliage ───────────────────────

/** One bough: a drooping stem with needles on both sides, frosted at the tip. Points along +z. */
function boughGeometry() {
  const r = rng(3);
  const pos: number[] = [];
  const col: number[] = [];
  const dark = new THREE.Color("#16402d");
  const light = new THREE.Color("#4a9064");
  const frost = new THREE.Color("#c9dbe6");
  const c = new THREE.Color();
  const N = 17;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const z = t * 0.56;
    const y = -0.16 * t * t;
    const len = 0.2 * (1 - t * 0.55);
    for (const side of [-1, -0.5, 0, 0.5, 1]) {
      const tip = [side * len * (0.85 + r() * 0.3), y + 0.075 * (1 - Math.abs(side)) - 0.035 * Math.abs(side) + (r() - 0.5) * 0.05, z + len * 0.75];
      const w = 0.013 + r() * 0.006;
      // a needle cluster is one slim blade: base left, base right, tip
      pos.push(-w, y, z - w, w, y, z + w, tip[0], tip[1], tip[2]);
      c.copy(dark).lerp(light, 0.25 + t * 0.5);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      c.lerp(light, 0.5).lerp(frost, side === 0 ? 0.35 * t : 0.12 * t);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Hundreds of instanced boughs over a dark core: reads as real layered pine, in one draw call. */
function Foliage({ quality }: { quality: Quality }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(boughGeometry, []);
  const boughs = useMemo(() => {
    const r = rng(12);
    const density = quality === "high" ? 21 : 13;
    const out: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const o = new THREE.Object3D();
    o.rotation.order = "YXZ";
    // four rings per tier, from the skirt up to where the next tier covers it
    TIERS.forEach((t) =>
      [0, 0.15, 0.31, 0.48].forEach((up, ring) => {
        const rad = t.r * (1 - up / t.h) + 0.06;
        const n = Math.max(6, Math.round(rad * density));
        for (let k = 0; k < n; k++) {
          const a = ((k + ring * 0.5 + r() * 0.5) / n) * Math.PI * 2;
          const s = (0.85 + r() * 0.45) * (0.74 + t.r * 0.26);
          const inner = Math.max(0.02, rad - 0.5 * s);
          o.position.set(Math.sin(a) * inner, t.y - t.h / 2 + 0.2 + up + r() * 0.08, Math.cos(a) * inner);
          o.rotation.set(0.1 + r() * 0.42, a + (r() - 0.5) * 0.6, (r() - 0.5) * 0.9);
          o.scale.setScalar(s);
          o.updateMatrix();
          out.push({ m: o.matrix.clone(), c: new THREE.Color().setHSL(0.4 + r() * 0.03, 0.1, 0.75 + r() * 0.35) });
        }
      })
    );
    // the leader: a tuft pointing up to the star
    for (let k = 0; k < 9; k++) {
      o.position.set(0, TOP_Y - 0.5 + k * 0.035, 0);
      o.rotation.set(-0.75, (k / 9) * Math.PI * 4, 0);
      o.scale.setScalar(0.6 - k * 0.03);
      o.updateMatrix();
      out.push({ m: o.matrix.clone(), c: new THREE.Color("#ffffff") });
    }
    return out;
  }, [quality]);
  useLayoutEffect(() => {
    boughs.forEach((b, i) => {
      ref.current!.setMatrixAt(i, b.m);
      ref.current!.setColorAt(i, b.c);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.instanceColor!.needsUpdate = true;
  }, [boughs]);
  return (
    <instancedMesh key={boughs.length} ref={ref} args={[geo, undefined, boughs.length]} castShadow={quality === "high"} receiveShadow raycast={() => null}>
      <meshStandardMaterial vertexColors roughness={0.8} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

// ─────────────────────── the tree ───────────────────────

export function ChristmasTree({ position, quality }: { position: Vec3; quality: Quality }) {
  const group = useRef<THREE.Group>(null);
  const surface = useRef<THREE.Group>(null);
  const { ornaments, starPlaced, lightsOn, ribbon, placeOrnament, completed, complete, setPrompt } = useExperience();
  const { decorating, selected, drag, setDecorating, shake, shakeAt, celebrate } = useDecorate();

  // completion check
  useEffect(() => {
    if (ornaments.length >= TREE_GOAL && starPlaced && lightsOn && !completed.includes("tree")) {
      complete("tree");
      celebrate();
      audio.duck(3);
      audio.play("sparkle");
      window.setTimeout(() => audio.play("bell"), 500);
    }
  }, [ornaments.length, starPlaced, lightsOn, completed, complete, celebrate]);

  useFrame(() => {
    const since = now() - shakeAt;
    // a heavy trunk: a few slow swings, not a buzz
    group.current!.rotation.z = settle(since, 17, 3.2) * 0.035;
    group.current!.rotation.x = settle(since - 0.05, 14, 3.4) * 0.02;
  });

  const onFoliage = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    shake();
    audio.play("rustle");
    if (!decorating) setDecorating(true);
  };

  const hover = (msg: string | null) => () => {
    setPrompt(msg);
    document.body.style.cursor = msg ? "pointer" : "auto";
  };

  /** Photos open up close; the camera goes to them first. */
  const openPhoto = (o: PlacedOrnament) => {
    const at: Vec3 = [position[0] + o.pos[0], position[1] + o.pos[1] - 0.2, position[2] + o.pos[2]];
    const out = new THREE.Vector3(o.pos[0], 0, o.pos[2]).normalize().multiplyScalar(1.5);
    useStage.getState().setShot({ at, from: [out.x, 0.15, out.z], dim: 0.5, key: 14 });
    audio.play("swish");
    window.setTimeout(() => usePhotos.getState().view(o.photo!), 650);
  };

  return (
    <group position={position}>
      <group ref={group}>
        {/* plush crimson & gold tree skirt around the pot */}
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <cylinderGeometry args={[1.55, 1.82, 0.03, 40]} />
          <meshPhysicalMaterial color="#7e1622" roughness={0.92} sheen={0.8} sheenColor="#d8606c" />
        </mesh>
        <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.56, 0.024, 8, 48]} />
          <meshStandardMaterial color="#E8BD75" metalness={0.75} roughness={0.3} />
        </mesh>
        {/* pot + trunk */}
        <mesh castShadow receiveShadow>
          <latheGeometry args={[POT, 40]} />
          <meshStandardMaterial color="#7a1a24" roughness={0.35} metalness={0.25} side={THREE.DoubleSide} />
        </mesh>
        {[0.14, 0.58].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[y > 0.5 ? 0.565 : 0.455, 0.028, 10, 48]} />
            <meshStandardMaterial color="#E8BD75" metalness={0.9} roughness={0.25} />
          </mesh>
        ))}
        <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.54, 32]} />
          <meshStandardMaterial color="#2a1a10" roughness={1} />
        </mesh>
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.12, 0.15, 0.7, 10]} />
          <meshStandardMaterial color="#4a2e1c" roughness={0.95} />
        </mesh>

        {/* the dark core doubles as the surface ornaments are dropped onto */}
        <group ref={surface} onClick={onFoliage} onPointerOver={hover(decorating ? null : "Click to decorate the tree")} onPointerOut={hover(null)}>
          {TIERS.map((t, i) => (
            <mesh key={i} position={[0, t.y, 0]}>
              <coneGeometry args={[t.r, t.h, 24]} />
              <meshStandardMaterial color="#12351f" roughness={1} />
            </mesh>
          ))}
        </group>
        <Foliage quality={quality} />

        <GoldBeadGarland />
        <Ribbon color={ribbon} />
        <FairyLights on={lightsOn} quality={quality} ornamentCount={ornaments.length} />
        <TreeStar placed={starPlaced} />
        <SwirlingMagic active={lightsOn || ornaments.length >= 4} complete={completed.includes("tree")} count={ornaments.length} />

        {ornaments.map((o) => (
          <Ornament key={`${o.id}:${o.pos.join()}`} o={o} decorating={decorating} onOpenPhoto={() => openPhoto(o)} />
        ))}

        {/* empty branch tips glow while decorating */}
        {decorating &&
          selected &&
          !drag &&
          SLOTS.filter((s) => !ornaments.some((o) => Math.hypot(o.pos[0] - s[0], o.pos[1] - s[1], o.pos[2] - s[2]) < 0.3)).map((s) => (
            <SlotHotspot
              key={s.join()}
              position={s}
              onPlace={() => {
                placeOrnament({ id: newId(), kind: selected.kind, photo: selected.photo, pos: s, rot: 0 });
                audio.play("ornament");
              }}
            />
          ))}
        {drag && <InHand piece={drag} surface={surface} />}

        <SnowPuff />
        <Celebration />
      </group>
    </group>
  );
}

const POT = [
  [0, 0.02], [0.4, 0.02], [0.44, 0.06], [0.46, 0.16], [0.52, 0.42], [0.55, 0.56], [0.58, 0.6], [0.56, 0.62], [0.53, 0.6], [0.52, 0.5],
].map(([x, y]) => new THREE.Vector2(x, y));

/** The piece being dragged: trails the pointer, swings from its hook, and snaps to the branches under it. */
function InHand({ piece, surface }: { piece: Piece; surface: React.RefObject<THREE.Group | null> }) {
  const ref = useRef<THREE.Group>(null);
  const placed = useRef(false);
  const moving = useExperience((s) => s.ornaments.find((o) => o.id === piece.from));
  const t = useMemo(
    () => ({ ray: new THREE.Raycaster(), ndc: new THREE.Vector2(), plane: new THREE.Plane(), v: new THREE.Vector3(), n: new THREE.Vector3(), swing: 0, vel: 0 }),
    []
  );
  useFrame(({ camera, gl }, rawDt) => {
    if (placed.current) return;
    const g = ref.current!;
    const tree = g.parent!;
    const dt = Math.min(rawDt, 0.05);
    const box = gl.domElement.getBoundingClientRect();
    t.ndc.set(((dragXY.x - box.left) / box.width) * 2 - 1, -((dragXY.y - box.top) / box.height) * 2 + 1);
    t.ray.setFromCamera(t.ndc, camera);
    const hit = t.ray.intersectObject(surface.current!, true)[0];
    if (hit) {
      tree.worldToLocal(t.v.copy(hit.point));
      // sit proud of the needles, with the hook above so the ornament itself is under the pointer
      const r = Math.max(0.05, Math.hypot(t.v.x, t.v.z));
      const k = (r + 0.13) / r;
      t.v.set(t.v.x * k, t.v.y + 0.2, t.v.z * k);
    } else {
      tree.getWorldPosition(t.v).setY(2);
      t.plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(t.n), t.v);
      if (!t.ray.ray.intersectPlane(t.plane, t.v)) return;
      tree.worldToLocal(t.v);
    }

    const { dropped, pickUp } = useDecorate.getState();
    if (dropped) {
      placed.current = true;
      const { placeOrnament, removeOrnament, setPrompt } = useExperience.getState();
      if (hit) {
        placeOrnament({ id: piece.from ?? newId(), kind: piece.kind, photo: piece.photo, pos: [t.v.x, t.v.y, t.v.z], rot: moving?.rot ?? 0 });
        audio.play("ornament");
      } else if (piece.from) {
        removeOrnament(piece.from);
        audio.play("swish");
        setPrompt("Taken off the tree");
      }
      pickUp(null);
      return;
    }

    const first = !g.visible;
    const dx = t.v.x - g.position.x;
    g.position.lerp(t.v, first ? 1 : 1 - Math.exp(-dt * 16));
    g.visible = true;
    // a pendulum dragged along by its hook
    t.vel += (-t.swing * 90 - t.vel * 6 - (first ? 0 : dx) * 160) * dt;
    t.swing = THREE.MathUtils.clamp(t.swing + t.vel * dt, -0.9, 0.9);
    g.rotation.set(0, Math.atan2(g.position.x, g.position.z) * (hit ? 1 : 0.3) + (moving?.rot ?? 0), t.swing);
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, hit ? 1.42 : 1.15, 0.2));
    g.getWorldPosition(t.n);
    magic.at = [t.n.x - 0.3, t.n.y, t.n.z + 0.6];
    magic.power = 2.2;
  });
  return (
    <group ref={ref} visible={false}>
      <group position={[0, -0.2, 0]}>
        <OrnamentShape kind={piece.kind} photo={piece.photo} />
      </group>
    </group>
  );
}

function SlotHotspot({ position, onPlace }: { position: Vec3; onPlace: () => void }) {
  const ref = useRef<THREE.Mesh>(null);
  const [hot, setHot] = useState(false);
  useFrame(({ clock }) => {
    const s = (hot ? 1.5 : 1) * (1 + Math.sin(clock.elapsedTime * 3 + position[0] * 5) * 0.15);
    ref.current!.scale.setScalar(s);
  });
  return (
    <group position={[position[0], position[1] - 0.2, position[2]]}>
      <mesh ref={ref} renderOrder={10} raycast={() => null}>
        <sphereGeometry args={[0.04, 12, 10]} />
        <meshBasicMaterial color={glow("#F4D9A0", hot ? 4 : 2)} toneMapped={false} transparent opacity={hot ? 1 : 0.7} depthTest={false} />
      </mesh>
      {/* a finger-sized target around the small light */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onPlace();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHot(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHot(false);
          document.body.style.cursor = "auto";
        }}
      >
        <sphereGeometry args={[0.11, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ─────────────────────── ornaments ───────────────────────
const MATS: Record<string, () => THREE.Material> = {
  red: () => new THREE.MeshPhysicalMaterial({ color: "#c01626", metalness: 0.3, roughness: 0.18, clearcoat: 1 }),
  gold: () => new THREE.MeshPhysicalMaterial({ color: "#f0c069", metalness: 0.62, roughness: 0.24, clearcoat: 1 }),
  silver: () => new THREE.MeshPhysicalMaterial({ color: "#eef1f6", metalness: 0.55, roughness: 0.2, clearcoat: 1 }),
  glass: () =>
    new THREE.MeshPhysicalMaterial({ color: "#9fe0f0", metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.55, iridescence: 1, clearcoat: 1 }),
  white: () => new THREE.MeshStandardMaterial({ color: "#f7f5f0", emissive: "#bcd7ff", emissiveIntensity: 0.4, roughness: 0.4 }),
  candyRed: () => new THREE.MeshStandardMaterial({ color: "#d6283a", roughness: 0.35 }),
  candyWhite: () => new THREE.MeshStandardMaterial({ color: "#fbf7f0", roughness: 0.35 }),
  cap: () => new THREE.MeshStandardMaterial({ color: "#c9a25a", metalness: 0.9, roughness: 0.3 }),
  satin: () => new THREE.MeshPhysicalMaterial({ color: "#b3182b", roughness: 0.35, sheen: 1, sheenColor: "#ff8a95", side: THREE.DoubleSide }),
  cone: () => new THREE.MeshStandardMaterial({ color: "#6b4226", roughness: 0.85 }),
  frost: () => new THREE.MeshStandardMaterial({ color: "#f7f5f0", roughness: 1 }),
};
const matCache: Record<string, THREE.Material> = {};
const mat = (k: keyof typeof MATS) => (matCache[k] ??= MATS[k]());

export function OrnamentShape({ kind, photo }: { kind: OrnamentKind; photo?: string }) {
  switch (kind) {
    case "photo":
      return <PhotoOrnament id={photo} />;
    case "present":
      return (
        <group rotation={[0, 0.5, 0]}>
          <RoundedBox args={[0.19, 0.17, 0.19]} radius={0.012} material={mat("red")} castShadow />
          <mesh material={mat("gold")}>
            <boxGeometry args={[0.035, 0.174, 0.194]} />
          </mesh>
          <mesh material={mat("gold")}>
            <boxGeometry args={[0.194, 0.174, 0.035]} />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} material={mat("gold")} position={[k * 0.03, 0.105, 0]} rotation={[0, 0, k * -0.7]} scale={[1, 0.65, 1]}>
              <torusGeometry args={[0.032, 0.01, 8, 18]} />
            </mesh>
          ))}
        </group>
      );
    case "red":
    case "gold":
    case "silver":
    case "glass":
      return (
        <>
          <mesh material={mat(kind)} castShadow>
            <sphereGeometry args={[0.13, 24, 18]} />
          </mesh>
          <mesh material={mat("cap")} position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.05, 10]} />
          </mesh>
        </>
      );
    case "snowflake":
      return (
        <group>
          {[0, 1, 2].map((i) => (
            <mesh key={i} material={mat("white")} rotation={[0, 0, (i * Math.PI) / 3]}>
              <boxGeometry args={[0.3, 0.035, 0.02]} />
            </mesh>
          ))}
          <mesh material={mat("white")}>
            <octahedronGeometry args={[0.04]} />
          </mesh>
        </group>
      );
    case "bow":
      return (
        <group position={[0, -0.04, 0.02]}>
          {[-1, 1].map((k) => (
            <group key={k}>
              <mesh material={mat("satin")} position={[k * 0.075, 0.02, 0]} rotation={[0, 0, k * 0.3]} scale={[1.4, 0.8, 2.2]} castShadow>
                <torusGeometry args={[0.055, 0.018, 8, 22]} />
              </mesh>
              <mesh material={mat("satin")} position={[k * 0.04, -0.09, 0]} rotation={[0, 0, k * 0.35]}>
                <boxGeometry args={[0.04, 0.16, 0.008]} />
              </mesh>
            </group>
          ))}
          <mesh material={mat("satin")}>
            <sphereGeometry args={[0.03, 12, 10]} />
          </mesh>
        </group>
      );
    case "pinecone":
      return (
        <group position={[0, -0.06, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} material={mat("cone")} position={[0, 0.09 - i * 0.035, 0]} rotation={[Math.PI, i * 0.7, 0]} castShadow>
              <coneGeometry args={[0.075 - Math.abs(i - 1.5) * 0.011, 0.07, 7]} />
            </mesh>
          ))}
          <mesh material={mat("frost")} position={[0, 0.12, 0]} scale={[1, 0.35, 1]}>
            <sphereGeometry args={[0.05, 10, 6]} />
          </mesh>
          <mesh material={mat("cap")} position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.03, 8]} />
          </mesh>
        </group>
      );
    case "candy":
      return (
        <group position={[0, -0.04, 0]}>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} material={mat(i % 2 ? "candyWhite" : "candyRed")} position={[0, -0.05 + i * -0.04, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.04, 10]} />
            </mesh>
          ))}
          <mesh material={mat("candyRed")} position={[0.05, 0, 0]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.05, 0.025, 8, 16, Math.PI]} />
          </mesh>
        </group>
      );
    case "bell":
      return (
        <group position={[0, -0.02, 0]}>
          <mesh material={mat("gold")} castShadow>
            <cylinderGeometry args={[0.05, 0.13, 0.18, 20, 1, true]} />
          </mesh>
          <mesh material={mat("gold")} position={[0, 0.09, 0]}>
            <sphereGeometry args={[0.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh material={mat("cap")} position={[0, -0.1, 0]}>
            <sphereGeometry args={[0.03, 10, 8]} />
          </mesh>
        </group>
      );
    case "star":
      return (
        <mesh>
          <octahedronGeometry args={[0.11]} />
          <meshBasicMaterial color={glow("#F4D9A0", 2.6)} toneMapped={false} />
        </mesh>
      );
  }
}

function Ornament({ o, decorating, onOpenPhoto }: { o: PlacedOrnament; decorating: boolean; onOpenPhoto: () => void }) {
  const ref = useRef<THREE.Group>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  const born = useRef(now());
  const [hot, setHot] = useState(false);
  const inHand = useDecorate((s) => s.drag?.from === o.id);
  const { placeOrnament, setPrompt } = useExperience.getState();
  const seed = useMemo(() => o.pos[0] * 7 + o.pos[1] * 13, [o.pos]);
  const facing = Math.atan2(o.pos[0], o.pos[2]);

  useEffect(() => {
    magic.at = [4.4 + o.pos[0], o.pos[1], -3.4 + o.pos[2]];
    magic.power = Math.max(magic.power, 4.5);
  }, [o.pos]);

  const bind = useDrag(
    (s) => {
      s.event.stopPropagation();
      handlePieceDrag(s, { kind: o.kind, photo: o.photo, from: o.id });
    },
    { filterTaps: true, enabled: decorating }
  );

  useFrame(() => {
    const t = now();
    const age = t - born.current;
    // drops the last few centimetres onto its branch, then swings itself still (never quite)
    ref.current!.position.set(o.pos[0], o.pos[1] + 0.06 * (1 - beat(age, 0, 0.14, ease.fall)), o.pos[2]);
    ref.current!.rotation.z = settle(age - 0.12, 7.5, 1.7) * 0.42 + Math.sin(t * 1.6 + seed) * 0.03;
    ref.current!.rotation.x = settle(age - 0.12, 6, 1.9) * 0.15;
    const yaw = facing + o.rot;
    ref.current!.rotation.y = THREE.MathUtils.lerp(ref.current!.rotation.y, yaw, age < 0.05 ? 1 : 0.18);
    ref.current!.scale.setScalar(THREE.MathUtils.lerp(ref.current!.scale.x, (0.8 + 0.5 * beat(age, 0, 0.2)) * (hot ? 1.18 : 1), 0.25));
    halo.current!.opacity = Math.max(hot ? 0.3 : 0, 0.7 * (1 - clamp01((age - 0.1) / 1.4)));
  });

  return (
    <group
      ref={ref}
      visible={!inHand}
      rotation={[0, facing + o.rot, 0]}
      {...(bind() as object)}
      onClick={(e) => {
        e.stopPropagation();
        if (o.kind === "photo") return onOpenPhoto();
        audio.play(o.kind === "bell" ? "jingle" : "ornament");
        if (decorating) placeOrnament({ ...o, rot: o.rot + Math.PI / 4 });
        else born.current = now() - 0.12; // a little nudge
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHot(true);
        document.body.style.cursor = decorating ? "grab" : "pointer";
        setPrompt(o.kind === "photo" ? "Tap to look closer" : decorating ? "Drag to move · tap to turn" : null);
      }}
      onPointerOut={() => {
        setHot(false);
        document.body.style.cursor = "auto";
        setPrompt(null);
      }}
    >
      {/* hook thread */}
      <mesh position={[0, -0.03, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.06, 4]} />
        <meshBasicMaterial color="#d9c08a" />
      </mesh>
      <group position={[0, -0.2, 0.09]}>
        <OrnamentShape kind={o.kind} photo={o.photo} />
        <sprite scale={0.85} raycast={() => null}>
          <spriteMaterial ref={halo} map={radialTexture()} color="#FFD08A" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
    </group>
  );
}

// ─────────────────────── ribbon ───────────────────────

/** A wide satin ribbon that winds itself down from the star. */
function Ribbon({ color }: { color: string | null }) {
  const mesh = useRef<THREE.Mesh>(null);
  const [shown, setShown] = useState(color); // keeps its colour while unwinding
  useEffect(() => {
    if (color) setShown(color);
  }, [color]);
  const k = useRef(0);
  const N = 420;
  const geo = useMemo(() => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const a = -0.5 + t * Math.PI * 2 * 5.2;
      const y = TOP_Y - 0.35 - t * (TOP_Y - 0.95) + Math.sin(a * 5) * 0.035;
      const w = 0.045 + 0.025 * t;
      const r = envelope(y) - 0.01 + Math.sin(a * 5 + 1) * 0.03;
      pos.push(Math.sin(a) * r, y + w, Math.cos(a) * r, Math.sin(a) * (r + 0.03), y - w, Math.cos(a) * (r + 0.03));
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame((_, dt) => {
    k.current = THREE.MathUtils.damp(k.current, color ? 1 : 0, 2.6, dt);
    geo.setDrawRange(0, Math.round(k.current * 1.003 * N) * 6);
    mesh.current!.visible = k.current > 0.004;
  });
  return (
    <mesh ref={mesh} geometry={geo} raycast={() => null} visible={false}>
      <meshPhysicalMaterial color={shown ?? "#A92332"} roughness={0.32} metalness={0.25} sheen={1} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ─────────────────────── lights, garlands & star ───────────────────────
/** Delicate golden bead garland draped in soft swags around the boughs. */
function GoldBeadGarland() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const beads = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const N = 220;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      const a = t * Math.PI * 2 * 6.5;
      const baseY = 0.75 + t * (TOP_Y - 1.15);
      const swag = Math.abs(Math.sin(a * 3.5)) * 0.11;
      const y = baseY - swag;
      const r = envelope(y) + 0.04;
      out.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
    }
    return out;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    beads.forEach((p, i) => {
      m.makeTranslation(p.x, p.y, p.z);
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [beads]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, beads.length]} raycast={() => null}>
      <sphereGeometry args={[0.022, 6, 5]} />
      <meshStandardMaterial color="#E8BD75" metalness={0.9} roughness={0.22} />
    </instancedMesh>
  );
}

function FairyLights({ on, quality, ornamentCount }: { on: boolean; quality: Quality; ornamentCount: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const halos = useRef<THREE.InstancedMesh>(null);
  const haloTex = useMemo(radialTexture, []);
  const N = quality === "high" ? 260 : 170;
  const data = useMemo(() => {
    const r = rng(42);
    return Array.from({ length: N }, (_, i) => {
      const t = i / N;
      const y = 0.55 + t * (TOP_Y - 0.72);
      // follow the tier envelope (sawtooth) so bulbs sit on the branches
      const tier = TIERS.reduce((best, tt) => (Math.abs(tt.y - y) < Math.abs(best.y - y) ? tt : best), TIERS[0]);
      const local = (y - (tier.y - tier.h / 2)) / tier.h;
      const rad = Math.max(0.12, tier.r * (1 - THREE.MathUtils.clamp(local, 0, 1)) + 0.095);
      const a = t * Math.PI * 2 * 13 + r() * 0.25;
      return {
        p: new THREE.Vector3(Math.sin(a) * rad, y, Math.cos(a) * rad),
        c: new THREE.Color(["#FFD48A", "#FFEAB8", "#FFB869", "#ff5f6d"][i % 4]),
        ph: r() * 10,
      };
    });
  }, [N]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    data.forEach((d, i) => {
      m.makeTranslation(d.p.x, d.p.y, d.p.z);
      ref.current!.setMatrixAt(i, m);
      halos.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    halos.current!.instanceMatrix.needsUpdate = true;
  }, [data]);
  const tmp = useMemo(() => new THREE.Color(), []);
  const level = useRef(0);
  const boost = 1 + Math.min(ornamentCount, 12) * 0.035;
  useFrame(({ clock }, dt) => {
    level.current = THREE.MathUtils.damp(level.current, on ? 1 : 0, 3, dt);
    const t = clock.elapsedTime;
    data.forEach((d, i) => {
      // lights switch on in a wave travelling up the tree
      const wave = THREE.MathUtils.clamp(level.current * 1.6 - (i / N) * 0.6, 0, 1);
      const k = 0.9 + wave * (2.5 * boost + Math.sin(t * 2.4 + d.ph) * 0.95); // softly lit even before "Fairy lights"
      ref.current!.setColorAt(i, tmp.copy(d.c).multiplyScalar(k));
      halos.current!.setColorAt(i, tmp.copy(d.c).multiplyScalar(wave * (0.45 + Math.sin(t * 2.4 + d.ph) * 0.12)));
    });
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
    if (halos.current!.instanceColor) halos.current!.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, N]} raycast={() => null}>
        <sphereGeometry args={[0.034, 8, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={halos} args={[undefined, undefined, N]} raycast={() => null}>
        <sphereGeometry args={[0.095, 6, 5]} />
        <meshBasicMaterial map={haloTex} transparent opacity={0.35} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </instancedMesh>
      <pointLight position={[0, 2.3, 2.2]} intensity={on ? 5.5 : 0.4} distance={8} color="#FFC27A" />
    </>
  );
}

function starGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.13 : 0.34;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2 });
  g.center();
  return g;
}

function TreeStar({ placed }: { placed: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(starGeometry, []);
  const halo = useMemo(radialTexture, []);
  const k = useRef(0);
  useFrame(({ clock }, dt) => {
    k.current = THREE.MathUtils.damp(k.current, placed ? 1 : 0, 4, dt);
    ref.current!.scale.setScalar(Math.max(0.001, k.current));
    ref.current!.rotation.y = Math.sin(clock.elapsedTime * 0.6) * 0.4;
  });
  return (
    <group ref={ref} position={[0, TOP_Y + 0.22, 0]}>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#E8BD75" emissive="#FFE09C" emissiveIntensity={2.8} metalness={0.8} roughness={0.22} toneMapped={false} />
      </mesh>
      <sprite scale={[1.6, 1.6, 1]} raycast={() => null}>
        <spriteMaterial map={halo} color="#FFE2A8" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight intensity={placed ? 5 : 0} distance={5} color="#F4D9A0" />
    </group>
  );
}

/** Gentle orbiting golden fairy dust around the tree when lit or decorated. */
function SwirlingMagic({ active, complete, count }: { active: boolean; complete: boolean; count: number }) {
  const N = 120;
  // every newly hung ornament sends a bright spiral up and round the tree
  const burstAt = useRef(-100);
  const last = useRef(count);
  useEffect(() => {
    if (count > last.current) burstAt.current = now();
    last.current = count;
  }, [count]);
  const matRef = useRef<THREE.PointsMaterial>(null);
  const map = useMemo(radialTexture, []);
  const { geo, seeds } = useMemo(() => {
    const r = rng(88);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const seeds = Array.from({ length: N }, (_, i) => ({
      t: i / N,
      sp: 0.12 + r() * 0.12,
      off: r() * Math.PI * 2,
      radOff: 0.22 + r() * 0.35,
    }));
    return { geo, seeds };
  }, []);
  useFrame(({ clock }, dt) => {
    const age = now() - burstAt.current;
    const burst = age < 2.2 ? Math.sin((age / 2.2) * Math.PI) : 0;
    const target = Math.max(complete ? 0.85 : active ? 0.42 : 0, burst);
    matRef.current!.opacity = THREE.MathUtils.damp(matRef.current!.opacity, target, 6, dt);
    matRef.current!.size = 0.085 + burst * 0.05;
    if (matRef.current!.opacity < 0.01) return;
    const p = geo.attributes.position as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    seeds.forEach((s, i) => {
      // during a burst the dust races upwards from the skirt to the star
      const u = age < 2.2 ? (s.t * 0.35 + age / 2.2) % 1 : (s.t + t * s.sp) % 1;
      const y = 0.6 + u * (TOP_Y - 0.3);
      const r = envelope(y) + s.radOff;
      const a = u * Math.PI * 6 + s.off + t * 0.4;
      p.setXYZ(i, Math.cos(a) * r, y + Math.sin(t * 2 + s.off) * 0.08, Math.sin(a) * r);
    });
    p.needsUpdate = true;
  });
  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <pointsMaterial
        ref={matRef}
        map={map}
        size={0.085}
        color={glow("#FFE2A8", 3.2)}
        transparent
        opacity={0}
        depthWrite={false}
        toneMapped={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ─────────────────────── particles ───────────────────────
function useBurst(count: number, seed: number) {
  return useMemo(() => {
    const r = rng(seed);
    const pos = new Float32Array(count * 3);
    const vel = Array.from({ length: count }, () => new THREE.Vector3());
    const origin = Array.from({ length: count }, () => new THREE.Vector3());
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geo, vel, origin, r };
  }, [count, seed]);
}

/** Snow that tumbles off the branches when the tree is shaken. */
function SnowPuff() {
  const N = 120;
  const { geo, vel, origin, r } = useBurst(N, 9);
  const shakeAt = useDecorate((s) => s.shakeAt);
  const matRef = useRef<THREE.PointsMaterial>(null);
  useEffect(() => {
    for (let i = 0; i < N; i++) {
      const t = TIERS[Math.floor(r() * TIERS.length)];
      const a = r() * Math.PI * 2;
      origin[i].set(Math.sin(a) * t.r * 0.8, t.y, Math.cos(a) * t.r * 0.8);
      vel[i].set((r() - 0.5) * 0.4, -0.3 - r() * 0.5, (r() - 0.5) * 0.4);
    }
  }, [shakeAt, origin, vel, r]);
  useFrame(() => {
    const age = performance.now() / 1000 - shakeAt;
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      const o = origin[i];
      const v = vel[i];
      p.setXYZ(i, o.x + v.x * age, Math.max(0.05, o.y + v.y * age - 0.6 * age * age), o.z + v.z * age);
    }
    p.needsUpdate = true;
    if (matRef.current) matRef.current.opacity = age < 2 ? 0.9 * (1 - age / 2) : 0;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial ref={matRef} size={0.05} color="#ffffff" transparent depthWrite={false} opacity={0} />
    </points>
  );
}

/** Golden sparkle fountain when the tree is completed. */
function Celebration() {
  const N = 400;
  const { geo, vel, origin, r } = useBurst(N, 21);
  const celebrateAt = useDecorate((s) => s.celebrateAt);
  const matRef = useRef<THREE.PointsMaterial>(null);
  useEffect(() => {
    for (let i = 0; i < N; i++) {
      origin[i].set(0, TOP_Y * (0.3 + r() * 0.7), 0);
      const a = r() * Math.PI * 2;
      const up = 0.5 + r() * 2.2;
      vel[i].set(Math.sin(a) * (0.6 + r() * 1.5), up, Math.cos(a) * (0.6 + r() * 1.5));
    }
  }, [celebrateAt, origin, vel, r]);
  useFrame(() => {
    const age = performance.now() / 1000 - celebrateAt;
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      p.setXYZ(i, origin[i].x + vel[i].x * age, origin[i].y + vel[i].y * age - 0.9 * age * age, origin[i].z + vel[i].z * age);
    }
    p.needsUpdate = true;
    if (matRef.current) matRef.current.opacity = age < 3.5 ? 1 - age / 3.5 : 0;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial ref={matRef} size={0.06} color={glow("#F4D9A0", 4)} transparent depthWrite={false} opacity={0} toneMapped={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}
