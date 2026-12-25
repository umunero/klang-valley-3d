// Dang Wangi and Bukit Nanas: the way on foot between the LRT station below Jalan Ampang and the raised monorail station. It is outside
// the gates of both: one goes out through those of the LRT, up the long escalators to the forecourt on Jalan Ampang, over the
// footbridge to the south side of the road, along the covered walkway, and up the long stair into Bukit Nanas.
// Where that is known from: docs/places/dangwangi.md (OpenStreetMap for every place, Street View and three video walks for the look).
// Simplified: the real walkway rises and falls with the ground, here it has two levels with a short flight of steps between them; the
// real bridge has open sides, here it is a glazed tube like the other ways; the real stair of Bukit Nanas is longer and flatter than
// one can build here; one walks from the forecourt to the bridge through a glazed hall, not across the open forecourt; and the hall of
// the LRT is not measured. The way is longer than the 337 m between the two stations, because it follows the bridge and the stairs.

import { toWorld } from '../../../shared/station.js';
import { PLAN } from '../../stations/dangwangi/plan.js';
import { walk } from './plan.js';

// The heights of the way, in metres above the sea. The ground is that of the game, which is only about as good as three metres.
const FORECOURT = 41.2; // where the escalators come out on Jalan Ampang: the ground is 39 to 41 m there
const DECK = 51.6; // the footbridge, 7 m over the road (44.4 m) and as high as the ground at its south end (51.3 m)
const LOW = 49.3; // the walkway after its steps down: the ground falls from 49 m to 46.5 m by the stair
const STREET = 33; // from this height on the escalators come up out of the ground: they are 3 m high and the ground is 36 m there
const ESCALATORS = (48.8 * Math.PI) / 180; // the way they point to, from the map: south-east, as the real ones
const STAIRS = (-41.6 * Math.PI) / 180; // and the way the stairs of the bridge point to: north-east
const A_FOOT = [-1028.3, 192.6]; // the foot of the stairs of the bridge, from the map
const BEND = [37, -2, -30].map((d) => (d * Math.PI) / 180); // the headings of the three pieces between the escalators and the stairs
const V = -18.4; // across the raised hall: where the stair of Bukit Nanas climbs, beside the stair of its exit A
const pair = (...words) => ({ words });
const along = ([x, z], turn, metres) => [x + Math.cos(turn) * metres, z + Math.sin(turn) * metres];

export const DANG_WANGI = walk({
  codes: ['KJ12', 'MR8'],
  numbers: [[1, 2], [1, 2]],
  names: ['Kelana Jaya Line', 'KL Monorail'],
  lines: [[5], [8]],
  ends: [['Gombak', 'Putra Heights'], ['Titiwangsa', 'KL Sentral']],
  hall: PLAN,
  half: 2.4,
  paid: false,
  begins: 'stairs to the monorail',
  way(line, { stations: [k, m], layouts: [, L], top }) {
    const [{ at: [u, v] }] = PLAN.links, deep = { deep: true }, there = (a, c) => toWorld(m, a, c);
    const to = pair('Go along the passage to Jalan Ampang', 'Go along the passage to the LRT'), up = pair('Go up the long escalators', 'Go down the long escalators');
    const bridge = pair('Go over the footbridge', 'Go over the footbridge'), walkway = pair('Go along the covered walkway to Bukit Nanas', 'Go along the covered walkway to Jalan Ampang');
    const further = pair('Go on along the covered walkway', 'Go on along the covered walkway');
    const forecourt = pair('Go to the stairs of the footbridge', 'Go to the long escalators');
    // The stairs of the bridge, and back from there to where the escalators come out. The way from the escalators to the stairs bends by
    // 90 degrees: in three pieces, each turning by less than 40, because the walls of a piece that begins in a sharp bend cut across the one before.
    const top0 = along(A_FOOT, STAIRS, (DECK - FORECOURT) * 1.6), landing = along(top0, STAIRS, 3);
    const stub = along(A_FOOT, BEND[2] + Math.PI, 3.5), bay = along(stub, BEND[1] + Math.PI, 4.2), head = along(bay, BEND[0] + Math.PI, 6.5);
    const foot = along(head, ESCALATORS + Math.PI, (FORECOURT - line.y) * 1.6), bend = along(foot, ESCALATORS + Math.PI, 5);
    line.walk('passage', toWorld(k, u, v + 6), { ...deep, ...to });
    line.walk('long passage', bend, { ...deep, ...to });
    line.walk('foot of the escalators', foot, { ...deep, ...to });
    line.climb('long escalators', head, FORECOURT, { ...deep, top: STREET, ...up });
    line.walk('forecourt', bay, forecourt);
    line.walk('forecourt 2', stub, forecourt);
    line.walk('foot of the stairs', A_FOOT, forecourt);
    line.climb('stairs to the footbridge', top0, DECK, pair('Go up the stairs to the footbridge', 'Go down the stairs to the forecourt'));
    line.walk('top of the stairs', landing, bridge);
    line.walk('footbridge', [-994.3, 209.8], { half: 2.2, ...bridge });
    // The covered walkway on the south side of Jalan Ampang and Jalan Sultan Ismail, by the places of the map, at two heights.
    line.walk('walkway', [-961.2, 189.2], walkway);
    line.walk('walkway 2', [-916, 174.2], walkway);
    line.walk('walkway 3', [-868, 162], walkway);
    line.walk('walkway 4', [-850.6, 159.7], walkway);
    line.climb('steps down', along([-850.6, 159.7], (-1 * Math.PI) / 180, (DECK - LOW) * 1.6), LOW, pair('Go down the steps', 'Go up the steps'));
    line.walk('walkway 5', [-807.5, 163.2], further);
    line.walk('walkway 6', there(42.85, V), further);
    // The long stair up into the west side of Bukit Nanas, and the gates at its top.
    line.walk('foot of the stair', there(38.85, V), pair('Go to the stair up to the monorail', 'Go to the covered walkway'));
    line.climb('stairs to the monorail', there(22, V), top, pair('Go up the stairs to the monorail', 'Go down the stairs to the covered walkway'));
    line.walk('top of the stair', there(18.5, V), pair('Go to the gates of the monorail', 'Go to the stairs down'));
    line.walk('gates', there(18.5, L.v0), { half: 1.6, gates: 4.5, ...pair('Go through the gates to the monorail', 'Go out through the gates, then down the stairs') });
  },
  signs: [
    ['hall', 8, 0, [1, 0], ['low'], ['high']],
    ['hall', -8, 0, [-1, 0], ['low'], ['high']],
    // Beside the openings: the escalators begin on their other side.
    ['hall', 9.8, 3.4, [-1, 0], ['low'], ['high']],
    ['hall', -9.8, 3.4, [1, 0], ['low'], ['high']],
  ],
});
