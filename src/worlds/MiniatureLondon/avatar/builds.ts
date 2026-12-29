import type { Build } from "./avatar-animation";

export type AvatarId = "her" | "him";
export const AVATARS: AvatarId[] = ["her", "him"];

/** Where the joints of the upper body are, in metres over the ground, and how long the arms are. */
export interface Frame extends Build { waist: number; chest: number; shoulder: number; reach: number; neck: number; chin: number; head: number; upper: number; fore: number }

/** Their real measures. The walk is worked out from these, so each has a stride of their own. */
export const BUILDS: Record<AvatarId, Frame> = {
  her: { hip: 0.886, thigh: 0.41, shin: 0.386, ankle: 0.096, heel: 0.055, ball: 0.13, wide: 0.088, waist: 1.0, chest: 1.16, shoulder: 1.355, reach: 0.158, neck: 1.4, chin: 1.452, head: 0.222, upper: 0.268, fore: 0.235 },
  him: { hip: 0.945, thigh: 0.438, shin: 0.416, ankle: 0.096, heel: 0.066, ball: 0.148, wide: 0.094, waist: 1.065, chest: 1.235, shoulder: 1.452, reach: 0.19, neck: 1.5, chin: 1.562, head: 0.234, upper: 0.295, fore: 0.255 },
};
