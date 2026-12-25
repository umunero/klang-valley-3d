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
const FORECOURT = 41.5; // where the escalators come out on Jalan Ampang: the ground is 39 to 41.4 m there
const DECK = 52.4; // the footbridge, 8 m over the road (44.4 m) and as high as the ground at its south end (52.3 m)
const LOW = 50.1; // the walkway after its steps down: the ground falls from 49 m to 46.5 m by the stair
const STREET = 33; // from this height on the escalators come up out of the ground: they are 3 m high and the ground is 36 m there
const ESCALATORS = (48.8 * Math.PI) / 180; // the way they point to, from the map: south-east, as the real ones
const STAIRS = (-41.6 * Math.PI) / 180; // and the way the stairs of the bridge point to: north-east
const COURT = [-1042.18, 188.94]; // where the long escalators come out on Jalan Ampang
const LANDING = 3.5, LEAN = (11.5 * Math.PI) / 180; // the level way at the top of the stairs of the bridge: it may lean a little from the stairs, and the bridge turns after it
const V = -20.4; // across the raised hall: where the stair of Bukit Nanas climbs (the real one: -18.6 at its top and -22.4 at its foot)
const EAST = [-994.3, 209.8], WALKWAY = [-961.2, 191.2]; // the east end of the bridge, and the walkway
const pair = (...words) => ({ words });
const along = ([x, z], turn, metres) => [x + Math.cos(turn) * metres, z + Math.sin(turn) * metres];
// Where the line from p at the heading a crosses the line from q at the heading c: the corner between two straight ways.
const meet = (p, a, q, c) => {
  const [dx, dz] = [q[0] - p[0], q[1] - p[1]], det = Math.cos(a) * Math.sin(c) - Math.sin(a) * Math.cos(c);
  return along(p, a, (dx * Math.sin(c) - dz * Math.cos(c)) / det);
};
// The foot of the stairs of the bridge, from the map: 2.2 m to the left of it, and the stairs are narrower, 3.2 m, as the real ones. The glass roof
// of the entrance A of the LRT stands to the right of the real stairs: in a corridor of 4.8 m it would stand inside it.
const A_FOOT = along([-1028.3, 192.6], STAIRS - Math.PI / 2, 2.2), NARROW = 1.7;

// A sign over the middle of a piece, for those who walk along it: the way to the monorail in front, to the LRT on its back.
const on = (id, ...at) => at.map((u) => [id, u, 0, [1, 0], ['high'], ['low']]);

