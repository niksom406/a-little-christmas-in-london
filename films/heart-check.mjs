// The heart of photographs in the blue present: the right number of tiles, none on top of another, none squashed, the same on both sides.
// Run: node films/heart-check.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
registerHooks({ load: (url, ctx, next) => (url.endsWith(".ts") ? { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8")) } : next(url, ctx)) });
const { heartTiles } = await import("../src/features/gifts/heart.ts");
const { christmasConfig } = await import("../src/config/christmas-config.ts");

for (const tall of [0.92, 1.3]) for (let n = 1; n <= 36; n++) {
  const t = heartTiles(n, tall);
  assert.equal(t.length, n, `${n} photographs, ${t.length} tiles`);
  for (const [i, a] of t.entries()) {
    assert(a.x > -1e-9 && a.x + a.w < 1 + 1e-9 && a.y > -1e-9 && a.y + a.h < 1 + 1e-9, `${n}: a tile outside the box`);
    for (const b of t.slice(i + 1)) assert(a.x + a.w < b.x + 1e-9 || b.x + b.w < a.x + 1e-9 || a.y + a.h < b.y + 1e-9 || b.y + b.h < a.y + 1e-9, `${n}: two tiles overlap`);
    assert(t.some((b) => Math.abs(b.y - a.y) < 1e-9 && Math.abs(1 - b.x - b.w - a.x) < 1e-9), `${n}: the two sides differ`);
    const shape = a.w / (a.h * tall);
    if (n >= 15) assert(shape > 0.45 && shape < 2, `${n}: a tile of ${shape.toFixed(2)} to 1`);
  }
}
for (const m of christmasConfig.memories) for (const f of [m.src, m.small]) assert(!f || existsSync(new URL(`../public/${f}`, import.meta.url)), `${f} is missing`);
console.log(`ok: hearts of 1 to 36 photographs; ${christmasConfig.memories.length} pictures in place`);
