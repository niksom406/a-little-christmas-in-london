"use client";

/**
 * Procedural London street props shared by the intro (and, later, the
 * miniature London world): terraced buildings with lit windows, shopfronts,
 * facade garlands, Regent-style overhead string lights, ornate lamp posts,
 * red telephone boxes, Christmas trees, a red double-decker bus, Big Ben,
 * and a glowing London Eye. Instanced where repeated so it stays cheap on phones.
 */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { glow, radialTexture, rng } from "@/lib/materials";

const FACADES = ["#4a2c2a", "#5c3932", "#d8cbb4", "#c9b99a", "#2b3248", "#613b33", "#e3d8c4"];

export interface BuildingSpec {
  side: -1 | 1;
  z: number;
  width: number;
  height: number;
  color: string;
}

export function makeStreet(seed: number, from = 26, to = -80, skip: [number, number][] = []): BuildingSpec[] {
  const r = rng(seed);
  const out: BuildingSpec[] = [];
  for (const side of [-1, 1] as const) {
    let z = from;
    while (z > to) {
      const width = 5 + r() * 4;
      const zc = z - width / 2;
      const blocked = side === -1 && skip.some(([a, b]) => zc < a && zc > b);
      if (!blocked) out.push({ side, z: zc, width, height: 9 + r() * 9, color: FACADES[Math.floor(r() * FACADES.length)] });
      z -= width + 0.15;
    }
  }
  return out;
}

const DEPTH = 8;
const STREET_EDGE = 6; // facade x position

