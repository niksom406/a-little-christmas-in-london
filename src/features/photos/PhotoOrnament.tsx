"use client";

import { useEffect, useMemo, useState } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { usePhotos, type PhotoStyle } from "./photo-store";

/** Loads a photo as a centre-cropped square texture (no Suspense, so the tree never blinks out). */
export function useSquareTexture(url?: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!url) return;
    let live = true;
    const t = new THREE.TextureLoader().load(url, (t) => {
      const { width: w, height: h } = t.image as HTMLImageElement;
      const k = Math.min(w, h);
      t.repeat.set(k / w, k / h);
      t.offset.set((1 - k / w) / 2, (1 - k / h) / 2);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      if (live) setTex(t);
    });
    return () => {
      live = false;
      t.dispose();
      setTex(null);
    };
  }, [url]);
  return tex;
}

/** A gently domed disc, so the photo curves like it is printed on a bauble. */
function domeGeometry(r: number) {
  const g = new THREE.SphereGeometry(r, 32, 24);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * r) + 0.5, p.getY(i) / (2 * r) + 0.5);
  return g;
}

const GOLD = <meshStandardMaterial color="#d9a955" metalness={0.95} roughness={0.25} />;

export function PhotoShape({ url, style }: { url?: string; style: PhotoStyle }) {
  const tex = useSquareTexture(url);
  const dome = useMemo(() => domeGeometry(0.16), []);
  // lit from within just enough to read in candlelight
  const print = tex ? (
    <meshStandardMaterial key="photo" map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.1} roughness={0.35} />
  ) : (
    <meshStandardMaterial key="blank" color="#d8cbb4" roughness={0.6} />
  );
  if (style === "polaroid")
    return (
      <group position={[0, -0.04, 0]}>
        <RoundedBox args={[0.3, 0.36, 0.014]} radius={0.006} castShadow>
          <meshStandardMaterial color="#f7f3e8" roughness={0.7} />
        </RoundedBox>
        <mesh position={[0, 0.03, 0.009]}>
          <planeGeometry args={[0.255, 0.255]} />
          {print}
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[0.035, 0.06, 0.035]} />
          <meshStandardMaterial color="#b98d55" roughness={0.8} />
        </mesh>
      </group>
    );
  if (style === "frame")
    return (
      <group position={[0, -0.03, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <RoundedBox key={i} args={[0.34, 0.045, 0.04]} radius={0.012} position={[[0, 0.148, 0], [0.148, 0, 0], [0, -0.148, 0], [-0.148, 0, 0]][i] as [number, number, number]} rotation={[0, 0, (i * Math.PI) / 2]} castShadow>
            {GOLD}
          </RoundedBox>
        ))}
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[0.27, 0.27]} />
          {print}
        </mesh>
        <mesh position={[0, 0, -0.012]}>
          <boxGeometry args={[0.3, 0.3, 0.02]} />
          <meshStandardMaterial color="#4a2e1c" roughness={0.8} />
        </mesh>
      </group>
    );
  return (
    <group position={[0, -0.03, 0]}>
      <mesh geometry={dome} scale={[1, 1, 0.3]} castShadow>
        {print}
      </mesh>
      <mesh>
        <torusGeometry args={[0.162, 0.016, 12, 40]} />
        {GOLD}
      </mesh>
      <mesh position={[0, 0.185, 0]}>
        <cylinderGeometry args={[0.03, 0.035, 0.05, 14]} />
        {GOLD}
      </mesh>
    </group>
  );
}

export function PhotoOrnament({ id }: { id?: string }) {
  const photo = usePhotos((s) => s.photos.find((p) => p.id === id));
  return <PhotoShape url={photo?.url} style={photo?.style ?? "bauble"} />;
}
