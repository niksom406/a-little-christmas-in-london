import * as THREE from "three";
import { rng } from "@/lib/materials";
import type { Greenery } from "./greenery";
import { BOOKCASES, BREAST, DOOR, FIRE, ROOM, WINDOW, type V3 } from "./plan";
import { Joiner, arch, cut } from "./surfaces";

/** The building: walls, ceiling, floor, window, doorway, panelling, chimney breast, built-in bookcases and the fireplace. */
export const OAK = "#5a351c";
export const DARK = "#40240f";
export const CREAM = "#f0e4cc";
export const PLASTER = "#f0d9b0";
export const STONE = "#e8d9bf";
const BRASS = "#d9a441";
const place = (x: number, y: number, z: number, turn = 0) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
const DADO = 1.32;

/** Wainscot along a wall: the wall is z = 0 and the room is towards +z. */
function panelling(j: Joiner, x0: number, x1: number, h = DADO) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const n = Math.max(1, Math.round(w / 1.05));
  j.box("oak", w, h, 0.05, cx, h / 2, 0.025, DARK);
  j.box("oak", w, 0.2, 0.09, cx, 0.1, 0.05, OAK, 0.02).box("oak", w, 0.05, 0.11, cx, 0.215, 0.055, OAK, 0.015);
  j.box("oak", w, 0.1, 0.09, cx, h - 0.09, 0.05, OAK).box("oak", w, 0.05, 0.15, cx, h - 0.01, 0.075, OAK, 0.018);
  for (let i = 0; i <= n; i++) j.box("oak", 0.11, h - 0.32, 0.085, x0 + 0.055 + (i / n) * (w - 0.11), h / 2 + 0.04, 0.045, OAK);
  const each = (w - 0.11) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.055 + (i + 0.5) * each;
    j.box("oak", each - 0.26, h - 0.5, 0.045, x, h / 2 + 0.05, 0.055, "#4d2c15", 0.02);
  }
}

