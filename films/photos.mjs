// Makes the pictures for the blue present and the Memory Gallery from a folder of photographs. The originals are only read.
// Every picture is turned upright, made smaller, and written without its hidden data (place, date, camera).
// Run: node films/photos.mjs "<folder>"      then set `memories` in christmas-config.ts to the number it prints
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
const sharp = createRequire(import.meta.url)("sharp"); // comes with Next.js

/** Saved lying on their side: how far to turn them, in degrees. */
const TURN = {}; // file names of photographs saved lying on their side, with the turn in degrees (270 turns them back), e.g. { "IMG_0001.JPG": 270 }
/** Where the faces are, when the automatic square misses them: the middle of the square, as a share of width and height, and its size as a share of the shorter side. */
const FACES = {}; // where the face is, by file name, when the automatic square misses it: [x, y, size], shares of the picture (e.g. { "IMG_0001.JPG": [0.5, 0.4, 1] })
const HEARTS = 3; // pictures taken one after the other are dealt out over this many hearts, and then apart within each

const from = process.argv[2];
if (!from) throw new Error('which folder? node films/photos.mjs "<folder>"');
const to = new URL("../public/images/memories/", import.meta.url).pathname;
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "photos-"));
const files = readdirSync(from).filter((f) => /\.(jpe?g|png|heic)$/i.test(f)).sort();
const deal = (list, n) => Array.from({ length: n }, (_, k) => list.filter((_, i) => i % n === k));
const dealt = deal(files, HEARTS).flatMap((h) => deal(h, 4).flat());
for (const [i, f] of dealt.entries()) {
  const id = f.replace(/\.\w+$/, "");
  let src = join(from, f);
  if (/heic$/i.test(f)) {
    const jpg = join(tmp, `${id}.jpg`);
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "92", src, "--out", jpg], { stdio: "ignore" });
    src = jpg;
  }
  let up = await sharp(src).rotate().toBuffer();
  if (TURN[id]) up = await sharp(up).rotate(TURN[id]).toBuffer();
  const name = join(to, String(i + 1).padStart(2, "0"));
  await sharp(up).resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${name}.webp`);
  let small = sharp(up);
  if (FACES[id]) {
    const { width: w, height: h } = await sharp(up).metadata();
    const [x, y, k] = FACES[id];
    const s = Math.round(Math.min(w, h) * k);
    const at = (v, all) => Math.round(Math.min(all - s, Math.max(0, v * all - s / 2)));
    small = small.extract({ left: at(x, w), top: at(y, h), width: s, height: s });
  }
  await small.resize(300, 300, { position: "attention" }).webp({ quality: 78 }).toFile(`${name}_s.webp`);
  const left = await sharp(`${name}.webp`).metadata();
  if (left.exif || left.xmp || left.iptc) throw new Error(`${f} still carries hidden data`);
}
rmSync(tmp, { recursive: true });
console.log(`${dealt.length} photographs`);