const made = walk({
  codes: ['KJ12', 'MR8'],
  numbers: [[1, 2], [1, 2]],
  names: ['Kelana Jaya Line', 'KL Monorail'],
  lines: [[5], [8]],
  ends: [['Gombak', 'Putra Heights'], ['Titiwangsa', 'KL Sentral']],
  hall: PLAN,
  half: 2.4,
  paid: false,
  begins: 'stairs to the monorail',
  // So far from the middle of the platform below hang the signs for the escalators: between the boards of its walls, and where the way
  // to one of them is clearly the shorter.
  near: 10,
  // The door in the wall on the right side of the hall that leads to the covered bridge to Berjaya Central Park (src/stations/bukitnanas.js)
  bridges: [{ u: 17.5, side: 1 }],
  way(line, { stations: [k, m], layouts: [, L], top }) {
    const [{ at: [u, v] }] = PLAN.links, deep = { deep: true }, there = (a, c) => toWorld(m, a, c);
    const to = pair('Go along the passage to Jalan Ampang', 'Go along the passage to the LRT'), up = pair('Go up the long escalators', 'Go down the long escalators');
    const bridge = pair('Go over the footbridge', 'Go over the footbridge'), walkway = pair('Go along the covered walkway to Bukit Nanas', 'Go along the covered walkway to Jalan Ampang');
    const further = pair('Go on along the covered walkway', 'Go on along the covered walkway');
    const forecourt = pair('Go to the stairs of the footbridge', 'Go to the long escalators');
    // Every bend of the way is one corner, as the real ones are. The walls of each piece end in a mitre (src/stations/dangwangi/link.js),
    // and the arrow of a sign stands before each of them, for both ways (src/transit/walks/plan.js).
    const top0 = along(A_FOOT, STAIRS, (DECK - FORECOURT) * 1.6), corner = along(top0, STAIRS + LEAN, LANDING), court = meet(COURT, ESCALATORS, A_FOOT, STAIRS);
    const foot = along(COURT, ESCALATORS + Math.PI, (FORECOURT - line.y) * 1.6), bend = along(foot, ESCALATORS + Math.PI, 5), start = toWorld(k, u, v + 6);
    line.walk('passage', start, { ...deep, ...to });
    line.walk('long passage', bend, { ...deep, ...to });
    line.walk('foot of the escalators', foot, { ...deep, ...to });
    line.climb('long escalators', COURT, FORECOURT, { ...deep, top: STREET, ...up });
    // From the escalators on, to where the stairs of the bridge begin: straight on, then to the left.
    line.walk('forecourt', court, forecourt);
    line.walk('foot of the stairs', A_FOOT, forecourt);
    line.climb('stairs to the footbridge', top0, DECK, { half: NARROW, ...pair('Go up the stairs to the footbridge', 'Go down the stairs to the forecourt') });
    // The bridge turns by about 90 degrees at the top of its stairs, and again at its east end.
    line.walk('top of the stairs', corner, bridge);
    line.walk('footbridge', EAST, bridge);
    // The covered walkway on the south side of Jalan Ampang and Jalan Sultan Ismail, by the places of the map, at two heights.
    line.walk('walkway', WALKWAY, walkway);
    line.walk('walkway 2', [-916, 174.2], walkway);
    line.walk('walkway 3', [-868, 162], walkway);
    line.walk('walkway 4', [-850.6, 159.7], walkway);
    line.climb('steps down', along([-850.6, 159.7], (-1 * Math.PI) / 180, (DECK - LOW) * 1.6), LOW, pair('Go down the steps', 'Go up the steps'));
    // The long stair up into the west side of Bukit Nanas (its exit A): its foot is where the real one is, its top is where the gates
    // begin, and they stand at the end of that straight way, after the 13 metres where one can buy a token. Along v = V, in front of the
    // hall; the door is its middle one.
    const TOP = 21, FOOT = TOP + (top - LOW) * 1.6, DOOR = 0, gates = pair('Go through the gates to the monorail', 'Go out through the gates, then down the stairs');
    const at = there(FOOT, V), heading = Math.atan2(-m.tz, -m.tx);
    line.walk('walkway 5', meet(line.at, (5.2 * Math.PI) / 180, at, heading), further);
    line.walk('foot of the stair', at, pair('Go to the stair up to the monorail', 'Go to the covered walkway'));
    line.climb('stairs to the monorail', there(TOP, V), top, { half: NARROW, ...pair('Go up the stairs to the monorail', 'Go down the stairs to the covered walkway') });
    line.walk('gates', there(DOOR, V), { half: 1.6, gates: 13, ...gates });
    line.walk('door of the hall', there(DOOR, L.v0), { half: 1.6, ...gates });
  },
  signs: [
    ['hall', 8, 0, [1, 0], ['low'], ['high']],
    ['hall', -8, 0, [-1, 0], ['low'], ['high']],
    // Beside the openings: the escalators begin on their other side.
    ['hall', 9.8, 3.4, [-1, 0], ['low'], ['high']],
    ['hall', -9.8, 3.4, [1, 0], ['low'], ['high']],
    // In the arm to the exit A, where the way from Jalan Ampang comes in: to the gates, along the lane in front of the third pair of posts.
    ['way to A', -27, 3.3, [1, 0], ['low'], ['high']],
    // Along the straight ways, between the arrows before the corners that the plan puts there itself. Lines of the real covered way
    // carry signs of this kind about every 15 metres.
    ...on('footbridge', 20),
    ...on('walkway', 17),
    ...on('walkway 4', 8),
    ...on('gates', 3, 9),
    ...on('door of the hall', 5),
    // In the raised hall, behind the door: the stairs to the two platforms lie along its walls, on both sides of the door.
    // Before the stairs on the far side, where the way to the second platform turns: the stairs of the first one begin beside the door.
    ['upper', -1.2, 7.6, [0, 1], ['high1'], ['low']],
  ],
});

// What the plan of the way puts by itself where the place is smaller than it counts on.
function mend(plan) {
  for (const sign of plan.signs) {
    // The platforms of the monorail are 54 m long, and a sign at 30 m from their middle hangs beyond their roof.
    if (/^platform[12]$/.test(sign.part) && Math.abs(sign.u) === 30) sign.u = Math.sign(sign.u) * 24;
    // The signs before the escalators of the LRT: that of the escalator itself, 1.2 m behind it, hides their inner edge.
    if (sign.part === 'platform' && sign.over === 3.36) sign.v = Math.sign(sign.v) * 2.7;
    // The sign over the door of the hall of Bukit Nanas names both platforms: the stairs of the first begin beside the door, to the
    // left, and those of the second lie across the hall.
    if (sign.part === 'upper' && Math.abs(sign.u) < 0.01 && sign.v < -8) {
      sign.lines = 2;
      if (!sign.back) sign.show = ['high0', 'high1'];
    }
  }
  return plan;
}

export const DANG_WANGI = { ...made, build: (...args) => mend(made.build(...args)) };
