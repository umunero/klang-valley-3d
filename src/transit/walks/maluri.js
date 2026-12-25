// Maluri: the way on foot between the MRT below Jalan Cheras and the raised LRT station, all of it behind the gates. From the ticket hall of the
// MRT an arm leads to Entrance C, where one long escalator rises in the house of Entrance C; from its top a covered bridge runs south-west beside
// Jalan Cheras, turns twice, and ends in the wall of the LRT hall. The bends and lengths are those of OpenStreetMap (25 December 2026); where that
// is known from, and what is simplified: docs/places/maluri.md and docs/handover/maluri.md.
// Simplified: the escalator is 29 m long (the game climbs 1.6 m for each metre up), the real one 47 m, so the arm of the hall is 20 m longer than the
// real one and the top of the escalator lies where the real one does.

import { toWorld } from '../../../shared/station.js';
import { PLAN } from '../../stations/maluri/plan.js';
import { walk } from './plan.js';

// The three bends of the covered way, and its end beside the LRT hall (OpenStreetMap, as world places).
const BEND_1 = [1764.5, 3778.7], BEND_2 = [1701.1, 3811.3], END = [1684.1, 3821.7];
const SQUARE = 88; // degrees: the first bend of the map is 93, but then from the last metres of the landing the bridge looks like a way back
const CUT = 2.4; // metres before and behind the second bend, where the way is cut across it: so nobody turns by 90 degrees at once
const DOOR = -17.4; // where the way meets the north wall of the LRT hall, along the hall (its end wall is at -21)
const along = ['Go along the covered way to the LRT', 'Go along the covered way to the MRT'];

const unit = ([x0, z0], [x1, z1]) => { const l = Math.hypot(x1 - x0, z1 - z0); return [(x1 - x0) / l, (z1 - z0) / l]; };
const by = ([x, z], [dx, dz], m) => [x + dx * m, z + dz * m];

// Where a straight way from `at` meets the line through `bend` along `d` when it turns SQUARE degrees to the right into it: how far from `bend`
// along `d` (negative: before it).
function along2(at, bend, d) {
  const a = (SQUARE * Math.PI) / 180, h = [d[0] * Math.cos(a) + d[1] * Math.sin(a), d[1] * Math.cos(a) - d[0] * Math.sin(a)]; // the heading before the bend
  const [bx, bz] = [bend[0] - at[0], bend[1] - at[1]], det = h[0] * -d[1] + d[0] * h[1];
  return (h[0] * bz - h[1] * bx) / det;
}

export const MALURI = walk({
  codes: ['KG22', 'AG13'],
  numbers: [[2, 1], [2, 1]],
  names: ['Kajang Line', 'Ampang Line'],
  lines: [[9], [3]],
  ends: [['Kwasa Damansara', 'Kajang'], ['Ampang', 'Sentul Timur']],
  hall: PLAN,
  half: 2.4,
  near: 2.7,
  by: 4,
  way(line, { stations: [k, a], layouts: [, L], top }) {
    const [link] = PLAN.links, walkTo = (id, to) => line.walk(id, to, { words: along });
    line.climb('up', toWorld(k, link.at[0] - 30, link.at[1]), top, { deep: true, top: 42.9, words: ['Go up the long escalator', 'Go down the long escalator'] });
    // Where the real way ends in the wall of the hall, a little further along the hall than the map has it, so the door lies inside the hall.
    const u = ([x, z]) => (x - a.x) * a.tx + (z - a.z) * a.tz, v = ([x, z]) => (z - a.z) * a.tx - (x - a.x) * a.tz;
    const k2 = (u(BEND_2) - DOOR) / (u(BEND_2) - u(END)), end = [BEND_2[0] + (END[0] - BEND_2[0]) * k2, BEND_2[1] + (END[1] - BEND_2[1]) * k2];
    // The first bend: the landing is turned a little, so that the bridge leaves it at SQUARE degrees. The bridge goes on along the line of the map.
    const d2 = unit(BEND_1, BEND_2), first = by(BEND_1, d2, along2(line.at, BEND_1, d2));
    // The turn of the map at BEND_2 is only a few degrees: the way goes straight on from one corner to the other.
    const last = by(end, unit(first, end), -CUT);
    walkTo('landing', first);
    walkTo('bridge', last);
    walkTo('turn', toWorld(a, DOOR, v(end) + CUT));
    walkTo('door', toWorld(a, DOOR, L.v0));
  },
  signs: [
    ['hall', 8, 0, [1, 0], ['low'], ['high']],
    ['hall', -8, 0, [-1, 0], ['low'], ['high']],
    // Beside the openings: the escalators begin on their other side.
    ['hall', 9.8, 3.4, [-1, 0], ['low'], ['high']],
    ['hall', -9.8, 3.4, [1, 0], ['low'], ['o2']],
    ['hall', 19.5, 4.5, [1, 0], ['high'], ['low']],
    ['hall', -21, -6.5, [0, -1], ['high'], ['low']],
    ['wing', -23, -19, [0, -1], ['high'], ['low']],
    ['way to C', -34, -27, [-1, 0], ['high'], ['low']],
    ['way to C', -58, -27, [-1, 0], ['high'], ['low']],
  ],
});
