// Imbi (Monorail MR5) with the street in front, and Berjaya Times Square, which exit E leads into. See docs/places/imbi.md.
// As at Bukit Bintang, every place has a file of its own in the folder imbi/, and this file puts them together.

import { BOARDS as AT_TIMES, PICTURES as FRONTS_TIMES, timesSquare, timesSquareNear } from './imbi/timessquare.js';
import { KIND } from '../world/build.js';
import { LAMP, busStop } from './parts.js';

const boards = {
  busImbi: { text: 'Monorel Imbi / Times Square', back: '#1d4f91', w: 508, h: 54 },
  bus: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  ...AT_TIMES,
};
const FRONTS = { ...FRONTS_TIMES };

// PLACEHOLDER street lamps along the north pavement of Jalan Imbi, until the real street furniture is built.
function lamps(t, from, to, n) {
  const { b } = t;
  for (let i = 0; i < n; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / (n - 1), z = from[1] + ((to[1] - from[1]) * i) / (n - 1), y = t.ground(x, z);
    b.use(0x4b545c, KIND.steel, { night: 0.5 }).tube([x, y, z], [x, y + 7, z], 0.07, 0.05, t.plain ? 4 : 8);
    b.use(LAMP, 0, { glow: 0.9 }).box(x - 0.6, x + 0.6, y + 7, y + 7.12, z - 0.2, z + 0.2, 'xXyYzZ');
  }
}

export default {
  id: 'imbi', x: -215, z: 1710, r: 150,
  boards,
  pictures: Object.keys(FRONTS).length ? FRONTS : undefined,
  *far(t) {
    yield* timesSquare(t);
  },
  *near(t) {
    busStop(t, -208, 1649, Math.PI / 2, 'busImbi', { buses: 'bus' });
    lamps(t, [-290, 1650], [-195, 1636], t.plain ? 4 : 10);
    yield* timesSquareNear(t);
  },
};
