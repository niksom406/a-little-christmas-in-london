"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { prefersReducedMotion } from "@/lib/device";
import { ease, now } from "@/lib/motion";
import { useStage } from "@/store/stage-store";
import { gaze, useHome } from "./home-store";
import { DOOR, ROOM, TALL, VIEWS, type View } from "./plan";

const typing = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.("input, textarea, select, [role=radiogroup], [role=dialog]");

/** Stands where `useHome.place` says and looks about. The eye only ever moves between places that are clear of the furniture. */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const tall = size.width < size.height * 0.85;
  const calm = useMemo(prefersReducedMotion, []);
  const mouse = useRef({ x: 0, y: 0 });
  const eye = useRef<THREE.Vector3 | null>(null);
  const aim = useRef(new THREE.Vector3());

  useEffect(() => {
    let drag: { x: number; y: number; yaw: number; pitch: number; id: number } | null = null;
    const canvas = (e: Event) => (e.target as HTMLElement)?.tagName === "CANVAS";
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") mouse.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
      if (!drag || e.pointerId !== drag.id || useStage.getState().shot) return;
      const k = 1.9 / Math.min(window.innerWidth, window.innerHeight * 1.2);
      gaze.yaw = drag.yaw + (e.clientX - drag.x) * k;
      gaze.pitch = drag.pitch + (e.clientY - drag.y) * k * 0.8;
    };
    const down = (e: PointerEvent) => {
      if (canvas(e) && !drag) drag = { x: e.clientX, y: e.clientY, yaw: gaze.yaw, pitch: gaze.pitch, id: e.pointerId };
    };
    const up = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) drag = null;
    };
    const held = new Set<string>();
    const key = (e: KeyboardEvent) => {
      if (typing(e.target) || useHome.getState().place === "tree" || e.metaKey || e.ctrlKey) return;
      if (e.type === "keydown" && e.key.startsWith("Arrow")) held.add(e.key), e.preventDefault();
      else held.delete(e.key);
      if (e.type === "keydown" && e.key === "Escape" && !document.querySelector("[role=dialog]") && useHome.getState().place !== "hub") useHome.getState().go("hub");
    };
    const blur = () => held.clear();
    const turn = window.setInterval(() => {
      if (!held.size) return;
      gaze.yaw += (Number(held.has("ArrowLeft")) - Number(held.has("ArrowRight"))) * 0.03;
      gaze.pitch += (Number(held.has("ArrowUp")) - Number(held.has("ArrowDown"))) * 0.02;
    }, 16);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", blur);
    return () => {
      window.clearInterval(turn);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useEffect(() => {
    // wide enough for the fire on one side and the sofa on the other
    camera.fov = tall ? 64 : THREE.MathUtils.clamp((Math.atan(Math.tan(0.64) / (size.width / size.height)) * 360) / Math.PI, 50, 60);
    camera.aspect = size.width / size.height; // the screen may have been turned while another world's camera was in use
    camera.near = 0.08;
    camera.far = 260;
    camera.updateProjectionMatrix();
  }, [camera, tall, size]);

  useFrame((_, dt) => {
    const { place, leaving } = useHome.getState();
    const { shot } = useStage.getState();
    const v: View = { ...VIEWS[place], ...(tall ? TALL[place] : null) };
    gaze.yaw = THREE.MathUtils.clamp(gaze.yaw, -v.turn, v.turn);
    gaze.pitch = THREE.MathUtils.clamp(gaze.pitch, -v.tilt, v.tilt);
    const p = calm || tall ? { x: 0, y: 0 } : mouse.current;
    const wantEye = new THREE.Vector3(...v.eye);
    const wantAim = new THREE.Vector3(...v.look);
    if (shot) {
      const far = tall ? 1.3 : 1;
      wantAim.set(...shot.at);
      wantEye.set(shot.at[0] + shot.from[0] * far + p.x * 0.08, shot.at[1] + shot.from[1] * far - p.y * 0.04, shot.at[2] + shot.from[2] * far);
    } else if (leaving !== null) {
      // over the threshold while the veil closes
      const t = ease.io(Math.min(1, Math.max(0, (now() - leaving - 0.6) / 2)));
      wantEye.lerp(new THREE.Vector3(DOOR.x + 0.08, 2.12, ROOM.z0 - 0.5), calm ? 0 : t);
      wantAim.set(DOOR.x, 2.05, ROOM.z0 - 4);
    } else {
      const d = wantAim.clone().sub(wantEye);
      const flat = Math.hypot(d.x, d.z);
      const yaw = Math.atan2(d.x, d.z) + gaze.yaw - p.x * 0.05;
      const pitch = Math.atan2(d.y, flat) + gaze.pitch - p.y * 0.03;
      wantAim.set(wantEye.x + Math.sin(yaw) * Math.cos(pitch) * 5, wantEye.y + Math.sin(pitch) * 5, wantEye.z + Math.cos(yaw) * Math.cos(pitch) * 5);
      // stepping a little to the side as the head turns: near things move past far ones
      wantEye.x += p.x * 0.16;
      wantEye.y -= p.y * 0.07;
      // on a wide screen the tree stands left of the decorations panel
      if (place === "tree" && !tall && size.width >= 768) wantAim.add(new THREE.Vector3(d.z, 0, -d.x).normalize().multiplyScalar(-0.78));
    }
    if (!eye.current) {
      // the first sight of the room: a step back, coming in
      eye.current = wantEye.clone().add(new THREE.Vector3(0.12, 0.08, calm ? 0 : 0.55));
      aim.current.copy(wantAim);
    }
    const k = calm ? 1 : 1 - Math.exp(-dt * (shot || place !== "hub" ? 2.6 : 2.2));
    eye.current.lerp(wantEye, k);
    aim.current.lerp(wantAim, calm ? 1 : 1 - Math.exp(-dt * 5.5));
    camera.position.copy(eye.current);
    camera.lookAt(aim.current);
  });
  return null;
}