export function Buildings({ specs, seed = 3 }: { specs: BuildingSpec[]; seed?: number }) {
  const windows = useRef<THREE.InstancedMesh>(null);
  const shops = useRef<THREE.InstancedMesh>(null);
  const frames = useRef<THREE.InstancedMesh>(null);
  const garlands = useRef<THREE.InstancedMesh>(null);
  const facadeBulbs = useRef<THREE.InstancedMesh>(null);

  const { winMatrices, winColors, shopMatrices, shopColors, frameMatrices, garlandMatrices, bulbMatrices, bulbColors } = useMemo(() => {
    const r = rng(seed);
    const winMatrices: THREE.Matrix4[] = [];
    const winColors: THREE.Color[] = [];
    const shopMatrices: THREE.Matrix4[] = [];
    const shopColors: THREE.Color[] = [];
    const frameMatrices: THREE.Matrix4[] = [];
    const garlandMatrices: THREE.Matrix4[] = [];
    const bulbMatrices: THREE.Matrix4[] = [];
    const bulbColors: THREE.Color[] = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();

    for (const b of specs) {
      const fx = b.side * (STREET_EDGE - 0.02);
      const frameX = b.side * (STREET_EDGE - 0.04);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-b.side * Math.PI) / 2);

      // shop front at ground floor with warm golden interior glow
      m.compose(new THREE.Vector3(fx, 1.65, b.z), q, new THREE.Vector3(b.width * 0.78, 2.35, 1));
      shopMatrices.push(m.clone());
      shopColors.push(glow(r() > 0.25 ? "#FF9B45" : "#F4D9A0", 1.15 + r() * 0.95));

      // decorative fascia border above shop window
      m.compose(new THREE.Vector3(frameX, 3.05, b.z), q, new THREE.Vector3(b.width * 0.84, 0.28, 0.14));
      frameMatrices.push(m.clone());

      // swagged evergreen garland across the shopfront & upper sill
      const swagCount = Math.max(8, Math.floor(b.width * 2));
      for (let g = 0; g < swagCount; g++) {
        const t = g / (swagCount - 1);
        const gz = b.z + (t - 0.5) * b.width * 0.84;
        const swagY = 3.18 - Math.sin(t * Math.PI) * 0.34;
        p.set(b.side * (STREET_EDGE - 0.16), swagY, gz);
        s.set(0.24, 0.24, 0.24);
        m.compose(p, q, s);
        garlandMatrices.push(m.clone());

        if (g % 2 === 0) {
          p.set(b.side * (STREET_EDGE - 0.26), swagY - 0.03, gz);
          s.set(0.055, 0.055, 0.055);
          m.compose(p, q, s);
          bulbMatrices.push(m.clone());
          bulbColors.push(glow(g % 6 === 0 ? "#ff5263" : "#FFD48A", 3.4));
        }
      }

      // upper windows + window frames
      const cols = Math.max(2, Math.floor(b.width / 1.65));
      for (let f = 1; f * 3 + 1.6 < b.height - 0.8; f++) {
        for (let c = 0; c < cols; c++) {
          const off = (c - (cols - 1) / 2) * (b.width / cols);
          const wy = f * 3 + 1.65;
          m.compose(new THREE.Vector3(fx, wy, b.z + off), q, new THREE.Vector3(0.88, 1.65, 1));
          winMatrices.push(m.clone());
          const lit = r();
          winColors.push(
            lit > 0.32
              ? glow(lit > 0.8 ? "#FFE2AD" : "#FFB869", 1.0 + r() * 1.25)
              : new THREE.Color("#10182c").lerp(new THREE.Color("#2b3550"), r())
          );

          // stone sill / lintel
          m.compose(new THREE.Vector3(frameX, wy - 0.88, b.z + off), q, new THREE.Vector3(1.06, 0.11, 0.14));
          frameMatrices.push(m.clone());
          m.compose(new THREE.Vector3(frameX, wy + 0.88, b.z + off), q, new THREE.Vector3(1.04, 0.12, 0.12));
          frameMatrices.push(m.clone());
        }
      }
    }
    return { winMatrices, winColors, shopMatrices, shopColors, frameMatrices, garlandMatrices, bulbMatrices, bulbColors };
  }, [specs, seed]);

  useLayoutEffect(() => {
    winMatrices.forEach((mm, i) => {
      windows.current!.setMatrixAt(i, mm);
      windows.current!.setColorAt(i, winColors[i]);
    });
    shopMatrices.forEach((mm, i) => {
      shops.current!.setMatrixAt(i, mm);
      shops.current!.setColorAt(i, shopColors[i]);
    });
    frameMatrices.forEach((mm, i) => frames.current!.setMatrixAt(i, mm));
    garlandMatrices.forEach((mm, i) => garlands.current!.setMatrixAt(i, mm));
    bulbMatrices.forEach((mm, i) => {
      facadeBulbs.current!.setMatrixAt(i, mm);
      facadeBulbs.current!.setColorAt(i, bulbColors[i]);
    });
    windows.current!.instanceMatrix.needsUpdate = true;
    shops.current!.instanceMatrix.needsUpdate = true;
    frames.current!.instanceMatrix.needsUpdate = true;
    garlands.current!.instanceMatrix.needsUpdate = true;
    facadeBulbs.current!.instanceMatrix.needsUpdate = true;
    if (windows.current!.instanceColor) windows.current!.instanceColor.needsUpdate = true;
    if (shops.current!.instanceColor) shops.current!.instanceColor.needsUpdate = true;
    if (facadeBulbs.current!.instanceColor) facadeBulbs.current!.instanceColor.needsUpdate = true;
  }, [winMatrices, winColors, shopMatrices, shopColors, frameMatrices, garlandMatrices, bulbMatrices, bulbColors]);

  return (
    <group>
      {specs.map((b, i) => (
        <group key={i} position={[b.side * (STREET_EDGE + DEPTH / 2), 0, b.z]}>
          <mesh position={[0, b.height / 2, 0]} receiveShadow>
            <boxGeometry args={[DEPTH, b.height, b.width]} />
            <meshStandardMaterial color={b.color} roughness={0.9} />
          </mesh>
          {/* cornice with a dusting of snow */}
          <mesh position={[-b.side * 0.14, b.height + 0.16, 0]}>
            <boxGeometry args={[DEPTH + 0.45, 0.32, b.width + 0.12]} />
            <meshStandardMaterial color="#e9e6e1" roughness={1} />
          </mesh>
          <mesh position={[-b.side * (DEPTH / 2 - 1.2), b.height + 0.85, b.width * 0.25]}>
            <boxGeometry args={[0.7, 1.5, 0.9]} />
            <meshStandardMaterial color="#3a2a26" roughness={1} />
          </mesh>
          {/* shop awning with snow dusting & warm festive trim */}
          <mesh position={[-b.side * (DEPTH / 2 + 0.48), 2.98, 0]} rotation={[0, 0, b.side * 0.35]}>
            <boxGeometry args={[1.05, 0.09, b.width * 0.84]} />
            <meshStandardMaterial color={i % 3 === 0 ? "#9e1c2b" : i % 3 === 1 ? "#123C32" : "#192647"} roughness={0.65} />
          </mesh>
          <mesh position={[-b.side * (DEPTH / 2 + 0.46), 3.04, 0]} rotation={[0, 0, b.side * 0.35]}>
            <boxGeometry args={[0.98, 0.04, b.width * 0.82]} />
            <meshStandardMaterial color="#edf1f7" roughness={1} />
          </mesh>
          {/* glowing wreath on every other facade */}
          {i % 2 === 0 && (
            <group position={[-b.side * (DEPTH / 2 + 0.08), 3.25, 0]} rotation={[0, (-b.side * Math.PI) / 2, 0]}>
              <mesh>
                <torusGeometry args={[0.32, 0.09, 8, 20]} />
                <meshStandardMaterial color="#184a32" roughness={0.85} />
              </mesh>
              <mesh position={[0, -0.32, 0.06]}>
                <sphereGeometry args={[0.08, 8, 8]} />
                <meshStandardMaterial color="#b31b2c" roughness={0.4} />
              </mesh>
            </group>
          )}
        </group>
      ))}
      <instancedMesh ref={windows} args={[undefined, undefined, winMatrices.length]}>
        <planeGeometry />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={shops} args={[undefined, undefined, shopMatrices.length]}>
        <planeGeometry />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={frames} args={[undefined, undefined, frameMatrices.length]}>
        <boxGeometry />
        <meshStandardMaterial color="#dfd4be" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={garlands} args={[undefined, undefined, garlandMatrices.length]}>
        <dodecahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#16462e" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={facadeBulbs} args={[undefined, undefined, bulbMatrices.length]}>
        <sphereGeometry args={[1, 6, 5]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/** Regent-Street-style overhead light canopies: swags of bulbs + glowing central stars. */
export function StringLights({ from = 22, to = -70, step = 8, width = 12, height = 7.6 }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const starsRef = useRef<THREE.InstancedMesh>(null);

  const { base, starCenters } = useMemo(() => {
    const cols = ["#F4D9A0", "#FFE5B4", "#FFB869", "#ff5666"];
    const arr: { p: THREE.Vector3; c: THREE.Color; ph: number }[] = [];
    const starCenters: { p: THREE.Vector3; ph: number }[] = [];
    for (let z = from; z > to; z -= step) {
      // two intersecting swags per span for richer overhead illumination
      for (const layer of [0, 1]) {
        const bulbsPerSpan = 34;
        for (let i = 0; i < bulbsPerSpan; i++) {
          const t = i / (bulbsPerSpan - 1);
          const x = (t - 0.5) * width;
          const sag = layer === 0 ? Math.sin(t * Math.PI) * 1.45 : Math.sin(t * Math.PI * 2) ** 2 * 0.85;
          const y = height - sag + (layer === 1 ? 0.35 : 0);
          arr.push({
            p: new THREE.Vector3(x, y, z + (layer === 1 ? step * 0.45 : 0)),
            c: new THREE.Color(cols[(i + layer) % cols.length]),
            ph: (i * 0.43 + z) % 6.28,
          });
        }
      }
      starCenters.push({ p: new THREE.Vector3(0, height - 1.55, z), ph: z * 0.5 });
      starCenters.push({ p: new THREE.Vector3(-2.6, height - 0.9, z), ph: z * 0.7 + 1 });
      starCenters.push({ p: new THREE.Vector3(2.6, height - 0.9, z), ph: z * 0.7 + 2 });
    }
    return { base: arr, starCenters };
  }, [from, to, step, width, height]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    base.forEach((b, i) => {
      m.makeTranslation(b.p.x, b.p.y, b.p.z);
      ref.current!.setMatrixAt(i, m);
      ref.current!.setColorAt(i, b.c.clone().multiplyScalar(3.2));
    });
    ref.current!.instanceMatrix.needsUpdate = true;

    starCenters.forEach((st, i) => {
      m.makeTranslation(st.p.x, st.p.y, st.p.z);
      starsRef.current!.setMatrixAt(i, m);
      starsRef.current!.setColorAt(i, glow("#FFE2A8", 4.2));
    });
    starsRef.current!.instanceMatrix.needsUpdate = true;
  }, [base, starCenters]);

  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < base.length; i += 2) {
      const k = 2.4 + Math.sin(t * 2.0 + base[i].ph) * 1.2;
      ref.current!.setColorAt(i, tmp.copy(base[i].c).multiplyScalar(k));
    }
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, base.length]}>
        <sphereGeometry args={[0.068, 8, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={starsRef} args={[undefined, undefined, starCenters.length]}>
        <octahedronGeometry args={[0.24]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

export function LampPosts({ from = 20, to = -70, step = 13 }) {
  const halo = useMemo(radialTexture, []);
  const zs = useMemo(() => {
    const a: number[] = [];
    for (let z = from; z > to; z -= step) a.push(z);
    return a;
  }, [from, to, step]);
  return (
    <group>
      {zs.flatMap((z) =>
        ([-1, 1] as const).map((s) => (
          <group key={`${z}${s}`} position={[s * 5.05, 0, z + (s > 0 ? step / 2 : 0)]}>
            <mesh position={[0, 0.25, 0]}>
              <cylinderGeometry args={[0.14, 0.18, 0.5, 10]} />
              <meshStandardMaterial color="#14181e" metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh position={[0, 2.15, 0]}>
              <cylinderGeometry args={[0.06, 0.1, 3.8, 8]} />
              <meshStandardMaterial color="#14181e" metalness={0.7} roughness={0.35} />
            </mesh>
            {/* festive greenery wreath & red bow around the post */}
            <mesh position={[0, 3.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.14, 0.045, 6, 14]} />
              <meshStandardMaterial color="#184a32" roughness={0.9} />
            </mesh>
            <mesh position={[-s * 0.12, 3.4, 0]}>
              <sphereGeometry args={[0.05, 6, 6]} />
              <meshStandardMaterial color="#b31b2c" roughness={0.4} />
            </mesh>
            <mesh position={[0, 3.72, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, 0.5, 6]} />
              <meshStandardMaterial color="#14181e" metalness={0.7} roughness={0.4} />
            </mesh>
            <mesh position={[0, 4.18, 0]}>
              <cylinderGeometry args={[0.24, 0.16, 0.48, 6]} />
              <meshBasicMaterial color={glow("#FFC87D", 4.5)} toneMapped={false} />
            </mesh>
            <mesh position={[0, 4.52, 0]}>
              <coneGeometry args={[0.28, 0.24, 6]} />
              <meshStandardMaterial color="#14181e" />
            </mesh>
            <sprite position={[0, 4.18, 0]} scale={[2.6, 2.6, 1]} raycast={() => null}>
              <spriteMaterial map={halo} color="#ffb35c" transparent opacity={0.38} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          </group>
        ))
      )}
    </group>
  );
}

/** Iconic red London K6 telephone booth with snow cap and warm interior glow. */
export function PhoneBox({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* plinth */}
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[0.98, 0.12, 0.98]} />
        <meshStandardMaterial color="#202024" roughness={0.7} />
      </mesh>
      {/* red frame */}
      <mesh position={[0, 1.28, 0]} castShadow>
        <boxGeometry args={[0.9, 2.35, 0.9]} />
        <meshStandardMaterial color="#b0121e" roughness={0.3} metalness={0.2} />
      </mesh>
      {/* warm glowing interior glass panels on 3 visible sides */}
      {[0, Math.PI / 2, -Math.PI / 2, Math.PI].map((ry, idx) => (
        <group key={idx} rotation={[0, ry, 0]}>
          <mesh position={[0, 1.38, 0.455]}>
            <planeGeometry args={[0.64, 1.65]} />
            <meshBasicMaterial color={glow("#FFC982", 2.2)} toneMapped={false} />
          </mesh>
          {/* muntin grid */}
          {[-0.18, 0.18].map((x) => (
            <mesh key={x} position={[x, 1.38, 0.462]}>
              <planeGeometry args={[0.04, 1.65]} />
              <meshStandardMaterial color="#9c101b" />
            </mesh>
          ))}
          {[-0.5, 0, 0.5].map((y) => (
            <mesh key={y} position={[0, 1.38 + y, 0.462]}>
              <planeGeometry args={[0.64, 0.04]} />
              <meshStandardMaterial color="#9c101b" />
            </mesh>
          ))}
        </group>
      ))}
      {/* domed roof + snow dusting */}
      <mesh position={[0, 2.52, 0]} scale={[1, 0.48, 1]}>
        <sphereGeometry args={[0.48, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#b0121e" roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.57, 0]} scale={[1.02, 0.42, 1.02]}>
        <sphereGeometry args={[0.45, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
        <meshStandardMaterial color="#f2f4f8" roughness={1} />
      </mesh>
      <pointLight position={[0, 1.6, 0.6]} intensity={5} distance={6} color="#FFB869" />
    </group>
  );
}

/** Illuminated London Eye in the background skyline, turning gently. */
export function LondonEye({ position = [22, 0, -135] as [number, number, number], scale = 1 }) {
  const wheel = useRef<THREE.Group>(null);
  const pods = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return [Math.cos(a) * 18, Math.sin(a) * 18] as [number, number];
      }),
    []
  );
  useFrame(({ clock }) => {
    if (wheel.current) wheel.current.rotation.z = clock.elapsedTime * 0.04;
  });
  return (
    <group position={position} scale={scale} rotation={[0, -0.25, 0]}>
      {/* A-frame support legs */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 7.5, 10.5, -2]} rotation={[0, 0, s * 0.34]}>
          <cylinderGeometry args={[0.35, 0.55, 22.5, 8]} />
          <meshStandardMaterial color="#2a354f" metalness={0.5} roughness={0.6} />
        </mesh>
      ))}
      <group ref={wheel} position={[0, 20.5, 0]}>
        <mesh>
          <torusGeometry args={[18, 0.25, 8, 64]} />
          <meshBasicMaterial color={glow("#F4D9A0", 2.0)} toneMapped={false} fog={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[16.8, 0.16, 6, 48]} />
          <meshBasicMaterial color={glow("#8fb3ff", 1.5)} toneMapped={false} fog={false} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} rotation={[0, 0, (i / 12) * Math.PI]}>
            <cylinderGeometry args={[0.08, 0.08, 35.6, 5]} />
            <meshBasicMaterial color={glow("#E8BD75", 1.1)} toneMapped={false} fog={false} />
          </mesh>
        ))}
        {pods.map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0]}>
            <sphereGeometry args={[0.62, 8, 8]} />
            <meshBasicMaterial color={glow(i % 4 === 0 ? "#FF9B45" : "#FFE2A8", 3.0)} toneMapped={false} fog={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A stylised Christmas tree with rich spiral bulbs and baubles. */
export function StreetTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const bulbs = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(() => {
    const r = rng(Math.floor(position[2] * 100) + 17);
    const a: { p: THREE.Vector3; big: boolean }[] = [];
    for (let i = 0; i < 110; i++) {
      const t = i / 110;
      const y = 0.72 + t * 3.45;
      const rad = (1 - t) * 1.32 + 0.08;
      const ang = t * Math.PI * 16 + r() * 0.35;
      a.push({ p: new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad), big: i % 5 === 0 });
    }
    return a;
  }, [position]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const s = new THREE.Vector3();
    pts.forEach((pt, i) => {
      s.setScalar(pt.big ? 1.5 : 1);
      m.compose(pt.p, new THREE.Quaternion(), s);
      bulbs.current!.setMatrixAt(i, m);
      bulbs.current!.setColorAt(i, glow(pt.big ? (i % 10 === 0 ? "#ff4d5a" : "#F4D9A0") : "#FFD08A", pt.big ? 4.2 : 3.2));
    });
    bulbs.current!.instanceMatrix.needsUpdate = true;
    if (bulbs.current!.instanceColor) bulbs.current!.instanceColor.needsUpdate = true;
  }, [pts]);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.48, 0.42, 0.7, 12]} />
        <meshStandardMaterial color="#6e1620" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.48, 0.035, 8, 24]} />
        <meshStandardMaterial color="#E8BD75" metalness={0.85} roughness={0.25} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 1.25 + i * 0.82, 0]}>
          <coneGeometry args={[1.45 - i * 0.3, 1.55, 12]} />
          <meshStandardMaterial color="#15422f" roughness={0.85} flatShading />
        </mesh>
      ))}
      <instancedMesh ref={bulbs} args={[undefined, undefined, pts.length]}>
        <sphereGeometry args={[0.052, 6, 5]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <mesh position={[0, 4.32, 0]}>
        <octahedronGeometry args={[0.22]} />
        <meshBasicMaterial color={glow("#FFE6AC", 5.5)} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Red double-decker bus that loops slowly along the street. */
export function Bus({ lane = 2, speed = 3.2, from = -85, to = 34, offset = 0 }) {
  const ref = useRef<THREE.Group>(null);
  const halo = useMemo(radialTexture, []);
  useFrame(({ clock }) => {
    const span = to - from;
    const z = from + (((clock.elapsedTime + offset) * speed) % span);
    ref.current!.position.set(lane, 0, z);
    ref.current!.rotation.y = speed < 0 ? Math.PI : 0; // UK: keep left
  });
  const winRow = (y: number) =>
    Array.from({ length: 6 }, (_, i) => (
      <group key={`${y}${i}`}>
        {([-1, 1] as const).map((s) => (
          <mesh key={s} position={[s * 1.27, y, -3.6 + i * 1.45]} rotation={[0, (s * Math.PI) / 2, 0]}>
            <planeGeometry args={[1.15, 0.78]} />
            <meshBasicMaterial color={glow("#FFD9A0", 1.9)} toneMapped={false} />
          </mesh>
        ))}
      </group>
    ));
  return (
    <group ref={ref}>
      <mesh position={[0, 2.35, 0]} castShadow>
        <boxGeometry args={[2.5, 4.1, 10]} />
        <meshStandardMaterial color="#b81422" roughness={0.3} metalness={0.18} />
      </mesh>
      {/* gold London stripe */}
      <mesh position={[0, 2.65, 0]}>
        <boxGeometry args={[2.53, 0.14, 10.02]} />
        <meshStandardMaterial color="#E8BD75" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[2.52, 0.5, 10.02]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
      {winRow(1.75)}
      {winRow(3.45)}
      {/* front windscreen and headlights face +z (towards viewer) */}
      <mesh position={[0, 2.0, 5.01]}>
        <planeGeometry args={[2.1, 1.0]} />
        <meshBasicMaterial color={glow("#FFE2B0", 1.5)} toneMapped={false} />
      </mesh>
      <mesh position={[0, 3.6, 5.01]}>
        <planeGeometry args={[1.6, 0.35]} />
        <meshBasicMaterial color={glow("#FFB04A", 2.8)} toneMapped={false} />
      </mesh>
      {[-0.9, 0.9].map((x) => (
        <group key={x} position={[x, 1.0, 5.02]}>
          <mesh>
            <circleGeometry args={[0.17, 12]} />
            <meshBasicMaterial color={glow("#FFF4D6", 6)} toneMapped={false} />
          </mesh>
          <sprite position={[0, 0, 0.15]} scale={[1.6, 1.6, 1]} raycast={() => null}>
            <spriteMaterial map={halo} color="#ffe0a8" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      ))}
      {/* glowing red tail lights */}
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 1.0, -5.02]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.13, 10]} />
          <meshBasicMaterial color={glow("#ff3848", 5)} toneMapped={false} />
        </mesh>
      ))}
      {[-3.2, 3.4].flatMap((z) =>
        [-1.2, 1.2].map((x) => (
          <mesh key={`${z}${x}`} position={[x, 0.5, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.5, 0.5, 0.3, 16]} />
            <meshStandardMaterial color="#0d0d0d" />
          </mesh>
        ))
      )}
    </group>
  );
}

