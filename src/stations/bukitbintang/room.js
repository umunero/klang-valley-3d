// The rooms of the MRT station Bukit Bintang below the hall, for `room` in the file of the station, see ../README.md: both platforms with
// all that is in them, and what is special about their doors and displays. Nothing here needs three.js: mirror.js is loaded for strong
// devices only.

import { KIND } from '../../world/build.js';
import { CEILINGS, CLOSED, FLOORS, OPENINGS } from './plan.js';
import { leaf } from './doors.js';
import { platform } from './platforms.js';
import { display } from './signs.js';

export const room = {
  whole: true,
  high: CEILINGS.lower,
  openings: [[CLOSED], OPENINGS.upper], // on platform 2 also what lies behind the slanted wall
  behind: true, // the wall behind the platforms is in ends.js
  tunnel: 0.03, // the real tunnel is dark behind the glass
  build: (t, place) => platform({ ...t, b: t.own ?? t.b }, place), // t.own gets the surfaces for strong devices
  leaf,
  display,
  // The surfaces for strong devices, and which pictures they mirror: those over the doors. They are three: for the hall, for the platforms and for the
  // steel round the escalators. All in one program took twice as long to be made on Windows, and longer for every picture.
  surfaces: () => import('./mirror.js'),
  parts: { at: FLOORS.hall - 0.02, of: (kind, above) => (above ? 0 : kind === KIND.gold ? 2 : 1) },
  pictures: (part) => ({ over: ['door2', 'door1'].map(part) }),
};
