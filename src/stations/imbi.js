// Imbi (Monorail MR5) with the street in front, and Berjaya Times Square, which exit E leads into. See docs/places/imbi.md.
// As at Bukit Bintang, every place has a file of its own in the folder imbi/, and this file puts them together.

import { BOARDS as AT_TIMES, PICTURES as FRONTS_TIMES, timesSquare, timesSquareNear } from './imbi/timessquare.js';
import { BOARDS as AT_SHELL, shell } from './imbi/shell.js';
import { monorail } from './lines/monorail.js';
import { busStop } from './parts.js';

// The ticket hall, the platforms and the vault over them are those of the line, with beige tiles in the hall and amber squares between the black ones on the
// platforms (photos of 2021 and January 2026 on Wikimedia Commons, only looked at). The deck, the piers and the ways down are Imbi's own.
const LINE = monorail({ squares: 0xd9a24a, floor: 0xcfc6b2 });

const boards = {
  ...LINE.boards,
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
  signs: LINE.signs, escalator: LINE.escalator, seat: LINE.seat, inside: LINE.inside, platform: LINE.platform,
  shell: { roof: LINE.shell.roof, ...shell },
  *far(t) {
    yield* timesSquare(t);
  },
  *near(t) {
    busStop(t, -208, 1649, Math.PI / 2, 'busImbi', { shelter: !t.plain, buses: 'bus' });
    yield* timesSquareNear(t);
  },
};
