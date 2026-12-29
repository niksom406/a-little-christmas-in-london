import * as THREE from "three";
import type { Board } from "./stalls";

const V = new THREE.Vector3();
/** All the painted boards of a place share one sheet of lettering, and are one shape. */
export function lettering(list: Board[]) {
  const texts = [...new Map(list.map((l) => [l.text + l.tint, l])).values()];
  const [w, h] = [1024, 128];
  const c = document.createElement("canvas");
  [c.width, c.height] = [w, h * texts.length];
  const g = c.getContext("2d")!;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  let gone = false;
  map.addEventListener("dispose", () => (gone = true));
  const draw = () => {
    texts.forEach(({ text, tint, w: bw, h: bh }, i) => {
      g.save();
      g.translate(0, i * h);
      g.fillStyle = tint;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#ecc983";
      g.lineWidth = 4;
      g.strokeRect(12, 12, w - 24, h - 24);
      g.fillStyle = "#fff3d8";
      g.textAlign = "center";
      g.textBaseline = "middle";
      // letters keep their shape whatever the board's
      const squash = (bh / bw) * (w / h);
      let size = 84;
      do g.font = `${size}px Caprasimo, Georgia, serif`;
      while (g.measureText(text).width * squash > w - 110 && (size -= 4) > 20);
      g.translate(w / 2, h / 2 + 4);
      g.scale(squash, 1);
      g.fillText(text, 0, 0);
      g.restore();
    });
    map.needsUpdate = true;
  };
  draw();
  document.fonts?.load("84px Caprasimo", "A").then(() => !gone && draw(), () => {});
  const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
  list.forEach((l, n) => {
    const row = texts.findIndex((t) => t.text === l.text && t.tint === l.tint);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      V.set((x * l.w) / 2, (y * l.h) / 2, 0.003).applyMatrix4(l.m);
      pos.push(V.x, V.y, V.z);
      uv.push((x + 1) / 2, 1 - (row + (1 - y) / 2) / texts.length);
    }
    idx.push(...[0, 1, 2, 0, 2, 3].map((i) => i + n * 4));
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  return { geometry, map };
}
