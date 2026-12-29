// The studio's and gallery's arithmetic: where a hat goes on a face, what is said when there is no camera, and that no two frames touch.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";

registerHooks({
  resolve: (id, ctx, next) => (id.startsWith(".") && !/\.\w+$/.test(id) ? next(`${id}.ts`, ctx) : next(id, ctx)),
  load: (url, ctx, next) => (url.endsWith(".ts") ? { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8")) } : next(url, ctx)),
});
const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const { fitFrom } = await import("../src/features/selfie/tracker.ts");
const { trouble } = await import("../src/features/selfie/camera.ts");
const { W, H } = await import("../src/features/selfie/draw.ts");

// a face in the middle of a 4:3 camera picture, looking straight on, then moved and leaning
const face = (cx, cy, turn = 0) => {
  const p = [];
  const put = (i, x, y) => (p[i] = { x: cx + (x * Math.cos(turn) - y * Math.sin(turn)) / 640, y: cy + (x * Math.sin(turn) + y * Math.cos(turn)) / 480 });
  put(10, 0, -90), put(152, 0, 90), put(234, -65, 0), put(454, 65, 0);
  return p;
};
const k = H / 480; // the camera picture is cut at the sides to fill the portrait
const mid = fitFrom(face(0.5, 0.5), 640, 480);
assert.ok(Math.abs(mid.x - W / 2) < 1 && Math.abs(mid.tilt) < 1e-6, "a centred face gets a centred, upright hat");
assert.ok(mid.y < H / 2 - 90 * k && Math.abs(mid.size - 130 * 1.12 * k) < 1, "the hat sits at the hairline and is as wide as the head");
assert.ok(fitFrom(face(0.4, 0.5), 640, 480).x > W / 2, "as in a mirror: left in the camera is right in the picture");
const lean = fitFrom(face(0.5, 0.5, 0.3), 640, 480);
assert.ok(Math.abs(lean.tilt + 0.3) < 0.01, "the hat leans with the head, mirrored");

for (const [name, says] of [["NotAllowedError", "denied"], ["NotFoundError", "missing"], ["NotReadableError", "busy"], ["", "unsupported"]]) assert.equal(trouble(name), says);
// one way in to the camera, and it is behind a button
assert.equal(src("features/selfie/StudioOverlay.tsx").match(/openCamera\(/g).length, 1);
assert.match(src("features/selfie/StudioOverlay.tsx"), /onClick=\{\(\) => \(camera \? stop\(\) : void start\(\)\)\}/);
assert.equal(src("features/selfie/StudioOverlay.tsx").match(/\bstart\(\)/g).length, 1, "nothing else starts it");
assert.match(src("app/layout.tsx"), /connect-src 'self' blob: data:/, "the page may only talk to its own server");

// the frames on the end wall, at their widest and tallest, with their mouldings
const spots = [[0, 2.62, 1.3, 0.11], ...[[1.72, 2.72, 0.86], [1.66, 1.68, 0.74], [2.85, 2.55, 0.92], [2.78, 1.56, 0.7]].flatMap(([x, y, s]) => [[x, y, s, 0.075], [-x, y, s, 0.075]])];
assert.ok(src("worlds/Interiors/Gallery.ts").includes("[[1.72, 2.72, 0.86], [1.66, 1.68, 0.74], [2.85, 2.55, 0.92], [2.78, 1.56, 0.7]]"), "the places here are the places there");
for (const [i, a] of spots.entries()) for (const b of spots.slice(i + 1)) {
  const need = (a[2] + b[2]) / 2 + a[3] + b[3];
  assert.ok(Math.abs(a[0] - b[0]) >= need - 0.002 || Math.abs(a[1] - b[1]) >= need - 0.002, `frames at ${a.slice(0, 2)} and ${b.slice(0, 2)} touch`);
}
console.log("studio and gallery: ok");
