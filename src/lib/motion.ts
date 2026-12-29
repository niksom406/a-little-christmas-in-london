/** Direction toolkit: eases, wind-ups and follow-through. See docs/DIRECTION.md. All pure functions of time. */
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const now = () => performance.now() / 1000;

type Ease = (p: number) => number;
export const ease = {
  io: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  soft: (p) => p * p * p * (p * (p * 6 - 15) + 10),
  out: (p) => 1 - (1 - p) ** 4,
  in: (p) => p ** 3,
  fall: (p) => p * p, // gravity: lands at full speed, so it needs a hit sound
} satisfies Record<string, Ease>;

/** Eased 0→1 progress of the beat that runs from `a` to `b`. */
export const beat = (t: number, a: number, b: number, e: Ease = ease.io) => e(clamp01((t - a) / (b - a)));

/** Pulls back first (by `pull`), then goes: 0 → -pull → 1. */
export const windUp = (p: number, pull = 0.14, share = 0.34) =>
  p < share ? -pull * ease.soft(p / share) : mix(-pull, 1, ease.out((p - share) / (1 - share)));

/** What a loose part does after a knock at t = 0: swings and dies away. */
export const settle = (t: number, speed = 9, damp = 2.2) => (t < 0 ? 0 : Math.exp(-t * damp) * Math.sin(t * speed));
