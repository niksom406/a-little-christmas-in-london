"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { beat, now } from "@/lib/motion";
import type { Quality } from "@/lib/device";
import { useFilm } from "@/film/film-store";
import { magic, useStage } from "@/store/stage-store";
import { SHADES } from "./furniture";
import { useHome } from "./home-store";
import { DOOR, FIRE, ROOM, TREE, fromFire } from "./plan";

/**
 * Firelight (in Fireplace.tsx), two lamps, the tree, and the blue of the snow through the window. The number of lights never
 * changes: adding one would make every shader in the room anew. Reflections are the room itself, caught once by a camera in its middle.
 */
export function Lighting({ quality }: { quality: Quality }) {
  const high = quality === "high";
  const { gl, scene } = useThree();
  const ambient = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.SpotLight>(null);
  const roaming = useRef<THREE.PointLight>(null);
  const tree = useRef<THREE.PointLight>(null);
  const moon = useRef<THREE.SpotLight>(null);
  const porch = useRef<THREE.PointLight>(null);
  const lamps = useRef<(THREE.PointLight | null)[]>([]);
  const level = useRef(1);
  const frames = useRef(0);
  const target = useMemo(() => new THREE.Object3D(), []);

  /* the room as a mirror sees it */
  const env = useRef<THREE.WebGLRenderTarget | null>(null);
  const glass = useRef<THREE.MeshBasicMaterial>(null);
  const caught = useRef<THREE.WebGLCubeRenderTarget | null>(null);
  useEffect(() => {
    const auto = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false; // nothing that casts a shadow moves, except while a present opens
    return () => {
      gl.shadowMap.autoUpdate = auto;
      gl.shadowMap.needsUpdate = true;
      scene.environment = null;
      scene.environmentIntensity = 1;
      env.current?.dispose();
      env.current = null;
      caught.current?.dispose();
      caught.current = null;
    };
  }, [gl, scene]);
  const reflect = () => {
    const box = new THREE.WebGLCubeRenderTarget(high ? 512 : 256, { type: THREE.HalfFloatType });
    const eye = new THREE.CubeCamera(0.2, 60, box);
    eye.position.set(-0.4, 2.3, 0.6);
    scene.environment = null;
    eye.update(gl, scene);
    const pm = new THREE.PMREMGenerator(gl);
    env.current?.dispose();
    env.current = pm.fromCubemap(box.texture);
    scene.environment = env.current.texture;
    pm.dispose();
    // the looking-glass over the fire keeps the sharp picture
    caught.current?.dispose();
    caught.current = box;
    glass.current!.envMap = box.texture;
    glass.current!.needsUpdate = true;
  };

  useFrame((_, dt) => {
    const f = ++frames.current;
    const { shot } = useStage.getState();
    const { place, leaving, tree: grown } = useHome.getState();
    if (f === 2 || f === 24 || f === 60 || shot || leaving !== null) gl.shadowMap.needsUpdate = true;
    // once for the walls and the fire, and again when the tree has lit up
    if (f === 3 || f === 40) reflect();

    const dressing = place === "tree";
    level.current = THREE.MathUtils.damp(level.current, shot?.dim ?? (dressing ? 0.62 : 1), 3, dt);
    const k = level.current;
    ambient.current!.intensity = 1.15 * k;
    scene.environmentIntensity = 0.3 + 0.75 * k;
    lamps.current.forEach((l, i) => l && (l.intensity = [11, 10][i] * k));
    moon.current!.intensity = (high ? 85 : 18) * (0.4 + 0.6 * k); // without shadows it would come through the wall
    const lit = useFilm.getState().lights.on && grown;
    tree.current!.intensity = THREE.MathUtils.damp(tree.current!.intensity, lit ? 9 : 0, 3, dt) * (0.96 + Math.sin(now() * 2.1) * 0.04);
    roaming.current!.position.set(...magic.at);
    roaming.current!.intensity = magic.power;
    magic.power = THREE.MathUtils.damp(magic.power, 0, 4, dt);
    porch.current!.intensity = leaving === null ? 0 : 11 * beat(now() - leaving, 0.7, 1.7);

    const spot = key.current!;
    spot.intensity = THREE.MathUtils.damp(spot.intensity, shot?.key ?? (dressing ? 60 : 0), 3.5, dt);
    if (shot) {
      spot.position.set(shot.at[0] + shot.from[0] * 0.5 + 0.5, shot.at[1] + 2.4, shot.at[2] + shot.from[2] * 0.6 + 0.3);
      target.position.set(...shot.at);
    } else if (dressing) {
      spot.position.set(0.9, 4.6, 0.8);
      target.position.set(TREE.x, 2.1, TREE.z);
    }
  });

  return (
    <>
      <hemisphereLight ref={ambient} args={["#ffe0bd", "#7a4a2a", 1.15]} />
      {SHADES.map((s, i) => (
        <pointLight key={i} ref={(l) => void (lamps.current[i] = l)} position={[s.at[0], s.at[1] + 0.05, s.at[2]]} distance={8.5} decay={1.7} color="#ffb869" />
      ))}
      <pointLight ref={tree} position={[TREE.x - 1.5, 2.1, TREE.z + 1.7]} intensity={0} distance={7} decay={1.6} color="#ffc57e" />
      <pointLight ref={roaming} intensity={0} distance={4.5} color="#FFD08A" />
      <pointLight ref={porch} position={[DOOR.x + 0.2, 2.3, ROOM.z0 - 0.7]} intensity={0} distance={9} color="#a9c0ff" />
      <primitive object={target} />
      <mesh position={fromFire([0, 3.86, -0.19])} rotation={[0, FIRE.turn, 0]} raycast={() => null}>
        <planeGeometry args={[2.14, 1.5]} />
        <meshBasicMaterial ref={glass} color="#b3a590" reflectivity={1} />
      </mesh>
      <spotLight ref={key} target={target} intensity={0} angle={0.5} penumbra={1} distance={10} color="#ffe3b8" />
      {/* moonlight on snow, thrown through the panes on to the floor */}
      <Moon light={moon} high={high} />
    </>
  );
}
function Moon({ light, high }: { light: React.RefObject<THREE.SpotLight | null>; high: boolean }) {
  const to = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(-0.1, 0, 0.6);
    return o;
  }, []);
  return (
    <>
      <primitive object={to} />
      <spotLight ref={light} target={to} position={[2.6, 9.2, -15]} angle={0.3} penumbra={0.5} intensity={85} distance={30} decay={1.6} color="#86a4ff" castShadow={high} shadow-mapSize={[1024, 1024]} shadow-camera-near={5} shadow-camera-far={26} shadow-bias={-0.002} shadow-radius={3} />
    </>
  );
}
