// The street entrances of the MRT station Merdeka. Seen in photos on Wikimedia Commons, 25 December 2026:
// A, on the north side of Jalan Hang Jebat, stands under a low flat roof of steel on thin columns, beside a black building with
// a bed of plants, and a tall white post with the big letter; B, on the south side beside the glass tower, has a folded hood of
// dark grey metal with a lit edge and glass in it; D leads up inside 118 Mall.
// Simplified: A has no black building but a wall of dark glass behind the stairs; the hood of B is the glass box of the other
// stations with a dark rim and a lit strip, not folded; the door of D is a pale portal in the front of the mall (the real D is
// inside the mall: how it looks there is not known). Not known: the real sizes (taken from people in the photos).
// x runs down the stairs, z to the right, y = 0 is the ground at the exit. The stairs lie between x = -3.3 and 3.8.

import { KIND } from '../../world/build.js';
import { LAMP, boardAcross, crystal } from '../parts.js';

const STEEL = 0x9aa1a6, DARK = 0x2b2e33, PLANT = 0x3f7a3a, PALE = 0xd9d6cf;
const names = { name: 'station', down: 'trains' };

// A flat roof of steel over the stairs and the way to them, on thin columns, with dark glass behind.
function canopy(t, { x0 = -6.5, x1 = 8.5, w = 3.6, y = 3.5 } = {}) {
  const { b, g, plain, high, wall } = t;
  // The slab: dark under it, light on top, an edge of steel around.
  b.use(0x3a3d41, KIND.panel, { night: 0.5, lit: 0.04 }).box(x0, x1, y, y + 0.06, -w, w, 'y');
  b.use(0xc4c8cb, KIND.panel, { night: 0.7, lit: 0.1 }).box(x0, x1, y + 0.3, y + 0.36, -w, w, 'Y');
  b.use(STEEL, KIND.steel, { night: 0.6 }).box(x0, x1, y + 0.06, y + 0.3, -w, w, 'xXzZ');
  // Columns on both sides, 4 m apart, and a fascia in front with the name.
  const xs = plain ? [x0 + 0.4, x1 - 0.4] : [x0 + 0.4, x0 + 4.4, x0 + 8.4, x1 - 0.4];
  for (const x of xs) {
    for (const k of [-1, 1]) {
      const z = k * (w - 0.3), low = high(x, z) - 0.2;
      b.use(STEEL, KIND.steel, { night: 0.6 }).box(x - 0.09, x + 0.09, low, y, z - 0.09, z + 0.09, 'xXzZ');
      wall(x - 0.09, z - 0.09, x + 0.09, z - 0.09, low, y);
      wall(x - 0.09, z + 0.09, x + 0.09, z + 0.09, low, y);
    }
  }
  b.use(DARK, KIND.paint, { night: 0.4, lit: 0.04 }).box(x0 - 0.02, x0 + 0.1, y - 0.5, y + 0.3, -w, w, 'xXyYzZ');
  boardAcross(t, names.name, x0 - 0.035, y - 0.42, 0, 3.4, 0.6, -1);
  // The back: a wall of dark glass behind a bed of plants.
  const low = high(x1, 0) - 0.4;
  g.use(0x15191d, KIND.glass, { glow: 0.02 }).face([[x1, 0.5, w], [x1, 0.5, -w], [x1, y, -w], [x1, y, w]]);
  b.use(DARK, KIND.paint, { night: 0.4, lit: 0.04 }).box(x1 - 0.1, x1 + 0.05, low, 0.5, -w, w, 'xXYzZ');
  b.use(PLANT, KIND.cloth, { night: 0.5 }).box(x1 - 1.0, x1 - 0.2, 0, 0.7, -w + 0.4, w - 0.4, 'xXYzZ');
  wall(x1 - 1.0, -w + 0.4, x1 - 1.0, w - 0.4, low, 1.2);
  wall(x1, -w, x1, w, low, y);
  // Light under the roof.
  if (!plain) {
    b.use(LAMP, 0, { glow: 0.9 });
    for (const x of [x0 + 2, x0 + 7.5, x1 - 1.5]) b.box(x - 0.6, x + 0.6, y - 0.03, y, -0.15, 0.15, 'y');
  }
  boardAcross(t, names.down, x1 - 0.04, 1.55, 0, 2.6, 0.72, -1);
}

