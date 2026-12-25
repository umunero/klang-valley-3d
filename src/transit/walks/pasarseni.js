// Pasar Seni: the way on foot between the MRT below Jalan Sultan and the raised LRT station on Jalan Sultan Mohamed. All of it lies
// behind the gates: from the ticket hall of the MRT one long escalator leads up in the house of Entrance C, and from there a bridge
// crosses the street into the hall of the LRT. Where that is known from: docs/places/pasarseni.md and docs/handover/pasarseni.md.
// Simplified: the arm of the hall is shorter than the real one, because the map has the two stations closer to each other.

import { toWorld } from '../../../shared/station.js';
import { PLAN } from '../../stations/pasarseni/plan.js';
import { walk } from './plan.js';

export const PASAR_SENI = walk({
  codes: ['KG16', 'KJ14'],
  numbers: [[2, 1], [1, 2]],
  names: ['Kajang Line', 'Kelana Jaya Line'],
  lines: [[9], [5]],
  ends: [['Kwasa Damansara', 'Kajang'], ['Gombak', 'Putra Heights']],
  hall: PLAN,
  half: 2.4,
  way(line, { stations: [k, a], layouts: [, L], top }) {
    const [link] = PLAN.links;
    line.climb('up', toWorld(k, link.at[0] + 30, link.at[1]), top, { deep: true, top: 36.5, words: ['Go up the long escalator', 'Go down the long escalator'] });
    // Straight across the street, square to the wall of the hall.
    const [x, z] = line.at, u = (x - a.x) * a.tx + (z - a.z) * a.tz;
    line.walk('bridge', toWorld(a, u, L.v1), { half: 2.2, words: ['Go over the bridge to the LRT', 'Go over the bridge to the MRT'] });
  },
  signs: [
    ['hall', 8, 0, [1, 0], ['low'], ['high']],
    ['hall', -8, 0, [-1, 0], ['low'], ['high']],
    // Beside the openings: the escalators begin on their other side.
    ['hall', 9.8, 3.4, [-1, 0], ['low'], ['high']],
    ['hall', -9.8, 3.4, [1, 0], ['low'], ['o0']],
    ['hall', 19.5, 7.5, [1, 0], ['high'], ['low']],
    ['way to C', 48.6, 7.5, [1, 0], ['high'], ['low']],
    ['end of C', 51, 12.4, [0, 1], ['high'], ['low']],
    ['end of C', 55.4, 17.5, [1, 0], ['high'], ['low']],
    // Above, between the bridge and the stairs
    ['upper', 1.5, 0.3, [0, -1], ['high'], ['low']],
  ],
});