/** Gothic clock tower inspired by Elizabeth Tower, with a ticking clock. */
export function ClockTower({ position = [0, 0, -100] as [number, number, number], scale = 1 }) {
  const minute = useRef<THREE.Group>(null);
  const hour = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.25;
    minute.current?.children.forEach((c) => (c.children[0].rotation.z = -t));
    hour.current?.children.forEach((c) => (c.children[0].rotation.z = -t / 12 - 1.2));
  });
  const stone = <meshStandardMaterial color="#8c7a5a" roughness={0.9} emissive="#5a3f1c" emissiveIntensity={0.5} />;
  const faces = [0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2;
    return { pos: [Math.sin(a) * 2.62, 0, Math.cos(a) * 2.62] as [number, number, number], rot: a };
  });
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 15, 0]}>
        <boxGeometry args={[4.4, 30, 4.4]} />
        {stone}
      </mesh>
      {/* vertical gold light strips */}
      {[-1.5, -0.5, 0.5, 1.5].map((x) => (
        <mesh key={x} position={[x, 15, 2.22]}>
          <boxGeometry args={[0.08, 28, 0.02]} />
          <meshBasicMaterial color={glow("#E8BD75", 2.4)} toneMapped={false} fog={false} />
        </mesh>
      ))}
      <mesh position={[0, 33, 0]}>
        <boxGeometry args={[5.2, 6, 5.2]} />
        {stone}
      </mesh>
      {faces.map((f, i) => (
        <group key={i} position={[f.pos[0], 33, f.pos[2]]} rotation={[0, f.rot, 0]}>
          <mesh>
            <circleGeometry args={[1.9, 40]} />
            <meshBasicMaterial color={glow("#F4D9A0", 2.7)} toneMapped={false} fog={false} />
          </mesh>
          <mesh position={[0, 0, -0.01]}>
            <ringGeometry args={[1.9, 2.15, 40]} />
            <meshStandardMaterial color="#2a2014" />
          </mesh>
        </group>
      ))}
      <group ref={minute}>
        {faces.map((f, i) => (
          <group key={i} position={[f.pos[0] * 1.004, 33, f.pos[2] * 1.004]} rotation={[0, f.rot, 0]}>
            <group>
              <mesh position={[0, 0.75, 0.02]}>
                <boxGeometry args={[0.08, 1.5, 0.02]} />
                <meshBasicMaterial color="#1a1208" />
              </mesh>
            </group>
          </group>
        ))}
      </group>
      <group ref={hour}>
        {faces.map((f, i) => (
          <group key={i} position={[f.pos[0] * 1.006, 33, f.pos[2] * 1.006]} rotation={[0, f.rot, 0]}>
            <group>
              <mesh position={[0, 0.5, 0.03]}>
                <boxGeometry args={[0.12, 1.0, 0.02]} />
                <meshBasicMaterial color="#1a1208" />
              </mesh>
            </group>
          </group>
        ))}
      </group>
      <mesh position={[0, 38, 0]}>
        <boxGeometry args={[4.2, 4, 4.2]} />
        <meshBasicMaterial color={glow("#E8BD75", 1.5)} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 44.5, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[3.2, 9, 4]} />
        <meshStandardMaterial color="#2c3a3a" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, 49.6, 0]}>
        <octahedronGeometry args={[0.35]} />
        <meshBasicMaterial color={glow("#F4D9A0", 5.5)} toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

