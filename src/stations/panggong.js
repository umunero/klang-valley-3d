// Jalan Panggong, the street in front of Entrance A of the MRT station Pasar Seni: the first street with real shapes instead of the painted fronts of the city. It is no
// station: `codes` in shared/stations.js is empty. What was measured in photos stands in docs/places/jalanpanggong.md.

import { facing } from './kit/shapes.js';
import { FAN, LEAVES } from './kit/things.js';
import { FRONTS, level, rise } from './panggong/plan.js';
import * as corner from './panggong/corner.js';
import * as gable from './panggong/gable.js';
import * as low from './panggong/low.js';
import * as sisters from './panggong/sisters.js';
import * as street from './panggong/street.js';
import * as tall from './panggong/tall.js';

const HOUSES = { 1: corner, 2: tall, 3: low, 4: tall, 5: tall, 6: low, 7: sisters, 8: sisters, 9: sisters, 10: gable };

// The front of a house as its frame. above(m): how much higher the floor of house m lies.
const stand = (t, n, make) => facing(t, FRONTS[n], (o) => make({ ...o, above: (m) => level(m, t.ground) - level(n, t.ground) }), rise(n, t.ground));

export default {
  id: 'panggong',
  x: -1601, z: 1764, r: 72,
  // No trees of the city between the road and the houses, and none in the pavement on the other side.
  bare: [[-1604, 1700, -1604, 1742, 12], [-1605.5, 1744, -1608, 1828, 8], [-1618, 1704, -1620, 1828, 5]],
  // Letters that are painted on a wall have a see-through ground (a colour with 33 at its end), and dots clearer than `cut` are left out.
  cut: 0.6,
  boards: { fan: FAN, ...LEAVES, ...corner.boards, ...gable.boards, ...low.boards, ...sisters.boards, ...tall.boards },
  *far(t) {
    for (const [n, house] of Object.entries(HOUSES)) {
      stand(t, n, (o) => house.far(o, +n));
      yield;
    }
    yield* street.far(t);
  },
  *near(t) {
    for (const [n, house] of Object.entries(HOUSES)) {
      stand(t, n, (o) => house.near(o, +n));
      yield;
    }
    yield* street.near(t);
  },
};