export interface Book { m: THREE.Matrix4; c: string }
const CLOTH = ["#6d1a20", "#7e2a24", "#4c1a1c", "#5b3a1c", "#7a5426", "#23392f", "#26314c", "#3b2a22", "#8a6a3c", "#51231d", "#6a3418", "#8c2b26"];
/** A bookcase built into the wall: cupboards below, shelves above. Its front is z = 0, looking along +z; it goes back 0.6. */
function bookcase(j: Joiner, g: Greenery, books: Book[], w: number, seed: number) {
  const r = rng(seed);
  const H = 4.34;
  const D = 0.6;
  const base = 1.16;
  j.box("oak", w, H, 0.04, 0, H / 2, -D + 0.02, "#2c190b");
  j.box("oak", w, base - 0.06, D, 0, (base - 0.06) / 2, -D / 2 + 0.05, DARK).box("oak", w + 0.06, 0.07, D + 0.16, 0, base, -D / 2 + 0.07, OAK, 0.02).box("oak", w + 0.02, 0.14, 0.05, 0, 0.07, 0.07, OAK, 0.012);
  const bays = Math.max(1, Math.round(w / 1.25));
  const bay = w / bays;
  for (let i = 0; i <= bays; i++) {
    const x = Math.max(-w / 2 + 0.05, Math.min(w / 2 - 0.05, -w / 2 + i * bay));
    j.box("oak", 0.1, H - base, D, x, (H + base) / 2, -D / 2, OAK).box("oak", 0.12, H - base - 0.1, 0.03, x, (H + base) / 2, 0.012, OAK, 0.01);
    j.box("oak", 0.12, base - 0.18, 0.03, x, base / 2, 0.062, OAK, 0.01);
  }
  j.box("oak", w + 0.02, 0.24, D + 0.04, 0, H - 0.05, -D / 2 + 0.02, OAK).box("oak", w + 0.12, 0.09, D + 0.16, 0, H + 0.11, -D / 2 + 0.06, OAK, 0.03).box("oak", w + 0.06, 0.05, D + 0.1, 0, H + 0.04, -D / 2 + 0.04, DARK, 0.015);
  const shelves = [base + 0.035, 1.86, 2.52, 3.14, 3.74];
  for (const y of shelves.slice(1)) j.box("oak", w - 0.08, 0.05, D - 0.05, 0, y - 0.025, -D / 2, OAK, 0.012);
  for (let i = 0; i < bays; i++) {
    const x0 = -w / 2 + i * bay + 0.07;
    const x1 = x0 + bay - 0.14;
    const cx = (x0 + x1) / 2;
    // cupboard doors
    for (const s of [-1, 1]) {
      const dw = (x1 - x0) / 2 - 0.02;
      const x = cx + (s * (x1 - x0)) / 4;
      j.box("oak", dw, base - 0.28, 0.04, x, base / 2 + 0.03, 0.055, OAK, 0.01).box("oak", dw - 0.2, base - 0.5, 0.05, x, base / 2 + 0.03, 0.06, "#4d2c15", 0.02);
      j.ball("brass", 0.022, cx + s * 0.07, base / 2 + 0.1, 0.1, BRASS, [1, 1, 1], 9);
    }
    shelves.forEach((y, k) => {
      const room = (shelves[k + 1] ?? H - 0.17) - y - 0.05;
      // a place for something that isn't a book, on every other shelf
      const treat = (i + k) % 2 === 0 ? x0 + 0.2 + r() * (x1 - x0 - 0.42) : null;
      for (let x = x0 + 0.01; x < x1 - 0.05; ) {
        const [bw, bh, bd] = [0.045 + r() * 0.062, room * (0.66 + r() * 0.27), 0.26 + r() * 0.1];
        if (x + bw > x1) break;
        if (treat !== null && Math.abs(x + bw / 2 - treat) < 0.2 + bw / 2) {
          x += bw * 0.5;
          continue;
        }
        const lean = r() > 0.93 ? 0.14 : 0;
        const m = j.frame.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x + bw / 2 + lean * 0.12, y + bh / 2, -0.12 - bd / 2 - r() * 0.03), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -lean), new THREE.Vector3(bw - 0.003, bh, bd)));
        books.push({ m, c: CLOTH[Math.floor(r() * CLOTH.length)] });
        x += bw + lean * 0.4;
      }
      if (treat === null) return;
      const kind = (i * 3 + k + seed) % 4;
      const at = (p: V3) => new THREE.Vector3(...p).applyMatrix4(j.frame).toArray() as V3;
      if (kind === 0) lantern(j, g, treat, y, -0.24, Math.min(1, room / 0.52));
      else if (kind === 1) {
        // an armillary sphere
        const s = Math.min(1, room / 0.56);
        j.lathe("brass", [[0.09, 0], [0.09, 0.015], [0.02, 0.04], [0.014, 0.16], [0.02, 0.17], [0, 0.17]], treat, y, -0.24, BRASS);
        for (const t of [[0, 0, 0], [0, 1.2, 0], [1.5, 0.4, 0], [0.5, 0, 1.1]] as V3[]) j.add("brass", new THREE.TorusGeometry(0.135 * s, 0.007, 6, 30), BRASS, [treat, y + 0.3 * s, -0.24], t);
        j.ball("brass", 0.035, treat, y + 0.3 * s, -0.24, BRASS);
      } else if (kind === 2) {
        // three candles in glass, and their light
        for (const [dx, h] of [[-0.11, 0.1], [0.02, 0.16], [0.13, 0.08]]) {
          j.tube("wax", 0.036, 0.036, h, treat + dx, y + h / 2, -0.2 + dx * 0.3, "#f4e8cf", 12);
          g.flame(at([treat + dx, y + h + 0.005, -0.2 + dx * 0.3]), 0.75);
        }
      } else {
        // a stone jar with sprigs of holly
        j.lathe("paint", [[0.05, 0], [0.09, 0.05], [0.1, 0.12], [0.06, 0.2], [0.07, 0.23], [0.055, 0.23], [0, 0.2]], treat, y, -0.24, "#cdb78e");
        g.fir([at([treat, y + 0.2, -0.24]), at([treat + 0.03, y + 0.36, -0.22])], 0.12, { lights: 9 });
      }
    });
  }
}
/** An iron lantern with a candle in it; `y` is where it stands. */
export function lantern(j: Joiner, g: Greenery, x: number, y: number, z: number, s = 1) {
  const c = "#2a221c";
  j.box("iron", 0.2 * s, 0.03 * s, 0.2 * s, x, y + 0.015 * s, z, c).box("iron", 0.2 * s, 0.02 * s, 0.2 * s, x, y + 0.32 * s, z, c);
  for (const a of [-1, 1]) for (const b of [-1, 1]) j.box("iron", 0.016 * s, 0.3 * s, 0.016 * s, x + a * 0.088 * s, y + 0.17 * s, z + b * 0.088 * s, c);
  j.add("iron", new THREE.ConeGeometry(0.15 * s, 0.1 * s, 4).rotateY(Math.PI / 4), c, [x, y + 0.38 * s, z]).add("iron", new THREE.TorusGeometry(0.036 * s, 0.006 * s, 6, 14), c, [x, y + 0.46 * s, z]);
  j.tube("wax", 0.042 * s, 0.042 * s, 0.12 * s, x, y + 0.09 * s, z, "#f4e8cf", 12);
  g.flame(new THREE.Vector3(x, y + 0.155 * s, z).applyMatrix4(j.frame).toArray() as V3, s);
}

