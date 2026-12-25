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
const BEND = [37, -2, -30].map((d) => (d * Math.PI) / 180); // the headings of the three pieces between the escalators and the stairs
const V = -20.4; // across the raised hall: where the stair of Bukit Nanas climbs (the real one: -18.6 at its top and -22.4 at its foot)
const KERB = [-1015.7, 181.4], EAST = [-994.3, 209.8], WALKWAY = [-961.2, 189.2]; // the corner of the bridge at the top of its stairs, its east end, and the walkway
const MOST = (30 * Math.PI) / 180; // the most that a piece may turn: the walls of a piece that begins in a sharper bend cut across the one before
const pair = (...words) => ({ words });
const along = ([x, z], turn, metres) => [x + Math.cos(turn) * metres, z + Math.sin(turn) * metres];
// The foot of the stairs of the bridge, from the map: 2.2 m to the left of it, and the stairs are narrower, 3.2 m, as the real ones. The glass roof
// of the entrance A of the LRT stands to the right of the real stairs: in a corridor of 4.8 m it would stand inside it.
const A_FOOT = along([-1028.3, 192.6], STAIRS - Math.PI / 2, 2.2), NARROW = 1.6;

// A sign over the middle of a piece, for those who walk along it: the way to the monorail in front, to the LRT on its back.
const on = (id, ...at) => at.map((u) => [id, u, 0, [1, 0], ['high'], ['low']]);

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
  // The door in the wall on the right side of the hall that leads to the covered bridge to Berjaya Central Park (src/stations/bukitnanas.js)
  bridges: [{ u: 0, side: 1 }],
  way(line, { stations: [k, m], layouts: [, L], top }) {
    const [{ at: [u, v] }] = PLAN.links, deep = { deep: true }, there = (a, c) => toWorld(m, a, c);
    const to = pair('Go along the passage to Jalan Ampang', 'Go along the passage to the LRT'), up = pair('Go up the long escalators', 'Go down the long escalators');
    const bridge = pair('Go over the footbridge', 'Go over the footbridge'), walkway = pair('Go along the covered walkway to Bukit Nanas', 'Go along the covered walkway to Jalan Ampang');
    const further = pair('Go on along the covered walkway', 'Go on along the covered walkway');
    const forecourt = pair('Go to the stairs of the footbridge', 'Go to the long escalators');
    // Every bend of the way is made of pieces that turn by less than 40 degrees, because the walls of a piece that begins in a sharper
    // bend cut across the one before. curve(): from a place and a heading towards a goal, in pieces of three metres. arc(): along a
    // circle in the frame of the hall of Bukit Nanas, from one heading (in degrees) to another.
    const turn = (a, c) => ((c - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const curve = (name, from, heading, goal, look) => {
      const n = Math.ceil(Math.abs(turn(heading, Math.atan2(goal[1] - from[1], goal[0] - from[0]))) / MOST) - 1;
      let at = from;
      for (let i = 1; i <= n; i++) {
        heading += turn(heading, Math.atan2(goal[1] - at[1], goal[0] - at[0])) / (n + 2 - i);
        line.walk(`${name} ${i}`, (at = along(at, heading, 3)), look);
      }
      return at;
    };
    const arc = (name, [a, c], from, goal, radius, look) => {
      const n = Math.ceil(Math.abs(goal - from) / 30), step = (goal - from) / n, chord = 2 * radius * Math.sin((Math.abs(step) * Math.PI) / 360);
      for (let i = 0; i < n; i++) {
        const phi = ((from + step * (i + 0.5)) * Math.PI) / 180;
        a += Math.cos(phi) * chord;
        c += Math.sin(phi) * chord;
        line.walk(`${name} ${i + 1}`, there(a, c), look);
      }
    };
    // From the hall of the LRT to the escalators: the place where they come out is fixed by the stairs of the bridge, and the escalators
    // are laid back from there.
    const top0 = along(A_FOOT, STAIRS, (DECK - FORECOURT) * 1.6), landing = along(top0, STAIRS, 2);
    const stub = along(A_FOOT, BEND[2] + Math.PI, 3.5), bay = along(stub, BEND[1] + Math.PI, 4.2), head = along(bay, BEND[0] + Math.PI, 6.5);
    const foot = along(head, ESCALATORS + Math.PI, (FORECOURT - line.y) * 1.6), bend = along(foot, ESCALATORS + Math.PI, 5), start = toWorld(k, u, v + 6);
    line.walk('passage', start, { ...deep, ...to });
    curve('bend of the passage', start, Math.atan2(k.tx, -k.tz), bend, { ...deep, ...to });
    line.walk('long passage', bend, { ...deep, ...to });
    line.walk('foot of the escalators', foot, { ...deep, ...to });
    line.climb('long escalators', head, FORECOURT, { ...deep, top: STREET, ...up });
    line.walk('forecourt', bay, forecourt);
    line.walk('forecourt 2', stub, forecourt);
    line.walk('foot of the stairs', A_FOOT, forecourt);
    line.climb('stairs to the footbridge', top0, DECK, { half: NARROW, ...pair('Go up the stairs to the footbridge', 'Go down the stairs to the forecourt') });
    line.walk('top of the stairs', landing, bridge);
    // The bridge turns by about 90 degrees at the top of its stairs, and again at its east end.
    const deck = Math.atan2(EAST[1] - KERB[1], EAST[0] - KERB[0]), first = along(EAST, deck + Math.PI, 7);
    const turned = curve('bend of the bridge', landing, STAIRS, first, bridge);
    line.walk('footbridge', first, { half: 2.2, ...bridge });
    curve('end of the bridge', first, Math.atan2(first[1] - turned[1], first[0] - turned[0]), WALKWAY, { half: 2.2, ...bridge });
    // The covered walkway on the south side of Jalan Ampang and Jalan Sultan Ismail, by the places of the map, at two heights.
    line.walk('walkway', WALKWAY, walkway);
    line.walk('walkway 2', [-916, 174.2], walkway);
    line.walk('walkway 3', [-868, 162], walkway);
    line.walk('walkway 4', [-850.6, 159.7], walkway);
    line.climb('steps down', along([-850.6, 159.7], (-1 * Math.PI) / 180, (DECK - LOW) * 1.6), LOW, pair('Go down the steps', 'Go up the steps'));
    line.walk('walkway 5', [-807.5, 163.2], further);
    // The long stair up into the west side of Bukit Nanas (its exit A): its foot is where the real one is, its top is 16 m from the
    // place where the way turns to the hall, and the gates stand at the end of that straight way, after the 13 metres where one can
    // buy a token. Along v = V, in front of the hall; the door is its middle one.
    const TOP = 21, FOOT = TOP + (top - LOW) * 1.6, TURN = 9, ROUND = 5, DOOR = 0, gates = pair('Go through the gates to the monorail', 'Go out through the gates, then down the stairs');
    line.walk('walkway 6', there(FOOT + 5 + TURN, V - TURN), further);
    arc('turn to the stair', [FOOT + 5 + TURN, V - TURN], 90, 180, TURN, further);
    line.walk('foot of the stair', there(FOOT, V), pair('Go to the stair up to the monorail', 'Go to the covered walkway'));
    line.climb('stairs to the monorail', there(TOP, V), top, pair('Go up the stairs to the monorail', 'Go down the stairs to the covered walkway'));
    line.walk('gates', there(DOOR + ROUND, V), { half: 1.6, gates: TOP - DOOR - ROUND - 3, ...gates });
    arc('turn to the hall', [DOOR + ROUND, V], 180, 90, ROUND, { half: 1.6, ...gates });
    line.walk('door of the hall', there(DOOR, L.v0), { half: 1.6, ...gates });
  },
  signs: [
    ['hall', 8, 0, [1, 0], ['low'], ['high']],
    ['hall', -8, 0, [-1, 0], ['low'], ['high']],
    // Beside the openings: the escalators begin on their other side.
    ['hall', 9.8, 3.4, [-1, 0], ['low'], ['high']],
    ['hall', -9.8, 3.4, [1, 0], ['low'], ['high']],
    // In the arm to the exit A, where the way from Jalan Ampang comes in: to the gates, along the lane in front of the third pair of posts.
    ['way to A', -21, 3.3, [1, 0], ['low'], ['high']],
    // Along the bends: its pieces are short, and who goes from sign to sign looks for the next one at the end of the piece. Lines of
    // the real covered way carry signs of this kind about every 15 metres.
    ...on('bend of the passage 1', 2.3),
    ...on('bend of the bridge 1', 2.3),
    ...on('bend of the bridge 2', 2.3),
    ...on('bend of the bridge 3', 2.3),
    ...on('footbridge', 12),
    ...on('end of the bridge 1', 2.3),
    ...on('end of the bridge 2', 2.3),
    ...on('end of the bridge 3', 2.3),
    ...on('walkway', 17),
    ...on('walkway 4', 8),
    ...on('walkway 6', 5),
    ...on('turn to the stair 1', 3.9),
    ...on('turn to the stair 2', 3.9),
    ...on('turn to the stair 3', 3.9),
    ...on('gates', 3, 9),
    ...on('door of the hall', 3),
    // In the raised hall, behind the door: the stairs to the two platforms lie along its walls, on both sides of the door.
    ['upper', 0, -3, [0, 1], ['high0', 'high1'], ['low']],
  ],
});
