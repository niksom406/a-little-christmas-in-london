// `node films/london-check.mjs`: the plan of miniature London, and lighting it up. Nothing stands in the road, the river or a house; every lever can be reached.
import assert from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";
registerHooks({
  resolve: (s, c, next) => (s.startsWith(".") && c.parentURL?.endsWith(".ts") && existsSync(fileURLToPath(new URL(s + ".ts", c.parentURL))) ? { url: new URL(s + ".ts", c.parentURL).href, shortCircuit: true } : next(s, c)),
  load: (u, c, next) => (u.endsWith(".ts") ? { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(fileURLToPath(u), "utf8")) } : next(u, c)),
});
const p = await import(new URL("../src/worlds/MiniatureLondon/plan.ts", import.meta.url).href);
const at = (o) => `${o.x.toFixed(1)}, ${o.z.toFixed(1)}`;
const bad = [];
const ok = (c, m) => c || bad.push(m);

/* houses */
p.BOXES.forEach((b, i) => {
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]]) {
    const [c, s] = [Math.cos(b.turn), Math.sin(b.turn)];
    const q = { x: b.x + u * b.hx * c + v * b.hz * s, z: b.z - u * b.hx * s + v * b.hz * c };
    ok(Math.hypot(q.x, q.z) < p.DISC, `house ${i} hangs over the edge at ${at(q)}`);
    ok(Math.abs(p.RING.near(q.x, q.z).d) > 5.9, `house ${i} (${p.PLOTS[i]?.kind}) stands on the pavement at ${at(q)}`);
    ok(p.offWater(q.x, q.z) > 0.8, `house ${i} stands in the river at ${at(q)}`);
    p.BOXES.forEach((o, j) => j !== i && !(p.PLOTS[i] && p.PLOTS[j] && Math.abs(i - j) === 1) && ok(p.offBox(o, q.x, q.z) > -0.45, `houses ${i} and ${j} overlap at ${at(q)}`));
  }
});
/* small things and walks */
for (const [name, list] of Object.entries({ phone: p.PHONES, post: p.POSTS, lamp: p.LAMPS, lever: p.DISTRICTS.map((d) => d.lever), tree: Object.values(p.TREES), plane: p.PLANES })) for (const o of list) {
  ok(p.clear(o.x, o.z, name === "tree" ? 2 : 0.3), `${name} in a wall at ${at(o)}`);
  ok(Math.abs(p.RING.near(o.x, o.z).d) > p.ROAD + 0.3, `${name} in the road at ${at(o)}`);
  ok(p.offWater(o.x, o.z) > 0.8, `${name} in the river at ${at(o)}`);
}
p.STROLLS.forEach(({ loop }, i) => {
  for (let s = 0; s < loop.length; s += 0.4) {
    const q = loop.at(s);
    ok(p.clear(q.x, q.z, 0.35), `walk ${i} through a wall at ${at(q)}`);
    ok(p.offWater(q.x, q.z) > 0.6 || Math.abs(p.RING.near(q.x, q.z).d) < 5.8, `walk ${i} in the river at ${at(q)}`);
    ok(Math.abs(p.RING.near(q.x, q.z).d) > p.ROAD + 0.4, `walk ${i} in the road at ${at(q)}`);
    for (const o of p.ROUND) if (o.r) ok(Math.hypot(o.x - q.x, o.z - q.z) > o.r + 0.2, `walk ${i} into something at ${at(o)}`);
  }
});
/* every place offers itself where you stand, and can be walked to from the start */
const stand = (o) => { const q = { x: o.x, z: o.z }; p.settle(q); return Math.hypot(q.x - o.x, q.z - o.z); };
ok(stand(p.START) < 0.02, "the walk begins inside something");
for (const s of p.SPOTS) {
  ok(stand(s.out) < 0.05, `${s.id}: you would arrive inside something`);
  ok(Math.hypot(s.out.x - s.x, s.out.z - s.z) < s.r * 0.98, `${s.id}: standing there does not offer it`);
}
/* the way home from the opening: nothing in the road, nothing to walk round, and it ends where the door can be opened */
for (let i = 1; i < p.WAY_HOME.length; i++) {
  const [a, b] = [p.WAY_HOME[i - 1], p.WAY_HOME[i]];
  for (let f = 0; f <= 1; f += 0.02) {
    const q = { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
    ok(stand(q) < 0.02, `the way home runs into something at ${at(q)}`);
    ok(Math.abs(p.RING.near(q.x, q.z).d) > p.ROAD + 0.4, `the way home is in the road at ${at(q)}`);
  }
}
const home = p.SPOTS.find((s) => s.id === "home");
const last = p.WAY_HOME.at(-1);
ok(Math.hypot(last.x - home.out.x, last.z - home.out.z) < 0.01, "the way home does not end at the door");
/* the steps can be walked up to the door itself, and whoever comes out stands clear of the house, looking away from it */
const T = p.TOWNHOUSE;
const front = (far) => ({ x: T.x + Math.sin(T.turn) * far, z: T.z + Math.cos(T.turn) * far });
for (let far = 6; far > 0.4; far -= 0.1) ok(stand(front(far)) < 0.02, `something is on the front steps, ${far.toFixed(1)} m from the door`);
ok(Math.abs(p.ground(front(0.6).x, front(0.6).z) - p.KERB - 0.51) < 0.01, "the top step is not at the height of the door");
ok(stand(p.DOORSTEP) < 0.02 && Math.cos(p.DOORSTEP.turn - T.turn) > 0.99, "coming out of the house: not clear of it, or not facing the street");
const step = 0.8;
const key = (i, j) => i * 1000 + j;
const free = (i, j) => { const o = { x: i * step, z: j * step }; return Math.hypot(o.x, o.z) < p.DISC - 5 && stand(o) < 0.05; };
const seen = new Set();
const todo = [[Math.round(p.START.x / step), Math.round(p.START.z / step)]];
while (todo.length) {
  const [i, j] = todo.pop();
  if (seen.has(key(i, j)) || !free(i, j)) continue;
  seen.add(key(i, j));
  todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
}
for (const s of p.SPOTS) ok([-1, 0, 1].some((a) => [-1, 0, 1].some((b) => seen.has(key(Math.round(s.out.x / step) + a, Math.round(s.out.z / step) + b)))), `${s.id}: no way there on foot`);

if (existsSync(fileURLToPath(new URL("../src/worlds/MiniatureLondon/lighting.ts", import.meta.url)))) {
  const { light, finished } = await import(new URL("../src/worlds/MiniatureLondon/lighting.ts", import.meta.url).href);
  let on = [];
  p.DISTRICTS.forEach((d, i) => {
    assert(!finished(on), "finished too early");
    on = light(on, d.id);
    assert.equal(on.length, i + 1);
    assert.equal(light(on, d.id), on, "the same lever counted twice");
  });
  assert(finished(on));
  assert.equal(light([], "nowhere").length, 0);
}
console.log(bad.length ? [...new Set(bad)].slice(0, 40).join("\n") : `ok: ${p.PLOTS.length} houses, ${p.PLANES.length} planes, ${p.FIRS.length} firs, ${p.LAMPS.length} lamps, ring ${p.RING.length.toFixed(0)} m`);
process.exitCode = bad.length ? 1 : 0;
