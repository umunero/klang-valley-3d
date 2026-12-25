// Berjaya Times Square: the mall that exit E of Imbi leads into, with its two towers. See docs/places/imbi.md.
// PLACEHOLDER: a stack of boxes, so that the station file builds. The helper that builds the real one replaces this file.

import { KIND } from '../../world/build.js';

// The names on boards, and the pictures on fronts (a second sheet). Begin every name with `times`.
export const BOARDS = {};
export const PICTURES = {};

// Seen from far away: the podium and the towers. t is what a file gets, see src/stations/README.md.
export function* timesSquare(t) {
  const { b } = t;
  b.use(0x8a5a3a, KIND.concrete, { night: 0.3 });
  for (let i = 0; i < (t.plain ? 6 : 16); i++) {
    const y = t.ground(-215, 1740) + i * 3;
    b.box(-235, -195, y, y + 3, 1700, 1780, 'xXyYzZ');
    if (i % 4 === 3) yield;
  }
}

// Only close by: what stands on its pavement.
export function* timesSquareNear() {}
