import { TOP_Y } from "@/features/ornaments/tree-geometry";
import { sideForRoom, type FilmOrnament } from "@/film/film-store";
import type { PlacedOrnament, Stocking } from "@/store/experience-store";

/** An ornament of the older 3D tree, put at the same place on the tree both rooms share now. */
export const fromOld = (o: PlacedOrnament): FilmOrnament => ({ id: o.id, kind: o.kind, photo: o.photo, a: Math.atan2(o.pos[0], o.pos[2]), h: Math.max(0.12, Math.min(0.95, (o.pos[1] - 0.4) / (TOP_Y - 0.4))) });

/** What the visitor made, ready for the ending. `old` is a tree from before both rooms shared one, whose owner has not been home since. */
export function myTree(film: { ornaments: FilmOrnament[]; turn: number }, old: PlacedOrnament[]) {
  const hung: FilmOrnament[] = film.ornaments.length
    ? film.ornaments
    : old.map(fromOld);
  return { hung, turn: sideForRoom(film.turn, hung) };
}
export const myStockings = (s: Record<number, Stocking>) => Object.keys(s).sort().map((k) => ({ color: s[+k].color, pattern: s[+k].pattern }));
