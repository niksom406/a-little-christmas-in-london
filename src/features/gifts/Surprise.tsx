"use client";

import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { GiftType } from "@/config/christmas-config";
import { glow } from "@/lib/materials";

const GOLD = <meshStandardMaterial color="#E8BD75" metalness={0.95} roughness={0.22} />;
const SNOW = <meshStandardMaterial color="#f7f5f0" roughness={0.85} />;

/** The little object that rises out of an opened present. About 0.45 units tall, base at y = 0. */
export function Surprise({ type }: { type: GiftType }) {
  switch (type) {
    case "funny":
      return <JackInTheBox />;
    case "photos":
      return (
        <group position={[0, 0.24, 0]}>
          {[-1, 0, 1].map((i) => (
            <group key={i} position={[i * 0.1, -Math.abs(i) * 0.02, i * 0.02]} rotation={[0, 0, -i * 0.28]}>
              <RoundedBox args={[0.26, 0.32, 0.01]} radius={0.005}>
                <meshStandardMaterial color="#f7f3e8" roughness={0.7} />
              </RoundedBox>
              <mesh position={[0, 0.03, 0.007]}>
                <planeGeometry args={[0.22, 0.22]} />
                <meshStandardMaterial color={["#24407A", "#123C32", "#7a2632"][i + 1]} roughness={0.5} />
              </mesh>
              {/* a hill, a moon: the idea of a photograph */}
              <mesh position={[0.045, 0.085, 0.009]}>
                <circleGeometry args={[0.024, 20]} />
                <meshBasicMaterial color={glow("#F4D9A0", 1.3)} toneMapped={false} />
              </mesh>
              <mesh position={[0, -0.08, 0.009]} scale={[1, 0.42, 1]}>
                <circleGeometry args={[0.11, 24, 0, Math.PI]} />
                <meshBasicMaterial color="#cfd9ee" />
              </mesh>
            </group>
          ))}
        </group>
      );
    case "card":
      return (
        // the folded card, standing a little open: red velvet, cream paper with a gold edge, the ribbon and its gold seal
        <group position={[0, 0.24, 0]}>
          <RoundedBox args={[0.34, 0.46, 0.008]} radius={0.004} castShadow>
            <meshStandardMaterial color="#f3e6cb" roughness={0.8} />
          </RoundedBox>
          <group position={[-0.17, 0, 0.008]} rotation={[0, -0.32, 0]}>
            <group position={[0.17, 0, 0]}>
              <RoundedBox args={[0.34, 0.46, 0.008]} radius={0.004} castShadow>
                <meshPhysicalMaterial color="#8a1829" roughness={0.85} sheen={1} sheenColor="#e0606f" />
              </RoundedBox>
              <mesh position={[0, 0, 0.005]}>
                <boxGeometry args={[0.302, 0.422, 0.002]} />
                <meshStandardMaterial color="#e8bd75" metalness={0.25} roughness={0.4} emissive="#b98436" emissiveIntensity={0.35} />
              </mesh>
              <mesh position={[0, 0, 0.0065]}>
                <boxGeometry args={[0.292, 0.412, 0.002]} />
                <meshStandardMaterial color="#f7eedb" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0, 0.0085]}>
                <boxGeometry args={[0.045, 0.462, 0.003]} />
                <meshPhysicalMaterial color="#a92332" roughness={0.35} sheen={1} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.042, 0.12, 0.018]} rotation={[0, 0, s * 0.5]} scale={[1.3, 0.75, 1]}>
                  <torusGeometry args={[0.03, 0.011, 8, 24]} />
                  <meshPhysicalMaterial color="#a92332" roughness={0.35} sheen={1} />
                </mesh>
              ))}
              <mesh position={[0, 0, 0.014]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.036, 0.04, 0.012, 24]} />
                <meshStandardMaterial color="#e8bd75" metalness={0.25} roughness={0.4} emissive="#b98436" emissiveIntensity={0.35} />
              </mesh>
            </group>
          </group>
        </group>
      );
    case "animation":
      return <TinyLantern />;
    case "village":
      return (
        // a snowy little house with its lights on
        <group position={[0, 0.06, 0]}>
          <RoundedBox args={[0.26, 0.2, 0.22]} radius={0.008} position={[0, 0.1, 0]} castShadow>
            <meshStandardMaterial color="#a3262f" roughness={0.7} />
          </RoundedBox>
          {[-1, 1].map((s) => (
            <group key={s}>
              <RoundedBox args={[0.2, 0.035, 0.28]} radius={0.016} position={[s * 0.078, 0.245, 0]} rotation={[0, 0, -s * 0.72]} castShadow>
                {SNOW}
              </RoundedBox>
              <mesh position={[s * 0.075, 0.115, 0.112]}>
                <planeGeometry args={[0.05, 0.065]} />
                <meshBasicMaterial color={glow("#FFC46B", 2)} toneMapped={false} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.06, 0.112]}>
            <planeGeometry args={[0.055, 0.12]} />
            <meshStandardMaterial color="#f7f5f0" roughness={0.7} />
          </mesh>
          <mesh position={[0.08, 0.31, -0.04]}>
            <boxGeometry args={[0.04, 0.12, 0.04]} />
            <meshStandardMaterial color="#9a5140" roughness={0.9} />
          </mesh>
        </group>
      );
  }
}

