/** The outline of a heart in a box of 1 by 1, y downwards, starting in the notch and going round by the right. */
const raw = Array.from({ length: 361 }, (_, i) => {
  const t = (i / 180) * Math.PI;
  return [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)];
});
const top = Math.max(...raw.map((p) => p[1]));
const bottom = Math.min(...raw.map((p) => p[1]));
export const OUTLINE = raw.map(([x, y]): [number, number] => [(x + 16) / 32, (top - y) / (top - bottom)]);

export interface Tile { x: number; y: number; w: number; h: number }

/** The stretches of one row that lie inside the heart: one, or two above the notch. */
function inside(y: number): [number, number][] {
  const cuts: number[] = [];
  for (let i = 1; i <= 180; i++) {
    const [[x0, y0], [x1, y1]] = [OUTLINE[i - 1], OUTLINE[i]];
    if (y0 > y !== y1 > y) cuts.push(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0));
  }
  const out = Math.max(...cuts);
  return cuts.length > 1 ? [[1 - out, 1 - Math.min(...cuts)], [Math.min(...cuts), out]] : [[1 - out, out]];
}

/** A row reaches as far out as the heart does anywhere in it, so that the photographs come close to the lights. */
function row(i: number, rows: number) {
  const mid = inside((i + 0.5) / rows);
  const near = [0.25, 0.75].map((k) => inside((i + k) / rows)).filter((s) => s.length === mid.length);
  const wide = [mid, ...near];
  return mid.map((_, k): [number, number] => [Math.min(...wide.map((s) => s[k][0])), Math.max(...wide.map((s) => s[k][1]))]);
}

/** Exactly `n` tiles in rows that fill a heart without holes, the same on both sides. `tall` is the height of its box over the width. */
export function heartTiles(n: number, tall: number): Tile[] {
  let best: { rows: [number, number][][]; off: number } | null = null;
  for (let r = 1; r <= 14; r++) {
    const rows = Array.from({ length: r }, (_, i) => row(i, r));
    if (rows.flat().length > n) continue;
    const squares = rows.flat().reduce((s, [a, b]) => s + ((b - a) * r) / tall, 0);
    const off = Math.abs(Math.log(squares / n));
    if (!best || off < best.off) best = { rows, off };
  }
  if (!best) return [];
  const { rows } = best;
  const room = rows.map((s) => s[0][1] - s[0][0]);
  const all = rows.reduce((s, parts, i) => s + room[i] * parts.length, 0);
  const count = rows.map(() => 1); // tiles in each stretch; two stretches in a row always get the same
  for (let left = n - rows.flat().length; left > 0; ) {
    let at = -1;
    for (let i = 0; i < rows.length; i++) if (rows[i].length <= left && (at < 0 || (room[i] * n) / all - count[i] > (room[at] * n) / all - count[at])) at = i;
    count[at]++;
    left -= rows[at].length;
  }
  const h = 1 / rows.length;
  return rows.flatMap((parts, i) => parts.flatMap(([from, to]) => {
    // towards the tip a row gets narrower than one good tile: there it stands out a little on both sides
    const more = parts.length > 1 ? 0 : Math.min(from, Math.max(0, 0.88 * h * tall * count[i] - (to - from)) / 2);
    const [a, b] = [from - more, to + more];
    return Array.from({ length: count[i] }, (_, k) => ({ x: a + ((b - a) * k) / count[i], y: i * h, w: (b - a) / count[i], h }));
  }));
}
