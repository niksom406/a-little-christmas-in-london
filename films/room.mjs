// The living room as one very sharp picture. Everything in the room is drawn on top of it, in fractions of this frame.
// 1. films/scenes-source/hub_4x.png is the first frame of Christmas_tree*.mp4 through Real-ESRGAN (realesrgan-x4plus, x4):
//    https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0
// public/scenes/fire.mp4 is the clip's fire as a steady 58-frame loop, put through the same upscaler.
// 2. This script writes public/scenes: room.webp (candles out, a fourth hook, the painted tree dimmed behind the 3D one),
//    candle_<id>.webp (the same spots burning), room_soft.webp (the backdrop of the tree page), and src/film/room-spots.json.
import { writeFileSync } from "node:fs";
import sharp from "sharp";
const at = (p) => new URL(p, import.meta.url).pathname;
const W = 5120, H = 2880;
const src = await sharp(at("./scenes-source/hub_4x.png")).removeAlpha().raw().toBuffer();
const out = Buffer.from(src);
const I = (x, y) => (y * W + x) * 3;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// the fourth hook: the second one again, 200 px along, only where it is darker than the stone
for (let y = 1010; y < 1225; y++) for (let x = 4262; x < 4352; x++) {
  const a = I(x, y), b = I(x + 200, y - 14);
  const l = 0.3 * src[a] + 0.59 * src[a + 1] + 0.11 * src[a + 2];
  const k = (1 - ease(38, 78, l)) * ease(4262, 4272, x) * (1 - ease(4342, 4352, x)) * ease(1010, 1030, y);
  for (let c = 0; c < 3; c++) out[b + c] = mix(out[b + c], src[a + c], k);
}

// candles: [flame x, flame tip y, wax left, right, top, bottom]
const CANDLES = {
  table: [2502, 1890, 2440, 2562, 1937, 2112],
  glass: [3910, 776, 3883, 3939, 806, 886],
  left: [4708, 444, 4672, 4746, 487, 606],
  front: [4789, 586, 4752, 4825, 640, 770],
  back: [4882, 538, 4842, 4922, 585, 700],
  tall: [4994, 286, 4951, 5032, 330, 462],
};
const spots = {};
for (const [id, [fx, tip, l, r, top, bottom]] of Object.entries(CANDLES)) {
  const w = r - l, R = w * 2.2;
  // the flame goes (a live one is drawn when lit): blend across from the wall either side
  const half = Math.round(w * 0.42), y0 = Math.max(0, tip - 26), y1 = top + 3;
  for (let y = y0; y < y1; y++) {
    const side = (d) => [0, 1, 2].map((c) => { let s = 0; for (let k = 0; k < 9; k++) s += out[I(fx + d * (half + k), y) + c]; return s / 9; });
    const a = side(-1), b = side(1);
    for (let x = fx - half; x <= fx + half; x++) for (let c = 0; c < 3; c++) {
      const v = mix(a[c], b[c], (x - fx + half) / (2 * half));
      const e = ease(0, 8, y - y0 + (tip < 40 ? 8 : 0));
      const i = I(x, y) + c;
      out[i] = mix(out[i], v, e);
    }
  }
  const pad = Math.round(R), bx = Math.max(0, fx - pad), by = Math.max(0, tip - pad), ex = Math.min(W, fx + pad), ey = Math.min(H, bottom + 40);
  const waxAt = new Map();
  // unlit: dim the glow on what is around, and turn the wax to plain ivory
  for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) {
    const i = I(x, y), d = Math.hypot(x - fx, (y - top) * (y > top ? 0.75 : 1)) / R;
    const g = 1 - 0.32 * Math.exp(-d * d * 4) * (1 - ease(0.8, 1, d));
    const inWax = ease(l - 2, l + 3, x) * (1 - ease(r - 3, r + 2, x)) * ease(top - 1, top + 3, y) * (1 - ease(bottom - 8, bottom, y));
    const u = (x - (l + r) / 2) / (w / 2), round = 0.42 + 0.58 * Math.sqrt(Math.max(0, 1 - u * u * 0.86)) * (1 + 0.22 * u);
    const lum = (0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2]) / 255;
    // near the foot greenery covers the wax: keep whatever is dark there
    const wax = inWax * ease(0.3, 0.5, lum + (y < mix(top, bottom, 0.6) ? 0.4 : 0));
    const rim = Math.exp(-(((y - top - 4) / 5) ** 2)) * 0.18;
    if (wax) waxAt.set(i, wax);
    [196, 146, 92].forEach((v, c) => { out[i + c] = Math.min(255, mix(out[i + c] * g, v * (round + rim) * mix(1, 0.8, (y - top) / (bottom - top)), wax)); });
  }
  for (let y = top - Math.round(w * 0.13); y < top + 3; y++) for (let x = fx - 2; x <= fx + 2; x++) for (let c = 0; c < 3; c++) out[I(x, y) + c] = [38, 26, 18][c]; // wick
  // burning: just the glowing wax as painted; its light on the wall is drawn live
  const box = { left: l - 4, top: top - 4, width: w + 8, height: bottom - top + 8 };
  const a = Buffer.alloc(box.width * box.height * 4);
  for (let y = 0; y < box.height; y++) for (let x = 0; x < box.width; x++) {
    const i = I(x + box.left, y + box.top), j = (y * box.width + x) * 4;
    for (let c = 0; c < 3; c++) a[j + c] = src[i + c];
    a[j + 3] = 255 * (waxAt.get(i) ?? 0);
  }
  await sharp(a, { raw: { width: box.width, height: box.height, channels: 4 } }).webp({ quality: 88 }).toFile(at(`../public/scenes/candle_${id}.webp`));
  const f = (v) => +v.toFixed(5);
  spots[id] = { box: [f(box.left / W), f(box.top / H), f(box.width / W), f(box.height / H)], flame: [f(fx / W), f((top - w * 0.06) / H), f((w * 0.34) / W)], wax: [f(l / W), f(tip / H), f(w / W), f((bottom - tip) / H)] };
}

