import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { H, W, type Fit } from "./draw";

/**
 * Keeps the hat on the visitor's head, with MediaPipe, entirely on this device.
 * Google's face model is served from our own public/vision; if it cannot be loaded the hat is placed by hand.
 * MediaPipe would report usage statistics to Google: the page's Content-Security-Policy (layout.tsx) refuses that connection.
 */
const MODEL = "/vision/face_landmarker.task";
let there: Promise<boolean> | null = null;
export const canTrack = () => (there ??= fetch(MODEL, { method: "HEAD" }).then((r) => r.ok, () => false));

export interface Tracker { fit: (video: HTMLVideoElement, now: number) => Fit | null; close: () => void }
export async function startTracker(): Promise<Tracker> {
  const { FaceLandmarker: Face } = await import("@mediapipe/tasks-vision");
  const files = {
    wasmLoaderPath: new URL("@mediapipe/tasks-vision/vision_wasm_internal.js", import.meta.url).href,
    wasmBinaryPath: new URL("@mediapipe/tasks-vision/vision_wasm_internal.wasm", import.meta.url).href,
  };
  const make = (delegate: "GPU" | "CPU") => Face.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: "VIDEO", numFaces: 1 });
  const face: FaceLandmarker = await make("GPU").catch(() => make("CPU"));
  return {
    fit: (video, now) => {
      const p = face.detectForVideo(video, now).faceLandmarks[0];
      return p ? fitFrom(p, video.videoWidth, video.videoHeight) : null;
    },
    close: () => face.close(),
  };
}
/** Where a hat goes on a face, in the mirrored picture. The model numbers its points: 10 hairline, 152 chin, 234 and 454 the cheekbones. */
export function fitFrom(p: { x: number; y: number }[], vw: number, vh: number): Fit {
  const k = Math.max(W / vw, H / vh);
  const at = (i: number) => ({ x: W - (p[i].x * vw * k + (W - vw * k) / 2), y: p[i].y * vh * k + (H - vh * k) / 2 });
  const [top, chin, a, b] = [at(10), at(152), at(234), at(454)];
  const tilt = Math.atan2(top.x - chin.x, chin.y - top.y);
  const size = Math.hypot(a.x - b.x, a.y - b.y) * 1.12;
  return { x: top.x + Math.sin(tilt) * size * 0.06, y: top.y - Math.cos(tilt) * size * 0.06, size, tilt };
}
