// Jalan Sultan across from Entrance A of the MRT station Pasar Seni, from Jalan Tun H.S. Lee to the gate of Petaling Street: the second street with real shapes, after
// panggong.js. It is no station: `codes` in shared/stations.js is empty. What was measured in photos stands in docs/places/jalansultan.md.

import { facing } from './kit/shapes.js';
import { FAN, LEAVES } from './kit/things.js';
import { FRONTS, rise } from './jalansultan/plan.js';
import * as corner from './jalansultan/corner.js';
import * as tower from './jalansultan/tower.js';
import * as pair from './jalansultan/pair.js';
import * as hotel from './jalansultan/hotel.js';
import * as gap from './jalansultan/gap.js';
import * as row from './jalansultan/row.js';
import * as yellow from './jalansultan/yellow.js';
import * as street from './jalansultan/street.js';

const HOUSES = { 1: corner, 2: tower, 3: pair, 5: gap, 6: hotel, 7: hotel, 8: row, 10: yellow, 11: hotel, 12: gap, 13: hotel };

// The front of a house as its frame.
const stand = (t, n, make) => facing(t, FRONTS[n], make, rise(n, t.ground));

export default {
  id: 'jalansultan',
  x: -1593, z: 1690, r: 84,
  // No trees of the city on the pavement before the houses and at the covered walkway. Its lamps are in SITES (`unlit`).
  bare: [[-1672, 1680, -1640, 1685, 8], [-1640, 1687, -1582, 1692, 10], [-1582, 1693, -1512, 1698, 8], [-1636, 1699, -1616, 1702, 9]],
  // Letters that are painted on a wall have a see-through ground (a colour with 33 at its end), and dots clearer than `cut` are left out.
  cut: 0.6,
  boards: { fan: FAN, ...LEAVES, ...corner.boards, ...tower.boards, ...pair.boards, ...hotel.boards, ...gap.boards, ...row.boards, ...yellow.boards, ...street.boards },
  *far(t) {
    for (const [n, house] of Object.entries(HOUSES)) {
      stand(t, +n, (o) => house.far(o, +n));
      yield;
    }
    yield* street.far(t);
  },
  *near(t) {
    for (const [n, house] of Object.entries(HOUSES)) {
      stand(t, +n, (o) => house.near(o, +n));
      yield;
    }
    yield* street.near(t);
  },
};
