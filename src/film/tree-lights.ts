/** The fairy lights: which colours, how they flicker, how fast. One maths for the 3D tree and the tree in the room. */
export const THEMES = [
  { id: "warm", label: "Warm white", colors: ["#ffb347"] },
  { id: "cool", label: "Cool white", colors: ["#dbe8ff"] },
  { id: "rainbow", label: "Rainbow", colors: ["#ff3b30", "#ffb02e", "#37d25f", "#2f8dff", "#d14dff"] },
  { id: "ruby", label: "Ruby and gold", colors: ["#ff2d3f", "#ffb347"] },
  { id: "ice", label: "Ice blue", colors: ["#4aa8ff", "#bfe3ff"] },
  { id: "forest", label: "Red and green", colors: ["#ff3030", "#2fe06a"] },
  { id: "rose", label: "Rose", colors: ["#ff6fa8", "#ffc2b0"] },
] as const;
export const MODES = [
  { id: "steady", label: "Steady" },
  { id: "twinkle", label: "Twinkle" },
  { id: "fade", label: "Gentle fade" },
  { id: "chase", label: "Chase" },
  { id: "blink", label: "Blink" },
  { id: "candle", label: "Candle flicker" },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];
export type ModeId = (typeof MODES)[number]["id"];
export interface TreeLights {
  on: boolean;
  theme: ThemeId;
  mode: ModeId;
  speed: number; // 0.4 slow to 2 fast
}

const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
export const bulbColor = (theme: ThemeId, i: number) => {
  const c = (THEMES.find((t) => t.id === theme) ?? THEMES[0]).colors;
  return c[i % c.length];
};
/** How bright bulb i is at time t (seconds), 0 to 1. `h` is its height on the tree, which the chase climbs. */
export function bulbLevel(l: TreeLights, t: number, i: number, h: number, calm = false) {
  if (!l.on) return 0;
  if (calm || l.mode === "steady") return 0.9;
  const s = t * l.speed;
  const r = hash(i);
  if (l.mode === "twinkle") return 0.42 + 0.58 * Math.max(0, Math.sin(s * (1 + r * 1.6) + r * 40)) ** 2;
  if (l.mode === "fade") return 0.14 + 0.86 * (0.5 + 0.5 * Math.sin(s * 1.3 + (i % 2) * 0.6));
  if (l.mode === "chase") return 0.16 + 0.84 * Math.max(0, Math.cos((h * 2.2 - s * 0.45) * Math.PI * 2)) ** 3;
  // groups swap about once a second, eased so it never strobes
  if (l.mode === "blink") return 0.08 + 0.92 / (1 + Math.exp(-9 * Math.sin(s * 2.6 + (i % 2) * Math.PI)));
  return 0.6 + 0.2 * Math.sin(s * 7 + r * 50) + 0.2 * Math.sin(s * 11.3 + r * 90);
}
