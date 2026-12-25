// Imbi (Monorail MR5) with the street in front, and Berjaya Times Square, which exit E leads into. See docs/places/imbi.md.
// As at Bukit Bintang, every place has a file of its own in the folder imbi/, and this file puts them together.

import { BOARDS as AT_TIMES, PICTURES as FRONTS_TIMES, timesSquare, timesSquareNear } from './imbi/timessquare.js';
import { BOARDS as AT_SHELL, shell } from './imbi/shell.js';
import { busStop } from './parts.js';

const boards = {
  busImbi: { text: 'Monorel Imbi / Times Square', back: '#1d4f91', w: 508, h: 54 },
  bus: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  ...AT_SHELL,
  ...AT_TIMES,
};
const FRONTS = { ...FRONTS_TIMES };

export default {
  // The circle holds the station and all of Berjaya Times Square: the East Wing stands 160 m from the old middle, the south-east corner 180 m.
  id: 'imbi', x: -120, z: 1725, r: 190,
  boards,
  pictures: Object.keys(FRONTS).length ? FRONTS : undefined,
  shell,
  *far(t) {
    yield* timesSquare(t);
  },
  *near(t) {
    busStop(t, -208, 1649, Math.PI / 2, 'busImbi', { shelter: !t.plain, buses: 'bus' });
    yield* timesSquareNear(t);
  },
};