// behind the 3D tree the painted one becomes quiet, dark greenery with its lights out
const soft = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).blur(26).raw().toBuffer();
for (let y = 280; y < 2090; y++) {
  const reach = 40 + 640 * ((y - 300) / 1700) + 14 * Math.sin(y / 19);
  for (let x = 2150; x < 3800; x++) {
    const m = (1 - ease(reach - 50, reach + 50, Math.abs(x - 2995))) * ease(280, 330, y) * (1 - ease(2020, 2090, y));
    if (!m) continue;
    const i = I(x, y);
    if (Math.hypot(x - 2771, y - 1917) < 156 || (y > 2030 && x < 2935) || (x > 2434 && x < 2568 && y > 1934)) continue; // the snow globe stands in front
    const s = 0.3 * soft[i] + 0.59 * soft[i + 1] + 0.11 * soft[i + 2], t = 0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2];
    const v = 10 + s * 0.14 + Math.min(t, 60) * 0.22;
    out[i] = mix(out[i], v * 0.72, m); out[i + 1] = mix(out[i + 1], v * 0.86, m); out[i + 2] = mix(out[i + 2], v * 0.42, m);
  }
}
const room = () => sharp(out, { raw: { width: W, height: H, channels: 3 } });
await Promise.all([
  room().webp({ quality: 80, effort: 5 }).toFile(at("../public/scenes/room.webp")),
  room().resize(3072).webp({ quality: 80 }).toFile(at("../public/scenes/room_small.webp")),
  room().resize(1600).blur(9).webp({ quality: 80 }).toFile(at("../public/scenes/room_soft.webp")),
]);
writeFileSync(at("../src/film/room-spots.json"), JSON.stringify(spots));
