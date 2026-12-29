"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface SnowfallProps {
  count?: number;
  area?: [number, number, number]; // width, height, depth
  center?: [number, number, number];
  speed?: number;
  size?: number;
  color?: string;
  opacity?: number;
}

/**
 * Layered GPU snowfall: one draw call, per-flake size/speed/drift,
 * soft round sprites, depth-attenuated. All motion runs in the vertex shader.
 */
export function Snowfall({
  count = 3000,
  area = [40, 20, 40],
  center = [0, 8, 0],
  speed = 1,
  size = 1,
  color = "#F7F5F0",
  opacity = 0.9,
}: SnowfallProps) {
  const mat = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4); // speed, size, phase, drift
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * area[0];
      pos[i * 3 + 1] = Math.random() * area[1];
      pos[i * 3 + 2] = (Math.random() - 0.5) * area[2];
      const layer = Math.random();
      seed[i * 4] = 0.4 + layer * 1.1; // fall speed
      seed[i * 4 + 1] = 0.5 + layer * layer * 1.8; // size: big flakes are fewer
      seed[i * 4 + 2] = Math.random() * Math.PI * 2;
      seed[i * 4 + 3] = 0.2 + Math.random() * 0.6;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, area[1] / 2, 0), Math.max(...area));
    return g;
  }, [count, area]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHeight: { value: area[1] },
      uSpeed: { value: speed },
      uSize: { value: size * (typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1) },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((_, dt) => {
    if (mat.current) {
      mat.current.uniforms.uTime.value += dt;
      mat.current.uniforms.uSpeed.value = speed;
    }
  });

  return (
    <points geometry={geometry} position={center.map((v, i) => (i === 1 ? v - area[1] / 2 : v)) as unknown as THREE.Vector3Tuple} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          attribute vec4 aSeed;
          uniform float uTime, uHeight, uSpeed, uSize;
          varying float vAlpha;
          void main() {
            vec3 p = position;
            float t = uTime * uSpeed;
            p.y = mod(p.y - t * aSeed.x, uHeight);
            p.x += sin(t * 0.6 + aSeed.z) * aSeed.w;
            p.z += cos(t * 0.45 + aSeed.z * 1.3) * aSeed.w * 0.6;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            float px = uSize * aSeed.y * (60.0 / -mv.z);
            // flakes near the lens are out of focus: they stop growing and thin out instead of becoming white discs
            float near = smoothstep(14.0, 60.0, px);
            gl_PointSize = min(px, 60.0);
            // fade at top/bottom of the volume so wrap-around is invisible
            float edge = smoothstep(0.0, 1.5, p.y) * smoothstep(uHeight, uHeight - 1.5, p.y);
            vAlpha = edge * clamp(-mv.z / 2.0, 0.0, 1.0) * mix(1.0, 0.22, near);
          }
        `}
        fragmentShader={/* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.0, d);
            a *= a;
            gl_FragColor = vec4(uColor, a * vAlpha * uOpacity);
          }
        `}
      />
    </points>
  );
}
