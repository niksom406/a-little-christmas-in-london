/** Everything on a Christmas picture: painted postcards, decorations, and the words. Plain 2D canvas, the same code for the live view and the finished photograph. */

export const [W, H] = [1080, 1350];
export type CardId = "clock" | "robin" | "bear";
export type Hat = "none" | "santa" | "antlers";
/** Where a hat sits: the middle of the hairline, how wide the head is, how far it leans. In picture pixels and radians. */
export interface Fit { x: number; y: number; size: number; tilt: number }
export interface Look { hat: Hat; snow: boolean; lights: boolean; holly: boolean; words: string }

type G = CanvasRenderingContext2D;
type P = [number, number];
const seeded = (n: number) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;

const linear = (g: G, x0: number, y0: number, x1: number, y1: number, ...c: string[]) => {
  const f = g.createLinearGradient(x0, y0, x1, y1);
  c.forEach((v, i) => f.addColorStop(i / (c.length - 1), v));
  return f;
};
const radial = (g: G, x: number, y: number, r: number, ...c: string[]) => {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  c.forEach((v, i) => f.addColorStop(i / (c.length - 1), v));
  return f;
};
const disc = (g: G, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, turn = 0) => {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, 7);
  g.fill();
};
const shape = (g: G, pts: P[], fill: string | CanvasGradient) => {
  g.fillStyle = fill;
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.closePath();
  g.fill();
};
const rect = (g: G, x: number, y: number, w: number, h: number, fill: string | CanvasGradient, r = 0) => {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const glow = (g: G, x: number, y: number, r: number, rgb: string, a: number) => {
  g.save();
  g.globalCompositeOperation = "lighter";
  g.fillStyle = radial(g, x, y, r, `rgba(${rgb},${a})`, `rgba(${rgb},${a * 0.28})`, `rgba(${rgb},0)`);
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
};

/* ───────────── the painted postcards ───────────── */

function sky(g: G, seed: number) {
  g.fillStyle = linear(g, 0, 0, 0, 980, "#0b1533", "#22305f", "#5b4a7c", "#d08a78");
  g.fillRect(0, 0, W, H);
  const r = seeded(seed);
  for (let i = 0; i < 150; i++) disc(g, r() * W, r() * 620, 0.8 + r() * 1.9, 0.8 + r() * 1.9, `rgba(255,246,224,${0.25 + r() * 0.65})`);
}
/** A far row of roofs, lit windows and chimneys. */
function roofs(g: G, base: number, seed: number, tall: number, wall: string, lit = 0.6) {
  const r = seeded(seed);
  for (let x = -30; x < W + 30; ) {
    const [w, h] = [84 + r() * 74, tall * (0.62 + r() * 0.42)];
    rect(g, x, base - h, w + 1, h + 60, wall);
    if (r() < 0.55) shape(g, [[x - 5, base - h], [x + w / 2, base - h - 42], [x + w + 5, base - h]], wall), shape(g, [[x - 8, base - h + 2], [x + w / 2, base - h - 46], [x + w + 8, base - h + 2], [x + w / 2, base - h - 31]], "#e6e9f5");
    else rect(g, x - 3, base - h - 9, w + 6, 11, "#e6e9f5", 5), rect(g, x + w * 0.68, base - h - 40, 17, 36, wall), rect(g, x + w * 0.68 - 3, base - h - 45, 23, 8, "#e6e9f5", 4);
    for (let a = x + 15; a < x + w - 22; a += 27) for (let b = base - h + 24; b < base - 14; b += 38) rect(g, a, b, 13, 20, r() < lit ? ["#ffd27c", "#ffbe5c", "#ffe3a6"][Math.floor(r() * 3)] : "rgba(10,16,40,0.4)", 2);
    x += w;
  }
}
function snowfield(g: G, y: number, seed: number) {
  const r = seeded(seed);
  g.fillStyle = linear(g, 0, y - 30, 0, H, "#dfe4f6", "#b7c0e2", "#8d99c8");
  g.beginPath();
  g.moveTo(0, y);
  g.bezierCurveTo(W * 0.25, y - 46, W * 0.45, y + 34, W * 0.66, y - 6);
  g.bezierCurveTo(W * 0.8, y - 34, W * 0.92, y - 8, W, y - 22);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  for (let i = 0; i < 70; i++) disc(g, r() * W, y + 30 + r() * (H - y), 1 + r() * 2.2, 1 + r() * 1.6, "rgba(255,255,255,0.75)");
}
function clockTower(g: G, x: number, y: number, k: number) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const stone = linear(g, -60, 0, 60, 0, "#f0b765", "#c98f4a", "#86592f");
  rect(g, -52, -560, 104, 600, stone);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) rect(g, -40 + i * 22.5, -540 + j * 82, 12, 62, j % 3 === i % 3 ? "#6f4a2c" : "#ffd98c", 6);
  for (let j = 0; j < 8; j++) rect(g, -56, -562 + j * 82, 112, 7, "#e9b86e");
  rect(g, -66, -702, 132, 142, linear(g, -66, 0, 66, 0, "#f6c273", "#d09a52", "#8d5f34"));
  rect(g, -72, -566, 144, 13, "#f2c57d", 3);
  rect(g, -72, -712, 144, 13, "#f2c57d", 3);
  glow(g, 0, -632, 150, "255,214,130", 0.55);
  disc(g, 0, -632, 55, 55, "#8d5f34");
  disc(g, 0, -632, 49, 49, "#fff3cf");
  g.strokeStyle = "#3b2a1a";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.lineWidth = i % 3 ? 2.5 : 5;
    g.beginPath();
    g.moveTo(Math.cos(a) * 38, -632 + Math.sin(a) * 38);
    g.lineTo(Math.cos(a) * 45, -632 + Math.sin(a) * 45);
    g.stroke();
  }
  // five to midnight, for the postcard
  g.lineCap = "round";
  for (const [a, l, w] of [[-0.05, 25, 6], [-0.5, 38, 4]] as const) {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(0, -632);
    g.lineTo(Math.sin(a) * l, -632 - Math.cos(a) * l);
    g.stroke();
  }
  for (let i = 0; i < 5; i++) rect(g, -54 + i * 23, -752, 15, 42, "#ffd98c", 7);
  shape(g, [[-70, -758], [-40, -838], [40, -838], [70, -758]], linear(g, -70, 0, 70, 0, "#5b6890", "#2c3558"));
  shape(g, [[-66, -766], [-42, -836], [-26, -836], [-30, -766]], "rgba(240,244,255,0.85)");
  rect(g, -34, -870, 68, 34, "#e9b86e");
  for (let i = 0; i < 4; i++) rect(g, -29 + i * 15.5, -866, 9, 26, "#ffe6a8", 4);
  shape(g, [[-40, -868], [0, -990], [40, -868]], linear(g, -40, 0, 40, 0, "#5b6890", "#2c3558"));
  shape(g, [[-35, -874], [0, -984], [-6, -874]], "rgba(240,244,255,0.8)");
  disc(g, 0, -994, 6, 6, "#ffd98c");
  g.restore();
}
function lamp(g: G, x: number, y: number, k: number) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  rect(g, -6, -330, 12, 330, linear(g, -6, 0, 6, 0, "#39415f", "#10152a"));
  rect(g, -16, -24, 32, 26, "#161c33", 5);
  glow(g, 0, -374, 210, "255,190,96", 0.6);
  shape(g, [[-26, -402], [26, -402], [17, -334], [-17, -334]], "#ffe5a4");
  shape(g, [[-34, -400], [0, -436], [34, -400]], "#161c33");
  shape(g, [[-34, -402], [0, -442], [34, -402], [0, -424]], "#f4f6ff");
  for (const s of [-26, 0, 26]) shape(g, [[s - 1.5, -402], [s + 1.5, -402], [s * 0.65 + 1.5, -334], [s * 0.65 - 1.5, -334]], "#161c33");
  // a little wreath
  g.lineWidth = 15;
  g.strokeStyle = "#1f5a3a";
  g.beginPath();
  g.arc(0, -246, 28, 0, 7);
  g.stroke();
  for (let i = 0; i < 7; i++) disc(g, Math.cos(i * 0.9) * 28, -246 + Math.sin(i * 0.9) * 28, 4.5, 4.5, i % 2 ? "#e8bd75" : "#c4202f");
  shape(g, [[0, -216], [-24, -228], [-22, -202]], "#a92332");
  shape(g, [[0, -216], [24, -228], [22, -202]], "#a92332");
  g.restore();
}
function fir(g: G, x: number, y: number, h: number, dressed = false) {
  const r = seeded(Math.round(x * 7 + h));
  rect(g, x - h * 0.035, y - h * 0.12, h * 0.07, h * 0.13, "#3b2620");
  for (let t = 0; t < 5; t++) {
    const [w, top, low] = [h * (0.35 - t * 0.058), y - h * (0.38 + t * 0.158), y - h * (0.08 + t * 0.152)];
    shape(g, [[x - w, low], [x, top], [x + w, low], [x + w * 0.5, low + h * 0.022], [x, low + h * 0.006], [x - w * 0.5, low + h * 0.022]], linear(g, x - w, 0, x + w, 0, "#2f7a55", "#174630", "#0f3024"));
    shape(g, [[x - w * 0.62, low - h * 0.055], [x, top], [x + w * 0.2, low - h * 0.13], [x - w * 0.05, low - h * 0.09], [x - w * 0.3, low - h * 0.045]], "rgba(240,244,255,0.88)");
    if (dressed) for (let i = 0; i < 6 - t; i++) {
      const [bx, by] = [x + (r() * 2 - 1) * w * 0.66, low - r() * h * 0.05];
      glow(g, bx, by, 24, "255,200,110", 0.55);
      disc(g, bx, by, 5.5, 5.5, ["#ffd98c", "#ff7a6a", "#fff3cf"][i % 3]);
    }
  }
  if (dressed) glow(g, x, y - h * 1.01, 80, "255,214,130", 0.8), star(g, x, y - h * 1.01, h * 0.055, "#ffe6a8");
}
function star(g: G, x: number, y: number, r: number, fill: string) {
  shape(g, Array.from({ length: 10 }, (_, i): P => [x + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r), y - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)]), fill);
}
function scarf(g: G, x: number, y: number, w: number, a: string, b: string) {
  const tail = (dx: number, l: number, turn: number) => {
    g.save();
    g.translate(x + dx, y + 8);
    g.rotate(turn);
    rect(g, -w * 0.09, 0, w * 0.18, l, linear(g, -w * 0.09, 0, w * 0.09, 0, a, b), 8);
    for (let i = 0; i < 3; i++) rect(g, -w * 0.09, l * (0.2 + i * 0.25), w * 0.18, l * 0.08, "#f4e4c4");
    for (let i = 0; i < 5; i++) rect(g, -w * 0.085 + i * w * 0.036, l - 3, w * 0.018, 20, "#f4e4c4", 3);
    g.restore();
  };
  tail(w * 0.24, w * 0.52, -0.16);
  tail(w * 0.3, w * 0.42, 0.14);
  g.lineCap = "round";
  g.lineWidth = w * 0.17;
  g.strokeStyle = linear(g, x - w / 2, 0, x + w / 2, 0, a, b);
  g.beginPath();
  g.ellipse(x, y - w * 0.1, w * 0.46, w * 0.15, 0, 0.12, Math.PI - 0.12);
  g.stroke();
  g.lineWidth = w * 0.022;
  g.strokeStyle = "rgba(255,240,214,0.75)";
  for (let i = 0; i < 9; i++) {
    const q = 0.35 + (i / 8) * (Math.PI - 0.7);
    const [cx, cy] = [x + Math.cos(q) * w * 0.46, y - w * 0.1 + Math.sin(q) * w * 0.15];
    g.beginPath();
    g.moveTo(cx - w * 0.012, cy - w * 0.066);
    g.lineTo(cx + w * 0.012, cy + w * 0.066);
    g.stroke();
  }
}
const cheeks = (g: G, x: number, y: number, dx: number, r: number) => {
  for (const s of [-1, 1]) disc(g, x + s * dx, y, r, r * 0.75, radial(g, x + s * dx, y, r, "rgba(238,120,110,0.65)", "rgba(238,120,110,0)"));
};
const eyes = (g: G, x: number, y: number, dx: number, r: number) => {
  for (const s of [-1, 1]) {
    disc(g, x + s * dx, y, r, r * 1.12, "#1d1a22");
    disc(g, x + s * dx - r * 0.32, y - r * 0.4, r * 0.34, r * 0.34, "#ffffff");
    disc(g, x + s * dx + r * 0.34, y + r * 0.42, r * 0.16, r * 0.16, "rgba(255,255,255,0.7)");
  }
};
const smile = (g: G, x: number, y: number, w: number, c = "#1d1a22", t = 7) => {
  g.lineWidth = t;
  g.lineCap = "round";
  g.strokeStyle = c;
  g.beginPath();
  g.arc(x, y - w * 0.55, w, Math.PI * 0.28, Math.PI * 0.72);
  g.stroke();
};

