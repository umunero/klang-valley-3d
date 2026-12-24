// The street entrances of the MRT station Merdeka. Seen in photos on Wikimedia Commons, 25 December 2026:
// A, on the north side of Jalan Hang Jebat, stands under a low flat roof of steel on thin columns, beside a black building with
// a bed of plants, and a tall white post with the big letter; B, on the south side beside the glass tower, has a folded hood of
// grey metal with a lit edge and glass in it; D leads up inside 118 Mall.
// Simplified: A has no black building but a wall of dark glass behind the stairs; the hood of B is the glass box of the other
// stations, with a grey frame. Not known: the real sizes (taken from people in the photos) and how D looks inside the mall.
// x runs down the stairs, z to the right, y = 0 is the ground at the exit. The stairs lie between x = -3.3 and 3.8.

import { KIND } from '../../world/build.js';
import { LAMP, boardAcross, crystal } from '../parts.js';

const STEEL = 0x9aa1a6, DARK = 0x2b2e33, PLANT = 0x3f7a3a;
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

// The glass boxes of the other entrances, with the grey frame of the photos.
const glass = (slant) => (t) => crystal(t, { x0: -5.5, x1: 13, w: 2.2, h0: 4.6, h1: 3.6, slant, frame: 0x3b3f45, ...names, high: t.high });

export const entrances = {
  stone: 0x2d2e31,
  A: { w: 2.2, build: (t) => canopy(t) },
  B: { w: 2.2, build: glass(0) },
  D: { w: 2.2, build: glass(-0.3) },
};