/** Hangs from y = 0.3 (scaled); the hearth bell. */
export function GoldenBell({ scale = 1 }: { scale?: number }) {
  const profile = useMemo(
    () => [[0.012, 0.13], [0.045, 0.122], [0.058, 0.09], [0.066, 0.045], [0.085, 0.012], [0.108, 0], [0.1, -0.004], [0.075, 0.012], [0.055, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)),
    []
  );
  return (
    <group scale={scale}>
      <mesh castShadow>
        <latheGeometry args={[profile, 36]} />
        <meshStandardMaterial color="#E8BD75" metalness={0.95} roughness={0.2} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.032, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.074, 0.004, 8, 36]} />
        <meshStandardMaterial color="#a3111f" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.15, 0]}>
        <torusGeometry args={[0.02, 0.006, 8, 20]} />
        {GOLD}
      </mesh>
      <mesh position={[0, -0.012, 0]}>
        <sphereGeometry args={[0.022, 14, 10]} />
        {GOLD}
      </mesh>
    </group>
  );
}

function JackInTheBox() {
  const spring = useMemo(() => {
    const pts = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 89) * Math.PI * 2 * 5;
      return new THREE.Vector3(Math.cos(a) * 0.06, -0.12 + (i / 89) * 0.3, Math.sin(a) * 0.06);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.009, 6);
  }, []);
  return (
    <group>
      <mesh geometry={spring}>{GOLD}</mesh>
      <group position={[0, 0.3, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.135, 28, 20]} />
          {SNOW}
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.045, 0.035, 0.122]}>
            <sphereGeometry args={[0.014, 12, 10]} />
            <meshStandardMaterial color="#15110f" roughness={0.2} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.17]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.02, 0.1, 14]} />
          <meshStandardMaterial color="#e8792b" roughness={0.6} />
        </mesh>
        {[-2, -1, 0, 1, 2].map((i) => (
          <mesh key={i} position={[i * 0.024, -0.05 + Math.abs(i) * 0.009, 0.123 - Math.abs(i) * 0.004]}>
            <sphereGeometry args={[0.007, 8, 6]} />
            <meshStandardMaterial color="#15110f" roughness={0.3} />
          </mesh>
        ))}
        {/* scarf and a hat that has seen better days */}
        <mesh position={[0, -0.115, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.085, 0.028, 10, 28]} />
          <meshStandardMaterial color="#A92332" roughness={0.9} />
        </mesh>
        <mesh position={[0.07, -0.17, 0.075]} rotation={[0.2, 0, -0.2]}>
          <boxGeometry args={[0.045, 0.13, 0.016]} />
          <meshStandardMaterial color="#A92332" roughness={0.9} />
        </mesh>
        <group position={[0.02, 0.115, 0]} rotation={[0, 0, -0.18]}>
          <mesh>
            <cylinderGeometry args={[0.125, 0.125, 0.014, 28]} />
            <meshStandardMaterial color="#1b2236" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.078, 0.084, 0.13, 28]} />
            <meshStandardMaterial color="#1b2236" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.026, 0]}>
            <cylinderGeometry args={[0.086, 0.086, 0.03, 28]} />
            <meshStandardMaterial color="#E8BD75" roughness={0.5} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function TinyLantern() {
  const iron = <meshStandardMaterial color="#2a2f3a" metalness={0.8} roughness={0.35} />;
  return (
    <group position={[0, 0.04, 0]}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.1, 0.115, 0.035, 4]} />
        {iron}
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos((i * Math.PI) / 2) * 0.095, 0.15, Math.sin((i * Math.PI) / 2) * 0.095]}>
          <cylinderGeometry args={[0.006, 0.006, 0.24, 8]} />
          {iron}
        </mesh>
      ))}
      <mesh position={[0, 0.31, 0]}>
        <cylinderGeometry args={[0.03, 0.135, 0.09, 4]} />
        {iron}
      </mesh>
      <mesh position={[0, 0.385, 0]}>
        <torusGeometry args={[0.026, 0.006, 8, 20]} />
        {GOLD}
      </mesh>
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.028, 0.03, 0.1, 16]} />
        <meshStandardMaterial color="#f3ead8" emissive="#ff9a3c" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, 0.175, 0]} scale={[0.7, 1.6, 0.7]}>
        <sphereGeometry args={[0.024, 14, 12]} />
        <meshBasicMaterial color={glow("#FFC46B", 6)} toneMapped={false} />
      </mesh>
    </group>
  );
}