/** The fireplace, in its own space: it opens along +z, and the chimney breast behind it is at z = -0.28. */
function hearth(j: Joiner, g: Greenery) {
  // surround: two piers with a plinth and a sunk panel, a frieze, and scrolled corbels under a thick shelf
  for (const s of [-1, 1]) {
    j.box("stone", 0.62, 1.92, 0.72, s * 1.37, 0.96, 0.08, STONE, 0.02).box("stone", 0.74, 0.26, 0.84, s * 1.37, 0.23, 0.1, STONE, 0.03);
    j.box("stone", 0.36, 1.2, 0.05, s * 1.37, 1.08, 0.45, "#f4e8d0", 0.02);
    j.box("stone", 0.72, 0.1, 0.82, s * 1.37, 1.9, 0.1, STONE, 0.03);
    const scroll: [number, number][] = [[0, 0], [0.12, 0.02], [0.2, 0.1], [0.17, 0.2], [0.2, 0.28], [0.32, 0.36], [0.4, 0.46], [0.4, 0.54], [0, 0.54]];
    j.add("stone", cut(scroll, 0.36, [], 0.02).rotateY(-Math.PI / 2), "#f1e4ca", [s * 1.37, 1.93, 0.3]);
    for (const dx of [-0.1, 0, 0.1]) j.add("stone", cut([[0, 0.06], [0.215, 0.12], [0.19, 0.2], [0.22, 0.27], [0.34, 0.35], [0.42, 0.46], [0, 0.46]], 0.035).rotateY(-Math.PI / 2), "#fbf0d8", [s * 1.37 + dx, 1.93, 0.31]);
  }
  j.box("stone", 2.2, 0.56, 0.62, 0, 2.2, 0.03, STONE, 0.02).box("stone", 1.5, 0.28, 0.05, 0, 2.2, 0.345, "#f4e8d0", 0.02);
  j.box("stone", 3.74, 0.08, 0.98, 0, 2.43, 0.2, STONE, 0.03).box("stone", 3.96, 0.13, 1.1, 0, 2.52, 0.2, "#efe1c6", 0.035);
  // hearthstone, three slabs of it
  for (const [x, w] of [[-1.5, 1.5], [0, 1.48], [1.5, 1.5]]) j.box("stone", w, 0.1, 1.5, x, 0.05, 0.66, "#e3d3b6", 0.02);
  // firebox: brick, narrowing to the back
  const back = -0.74;
  j.box("brick", 1.7, 2, 0.06, 0, 1, back, "#c9a080").box("brick", 2.3, 0.06, 1.2, 0, 0.1, -0.2, "#8a6a55").box("brick", 2.2, 0.06, 1.1, 0, 1.96, -0.2, "#3b2a20");
  for (const s of [-1, 1]) j.box("brick", 0.06, 2, 1.12, s * 0.94, 1, -0.22, "#b98f70", 0, [0, s * 0.16, 0]);
  // cast-iron front with an arched mouth
  const mouth = [...arch(1.62, 1.34, 0.36, 20), [0.81, 0.1], [-0.81, 0.1]] as [number, number][];
  j.add("iron", cut([[-1.07, 0.1], [1.07, 0.1], [1.07, 1.93], [-1.07, 1.93]], 0.06, [mouth], 0), "#2b2624", [0, 0, 0.3]);
  j.add("iron", cut([...arch(1.82, 1.36, 0.44, 20), [0.91, 0.1], [-0.91, 0.1]], 0.05, [mouth], 0.01), "#3d3632", [0, 0, 0.345]);
  for (let i = 1; i < 14; i++) {
    const a = (i / 14) * Math.PI;
    j.box("iron", 0.03, 0.11, 0.04, -Math.cos(a) * 0.86, 1.35 + Math.sin(a) * 0.4, 0.37, "#4b423c", 0, [0, 0, Math.PI / 2 - a]);
  }
  // the grate
  const iron = "#1f1a18";
  for (const y of [0.3, 0.42]) j.tube("iron", 0.014, 0.014, 1.26, 0, y, 0.24, iron, 8, [0, 0, Math.PI / 2]);
  for (let i = 0; i < 9; i++) j.tube("iron", 0.012, 0.012, 0.26, -0.56 + i * 0.14, 0.32, 0.24, iron, 6);
  for (const s of [-1, 1]) j.lathe("iron", [[0.045, 0], [0.03, 0.04], [0.02, 0.3], [0.04, 0.34], [0.018, 0.38], [0.04, 0.43], [0, 0.48]], s * 0.66, 0.12, 0.26, iron, 12).tube("iron", 0.014, 0.014, 0.7, s * 0.6, 0.26, -0.1, iron, 6, [Math.PI / 2, 0, 0]);
  // fire irons on their stand
  const [tx, tz] = [-1.98, 0.92];
  j.lathe("iron", [[0.17, 0], [0.17, 0.03], [0.04, 0.06], [0.018, 0.1], [0.018, 1.2], [0.05, 1.24], [0.018, 1.29], [0.035, 1.34], [0, 1.4]], tx, 0.1, tz, "#2b2420", 14);
  j.tube("iron", 0.012, 0.012, 0.4, tx, 1.16, tz, iron, 6, [0, 0, Math.PI / 2]).tube("iron", 0.012, 0.012, 0.4, tx, 1.16, tz, iron, 6, [Math.PI / 2, 0, 0]);
  for (const [dx, dz, k] of [[-0.18, 0, 0], [0.18, 0, 1], [0, 0.18, 2]]) {
    j.tube("iron", 0.011, 0.011, 0.86, tx + dx, 0.72, tz + dz, iron, 6).ball("brass", 0.03, tx + dx, 1.18, tz + dz, BRASS, [1, 1.3, 1], 9);
    if (k === 0) j.box("iron", 0.14, 0.2, 0.02, tx + dx, 0.24, tz + dz, iron, 0.008);
    if (k === 1) j.tube("matt", 0.05, 0.075, 0.2, tx + dx, 0.25, tz + dz, "#5a4124", 10);
    if (k === 2) j.box("iron", 0.09, 0.015, 0.02, tx + dx + 0.03, 0.29, tz + dz, iron);
  }
  // gilt frame of the looking-glass over the shelf (the glass itself is in Fireplace.tsx)
  const [mw, mh, my] = [2.5, 1.86, 3.86];
  j.add("oak", cut([[-mw / 2, -mh / 2], [mw / 2, -mh / 2], [mw / 2, mh / 2], [-mw / 2, mh / 2]], 0.09, [[[-mw / 2 + 0.19, -mh / 2 + 0.19], [mw / 2 - 0.19, -mh / 2 + 0.19], [mw / 2 - 0.19, mh / 2 - 0.19], [-mw / 2 + 0.19, mh / 2 - 0.19]]], 0.03), "#5e3414", [0, my, -0.2]);
  for (const [inset, t] of [[0.045, 0.02], [0.17, 0.016]]) {
    for (const s of [-1, 1]) j.box("brass", mw - inset * 2, t * 2, 0.05, 0, my + s * (mh / 2 - inset), -0.15, "#c58f3d", 0.01).box("brass", t * 2, mh - inset * 2, 0.05, s * (mw / 2 - inset), my, -0.15, "#c58f3d", 0.01);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) j.ball("brass", 0.075, sx * (mw / 2 - 0.1), my + sy * (mh / 2 - 0.1), -0.15, "#c58f3d", [1, 1, 0.45], 12);
  // on the shelf: turned candlesticks for the candles at the ends, and a lantern
  for (const [x, z, h] of [[-1.62, 0.22, 0.3], [-1.2, 0.22, 0.16], [1.36, 0.34, 0.34], [1.6, 0.22, 0.2]]) j.lathe("oak", [[0.075, 0], [0.08, 0.02], [0.03, 0.05], [0.022, h * 0.4], [0.045, h * 0.5], [0.02, h * 0.62], [0.03, h * 0.9], [0.06, h - 0.01], [0.06, h], [0, h]], x, 2.585, z, "#3a1f10", 16);
  lantern(j, g, -0.72, 2.585, 0.12, 1.05);
  lantern(j, g, 1.0, 2.585, 0.04, 0.8);
  // evergreen along the shelf and down both ends
  const at = (p: V3) => new THREE.Vector3(...p).applyMatrix4(j.frame).toArray() as V3;
  const swag: V3[] = [];
  for (let i = 0; i <= 32; i++) swag.push(at([(i / 32 - 0.5) * 3.8, 2.63 - Math.sin((i / 32) * Math.PI * 4) ** 2 * 0.12, 0.66 + Math.sin(i * 1.7) * 0.03]));
  g.fir(swag, 0.17, { lights: 0.085, fruit: 1.7 });
  for (const s of [-1, 1]) g.fir([at([s * 1.92, 2.62, 0.62]), at([s * 2.03, 2.3, 0.56]), at([s * 2.0, 1.95, 0.52]), at([s * 2.05, 1.62, 0.5])], 0.13, { lights: 0.1, fruit: 1.4 });
}

