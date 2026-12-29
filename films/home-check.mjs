// The living room's plan: every standpoint is inside the room and clear of the furniture, and so is the way from any one to any other.
// Run: node films/home-check.mjs
import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
registerHooks({ load: (url, ctx, next) => (url.endsWith(".ts") ? { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8")) } : next(url, ctx)) });
const { VIEWS, TALL, SOLIDS, ROOM, GIFTS } = await import("../src/worlds/ChristmasHome/plan.ts");

const bad = [];
const clear = ([x, y, z], what) => {
  if (x < ROOM.x0 + 0.3 || x > ROOM.x1 - 0.3 || z < ROOM.z0 + 0.3 || z > ROOM.z1 - 0.3 || y < 1 || y > ROOM.h - 0.5) bad.push(`${what}: outside the room`);
  const m = 0.12;
  for (const [x0, x1, z0, z1, h] of SOLIDS) if (x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m && y < h + m) bad.push(`${what}: in the solid at ${x0.toFixed(1)}, ${z0.toFixed(1)}`);
};
for (const [kind, over] of [["wide", {}], ["tall", TALL]]) {
  const eyes = Object.entries(VIEWS).map(([id, v]) => [id, { ...v, ...over[id] }.eye]);
  // the mouse moves the eye up to 0.16 to either side (CameraRig)
  for (const [id, [x, y, z]] of eyes) for (const s of [-0.16, 0, 0.16]) clear([x + s, y, z], `${kind} ${id}`);
  for (const [a, p] of eyes) for (const [b, q] of eyes) if (a < b) for (let t = 0; t <= 1; t += 0.02) clear(p.map((v, i) => v + (q[i] - v) * t), `${kind} ${a} to ${b}`);
}
// presents take their places by their order in the config, so there must be exactly one place each, here and at the ending
const presents = (await import("../src/config/christmas-config.ts")).christmasConfig.gifts.length;
const ending = (await import("../src/film/room-view.ts")).GIFTS.length;
if (GIFTS.length !== presents || ending !== presents) bad.push(`${presents} presents, but ${GIFTS.length} places in the room and ${ending} in room-view.ts`);
if (bad.length) {
  console.error([...new Set(bad)].join("\n"));
  process.exit(1);
}
console.log("ok: the living room's standpoints and the ways between them are clear");
