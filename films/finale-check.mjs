// The rules of the journey and the plan of the ending: node films/finale-check.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
registerHooks({
  resolve(s, c, next) {
    const from = s.startsWith("@/") ? pathToFileURL(root + "src/" + s.slice(2)).href : s.startsWith(".") && c.parentURL ? new URL(s, c.parentURL).href : null;
    if (from && !/\.\w+$/.test(from)) for (const e of [".ts", ".tsx"]) if (existsSync(fileURLToPath(from + e))) return next(from + e, c);
    return next(from ?? s, c);
  },
  load: (u, c, next) => (u.endsWith(".ts") ? { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(fileURLToPath(u), "utf8")) } : next(u, c)),
});
const { ACTIVITIES, suggestions } = await import("../src/features/journal/activities.ts");
const T = await import("../src/worlds/Finale/timeline.ts");
const P = await import("../src/worlds/MiniatureLondon/plan.ts");

// every activity the journal shows is really completed by something in the code
const code = readdirSync(root + "src", { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(root + "src/" + f, "utf8")).join("\n");
const done = new Set([...code.matchAll(/complete\(\s*"(\w+)"/g)].map((m) => m[1]));
assert(code.includes('goTo("finale")'), "nothing leads to the ending any more");
for (const a of ACTIVITIES) assert(done.has(a.id), `the journal shows "${a.id}", which nothing completes`);
assert(suggestions([], "livingRoom", 3).length > 0);

// the ending with everything, and with nothing optional
const names = (h) => T.beats(h).map((b) => b.id).join();
assert.equal(names({ ornaments: 0, photos: 0, gifts: 0 }), "warm,letter,away,last");
assert.equal(names({ ornaments: 12, photos: 9, gifts: 5 }), "warm,tree,photos,gifts,letter,away,last");
for (const b of T.beats({ ornaments: 12, photos: 9, gifts: 5 })) for (const [t] of b.cues) assert(t >= 0 && (b.secs === null || t < b.secs), `${b.id}: a sound after its beat has ended`);
const [a, z] = [T.warmth(0), T.warmth(9.5)];
assert.deepEqual([a.fire, a.room, a.city, z.fire, z.room, z.city], [0, 0, 0, 1, 1, 1]);
for (let t = 0; t < 9; t += 0.1) assert(T.warmth(t).city <= T.warmth(t).fire + 1e-9, "the fire comes before the city");

// the camera: always outwards, never a jump, and through the open front rather than a wall
const [near, far] = [{ aim: [0, 0, 0], dist: 14, az: P.HOME.turn, el: 0 }, { aim: [0, 17, 0], dist: 325, az: P.HOME.turn + 0.34, el: 0.2 }];
for (const [f, to] of [[near, far], [near, { ...far, dist: 504 }]]) {
  let last = null;
  for (let k = 0; k <= 1.0001; k += 1 / 1140) {
    const { eye, aim } = T.pullBack(k, f, to);
    const d = Math.hypot(...eye.map((v, i) => v - aim[i]));
    if (last) assert(d >= last - 1e-6 && d / last < 1.02, `a jump in the camera at ${k.toFixed(2)}`);
    last = d;
  }
}

// the house stands clear of everything that is already in the city
const R = Math.hypot(P.HOME.w, P.HOME.d);
assert(Math.hypot(P.HOME.x, P.HOME.z) + R < P.DISC, "the house touches the glass");
for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
  const [u, v, c, s] = [(i / 10) * P.HOME.w, (j / 10) * P.HOME.d, Math.cos(P.HOME.turn), Math.sin(P.HOME.turn)];
  const [x, y] = [P.HOME.x + u * c + v * s, P.HOME.z - u * s + v * c];
  for (const b of P.BOXES) assert(P.offBox(b, x, y) > 0, `the house stands in a building at ${x.toFixed(1)}, ${y.toFixed(1)}`);
}
console.log(`ok: the ending can be reached; ${ACTIVITIES.length} activities in the journal, all real`);
process.exit(0);
