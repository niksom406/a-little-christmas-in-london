// `node films/market-check.mjs`: buying, the bag, and the market's plan (nothing stands on the track, no walk crosses it, no way through a wall).
import assert from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";
registerHooks({
  resolve: (s, c, next) => (s.startsWith(".") && c.parentURL?.endsWith(".ts") && existsSync(fileURLToPath(new URL(s + ".ts", c.parentURL))) ? { url: new URL(s + ".ts", c.parentURL).href, shortCircuit: true } : next(s, c)),
  load: (u, c, next) => (u.endsWith(".ts") ? { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(fileURLToPath(u), "utf8")) } : next(u, c)),
});
const dir = new URL("../src/worlds/ChristmasMarket/", import.meta.url).href;
const { STALLS, GOODS, START_PURSE, purchase, stallsVisited } = await import(dir + "goods.ts");
const plan = await import(dir + "plan.ts");
const models = await import(dir + "products.ts");

/* buying */
assert.equal(STALLS.length, 8);
assert.equal(GOODS.size, STALLS.reduce((n, s) => n + s.goods.length, 0), "two products share an id");
for (const [id, g] of GOODS) {
  assert(Number.isInteger(g.price) && g.price > 0 && g.name && g.line, id);
  assert(models.PRODUCTS[id], `${id} has no model`);
}
assert.equal(Object.keys(models.PRODUCTS).length, GOODS.size, "a model nobody sells");
let purse = purchase(START_PURSE, "pudding");
assert.deepEqual(purse, { coins: 51, bag: { pudding: 1 } });
purse = purchase(purchase(purse, "pudding"), "teddy");
assert.deepEqual(purse, { coins: 32, bag: { pudding: 2, teddy: 1 } });
assert.equal(stallsVisited(purse.bag), 2);
assert.equal(purchase({ coins: 8, bag: {} }, "pudding"), null, "bought with too few coins");
assert.deepEqual(purchase({ coins: 9, bag: {} }, "pudding"), { coins: 0, bag: { pudding: 1 } });
assert.equal(purchase(START_PURSE, "no-such-thing"), null);
assert.deepEqual(START_PURSE, { coins: 60, bag: {} }, "the starting purse was changed");
assert(STALLS.reduce((n, s) => n + Math.min(...s.goods.map((g) => g.price)), 0) <= START_PURSE.coins, "one thing from every stall must be affordable");

/* the plan */
const solid = (x, z, r) => [...plan.ROUND.map((o) => Math.hypot(x - o.x, z - o.z) - o.r), ...plan.BOXES.map((b) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.hx), Math.max(0, Math.abs(z - b.z) - b.hz)))].every((d) => d > r);
for (let s = 0; s < plan.TRACK.length; s += 0.4) {
  const q = plan.TRACK.at(s);
  assert(solid(q.x, q.z, 0.75), `something stands on the track at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
  assert(plan.offIce(q.x, q.z) > 1);
}
const trackAt = Array.from({ length: 600 }, (_, i) => plan.TRACK.at((i / 600) * plan.TRACK.length));
for (const { loop } of plan.STROLLS) for (let s = 0; s < loop.length; s += 0.3) {
  const q = loop.at(s);
  assert(solid(q.x, q.z, 0.55), `a walk runs into something at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
  assert(plan.offIce(q.x, q.z) > 0.35);
  assert(trackAt.every((t) => Math.hypot(t.x - q.x, t.z - q.z) > 1.1), `a walk crosses the track at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
}
for (const { loop } of plan.SKATING) for (let s = 0; s < loop.length; s += 0.2) assert(plan.offIce(loop.at(s).x, loop.at(s).z) < -0.8);
for (const { id, out, x, z, r } of plan.FAIR) {
  assert(Math.hypot(out.x - x, out.z - z) < r * 0.98, `${id}: standing there does not offer it`);
  const p = { ...out };
  plan.settle(p, out);
  assert(Math.hypot(p.x - out.x, p.z - out.z) < 0.02, `${id}: you would arrive inside something`);
}
// a visitor blundering about for a while: never inside a wall, only on or off the ice through the gate
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const me = { x: 0, z: 20 };
let [turn, crossings] = [0, 0];
for (let i = 0; i < 300000; i++) {
  if (i % 40 === 0) turn = i % 200 === 0 ? Math.atan2(plan.GATE.x - me.x, plan.GATE.z + (rnd() - 0.5) * 4 - me.z) : rnd() * 6.283;
  const was = { ...me };
  me.x += Math.sin(turn) * 0.09;
  me.z += Math.cos(turn) * 0.09;
  plan.settle(me, was);
  if ((plan.offIce(me.x, me.z) < 0) !== (plan.offIce(was.x, was.z) < 0)) crossings++, assert(plan.atGate(me.x, me.z), "through the barrier");
  for (const b of plan.BOXES) assert(Math.abs(me.x - b.x) > b.hx || Math.abs(me.z - b.z) > b.hz, "inside a stall");
}
assert(crossings > 4, "nobody found the gate");
// out through the arch, and nowhere else
const out = (x) => {
  const p = { x, z: 20 };
  for (let i = 0; i < 200; i++) p.z += 0.05, plan.settle(p, { ...p });
  return p.z;
};
assert(out(1.3) > plan.OUT, "the arch does not let anybody out");
for (const x of [-26, -14, 12, 22]) assert(out(x) < 25, `out through the fence at ${x}`);

/* the models: real, finite and about the size of the shelf */
for (const [id, make] of Object.entries(models.PRODUCTS)) {
  const { solid: g } = make();
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  assert([...g.attributes.position.array, ...g.attributes.normal.array].every(Number.isFinite), `${id}: broken numbers`);
  assert(min.y > -0.012 && max.y < 0.75 && max.x - min.x < 0.68 && max.z - min.z < 0.62, `${id}: ${JSON.stringify([min, max])}`);
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) assert(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.5, `${id}: a face without a direction`);
}
console.log("ok");
