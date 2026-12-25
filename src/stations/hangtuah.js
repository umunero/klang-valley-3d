// Hang Tuah (LRT AG9 and SP9, Monorail MR4), the link between them, and LaLaport. See docs/places/hangtuah.md.
// As at Bukit Bintang, every place has a file of its own in the folder hangtuah/, and this file puts them together.

import { BOARDS as AT_LALA, PICTURES as FRONTS_LALA, lalaport, lalaportNear } from './hangtuah/lalaport.js';
import { KIND } from '../world/build.js';
import { LAMP, busStop } from './parts.js';

const boards = {
  busHangTuah: { text: 'Hang Tuah', back: '#1d4f91', w: 508, h: 54 },
  bus: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  ...AT_LALA,
};
const FRONTS = { ...FRONTS_LALA };

// PLACEHOLDER street lamps along Jalan Hang Tuah, until the real street furniture is built.
function lamps(t, from, to, n) {
  const { b } = t;
  for (let i = 0; i < n; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / (n - 1), z = from[1] + ((to[1] - from[1]) * i) / (n - 1), y = t.ground(x, z);
    b.use(0x4b545c, KIND.steel, { night: 0.5 }).tube([x, y, z], [x, y + 7, z], 0.07, 0.05, t.plain ? 4 : 8);
    b.use(LAMP, 0, { glow: 0.9 }).box(x - 0.6, x + 0.6, y + 7, y + 7.12, z - 0.2, z + 0.2, 'xXyYzZ');
  }
}

export default {
  id: 'hangtuah', x: -520, z: 1930, r: 260,
  boards,
  pictures: Object.keys(FRONTS).length ? FRONTS : undefined,
  *far(t) {
    yield* lalaport(t);
  },
  *near(t) {
    busStop(t, -566, 1850, 2.4, 'busHangTuah', { buses: 'bus' });
    lamps(t, [-575, 1840], [-640, 1930], t.plain ? 4 : 10);
    yield* lalaportNear(t);
  },
};
