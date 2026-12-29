"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { usePhotos } from "@/features/photos/photo-store";
import { useFilm } from "@/film/film-store";
import { TreeScene } from "@/film/three/tree3d";
import { prefersReducedMotion, type Quality } from "@/lib/device";
import { touch } from "./Things";
import { useHome } from "./home-store";
import { TREE } from "./plan";

/** The one Christmas tree: the same model, ornaments and lights as on the tree page, standing in the room. */
export function HomeTree({ quality }: { quality: Quality }) {
  const spot = useRef<THREE.Group>(null);
  const { gl, camera } = useThree();
  const { ornaments, lights } = useFilm();
  const photos = usePhotos((s) => s.photos);
  const { tree, carried } = useHome();

  useEffect(() => {
    const made = new TreeScene(gl.domElement, { view: "room", quality, calm: prefersReducedMotion(), host: { in: spot.current!, scale: TREE.scale } });
    made.turn = useFilm.getState().turn;
    made.seenBy(camera as THREE.PerspectiveCamera, gl.domElement);
    useHome.setState({ tree: made });
    return () => {
      useHome.setState({ tree: null, carried: null });
      made.dispose();
    };
  }, [gl, camera, quality]);
  useEffect(() => tree?.setLights(lights), [tree, lights]);
  useEffect(() => tree?.setHung(ornaments, (id) => photos.find((p) => p.id === id)?.url, carried ?? undefined), [tree, ornaments, photos, carried]);
  useFrame(() => tree?.pose(performance.now() / 1000));

  return (
    // the side the visitor dresses is the side that looks at them
    <group position={[TREE.x, 0, TREE.z]} rotation={[0, -0.6, 0]}>
      <group ref={spot} scale={TREE.scale} />
      {/* what you point at, and what throws the shadow: a plain cone instead of a million needles */}
      <mesh position={[0, 2.25, 0]} {...touch("Decorate the tree", () => useHome.getState().go("tree"))}>
        <coneGeometry args={[1.55, 3.9, 14]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {quality === "high" && (
        <mesh position={[0, 2.2, 0]} castShadow raycast={() => null}>
          <coneGeometry args={[1.35, 3.7, 14]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
