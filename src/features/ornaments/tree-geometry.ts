import * as THREE from "three";

// Tree geometry parameters (local space, base at y = 0)
export const TIERS = Array.from({ length: 7 }, (_, i) => ({
  y: 0.95 + i * 0.52,
  r: 1.8 - i * 0.245,
  h: 1.15,
}));
export const TOP_Y = TIERS[6].y + TIERS[6].h / 2;

/** Direction (in tree-local yaw) the visitor mostly looks from. */
const FRONT = -0.46;

export type Vec3 = [number, number, number];

/** Suggested branch tips, offered as glowing spots for tap-to-hang. */
export const SLOTS: Vec3[] = [7, 6, 6, 5, 4, 3].flatMap((n, tier) => {
  const t = TIERS[tier];
  const rad = t.r * (1 - 0.04 / t.h) + 0.12; // hangs just proud of the branch tips
  return Array.from({ length: n }, (_, k): Vec3 => {
    const a = FRONT + (k / (n - 1) - 0.5) * 2.9 + (tier % 2 ? 0.18 : 0);
    return [Math.sin(a) * rad, t.y - t.h / 2 + 0.24, Math.cos(a) * rad];
  });
});

/** Radius of the outer silhouette at height y. */
export const envelope = (y: number) => {
  const k = THREE.MathUtils.clamp((y - 0.4) / (TOP_Y - 0.4), 0, 1);
  return 1.95 * (1 - k) + 0.08;
};