const CARDS: Record<CardId, { fit: Fit; paint: (g: G) => void }> = {
  // a snowman under the great clock
  clock: {
    fit: { x: 650, y: 602, size: 250, tilt: 0.05 },
    paint(g) {
      sky(g, 11);
      glow(g, 300, 330, 520, "255,190,120", 0.2);
      roofs(g, 850, 5, 210, "#2b3158", 0.55);
      clockTower(g, 285, 905, 0.92);
      fir(g, 880, 900, 330);
      fir(g, 1010, 930, 400);
      fir(g, 60, 930, 300);
      snowfield(g, 900, 3);
      lamp(g, 945, 1090, 1.12);
      disc(g, 660, 1290, 330, 46, "rgba(44,56,110,0.4)");
      const ball = (x: number, y: number, r: number) => {
        disc(g, x, y, r, r * 0.95, radial(g, x + r * 0.35, y - r * 0.45, r * 1.7, "#ffffff", "#e3e8f8", "#9daad6"));
        disc(g, x + r * 0.5, y - r * 0.1, r * 0.5, r * 0.7, radial(g, x + r * 0.6, y - r * 0.1, r * 0.6, "rgba(255,205,130,0.34)", "rgba(255,205,130,0)"));
      };
      ball(650, 1150, 232);
      ball(650, 915, 176);
      for (const [y, c] of [[930, "#1d1a22"], [1010, "#1d1a22"], [1100, "#1d1a22"]] as const) disc(g, 652, y + 40, 14, 14, c);
      // twig arms, one waving
      g.lineCap = "round";
      g.strokeStyle = "#5a3a26";
      for (const line of [[[808, 900], [905, 800], [955, 715]], [[902, 803], [958, 792]], [[935, 752], [905, 705]], [[492, 905], [400, 965], [338, 1040]], [[402, 962], [352, 960]]] as P[][]) {
        g.lineWidth = line.length === 3 ? 15 : 9;
        g.beginPath();
        line.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
        g.stroke();
      }
      ball(650, 700, 138);
      scarf(g, 650, 838, 262, "#c4303f", "#7d1523");
      eyes(g, 650, 682, 46, 15);
      cheeks(g, 650, 738, 82, 36);
      shape(g, [[640, 708], [642, 740], [748, 736]], linear(g, 640, 710, 700, 745, "#ff9a45", "#d8641e"));
      for (let i = 0; i < 6; i++) disc(g, 600 + i * 20, 768 + Math.sin((i / 5) * Math.PI) * 15, 6.5, 6.5, "#1d1a22");
    },
  },
  // a robin on a pillar box, and the last bus home
  robin: {
    fit: { x: 392, y: 470, size: 215, tilt: -0.08 },
    paint(g) {
      sky(g, 29);
      roofs(g, 880, 8, 420, "#4a3350", 0.7);
      rect(g, 0, 700, W, 220, "rgba(30,22,44,0.25)");
      // shop windows
      for (let i = 0; i < 4; i++) {
        const x = -40 + i * 290;
        rect(g, x, 690, 280, 230, ["#1f5a3a", "#24407a", "#7d1523", "#174630"][i], 6);
        rect(g, x + 18, 738, 244, 150, linear(g, 0, 738, 0, 888, "#ffe3a0", "#ffb552"), 4);
        rect(g, x + 10, 700, 260, 28, "#f0dcb0", 4);
        for (let s = 0; s < 7; s++) rect(g, x + s * 40, 684, 40, 30, s % 2 ? "#f6ecd8" : ["#a92332", "#a92332", "#24407a", "#a92332"][i], 3);
        for (let s = 0; s < 4; s++) rect(g, x + 40 + s * 54, 850 - (s % 2) * 16, 38, 38 + (s % 2) * 16, ["#a92332", "#24548a", "#2d7a50", "#e0ac4e"][s], 3);
      }
      glow(g, 540, 820, 620, "255,180,90", 0.25);
      g.fillStyle = linear(g, 0, 905, 0, H, "#3a3d63", "#232746", "#171a33");
      g.fillRect(0, 905, W, H);
      g.fillStyle = "#dfe4f6";
      g.beginPath();
      g.moveTo(0, 1130);
      g.bezierCurveTo(260, 1096, 640, 1150, W, 1108);
      g.lineTo(W, H);
      g.lineTo(0, H);
      g.fill();
      // the bus
      const [x, y] = [560, 610];
      disc(g, x + 235, y + 455, 280, 26, "rgba(10,12,30,0.55)");
      rect(g, x, y, 480, 430, linear(g, x, y, x, y + 430, "#e04a50", "#b8252f", "#7d1523"), 34);
      rect(g, x + 8, y - 12, 464, 24, "#f4f6ff", 12);
      rect(g, x + 8, y + 196, 464, 22, "#f0dcb0");
      for (let i = 0; i < 4; i++) rect(g, x + 24 + i * 110, y + 52, 98, 116, linear(g, 0, y + 52, 0, y + 168, "#fff0bf", "#ffc766"), 10);
      for (let i = 0; i < 3; i++) rect(g, x + 24 + i * 110, y + 242, 98, 104, linear(g, 0, y + 242, 0, y + 346, "#fff0bf", "#ffc766"), 10);
      rect(g, x + 358, y + 236, 98, 170, "#571019", 8);
      rect(g, x + 368, y + 246, 78, 104, "#ffe3a0", 6);
      for (const [px, py, c] of [[70, 110, "#4a3350"], [185, 116, "#24407a"], [390, 112, "#1f5a3a"], [80, 300, "#7d1523"], [300, 298, "#24407a"]] as const) disc(g, x + px, y + py, 20, 23, "#5b3a2c"), rect(g, x + px - 28, y + py + 20, 56, 38, c, 14);
      for (const wx of [104, 372]) disc(g, x + wx, y + 430, 50, 50, "#14151f"), disc(g, x + wx, y + 430, 25, 25, "#c9ced6"), disc(g, x + wx, y + 430, 10, 10, "#7d1523");
      glow(g, x + 6, y + 380, 150, "255,230,170", 0.8);
      disc(g, x + 10, y + 380, 15, 18, "#fff7dc");
      for (let i = 0; i < 12; i++) glow(g, x + 26 + i * 39, y + 206, 26, i % 2 ? "255,120,100" : "255,214,130", 0.75), disc(g, x + 26 + i * 39, y + 206, 6, 6, i % 2 ? "#ff8a76" : "#ffe6a8");
      // the pillar box
      disc(g, 400, 1290, 210, 30, "rgba(40,50,96,0.45)");
      const red = linear(g, 262, 0, 538, 0, "#e8545a", "#c22a34", "#741220");
      rect(g, 262, 905, 276, 380, red, 8);
      rect(g, 250, 1262, 300, 34, "#17131c", 6);
      rect(g, 246, 878, 308, 48, red, 20);
      disc(g, 400, 880, 150, 30, "#f4f6ff");
      disc(g, 430, 868, 118, 25, "#ffffff");
      rect(g, 312, 964, 176, 26, "#1a0d12", 6);
      rect(g, 336, 1026, 128, 104, "#f3ead6", 5);
      g.fillStyle = "#7d1523";
      g.font = "600 23px Georgia, serif";
      g.textAlign = "center";
      g.fillText("LETTERS", 400, 1066);
      g.fillText("TO SANTA", 400, 1098);
      // the robin
      for (const s of [-1, 1]) {
        g.strokeStyle = "#5a3a26";
        g.lineWidth = 9;
        g.beginPath();
        g.moveTo(398 + s * 34, 815);
        g.lineTo(398 + s * 38, 868);
        g.moveTo(398 + s * 38, 868);
        g.lineTo(398 + s * 62, 872);
        g.moveTo(398 + s * 38, 868);
        g.lineTo(398 + s * 16, 873);
        g.stroke();
      }
      shape(g, [[258, 740], [158, 820], [196, 842], [312, 800]], "#6a4a33");
      disc(g, 398, 668, 176, 172, radial(g, 440, 600, 330, "#a8794f", "#7d5638", "#4b3222"));
      disc(g, 402, 768, 122, 66, "#f2e8da");
      disc(g, 402, 668, 134, 126, radial(g, 440, 620, 230, "#ff9a52", "#e8622c", "#b83c1c"));
      disc(g, 392, 560, 122, 106, radial(g, 430, 510, 220, "#a8794f", "#7d5638", "#4b3222"));
      disc(g, 392, 600, 98, 66, radial(g, 420, 590, 130, "#ff9a52", "#e8622c"));
      g.save();
      g.translate(252, 690);
      g.rotate(0.28);
      disc(g, 0, 0, 52, 110, linear(g, -50, 0, 50, 0, "#4b3222", "#8a6040"));
      for (let i = 0; i < 3; i++) disc(g, 4, 34 + i * 24, 34 - i * 6, 7, "rgba(43,28,18,0.45)");
      g.restore();
      eyes(g, 392, 548, 50, 15);
      shape(g, [[366, 578], [418, 578], [392, 622]], linear(g, 0, 578, 0, 620, "#ffcf6a", "#d08a28"));
      scarf(g, 398, 676, 236, "#2d7a50", "#174630");
    },
  },
  // a bear with cocoa, by the bridge
  bear: {
    fit: { x: 540, y: 500, size: 330, tilt: 0 },
    paint(g) {
      sky(g, 47);
      roofs(g, 760, 13, 130, "#343a66", 0.5);
      // the river
      g.fillStyle = linear(g, 0, 755, 0, 1010, "#6b5a8a", "#2c3a70", "#1b2650");
      g.fillRect(0, 755, W, 260);
      // Tower Bridge
      const stone = (x: number) => linear(g, x - 62, 0, x + 62, 0, "#f3d8a4", "#c9a878", "#7d6a5c");
      rect(g, 0, 706, W, 24, "#4f86b0");
      rect(g, 0, 700, W, 8, "#eef2fb");
      g.strokeStyle = "#6fa3c9";
      g.lineWidth = 9;
      for (const [a, b, c] of [[-20, 690, 190], [1100, 690, 890]] as const) {
        g.beginPath();
        g.moveTo(a, b);
        g.quadraticCurveTo((a + c) / 2, 690, c, 470);
        g.stroke();
      }
      rect(g, 190, 432, 700, 14, "#4f86b0");
      rect(g, 190, 478, 700, 12, "#4f86b0");
      for (let i = 0; i < 24; i++) rect(g, 196 + i * 29.4, 440, 4, 42, "#6fa3c9");
      for (const x of [190, 890]) {
        rect(g, x - 62, 400, 124, 400, stone(x));
        rect(g, x - 80, 770, 160, 60, stone(x), 8);
        g.fillStyle = "#ffd98c";
        g.beginPath();
        g.moveTo(x - 32, 706);
        g.lineTo(x - 32, 640);
        g.arc(x, 640, 32, Math.PI, 0);
        g.lineTo(x + 32, 706);
        g.fill();
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) rect(g, x - 38 + i * 30, 510 + j * 52 - (j ? 0 : 0), 16, 34, "#ffd98c", 8);
        shape(g, [[x - 58, 404], [x, 262], [x + 58, 404]], linear(g, x - 58, 0, x + 58, 0, "#5b6890", "#2c3558"));
        shape(g, [[x - 50, 396], [x, 268], [x - 8, 396]], "rgba(240,244,255,0.82)");
        for (const s of [-1, 1]) rect(g, x + s * 58 - 10, 372, 20, 60, stone(x)), shape(g, [[x + s * 58 - 14, 374], [x + s * 58, 312], [x + s * 58 + 14, 374]], "#3a4570");
        star(g, x, 254, 14, "#ffe6a8");
        glow(g, x, 254, 60, "255,214,130", 0.7);
      }
      const r = seeded(9);
      for (let i = 0; i < 90; i++) rect(g, r() * W, 830 + r() * 170, 16 + r() * 60, 3, `rgba(255,${190 + r() * 50},130,${0.1 + r() * 0.35})`, 2);
      // the railing with its garland
      snowfield(g, 1030, 6);
      for (let i = 0; i < 28; i++) rect(g, i * 40, 950, 9, 130, "#1b2140");
      rect(g, 0, 940, W, 16, "#232a4e");
      rect(g, 0, 930, W, 13, "#f0f3ff", 6);
      const bough = (i: number, x: number, y: number) => {
        g.save();
        g.translate(x, y);
        g.rotate(Math.sin(i * 2.4) * 1.1);
        shape(g, [[-28, 0], [0, -11], [30, 0], [0, 11]], ["#1f5a3a", "#2a6e47", "#174630"][i % 3]);
        g.restore();
      };
      const sag = (x: number) => 952 + Math.abs(Math.sin((x / 270) * Math.PI)) * 44;
      for (let i = 0; i < 76; i++) bough(i, i * 14.6, sag(i * 14.6));
      for (let i = 0; i < 27; i++) glow(g, i * 41 + 8, sag(i * 41 + 8) + 6, 34, "255,204,110", 0.7), disc(g, i * 41 + 8, sag(i * 41 + 8) + 6, 6, 6, i % 3 ? "#ffe6a8" : "#ff8a76");
      // the bear
      disc(g, 540, 1300, 360, 44, "rgba(44,56,110,0.4)");
      const fur = (x: number, y: number, q: number) => radial(g, x + q * 0.3, y - q * 0.45, q * 1.7, "#fffaf0", "#eadfd2", "#a99c9e");
      disc(g, 540, 1180, 262, 250, fur(540, 1180, 262));
      disc(g, 540, 1220, 160, 170, "rgba(255,252,244,0.75)");
      for (const s of [-1, 1]) disc(g, 540 + s * 138, 508, 60, 60, fur(540 + s * 138, 508, 60)), disc(g, 540 + s * 138, 514, 34, 34, "#e2a79a");
      disc(g, 540, 670, 222, 200, fur(540, 670, 222));
      disc(g, 540, 748, 98, 72, "#fffaf2");
      disc(g, 540, 712, 32, 23, "#2a2028");
      disc(g, 532, 705, 10, 6, "rgba(255,255,255,0.6)");
      g.lineWidth = 7;
      g.strokeStyle = "#2a2028";
      g.beginPath();
      g.moveTo(540, 734);
      g.lineTo(540, 756);
      g.stroke();
      smile(g, 540, 774, 40, "#2a2028");
      eyes(g, 540, 650, 80, 18);
      cheeks(g, 540, 730, 146, 50);
      scarf(g, 540, 900, 400, "#c4303f", "#7d1523");
      // two paws round a mug
      rect(g, 462, 1020, 156, 150, linear(g, 462, 0, 618, 0, "#2f7f8a", "#1d5a66", "#123c46"), 20);
      disc(g, 540, 1026, 76, 20, "#5a3322");
      for (const [mx, my] of [[508, 1018], [548, 1026], [578, 1016], [536, 1010]]) rect(g, mx - 15, my - 13, 30, 22, "#fffaf0", 8);
      star(g, 540, 1100, 30, "#ffe6a8");
      for (const s of [-1, 1]) disc(g, 540 + s * 96, 1110, 64, 80, fur(540 + s * 96, 1110, 72), s * 0.42);
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = "rgba(255,255,255,0.32)";
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(505 + i * 36, 990);
        g.bezierCurveTo(480 + i * 36, 960, 530 + i * 36, 945, 505 + i * 36, 918);
        g.stroke();
      }
    },
  },
};
const painted = new Map<CardId | "holly", HTMLCanvasElement>();
/** A postcard is painted once and kept. */
function card(id: CardId) {
  let c = painted.get(id);
  if (!c) {
    c = document.createElement("canvas");
    [c.width, c.height] = [W, H];
    CARDS[id].paint(c.getContext("2d")!);
    painted.set(id, c);
  }
  return c;
}
export const cardFit = (id: CardId) => CARDS[id].fit;

