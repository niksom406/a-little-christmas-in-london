// `node films/journey-check.mjs`: the live site is one 3D world. Nothing the page can reach plays the old street film or shows the pictured room.
import assert from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
const find = (from, to) => {
  const base = to.startsWith("@/") ? join(root, "src", to.slice(2)) : to.startsWith(".") ? join(dirname(from), to) : null;
  return base && [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find((f) => /\.tsx?$/.test(f) && existsSync(f));
};
const seen = new Set();
const todo = [join(root, "src/app/page.tsx")];
while (todo.length) {
  const file = todo.pop();
  if (seen.has(file)) continue;
  seen.add(file);
  for (const [, a, b] of readFileSync(file, "utf8").matchAll(/(?:from\s+|import\s+)"([^"]+)"|import\("([^"]+)"\)/g)) {
    const next = find(file, a ?? b);
    if (next) todo.push(next);
  }
}
const live = [...seen].map((f) => relative(root, f));
assert(live.length > 100 && live.includes("src/worlds/MiniatureLondon/London.ts"), "the check did not follow the imports");
for (const old of ["film/FilmExperience", "film/WalkRoom", "film/FilmRoom", "scenes/IntroScene"]) assert(!live.some((f) => f.includes(old)), `${old} is part of the live site again`);
for (const f of live) for (const picture of ["/scenes/", "room.webp", "room_small.webp", "fire.mp4"]) {
  const code = readFileSync(join(root, f), "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
  assert(!code.includes(`"${picture}`) && !code.includes(`\`${picture}`) && !(picture.includes(".") && code.includes(picture)), `${f} uses ${picture}`);
}
console.log(`ok: ${live.length} files, no film, no pictured room`);
