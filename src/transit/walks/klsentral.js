// Muzium Negara and KL Sentral: the way on foot between the MRT station below Jalan Damansara and the raised LRT station. It is outside
// the gates of both. From the ticket hall a passage leads south under the towers, two flights of escalators go up out of the ground
// between them, and the walkway crosses the street and ends in the main hall of KL Sentral. From there stairs lead up to the LRT.
// Where that is known from: docs/places/klsentral.md. The walkway and its height are those of OpenStreetMap. Simplified: the real
// passage bends twice under the towers, and nobody has measured the main hall: here one crosses it once, from its east wall.

import { toWorld } from '../../../shared/station.js';
import { PLAN } from '../../stations/muziumnegara/plan.js';
import { walk } from './plan.js';

const GROUND = 36.5; // of the landing where the escalators come out of the ground: that is 36.2 m high there
const FLOOR = 44.2; // of the walkway and the main hall
const HALL = -52, ASIDE = 30, V = -1.4; // across the platforms of the LRT: the middle of the main hall; along them: the way to the LRT; and where that comes into its hall
const pair = (...words) => ({ words });

export const KL_SENTRAL = walk({
  codes: ['KG15', 'KJ15'],
  numbers: [[2, 1], [1, 2]],
  names: ['Kajang Line', 'Kelana Jaya Line'],
  lines: [[9], [5]],
  ends: [['Kwasa Damansara', 'Kajang'], ['Gombak', 'Putra Heights']],
  hall: PLAN,
  half: 3.5,
  others: { lines: [7, 8], title: 'KLIA Transit', text: 'KL Monorail' },
  paid: false,
  begins: 'main hall',
  way(line, { stations: [k, j], layouts: [, L], top }) {
    const [{ at: [u, v] }] = PLAN.links, south = (m) => toWorld(k, u, v - m), at = (a, c) => toWorld(j, a, c), deep = { deep: true };
    const along = pair('Go along the passage to KL Sentral', 'Go along the passage to the MRT'), up = pair('Go up the escalators', 'Go down the escalators');
    const over = pair('Go over the walkway to KL Sentral', 'Go over the walkway to Muzium Negara'), hall = pair('Go through the main hall to the LRT', 'Go through the main hall to the walkway', 'Go into the main hall');
    const trains = pair('Go to the trains of the LRT', 'Go out through the gates. Follow number 9');
    line.walk('corridor', south(40), { ...deep, ...along });
    line.walk('lobby', south(50), { ...deep, half: 5, ...along });
    line.climb('escalators', south(90), GROUND, { ...deep, top: 34.2, ...up });
    line.walk('landing', south(64.2), up);
    line.climb('escalators to the walkway', south(90), FLOOR, up);
    line.walk('walkway', at(100.5, HALL), over);
    line.walk('entrance', at(91, HALL), hall);
    // The real ways to KLIA Transit and to the monorail, through NU Sentral, begin in this hall, too. One changes to them before the counters.
    line.walk('main hall', at(46, HALL), { half: 7.5, high: 6.5, others: [18, 3], ...hall });
    line.walk('arcade', at(ASIDE, HALL), hall);
    line.walk('corner', at(ASIDE, HALL + 9), hall);
    line.climb('stairs to the LRT', at(ASIDE, 0), top, pair('Go up the stairs to the LRT', 'Go down the stairs to the main hall'));
    line.walk('gates', at(ASIDE, -16), { gates: 16, ...pair('Go through the gates to the LRT', 'Go on to the stairs down') });
    line.walk('way to the trains', at(ASIDE, V), trains);
    line.walk('end', at(L.hall.u, V), trains);
  },
  say: {
    hall: ['Go out through the gates. Follow number 5'],
    'way to KL Sentral': ['Follow number 5 to KL Sentral', 'Go through the gates to the MRT'],
    upper: [null, 'Go out through the gates. Follow number 9'],
  },
  near: 5,
  signs: [
    ['hall', 8, 0, [1, 0], ['low'], ['high'], [undefined, 'e1']],
    ['hall', -8, 0, [-1, 0], ['low'], ['high']],
    // Beside the openings: the escalators begin on their other side.
    ['hall', 9.8, -3.4, [-1, 0], ['low'], ['high']],
    ['hall', 9.8, 3.4, [-1, 0], ['low'], ['high']],
    ['hall', -9.8, 3.4, [1, 0], ['low'], ['out']],
    ['way to KL Sentral', 26, 0, [1, 0], ['high'], ['low']],
    // Where the passage begins, for people from both sides
    ['way to KL Sentral', 61, 0, [1, 0], ['high'], ['low']],
    ['way to KL Sentral', 62.6, -4, [0, 1], ['low'], ['high']],
    ['upper', 5, V, [-1, 0], ['high0', 'high1'], ['low']],
    // Over the place where one changes to the airport train or the monorail
    ['main hall', 18, 0, [1, 0], ['high'], ['low']],
  ],
});
