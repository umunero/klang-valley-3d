// Jalan Hang Lekir from Jalan Hang Kasturi to Jalan Tun H.S. Lee, the way from the LRT station Pasar Seni to Petaling Street: the third street with real shapes, after panggong.js and
// jalansultan.js. It is no station: `codes` in shared/stations.js is empty. What was measured in photos stands in docs/places/jalanhanglekir.md.

import { facing } from './kit/shapes.js';
import { FAN, LEAVES } from './kit/things.js';
import { FRONTS, rise } from './jalanhanglekir/plan.js';
import * as pair from './jalanhanglekir/pair.js';
import * as tall from './jalanhanglekir/tall.js';
import * as wisma from './jalanhanglekir/wisma.js';
import * as gable from './jalanhanglekir/gable.js';
import * as beyond from './jalanhanglekir/beyond.js';
import * as tower from './jalanhanglekir/tower.js';
import * as street from './jalanhanglekir/street.js';

const HOUSES = { 1: pair, 2: pair, 3: tall, 4: tall, 5: wisma, 6: gable, 7: gable };

// The front of a house as its frame.
const stand = (t, n, make) => facing(t, FRONTS[n], make, rise(FRONTS[n], t.ground));

export default {
  id: 'jalanhanglekir',
  x: -1712, z: 1494, r: 62,
  // No trees of the city on the pavements. Its lamps are in SITES (`unlit`).
  bare: [[-1758, 1489, -1666, 1490, 6], [-1757, 1500, -1720, 1500, 12], [-1756, 1500, -1756, 1521, 9]],
  // Letters that are painted on a wall have a see-through ground (a colour with 33 at its end), and dots clearer than `cut` are left out.
  cut: 0.6,
  boards: { fan: FAN, ...LEAVES, ...pair.boards, ...tall.boards, ...wisma.boards, ...gable.boards, ...tower.boards, ...street.boards },
  *far(t) {
    for (const [n, house] of Object.entries(HOUSES)) {
      stand(t, +n, (o) => house.far(o, +n));
      yield;
    }
    yield* tower.far(t);
    yield* beyond.far(t);
    yield* street.far(t);
  },
  *near(t) {
    for (const [n, house] of Object.entries(HOUSES)) {
      stand(t, +n, (o) => house.near(o, +n));
      yield;
    }
    yield* tower.near(t);
    yield* street.near(t);
  },
};