/* ───────────── what goes on top ───────────── */

function santaHat(g: G, s: number, sway: number) {
  // the head is `s` wide; the fur band sits on the hairline
  const w = s * 0.6;
  g.fillStyle = linear(g, -w, 0, w, -s * 0.5, "#8f1826", "#d23440", "#a31f2d");
  g.beginPath();
  g.moveTo(-w, 0);
  g.bezierCurveTo(-w * 0.95, -s * 0.52, -w * 0.45, -s * 0.92, w * 0.12, -s * 0.96);
  g.bezierCurveTo(w * 0.72, -s * 0.98, w * 1.2, -s * 0.66, w * (1.36 + sway), -s * 0.26);
  g.bezierCurveTo(w * 1.14, -s * 0.48, w * 0.96, -s * 0.52, w * 0.86, -s * 0.46);
  g.bezierCurveTo(w * 0.98, -s * 0.3, w, -s * 0.14, w, 0);
  g.fill();
  g.strokeStyle = "rgba(80,8,18,0.45)";
  g.lineWidth = s * 0.018;
  g.beginPath();
  g.moveTo(w * 0.86, -s * 0.46);
  g.bezierCurveTo(w * 0.62, -s * 0.44, w * 0.34, -s * 0.56, w * 0.2, -s * 0.74);
  g.moveTo(-w * 0.62, -s * 0.18);
  g.bezierCurveTo(-w * 0.5, -s * 0.46, -w * 0.3, -s * 0.62, -w * 0.06, -s * 0.72);
  g.stroke();
  const fluff = (x: number, y: number, r: number) => disc(g, x, y, r, r, radial(g, x - r * 0.3, y - r * 0.35, r * 1.5, "#ffffff", "#eef0f6", "#b9bed0"));
  const [px, py] = [w * (1.36 + sway), -s * 0.2];
  for (let i = 0; i < 9; i++) fluff(px + Math.cos(i * 0.7) * s * 0.055, py + Math.sin(i * 0.7) * s * 0.055, s * 0.065);
  fluff(px, py, s * 0.085);
  for (const row of [0, 1]) for (let i = 0; i < 17; i++) {
    const q = i / 16;
    fluff(-w * 1.08 + q * w * 2.16, Math.sin(q * Math.PI) * s * 0.055 - row * s * 0.06 + s * 0.02, s * (0.072 + 0.012 * Math.sin(i * 2.7)));
  }
}
function antlers(g: G, s: number, sway: number) {
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    g.rotate(sway * 0.3);
    g.lineCap = g.lineJoin = "round";
    const branch = (pts: number[], w: number) => {
      for (const [c, k] of [["#4f3220", 1], ["#a87448", 0.62]] as const) {
        g.strokeStyle = c;
        g.lineWidth = s * w * k;
        g.beginPath();
        g.moveTo(pts[0] * s, pts[1] * s);
        g.bezierCurveTo(pts[2] * s, pts[3] * s, pts[4] * s, pts[5] * s, pts[6] * s, pts[7] * s);
        g.stroke();
      }
    };
    branch([0.24, -0.04, 0.3, -0.34, 0.62, -0.42, 0.6, -0.86], 0.085);
    branch([0.43, -0.37, 0.56, -0.38, 0.74, -0.46, 0.8, -0.62], 0.06);
    branch([0.29, -0.25, 0.22, -0.4, 0.24, -0.5, 0.28, -0.62], 0.055);
    // an ear under each
    g.save();
    g.translate(s * 0.5, s * 0.02);
    g.rotate(0.28);
    disc(g, 0, 0, s * 0.19, s * 0.085, "#7d5638");
    disc(g, 0, s * 0.008, s * 0.12, s * 0.045, "#e2a79a");
    g.restore();
    g.restore();
  }
  g.strokeStyle = linear(g, -s * 0.5, 0, s * 0.5, 0, "#7d1523", "#c4303f", "#7d1523");
  g.lineWidth = s * 0.075;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(-s * 0.46, s * 0.09);
  g.quadraticCurveTo(0, -s * 0.14, s * 0.46, s * 0.09);
  g.stroke();
  for (const [x, y] of [[-0.12, 0], [0, -0.03], [0.12, 0]]) {
    disc(g, x * s, y * s + s * 0.03, s * 0.044, s * 0.044, radial(g, x * s - s * 0.012, y * s + s * 0.015, s * 0.06, "#fff3cf", "#e0ac4e", "#8a5a1f"));
    rect(g, x * s - s * 0.026, y * s + s * 0.034, s * 0.052, s * 0.009, "#5a3a16");
  }
}
function fairyLights(g: G, t: number) {
  g.save();
  g.globalCompositeOperation = "soft-light";
  g.fillStyle = radial(g, W / 2, H * 0.12, H * 1.05, "rgba(255,186,96,0.62)", "rgba(255,160,80,0.3)", "rgba(120,50,40,0.18)");
  g.fillRect(0, 0, W, H);
  g.restore();
  for (const [from, dip, n, off] of [[26, 120, 15, 0], [-10, 230, 18, 0.5]] as const) {
    const at = (q: number): P => [q * W, from + Math.sin(((q * 2 + off) % 1) * Math.PI) * dip];
    g.strokeStyle = "rgba(24,46,34,0.9)";
    g.lineWidth = 4;
    g.beginPath();
    for (let i = 0; i <= 80; i++) g.lineTo(...at(i / 80));
    g.stroke();
    for (let i = 0; i < n; i++) {
      const [x, y] = at((i + 0.5) / n);
      const [rgb, core] = [["255,204,110", "#fff0c4"], ["255,110,90", "#ffc4b4"], ["255,204,110", "#fff0c4"], ["130,220,160", "#d4ffe2"], ["255,204,110", "#fff0c4"], ["130,180,255", "#dce8ff"]][i % 6];
      const k = 0.72 + 0.28 * Math.sin(t * 1.8 + i * 2.1 + off * 7);
      rect(g, x - 5, y - 4, 10, 13, "#1c3a2a", 2);
      glow(g, x, y + 22, 74, rgb, 0.8 * k);
      disc(g, x, y + 21, 9, 14, core);
    }
  }
}
const FLAKES = (() => {
  const r = seeded(77);
  return Array.from({ length: 130 }, () => ({ x: r(), y: r(), z: r() ** 2, sway: r() * 6 }));
})();
function snow(g: G, t: number) {
  for (const f of FLAKES) {
    const r = 2.4 + f.z * 15;
    const x = ((f.x + Math.sin(t * 0.5 + f.sway) * 0.018 + t * 0.006) % 1) * (W + 60) - 30;
    const y = ((f.y + t * (0.035 + f.z * 0.06)) % 1) * (H + 60) - 30;
    // the nearest are big and soft, out of focus
    if (f.z > 0.35) disc(g, x, y, r, r, radial(g, x, y, r, "rgba(255,255,255,0.6)", "rgba(255,255,255,0.32)", "rgba(255,255,255,0)"));
    else disc(g, x, y, r, r, `rgba(255,255,255,${0.6 + f.z})`);
  }
}
function hollyFrame(on: G) {
  let c = painted.get("holly");
  if (c) return void on.drawImage(c, 0, 0);
  c = document.createElement("canvas");
  [c.width, c.height] = [W, H];
  painted.set("holly", c);
  const g = c.getContext("2d")!;

  g.strokeStyle = "rgba(14,24,18,0.35)";
  g.lineWidth = 60;
  g.strokeRect(20, 20, W - 40, H - 40);
  g.strokeStyle = linear(g, 0, 0, W, H, "#f7dfa6", "#c9943f", "#f4d9a0", "#b07a2c");
  g.lineWidth = 9;
  g.strokeRect(36, 36, W - 72, H - 72);
  g.lineWidth = 2.5;
  g.strokeRect(52, 52, W - 104, H - 104);
  const leaf = (x: number, y: number, s: number, a: number, c: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(s, s);
    const half: P[] = [[0, 0], [0.2, -0.2], [0.27, -0.12], [0.47, -0.27], [0.55, -0.15], [0.76, -0.22], [0.8, -0.09], [1, 0]];
    shape(g, [...half, ...half.slice(1, -1).reverse().map(([u, v]): P => [u, -v])], linear(g, 0, -0.25, 0, 0.25, ["#3f9463", "#2f7a50", "#256644"][c], ["#1f5a3a", "#174630", "#123c2c"][c]));
    g.strokeStyle = "rgba(214,240,214,0.42)";
    g.lineWidth = 0.02;
    g.beginPath();
    g.moveTo(0.05, 0);
    g.lineTo(0.94, 0);
    g.stroke();
    g.restore();
  };
  const berries = (x: number, y: number, r: number) => {
    for (let i = 0; i < 3; i++) {
      const [bx, by] = [x + Math.cos(i * 2.1 + 0.4) * r, y + Math.sin(i * 2.1 + 0.4) * r];
      disc(g, bx, by, r * 0.95, r * 0.95, radial(g, bx - r * 0.3, by - r * 0.35, r * 1.5, "#ff8a80", "#cf2434", "#6d0f1b"));
    }
  };
  for (const [cx, cy, a] of [[44, 44, 0], [W - 44, 44, Math.PI / 2], [W - 44, H - 44, Math.PI], [44, H - 44, -Math.PI / 2]]) {
    const dir = (q: number, d: number): P => [cx + Math.cos(a + q) * d, cy + Math.sin(a + q) * d];
    for (let i = 5; i >= 0; i--) for (const side of [0, Math.PI / 2]) {
      const [x, y] = dir(side, 26 + i * 42);
      leaf(x, y, 92 - i * 8, a + side + (side ? -1 : 1) * (0.5 + (i % 2) * 0.55), i % 3);
      leaf(x, y, 78 - i * 7, a + side + (side ? 1 : -1) * (0.36 + (i % 3) * 0.2), (i + 1) % 3);
    }
    leaf(cx, cy, 128, a + Math.PI / 4, 0);
    leaf(cx, cy, 104, a + Math.PI / 4 + 0.75, 1);
    leaf(cx, cy, 104, a + Math.PI / 4 - 0.75, 2);
    berries(...dir(Math.PI / 4, 16), 15);
    berries(...dir(0.1, 128), 10);
    berries(...dir(Math.PI / 2 - 0.1, 128), 10);
  }
  on.drawImage(c, 0, 0);
}
function greeting(g: G, text: string) {
  if (!text.trim()) return;
  g.fillStyle = linear(g, 0, H - 330, 0, H, "rgba(8,12,30,0)", "rgba(8,12,30,0.4)", "rgba(8,12,30,0.78)");
  g.fillRect(0, H - 330, W, 330);
  let size = 92;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  do g.font = `${size}px Caprasimo, Georgia, serif`;
  while (g.measureText(text).width > W - 230 && (size -= 3) > 26);
  g.shadowColor = "rgba(8,12,30,0.7)";
  g.shadowBlur = 20;
  g.fillStyle = "#fff3d8";
  g.fillText(text, W / 2, H - 112);
  g.shadowBlur = 0;
}

/** The whole picture. `video` is drawn as in a mirror; without it, the painted card. */
export function compose(g: G, { video, card: id, look, fit, t }: { video: HTMLVideoElement | null; card: CardId; look: Look; fit: Fit | null; t: number }) {
  g.save();
  g.scale(g.canvas.width / W, g.canvas.height / H);
  if (video && video.videoWidth) {
    const k = Math.max(W / video.videoWidth, H / video.videoHeight);
    const [w, h] = [video.videoWidth * k, video.videoHeight * k];
    g.save();
    g.translate(W, 0);
    g.scale(-1, 1);
    g.drawImage(video, (W - w) / 2, (H - h) / 2, w, h);
    g.restore();
  } else g.drawImage(card(id), 0, 0);
  if (look.lights) fairyLights(g, t);
  if (look.hat !== "none" && fit) {
    g.save();
    g.translate(fit.x, fit.y);
    g.rotate(fit.tilt);
    (look.hat === "santa" ? santaHat : antlers)(g, fit.size, Math.sin(t * 1.6) * 0.03);
    g.restore();
  }
  if (look.snow) snow(g, t);
  greeting(g, look.words);
  if (look.holly) hollyFrame(g);
  g.restore();
}
