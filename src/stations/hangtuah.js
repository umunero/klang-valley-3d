// Hang Tuah, the monorail station MR4 with the covered link over the street and on to LaLaport, and LaLaport. See docs/places/hangtuah.md.
// The LRT station next to it (AG9, SP9) and the white building of the link are in hangtuahlrt.js: one station has one look, so each has a file.
// As at Bukit Bintang, every place has a file of its own in the folder hangtuah/, and this file puts them together.

import { BOARDS as AT_LALA, PICTURES as FRONTS_LALA, lalaport, lalaportNear } from './hangtuah/lalaport.js';
import { BOARDS as AT_FRONT, lalaFront } from './hangtuah/lalafront.js';
import { link } from './hangtuah/link.js';
import { BOARDS as AT_MONORAIL, shell } from './hangtuah/monorail.js';
import { PICTURES as FRONTS_STREET, coveredPath } from './hangtuah/street.js';
import { lamps } from './lines/parts.js';
import { monorail } from './lines/monorail.js';

// The ticket hall, the platforms and the vault over them are those of the line, in the colours of the photos of October 2021 (Wikimedia Commons, only
// looked at): grey steel, slanted posts that are green below, brown squares between the black tiles, dark signs with white words, and in the hall a
// grey ceiling with round lamps.
const LINE = monorail({ roof: 0x8f979b, vault: 0xb9bec1, bow: 0xaab1b5, post: 0x1f9a58, head: 0x9ca4a9, squares: 0xb96a40, stairs: 0xd3d4d1 }), SLATE = '#3d3f46';

const boards = {
  ...LINE.boards,
  office: { ...LINE.boards.office, back: SLATE },
  ...AT_MONORAIL,
  toLala: { text: 'LaLaport', sub: 'Link bridge', back: '#1d4f91', w: 360, h: 88 },
  ...AT_LALA,
  ...AT_FRONT,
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
  signs: { back: SLATE, ink: '#ffffff', soft: '#cfd2d8' }, escalator: LINE.escalator, seat: LINE.seat, platform: LINE.platform,
  inside: { ...LINE.inside, ceiling: lamps({ color: 0x9a9da0, r: 0.16, every: [3.4, 3.2] }) },
  shell: { roof: LINE.shell.roof, ...shell },
  *far(t) {
    yield* link(t);
    yield* lalaport(t);
    yield* lalaFront(t);
  },
  *near(t) {
    yield* coveredPath(t);
    yield* lalaportNear(t);
  },
};