/** Everything that never moves and carries the room. */
export function building(j: Joiner, g: Greenery, books: Book[]) {
  const { x0, x1, z0, z1, h } = ROOM;
  const [w, d] = [x1 - x0, z1 - z0];
  const cz = (z0 + z1) / 2;
  j.box("boards", w, 0.1, d, 0, -0.05, cz, "#b87544");
  j.box("plaster", w, 0.1, d, 0, h + 0.05, cz, "#eccb98");

  /* the wall to the street, with a round-headed doorway and a wide window in it */
  const [dl, dr] = [DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2];
  const doorway: [number, number][] = [[dl, -0.01], ...arch(DOOR.w, DOOR.h, DOOR.fan).map(([x, y]): [number, number] => [x + DOOR.x, y]), [dr, -0.01]];
  const { x0: wl, x1: wr, y0: wb, y1: wt } = WINDOW;
  j.add("plaster", cut([[x0, -0.02], [x1, -0.02], [x1, h], [x0, h]], 0.34, [doorway.map(([x, y]) => [x, Math.max(y, -0.01)]), [[wl, wb], [wr, wb], [wr, wt], [wl, wt]]]), PLASTER, [0, 0, z0 - 0.17]);
  for (const s of [-1, 1]) j.box("plaster", 0.3, h, d + 0.6, s * (x1 + 0.15), h / 2, cz, PLASTER);
  j.box("plaster", w, h, 0.3, 0, h / 2, z1 + 0.15, PLASTER);

  /* oak overhead: beams from the window towards you, resting on a plate round the walls */
  for (const x of [-4.9, -2.75, -0.6, 1.55, 3.7, 5.85]) j.box("oak", 0.34, 0.4, d, x, h - 0.2, cz, DARK, 0.05).box("oak", 0.26, 0.05, d, x, h - 0.41, cz, DARK, 0.02);
  for (const z of [z0 + 0.13, z1 - 0.13]) j.box("oak", w, 0.44, 0.26, 0, h - 0.24, z, DARK, 0.04);
  for (const s of [-1, 1]) j.box("oak", 0.24, 0.44, d, s * (x1 - 0.12), h - 0.24, cz, DARK, 0.04);

  /* panelling */
  const wall = (m: THREE.Matrix4, a: number, b: number) => ((j.frame = m), panelling(j, a, b), (j.frame = new THREE.Matrix4()));
  wall(place(0, 0, z0), x0 + 0.6, dl - 0.2);
  wall(place(0, 0, z0), dr + 0.2, wl - 0.3);
  wall(place(0, 0, z0), wr + 0.3, x1);
  wall(place(x1, 0, 0, -Math.PI / 2), z0, BOOKCASES[2].z - BOOKCASES[2].w / 2);
  wall(place(x1, 0, 0, -Math.PI / 2), BOOKCASES[2].z + BOOKCASES[2].w / 2, z1);
  wall(place(x0, 0, 0, Math.PI / 2), -z1, -(BOOKCASES[1].z + BOOKCASES[1].w / 2));
  wall(place(0, 0, z1, Math.PI), x0, x1);

  /* the window: a pair of sashes in a deep case, a panelled seat below */
  const [cx, ww, wh] = [(wl + wr) / 2, wr - wl, wt - wb];
  const zw = z0 - 0.16;
  for (const s of [-1, 1]) j.box("paint", 0.2, wh + 0.3, 0.07, cx + s * (ww / 2 + 0.08), wb + wh / 2 + 0.05, z0 + 0.03, CREAM, 0.02).box("paint", 0.05, wh, 0.3, cx + s * (ww / 2 - 0.02), wb + wh / 2, z0 - 0.15, CREAM);
  j.box("paint", ww + 0.5, 0.24, 0.09, cx, wt + 0.12, z0 + 0.04, CREAM, 0.02).box("paint", ww + 0.6, 0.06, 0.16, cx, wt + 0.26, z0 + 0.07, CREAM, 0.02).box("paint", ww, 0.05, 0.3, cx, wt - 0.02, z0 - 0.15, CREAM);
  j.box("paint", 0.2, wh, 0.2, cx, wb + wh / 2, zw + 0.02, CREAM, 0.015);
  for (const s of [-1, 1]) {
    const [ux, uw] = [cx + s * (ww / 4 + 0.03), ww / 2 - 0.17];
    for (const [half, z] of [[0, zw + 0.03], [1, zw - 0.04]]) {
      // the lower sash runs in front of the upper one
      const [y0, sh] = [wb + 0.02 + (half * wh) / 2 - half * 0.03, wh / 2];
      for (const e of [-1, 1]) j.box("paint", 0.075, sh, 0.06, ux + e * (uw / 2 - 0.0375), y0 + sh / 2, z, CREAM, 0.01).box("paint", uw, 0.075, 0.062, ux, y0 + sh / 2 + e * (sh / 2 - 0.0375), z, CREAM, 0.01);
      j.box("paint", 0.03, sh, 0.04, ux, y0 + sh / 2, z, CREAM).box("paint", uw, 0.03, 0.04, ux, y0 + sh / 2, z, CREAM);
      // snow that has settled on the bars outside
      for (const [y, t] of [[y0 + 0.078, 0.075], [y0 + sh / 2 + 0.018, 0.03]]) for (const e of [-1, 1]) j.add("matt", cut([[-uw / 4 + 0.03, 0], [uw / 4 - 0.03, 0], [uw / 4 - 0.03, t * (e > 0 ? 1.5 : 0.7)], [0, t * 0.7], [-uw / 4 + 0.03, t * (e > 0 ? 0.6 : 1.4)]], 0.05), "#dfe9fb", [ux + (e * uw) / 4, y, z - 0.055]);
    }
  }
  j.box("matt", ww, 0.13, 0.26, cx, wb + 0.03, z0 - 0.42, "#e6eefc", 0.05).box("stone", ww + 0.4, 0.12, 0.34, cx, wb - 0.08, z0 - 0.42, "#bcae98");
  const sx0 = wl - 0.3;
  const sx1 = wr + 0.3;
  j.frame = place(0, 0, z0 + 0.42);
  panelling(j, sx0, sx1, wb - 0.05);
  j.frame = new THREE.Matrix4();
  j.box("oak", sx1 - sx0, 0.07, 0.62, cx, wb - 0.035, z0 + 0.22, OAK, 0.02);
  for (const s of [-1, 1]) j.box("oak", 0.05, wb - 0.08, 0.42, cx + (s * (sx1 - sx0 - 0.05)) / 2, (wb - 0.08) / 2, z0 + 0.21, OAK);
  // evergreen on the seat, lights round the glass
  g.fir([[sx0 + 0.45, wb + 0.06, z0 + 0.2], [cx - 0.6, wb + 0.04, z0 + 0.14], [cx + 0.6, wb + 0.05, z0 + 0.18], [sx1 - 0.35, wb + 0.06, z0 + 0.2]], 0.12, { lights: 0.13, fruit: 1.4 });

  /* the doorway: white posts, a fan of glass over the door (the door itself opens, so it is in door.ts) */
  for (const s of [-1, 1]) {
    j.box("paint", 0.22, DOOR.h, 0.1, DOOR.x + s * (DOOR.w / 2 + 0.09), DOOR.h / 2, z0 + 0.05, CREAM, 0.02).box("paint", 0.28, 0.34, 0.14, DOOR.x + s * (DOOR.w / 2 + 0.09), 0.17, z0 + 0.07, CREAM, 0.02).box("paint", 0.28, 0.12, 0.15, DOOR.x + s * (DOOR.w / 2 + 0.09), DOOR.h - 0.02, z0 + 0.07, CREAM, 0.02);
    j.box("paint", 0.07, DOOR.h, 0.3, DOOR.x + s * (DOOR.w / 2 - 0.03), DOOR.h / 2, z0 - 0.17, CREAM);
  }
  j.box("paint", DOOR.w, 0.1, 0.32, DOOR.x, DOOR.h - 0.03, z0 - 0.16, CREAM, 0.015);
  const ring = (a: number, b: number) => [...arch(DOOR.w + a, DOOR.h, DOOR.fan + a / 2), ...arch(DOOR.w + b, DOOR.h, DOOR.fan + b / 2).reverse()] as [number, number][];
  j.add("paint", cut(ring(0.4, 0), 0.1, [], 0.015), CREAM, [DOOR.x, 0, z0 + 0.05]).add("paint", cut(ring(0, -0.14), 0.12), CREAM, [DOOR.x, 0, z0 - 0.2]);
  j.box("paint", 0.2, 0.3, 0.16, DOOR.x, DOOR.h + DOOR.fan + 0.1, z0 + 0.08, CREAM, 0.03);
  for (let i = 1; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    const [ex, ey] = [Math.cos(a) * (DOOR.w / 2 - 0.05), Math.sin(a) * (DOOR.fan - 0.04)];
    j.box("paint", Math.hypot(ex, ey), 0.03, 0.04, DOOR.x + ex / 2, DOOR.h + 0.03 + ey / 2, z0 - 0.2, CREAM, 0, [0, 0, Math.atan2(ey, ex)]);
  }
  j.add("paint", cut(arch(0.36, 0, 0.13, 12), 0.05), CREAM, [DOOR.x, DOOR.h + 0.02, z0 - 0.2]);
  g.fir(Array.from({ length: 13 }, (_, i): V3 => {
    const a = (i / 12) * Math.PI;
    return [DOOR.x - Math.cos(a) * (DOOR.w / 2 + 0.24), DOOR.h + 0.04 + Math.sin(a) * (DOOR.fan + 0.24), z0 + 0.16];
  }), 0.12, { lights: 0.12, fruit: 1.3 });
  // a mat, and coats on pegs beside it
  j.box("wool", 1.5, 0.03, 0.8, DOOR.x, 0.015, z0 + 0.65, "#6b4a2a", 0.01);

  /* chimney breast of rough stone, with the hollow of the fire in it */
  const [bw, bd] = [BREAST.z1 - BREAST.z0, BREAST.x - x0];
  j.frame = place(BREAST.x, 0, (BREAST.z0 + BREAST.z1) / 2, Math.PI / 2);
  const off = (BREAST.z0 + BREAST.z1) / 2 - FIRE.z; // the fire is not quite in its middle
  j.add("stone", cut([[-bw / 2, 0], [bw / 2, 0], [bw / 2, h], [-bw / 2, h]], bd, [[[-1.03 + off, -0.001 + 0.12], [1.03 + off, 0.12], [1.03 + off, 1.96], [-1.03 + off, 1.96]]]), "#cdb18a", [0, 0, -bd / 2]);
  j.frame = place(FIRE.x, 0, FIRE.z, FIRE.turn);
  hearth(j, g);

  /* books in the walls, with ivy and lights over them */
  BOOKCASES.forEach((b, i) => {
    j.frame = place(b.x, 0, b.z, b.turn);
    bookcase(j, g, books, b.w, 31 + i * 7);
    const at = (p: V3) => new THREE.Vector3(...p).applyMatrix4(j.frame).toArray() as V3;
    const half = b.w / 2;
    const n = Math.max(2, Math.round(b.w / 1.25));
    const top = Array.from({ length: n * 4 + 1 }, (_, k): V3 => at([-half + 0.06 + (k / (n * 4)) * (b.w - 0.12), 4.28 - Math.abs(Math.sin((k / 4) * Math.PI)) * 0.3, 0.12]));
    g.ivy(top, 0.24, 1.15);
    for (const s of [-1, 1]) g.ivy([at([s * (half - 0.05), 4.25, 0.12]), at([s * (half - 0.12), 3.6, 0.15]), at([s * (half - 0.04), 2.9, 0.12]), at([s * (half - 0.14), 2.25 - i * 0.12, 0.12])], 0.22, 1.25);
  });
  j.frame = new THREE.Matrix4();
}
