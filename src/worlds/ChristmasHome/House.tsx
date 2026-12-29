"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Snowfall } from "@/components/Snowfall";
import { paintingTexture, radialTexture } from "@/lib/materials";
import type { Quality } from "@/lib/device";
import { building, type Book } from "./architecture";
import { PICTURES, curtain, furniture } from "./furniture";
import { Greenery, discard } from "./greenery";
import { outside } from "./outside";
import { BREAST, LAMP, ROOM, RUG, SOFA, TABLE, TREE } from "./plan";
import { Joiner, flakePrint, persianRug, spineTexture, surfaces } from "./surfaces";

/** Everything in the room that only has to be looked at: built once, a mesh for each kind of surface. */
export function House({ quality }: { quality: Quality }) {
  const high = quality === "high";
  const { group, tick } = useMemo(() => {
    const out = new THREE.Group();
    const j = new Joiner();
    const g = new Greenery(high);
    const books: Book[] = [];
    building(j, g, books);
    furniture(j, g);
    out.add(j.build(high));

    const spine = spineTexture();
    const covers = new THREE.MeshStandardMaterial({ map: spine, roughness: 0.62 });
    const plain = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    const pages = new THREE.MeshStandardMaterial({ color: "#d8c8a4", roughness: 1 });
    // right, left, top, bottom, back of the book (which faces the room), front edge
    const row = new THREE.InstancedMesh(new THREE.BoxGeometry(), [plain, plain, pages, pages, covers, plain], books.length);
    const c = new THREE.Color();
    books.forEach((b, i) => (row.setMatrixAt(i, b.m), row.setColorAt(i, c.set(b.c))));
    row.receiveShadow = high;
    row.raycast = () => {};
    out.add(row);

    const green = g.build();
    out.add(green.group);
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug")) console.info("home", g.size, books.length, "books");
    return { group: out, tick: green.tick };
  }, [high]);
  const view = useMemo(() => outside(high), [high]);
  useEffect(
    () => () => {
      const keep = new Set<THREE.Material>(Object.values(surfaces()));
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const q of m.material ? [m.material].flat() : []) if (!keep.has(q)) q.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      discard(view.group);
    },
    [group, view]
  );
  useFrame(({ clock }) => tick(clock.elapsedTime));

  return (
    <>
      <primitive object={group} />
      <primitive object={view.group} />
      <Lamps at={view.lamps} />
      {/* snow in the street: near flakes and far ones */}
      <Snowfall count={high ? 1500 : 700} area={NEAR} center={[1, 4, ROOM.z0 - 8.6]} speed={0.9} size={0.8} />
      <Snowfall count={high ? 2200 : 900} area={FAR} center={[2, 9, ROOM.z0 - 34]} speed={1.1} size={2} opacity={0.75} />
      <Carpet high={high} />
      <Curtains high={high} />
      <Pictures />
      <Contacts />
    </>
  );
}
const NEAR: [number, number, number] = [18, 12, 14];
const FAR: [number, number, number] = [60, 24, 36];

function Lamps({ at }: { at: number[] }) {
  const map = useMemo(radialTexture, []);
  const g = useMemo(() => new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), [at]);
  return (
    <points geometry={g} raycast={() => null}>
      <pointsMaterial map={map} size={5} color="#ffae58" transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </points>
  );
}

function Carpet({ high }: { high: boolean }) {
  const map = useMemo(persianRug, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[RUG.x, 0.012, RUG.z]} receiveShadow={high} raycast={() => null}>
      <planeGeometry args={[RUG.w, RUG.d]} />
      <meshStandardMaterial map={map} roughness={0.97} />
    </mesh>
  );
}

/** Heavy velvet either side of the window, drawn back with gold cord. */
function Curtains({ high }: { high: boolean }) {
  const cloth = useMemo(() => ([-1, 1] as const).map((s) => ({ s, g: curtain(s) })), []);
  return cloth.map(({ s, g }) => (
    <group key={s} position={[1.1 + s * 1.95, 2.56, ROOM.z0 + 0.36]}>
      <mesh geometry={g} castShadow={high} receiveShadow={high} raycast={() => null}>
        <meshPhysicalMaterial color="#8a121e" roughness={0.86} sheen={1} sheenRoughness={0.4} sheenColor="#c94a55" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[s * 0.32, -0.48, 0.05]} rotation={[Math.PI / 2, s * 0.2, 0]} scale={[1, 0.42, 1]} raycast={() => null}>
        <torusGeometry args={[0.29, 0.024, 8, 40]} />
        <meshStandardMaterial color="#d6a448" roughness={0.5} metalness={0.45} />
      </mesh>
      {/* the tassel */}
      <group position={[s * 0.12, -0.6, 0.2]}>
        <mesh raycast={() => null}>
          <sphereGeometry args={[0.045, 14, 10]} />
          <meshStandardMaterial color="#d6a448" roughness={0.5} metalness={0.45} />
        </mesh>
        <mesh position={[0, -0.14, 0]} raycast={() => null}>
          <coneGeometry args={[0.055, 0.26, 14]} />
          <meshStandardMaterial color="#c08c34" roughness={0.8} metalness={0.2} />
        </mesh>
      </group>
    </group>
  ));
}

function Pictures() {
  const art = useMemo(() => ({ village: paintingTexture(), flake: flakePrint("#1c3a2f") }), []);
  return PICTURES.map((p, i) => (
    <mesh key={i} position={[p.at[0] + Math.sin(p.turn) * 0.045, p.at[1], p.at[2] + Math.cos(p.turn) * 0.045]} rotation={[0, p.turn, 0]} raycast={() => null}>
      <planeGeometry args={[p.w - 0.18, p.h - 0.18]} />
      <meshStandardMaterial map={art[p.art]} roughness={0.6} />
    </mesh>
  ));
}

/** Soft dark where heavy things meet the floor. */
const UNDER: [number, number, number, number, number, number][] = [
  // x, z, width, depth, turn, how dark
  [SOFA.x, SOFA.z, SOFA.w * 1.16, SOFA.d * 1.5, SOFA.turn, 0.75],
  [TABLE.x, TABLE.z, TABLE.r * 2.7, TABLE.r * 2.7, 0, 0.6],
  [TREE.x, TREE.z, 4.6, 4.6, 0, 0.8],
  [LAMP.x, LAMP.z, 1.9, 1.9, 0, 0.6],
  [-5.0, 5.75, 2.4, 2.2, 0, 0.7],
  [-3.75, 6.55, 1.3, 1.3, 0, 0.5],
  [BREAST.x + 0.95, -1.6, 2.5, 5.2, 0, 0.45],
];
function Contacts() {
  const map = useMemo(radialTexture, []);
  return UNDER.map(([x, z, w, d, turn, k], i) => (
    <mesh key={i} position={[x, 0.018 + i * 0.0006, z]} rotation={[-Math.PI / 2, 0, turn]} raycast={() => null} renderOrder={1}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial map={map} color="#0a0402" transparent opacity={k} depthWrite={false} />
    </mesh>
  ));
}