// B: a glass hood on dark grey metal, with a pale strip of light along its edge, as in the photo.
const hood = (t) => crystal(t, { x0: -5.5, x1: 13, w: 2.2, h0: 4.6, h1: 3.6, slant: 0, frame: 0x3b3f45, rim: 0x42464b, edge: 0xfff0b8, ...names, high: t.high });

// D: the door of 118 Mall, a pale portal. It stands 0.9 m out of the front, the rest of it is inside the mall: the building is cut open for it, see
// `through` in shared/stations.js. The sides are pale walls, and the stairs go down between them.
function portal(t, { x0 = -6.2, x1 = 7, w = 2.2, y = 5.4 } = {}) {
  const { b, plain, high, wall } = t, side = w + 0.5, tail = 4.5;
  // The roof, with the name of the mall along its front edge, and the piers under it at the front.
  b.use(PALE, KIND.paint, { night: 0.5, lit: 0.04 }).box(x0, x1, y, y + 0.7, -side - 0.45, side + 0.45, 'xXyYzZ');
  for (const k of [-1, 1]) {
    const z = k * side, low = high(x0 + 0.5, z) - 0.4;
    b.use(PALE, KIND.paint, { night: 0.5, lit: 0.04 }).box(x0, x0 + 0.9, low, y, z - 0.45, z + 0.45, 'xXzZ');
    wall(x0, z - 0.45, x0 + 0.9, z - 0.45, low, y);
    wall(x0, z + 0.45, x0 + 0.9, z + 0.45, low, y);
    wall(x0, z - 0.45, x0, z + 0.45, low, y);
    // Pale walls from the piers to the back, on a base of dark stone.
    const zs = k * (side + 0.4), base = high(x0 + 4, zs) - 0.4;
    b.use(0x2d2e31, KIND.tile, { night: 0.35 }).box(x0 + 0.9, x1, base, 0.6, zs - 0.12, zs + 0.12, 'xXYzZ');
    b.use(PALE, KIND.panel, { night: 0.5, lit: 0.04 }).box(x0 + 0.9, x1, 0.6, y, zs - 0.06, zs + 0.06, 'zZ');
    wall(x0 + 0.9, zs, x1, zs, base, y);
  }
  boardAcross(t, 'door', x0 - 0.012, y + 0.07, 0, 3.7, 0.57, -1);
  // A dark band over the doorway with the name of the station, hung from the roof.
  b.use(DARK, KIND.paint, { night: 0.4, lit: 0.04 }).box(x0 + 1.0, x0 + 1.15, 3.4, 4.3, -side + 0.45, side - 0.45, 'xXyYzZ');
  boardAcross(t, names.name, x0 + 0.99, 3.45, 0, 3.4, 0.47, -1);
  // The back: a pale wall behind the stairs, with the way to the trains, and lamps under the roof.
  b.use(PALE, KIND.panel, { night: 0.5, lit: 0.04 }).box(tail, tail + 0.14, 0.4, y, -side, side, 'xXY');
  wall(tail, -side, tail, side, -1.2, y);
  b.use(0x3a3b3f, KIND.stone, { night: 0.5 }).face([[tail, 0.4, side], [x1, 0.4, side], [x1, 0.4, -side], [tail, 0.4, -side]]);
  wall(x1, -side, x1, side, -1.2, y);
  boardAcross(t, names.down, tail - 0.012, 2.4, 0, 2.6, 0.72, -1);
  if (!plain) {
    b.use(LAMP, 0, { glow: 0.9 });
    for (const x of [x0 + 2.2, x0 + 4.6, tail - 1.2]) b.box(x - 0.6, x + 0.6, y - 0.03, y, -0.15, 0.15, 'y').box(x - 0.15, x + 0.15, y - 0.03, y, -side + 0.9, side - 0.9, 'y');
  }
}

export const entrances = {
  stone: 0x2d2e31,
  A: { w: 2.2, build: (t) => canopy(t) },
  B: { w: 2.2, build: hood },
  D: { w: 2.2, build: (t) => portal(t) },
};
