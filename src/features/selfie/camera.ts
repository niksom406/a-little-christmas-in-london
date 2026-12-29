/** The visitor's camera. It is only ever opened by openCamera(), which only the "Use camera" button calls. */

export type Trouble = "unsupported" | "insecure" | "denied" | "missing" | "busy";
/** Why a camera could not be had, from what the browser says. */
export function trouble(name: string): Trouble {
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  return "unsupported";
}
/** What stands in the way before anybody is asked: null when there is a camera to ask for. */
export const canAsk = (): Trouble | null => (!window.isSecureContext ? "insecure" : !navigator.mediaDevices?.getUserMedia ? "unsupported" : null);

export interface Camera { video: HTMLVideoElement; close: () => void }
/** Asks the browser for the front camera. `onEnd` is told if it is taken away later. Rejects with a Trouble. */
export async function openCamera(onEnd: () => void): Promise<Camera> {
  const no = canAsk();
  if (no) throw no;
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
  } catch (e) {
    throw trouble((e as DOMException)?.name ?? "");
  }
  const close = () => stream.getTracks().forEach((t) => t.stop());
  const video = document.createElement("video");
  video.muted = video.playsInline = true;
  video.srcObject = stream;
  stream.getVideoTracks()[0].addEventListener("ended", onEnd);
  try {
    await video.play();
  } catch {
    close();
    throw "busy" satisfies Trouble;
  }
  return {
    video,
    close: () => {
      close();
      video.srcObject = null;
    },
  };
}
