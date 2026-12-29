// `node films/check.mjs`: ornaments saved by older versions still land on the tree, and a decorated side faces the room.
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const src = readFileSync(new URL("../src/film/film-store.ts", import.meta.url), "utf8").replace(/^import .*$/gm, "").replace(/export const useFilm[\s\S]*?\n\);\n/, "");
const { migrate, sideForRoom } = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src)));
const onTree = (o) => o.h >= 0.15 && o.h <= 0.97 && Math.abs(o.a) < Math.PI / 2;
for (let x = 0; x <= 1; x += 0.1) for (let y = 0; y <= 1; y += 0.1) for (const v of [1, 2]) {
  const [o] = migrate({ ornaments: [{ id: "a", kind: "red", x, y }] }, v).ornaments;
  assert(onTree(o) && o.kind === "red" && !("x" in o), JSON.stringify({ v, x, y, o }));
}
const mid = migrate({ ornaments: [{ id: "a", kind: "red", x: 0.586, y: 0.4 }] }, 2).ornaments[0];
assert(Math.abs(mid.a) < 0.01 && mid.h > 0.45 && mid.h < 0.56);
assert.deepEqual(migrate({ ornaments: [mid], turn: 1 }, 3), { ornaments: [mid], turn: 1 });
assert.deepEqual(migrate(undefined, 1).ornaments, []);
const front = [{ a: 0 }, { a: 0.4 }, { a: -0.4 }];
assert.equal(sideForRoom(0.3, front), 0.3); // well dressed: stays as left
assert(Math.cos(sideForRoom(Math.PI, front)) > 0.9); // bare: turns round
assert.equal(sideForRoom(2, []), 2);
console.log("ok");