/** A parked black cab: lit TAXI sign, headlights, snow on the roof. */
export function Taxi({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const halo = useMemo(radialTexture, []);
  const paint = <meshPhysicalMaterial color="#0c0d10" roughness={0.25} metalness={0.5} clearcoat={1} />;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[1.75, 0.8, 4.3]} />
        {paint}
      </mesh>
      <mesh position={[0, 1.42, -0.25]}>
        <boxGeometry args={[1.6, 0.66, 2.5]} />
        {paint}
      </mesh>
      {/* warm cabin windows */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.805, 1.42, -0.25]} rotation={[0, (s * Math.PI) / 2, 0]}>
          <planeGeometry args={[2.2, 0.46]} />
          <meshBasicMaterial color={glow("#ffcf8f", 0.9)} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 1.77, -0.25]}>
        <boxGeometry args={[1.55, 0.06, 2.4]} />
        <meshStandardMaterial color="#f2f4f8" roughness={1} />
      </mesh>
      <mesh position={[0, 1.86, 0.4]}>
        <boxGeometry args={[0.5, 0.14, 0.18]} />
        <meshBasicMaterial color={glow("#FFB04A", 3.5)} toneMapped={false} />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.78, 2.16]}>
            <circleGeometry args={[0.13, 12]} />
            <meshBasicMaterial color={glow("#FFF4D6", 5)} toneMapped={false} />
          </mesh>
          <sprite position={[x, 0.78, 2.3]} scale={[1.3, 1.3, 1]} raycast={() => null}>
            <spriteMaterial map={halo} color="#ffe0a8" transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          <mesh position={[x, 0.8, -2.16]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.1, 10]} />
            <meshBasicMaterial color={glow("#ff3848", 4)} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[-1.4, 1.4].flatMap((z) =>
        [-0.85, 0.85].map((x) => (
          <mesh key={`${z}${x}`} position={[x, 0.36, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.36, 0.36, 0.22, 14]} />
            <meshStandardMaterial color="#0a0a0a" />
          </mesh>
        ))
      )}
    </group>
  );
}
