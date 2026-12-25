// The rooms of the MRT station Bukit Bintang below the hall, for `room` in the file of the station, see ../README.md: both platforms with
// all that is in them, and what is special about their doors and displays. Nothing here needs three.js: mirror.js is loaded for strong
// devices only.

import { CEILINGS, COLUMNS, OPENINGS, PLATFORM, SIDE_OPENING } from './plan.js';
import { leaf } from './doors.js';
import { POSTERS, platform, screenOn } from './platforms.js';
import { WIDE, display } from './signs.js';

export const room = {
  whole: true,
  high: CEILINGS.lower,
  openings: [[], OPENINGS.upper],
  ways: [[], [[PLATFORM.u0, SIDE_OPENING.ceiling[1][0]]]], // the stair to the gates, see sidestair.js
  tunnel: 0.03, // the real tunnel is dark behind the glass
  build: (t, place) => platform({ ...t, b: t.own ?? t.b }, place), // t.own gets the surfaces for strong devices
  leaf,
  display,
  // The surfaces for strong devices, and which pictures they mirror: over the doors, between them, and on the columns.
  surfaces: () => import('./mirror.js'),
  pictures: (part) => ({
    over: ['door2', 'door1'].map(part),
    wide: POSTERS.flat().map((i) => (i === null ? null : part(WIDE[i]))),
    tall: [0, 1].flatMap((level) => COLUMNS.platform.map((_, i) => screenOn(level, i))).map((name) => name && part(name)),
  }),
};
