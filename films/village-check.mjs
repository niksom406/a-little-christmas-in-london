// `node films/village-check.mjs [kind] [--light]`: no two visible flat faces of a building may lie in the same place, at rest or while its blocks fall.
// Also checks the street plan: 64 houses, eight shops, nothing standing in a road, on the runway or on the railway.
import assert from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";
registerHooks({
  resolve: (s, c, next) => (s.startsWith(".") && c.parentURL?.endsWith(".ts") && existsSync(fileURLToPath(new URL(s + ".ts", c.parentURL))) ? { url: new URL(s + ".ts", c.parentURL).href, shortCircuit: true } : next(s, c)),
  load: (u, c, next) => (u.endsWith(".ts") ? { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(fileURLToPath(u), "utf8")) } : next(u, c)),
});
const dir = new URL("../src/worlds/WinterVillage/", import.meta.url).href;
const plan = await import(dir + "plan.ts");
const { makeBuildings } = await import(dir + "buildings.ts");
// `--light` checks the phones' version of every shape
if (process.argv.includes("--light")) (await import(dir + "kit.ts")).Kit.light = true;

/* the plan */
const homes = plan.LOTS.filter((l) => !["shopA", "shopB", "chapel", "inn", "workshop", "station", "stall"].includes(l.kind));
assert.equal(homes.length, 64);
assert.equal(plan.LOTS.filter((l) => l.shop !== undefined).length, 8);
for (const [name, loop, half] of [["outer road", plan.OUTER, 4.8], ["inner road", plan.INNER, 4.8], ["railway", plan.RAIL, 2.4], ["rink", plan.ellipse(20, 8, 9.5, 7.5), 0.3]])
  for (let s = 0; s < loop.length; s += 0.5) {
    const p = loop.at(s);
    assert(plan.clear(p.x, p.z, half), `${name}: a building stands at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
for (let x = plan.RUNWAY.x0; x <= plan.RUNWAY.x1; x++) assert(plan.clear(x, plan.RUNWAY.z, plan.RUNWAY.half), "runway");
for (const w of plan.WALKS) for (let s = 0; s < w.length; s += 0.5) assert(plan.clear(w.at(s).x, w.at(s).z, 0.5), "pavement");

/* Santa's round: well clear of every roof, the big tree and the mountains, all eight reindeer included */
const { CatmullRomCurve3, Vector3 } = await import("three");
const flight = new CatmullRomCurve3(plan.FLIGHT.map((p) => new Vector3(...p)), true, "centripetal");
for (const p of flight.getSpacedPoints(1500)) {
  const onStrip = Math.abs(p.z - plan.RUNWAY.z) < 1 && p.y < 4;
  const room = p.y - plan.hill(p.x, p.z);
  assert(onStrip || room > 1.5, `Santa meets a mountain at ${p.toArray().map((v) => v.toFixed(0))}`);
  for (const l of plan.LOTS) if (Math.abs(p.x - l.x) < l.hx + 2.5 && Math.abs(p.z - l.z) < l.hz + 2.5) assert(p.y > l.height + 2, `Santa meets a ${l.kind} at ${p.toArray().map((v) => v.toFixed(0))}`);
  if (Math.hypot(p.x, p.z) < 9) assert(p.y > plan.TREE.height + 6, "Santa meets the big tree");
}

/* the timetable: every building in the same order, and all of it before dusk */
const { OPENING, SCHEDULE, SNOW_AFTER, SNOW_FOR, startOf } = await import(dir + "timeline.ts");
assert.equal(SCHEDULE.length, plan.LOTS.length);
const kinds = makeBuildings();
let last = 0;
plan.LOTS.forEach((l, i) => {
  const { pieces, paint } = kinds[l.kind];
  const at = (stage) => pieces.filter((p) => p.stage === stage).map((p) => startOf(i, stage, p.t));
  const [walls, roof, done] = [at("walls"), at("roof"), startOf(i, "walls", paint)];
  if (l.kind !== "stall") assert(Math.max(...at("foundation")) < Math.min(...walls), `${l.kind} ${i}: walls before foundations`);
  assert(Math.min(...walls) < Math.min(...roof), `${l.kind} ${i}: a roof before walls`);
  assert(Math.max(...walls, ...roof, ...at("joinery")) < done, `${l.kind} ${i}: painted before it stands`);
  if (l.kind !== "stall") assert(done + SNOW_AFTER + SNOW_FOR < Math.min(...at("dress")) + 1, `${l.kind} ${i}: dressed before the snow`);
  last = Math.max(last, done + SNOW_AFTER + SNOW_FOR, ...at("dress"));
});
assert(last < OPENING.lights, `still building when the lights come on (${last.toFixed(1)})`);

/* roads, track, platform and the way to every place */
for (const c of plan.CROSSINGS) assert.equal(plan.groundAt(c.x, c.z), plan.Y.road, `a crossing off the road at ${c.x}, ${c.z}`);
for (let s = 0; s < plan.RAIL.length; s += 0.5) assert(!plan.onPlatform(plan.RAIL.at(s).x, plan.RAIL.at(s).z, 1.5), "the train would scrape the platform");
assert.equal(plan.PLACES.length, 12);
for (const i of plan.PLACES) {
  const l = plan.LOTS[i];
  const [fx, fz] = plan.FACING[l.turn];
  const out = (fx ? l.hx : l.hz) + 1.6;
  assert.equal(plan.atDoor(l.x + fx * out, l.z + fz * out), i, `nobody can reach the door of ${plan.placeId(i)}`);
}

/* the market square: nothing of the village stands on it or in its lane, and the arch is the only way in */
const { MARKET } = plan;
for (let s = 0; s < plan.RAIL.length; s += 0.5) assert(!plan.inMarket(plan.RAIL.at(s).x, plan.RAIL.at(s).z, 3.5), "the railway runs through the market");
for (const l of plan.LOTS) assert(!plan.inMarket(l.x, l.z, Math.max(l.hx, l.hz) - 0.6), `a ${l.kind} stands in the market or its lane at ${l.x.toFixed(1)}, ${l.z.toFixed(1)}`);
for (let x = MARKET.cx - MARKET.hx - 14; x < MARKET.lane; x += 3) for (const z of [-40, -20, 0, 20, 40]) assert.equal(plan.hill(x, z), 0, "the market stands on a slope");
const back = plan.fromMarket(...Object.values(plan.toMarket(-120, 7)));
assert(Math.hypot(back.x + 120, back.z - 7) < 1e-9, "there and back again");
const walk = (x, z, dx, dz, n = 4000) => {
  const p = { x, z };
  // the market takes over at 24.9 (see Village.stroll)
  for (let i = 0; i < n && !(plan.toMarket(p.x, p.z).z < 24.9 && Math.abs(p.z) < MARKET.half); i++) (p.x += dx * 0.05), (p.z += dz * 0.05), plan.slide(p, 0.45);
  return plan.toMarket(p.x, p.z);
};
assert(walk(-60, 0, -1, 0, 800).z < 24.9, "the west street does not lead in through the arch");
for (const [x, z, dx, dz] of [[-90, 14, -1, 0], [-140, 40, 0, -1], [-140, -40, 0, 1], [-185, 5, 1, 0]]) {
  const at = walk(x, z, dx, dz, 700);
  assert(Math.abs(at.x) > 27.9 || at.z > 25.3 || at.z < -54, `over the fence at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`);
}

/* flat faces that share a plane */
const NEAR = 0.006; // metres: closer than this and they flicker from far away
const faces = (g, piece, lift = 0) => {
  const p = g.attributes.position;
  const n = g.index ? g.index.count : p.count;
  const v = (i) => ((i = g.index ? g.index.getX(i) : i), [p.getX(i), p.getY(i) + lift, p.getZ(i)]);
  const c0 = g.attributes.color;
  const col = (i) => [0, 1, 2].map((k) => c0.array[(g.index ? g.index.getX(i) : i) * 3 + k].toFixed(3)).join();
  const out = [];
  for (let i = 0; i < n; i += 3) {
    const t = [v(i), v(i + 1), v(i + 2)];
    const [a, b] = [1, 2].map((k) => t[k].map((x, j) => x - t[0][j]));
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...c);
    if (l < 2e-3) continue; // slivers
    const m = c.map((x) => x / l);
    out.push({ t, m, c: col(i), d: m[0] * t[0][0] + m[1] * t[0][1] + m[2] * t[0][2], piece });
  }
  return out;
};
const flat = (f) => {
  const k = f.m.map(Math.abs).indexOf(Math.max(...f.m.map(Math.abs)));
  return f.t.map((p) => p.filter((_, i) => i !== k));
};
const clip = (poly, a, b) => {
  const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const [s, e] = [side(p), side(q)];
    if (s >= 0) out.push(p);
    if (s >= 0 !== e >= 0) out.push(p.map((x, j) => x + ((q[j] - x) * s) / (s - e)));
  });
  return out;
};
const area = (p) => p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - a[1] * p[(i + 1) % p.length][0], 0) / 2;
const shared = (f, g) => {
  let [a, b] = [flat(f), flat(g)];
  if (area(a) < 0) a = a.reverse();
  if (area(b) < 0) b = b.reverse();
  for (let i = 0; i < 3 && a.length > 2; i++) a = clip(a, b[i], b[(i + 1) % 3]);
  return a.length > 2 ? area(a) : 0;
};
const find = (list, only) => {
  const bins = new Map();
  for (const f of list) {
    const key = f.m.map((x) => Math.round(x * 50)).join();
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(f);
  }
  const hits = [];
  for (const b of bins.values()) {
    b.sort((x, y) => x.d - y.d);
    for (let i = 0; i < b.length; i++)
      for (let j = i + 1; j < b.length && b[j].d - b[i].d < NEAR; j++) {
        if (only !== undefined && (b[i].piece === only) === (b[j].piece === only)) continue;
        if (b[i].piece === b[j].piece && b[i].c === b[j].c) continue; // one piece, one colour: nothing to flicker between
        const s = shared(b[i], b[j]);
        if (s > 0.003) hits.push({ s, a: b[i], b: b[j] });
      }
  }
  return hits;
};

let bad = 0;
const only = process.argv.slice(2).find((a) => !a.startsWith("--"));
for (const [kind, { pieces }] of Object.entries(makeBuildings())) {
  if (only && only !== kind) continue;
  const all = pieces.flatMap((p, i) => faces(p.g, i));
  const rest = find(all);
  const falling = [];
  const when = (p) => (p.stage === "foundation" ? 0 : p.stage === "dress" ? 1000 : 1) + p.t; // dressing comes after everything else
  pieces.forEach((p, i) => {
    const under = all.filter((f) => f.piece !== i && when(pieces[f.piece]) < when(p));
    if (p.drop < 0) return; // foundations rise alone, before anything stands on them
    for (let k = 1; k <= 12; k++) {
      const h = p.drop * (k / 12) ** 2 * 0.97;
      // only upright faces can slide along each other; flat ones just pass
      const mine = faces(p.g, i, h).filter((f) => Math.abs(f.m[1]) < 0.02);
      falling.push(...find([...mine, ...under.filter((f) => Math.abs(f.m[1]) < 0.02)], i));
    }
  });
  bad += rest.length + falling.length;
  const tris = pieces.reduce((s, p) => s + p.g.attributes.position.count / 3, 0);
  console.log(`${kind.padEnd(9)} ${String(pieces.length).padStart(3)} pieces ${String(Math.round(tris)).padStart(6)} triangles   at rest ${rest.length}   falling ${falling.length}`);
  if (only) for (const h of [...rest, ...falling].slice(0, 30)) console.log("  ", h.a.piece, h.b.piece, h.s.toFixed(3), "facing", h.a.m.map((x) => x.toFixed(1)).join(), "at", h.a.t[0].map((x) => x.toFixed(2)).join(), "|", h.b.t[0].map((x) => x.toFixed(2)).join());
}
console.log(bad ? `${bad} overlaps` : "no overlaps");
process.exit(bad ? 1 : 0);
