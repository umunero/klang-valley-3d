// Hang Tuah, the monorail station MR4 with the covered link over the street and on to LaLaport, and LaLaport. See docs/places/hangtuah.md.
// The LRT station next to it (AG9, SP9) and the white building of the link are in hangtuahlrt.js: one station has one look, so each has a file.
// As at Bukit Bintang, every place has a file of its own in the folder hangtuah/, and this file puts them together.

import { BOARDS as AT_LALA, PICTURES as FRONTS_LALA, lalaport, lalaportNear } from './hangtuah/lalaport.js';
import { link } from './hangtuah/link.js';
import { BOARDS as AT_MONORAIL, shell } from './hangtuah/monorail.js';
import { PICTURES as FRONTS_STREET, coveredPath } from './hangtuah/street.js';

const boards = {
  ...AT_MONORAIL,
  toLala: { text: 'LaLaport', sub: 'Link bridge', back: '#1d4f91', w: 360, h: 88 },
  ...AT_LALA,
};
const FRONTS = { ...FRONTS_LALA, ...FRONTS_STREET };

// The door in the middle of the hall, on the south side, to the covered link: it leads over the street, along the roof of the round
// building beside the LRT station and on to LaLaport.
const doors = [{ u: 0, side: 1, board: 'toLala' }];

export default {
  id: 'hangtuah', x: -520, z: 1930, r: 260,
  boards,
  pictures: Object.keys(FRONTS).length ? FRONTS : undefined,
  doors,
  shell,
  *far(t) {
    yield* link(t);
    yield* lalaport(t);
  },
  *near(t) {
    yield* coveredPath(t);
    yield* lalaportNear(t);
  },
};
