/** The camera the room picture was "taken" with, so 3D things stand on its floor. Metres; fractions of the 16:9 frame. */
const EYE = 1.2;
const HORIZON = 0.475;
export const FOV = 50;
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);
/** The point of the floor seen at (x, y): sideways from the camera, and how far away. */
export const floorAt = (x: number, y: number) => {
  const d = EYE / ((y - HORIZON) * 2 * TAN);
  return { x: (x - 0.5) * (16 / 9) * 2 * TAN * d, d };
};
/** How wide `size` metres look, as a fraction of the frame, standing at height y in the picture. */
export const widthAt = (size: number, y: number) => size / ((16 / 9) * 2 * TAN * floorAt(0.5, y).d);

export const TREE_AT = floorAt(0.584, 0.72);
export const CAMERA = { x: -TREE_AT.x, y: EYE, z: TREE_AT.d }; // with the tree at the origin
/** The part of the frame the 3D canvas covers, and the camera shift that puts the horizon where the picture has it. */
export const BOX = { x: 0.42, y: 0.05, w: 0.4, h: 0.86 };
export const SHIFT_Y = 0.5 - HORIZON;

/** Where the presents stand: base centre in the frame, width in metres, turn. Same order as the config. */
export const GIFTS = [
  { x: 0.664, y: 0.75, w: 0.32, turn: 0.35 },
  { x: 0.704, y: 0.748, w: 0.28, turn: -0.3 },
  { x: 0.687, y: 0.81, w: 0.3, turn: 0.5 },
  { x: 0.733, y: 0.802, w: 0.28, turn: -0.2 },
  { x: 0.788, y: 0.897, w: 0.25, turn: 0.25 },
];
