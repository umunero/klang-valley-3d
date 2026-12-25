// Bukit Nanas (MR8) on the KL Monorail, raised over Jalan Sultan Ismail, and what stands around it. Looked up on 25 December 2026, see
// docs/places/dangwangi.md for every source. The ways down and the roofs of clear teal panels are those of the line (lines/monorail-teal.js).
// This file adds what is special here: the bus stop, the signposts to the LRT and to KL Tower, and the door to the covered bridge to
// Berjaya Central Park. The way on foot to Dang Wangi is in src/transit/walks/dangwangi.js.

import { busStop, nameOn, signpost, tactile } from './parts.js';
import { BOARDS, MAIN, POSTS } from './bukitnanas/way.js';

const arm = (text, back = '#5b4636') => ({ text, back, w: 336, h: 56 });

const boards = {
  busBukitNanas: { text: 'Stesen Monorel Bukit Nanas', sub: 'Bus stop', ink: '#ffffff', back: '#1d4f91', w: 300, h: 80 },
  armTower: arm('KL Tower', '#2e6b43'), armLrt: arm('LRT Dang Wangi', '#e0115f'), armBerjaya: arm('Berjaya Central Park'),
  toBerjaya: { text: 'Berjaya Central Park', sub: 'Covered bridge', ink: '#ffffff', back: '#1d4f91', w: 360, h: 88 },
  // The names on the two towers beside the station, which the map has as plain blocks.
  bangkok: { text: 'Menara Bangkok Bank', sub: 'Berjaya Central Park', ink: '#ffffff', back: '#1d4f91', w: 480, h: 128 },
  renaissance: { text: 'Renaissance Kuala Lumpur Hotel', ink: '#f2e6c8', back: '#3b2a20', w: 640, h: 104 },
  ...BOARDS,
};

// The foot of the long west stair (exit A of OpenStreetMap), and the bus stop on the west side of Jalan Sultan Ismail (OpenStreetMap).
const FOOT = [-783.2, 169.1];
const BUS = [-765.6, 194.6];

function* far(t) {
  // Facing the road, which is 8 m to the east-north-east. Weak devices get the post and its board, without the shelter.
  busStop(t, BUS[0], BUS[1], -0.43, 'busBukitNanas', { shelter: !t.plain });
  yield;
  if (t.plain) return;
  // The names of the two towers, on the faces that look at the station and at Jalan Sultan Ismail (outlines of OpenStreetMap, the same as the
  // walls of the map): the west face of Menara Bangkok Bank, 32 m up (over the stair and over the roof of the station), and the south face of the Renaissance hotel, 30 m up.
  const high = (x, z, up) => t.ground(x, z) + up;
  nameOn(t, 'bangkok', [-720.3, 185.4], [-701.1, 223.3], [-692.6, 201.3], high(-711, 204, 32), 12, 3.2);
  nameOn(t, 'renaissance', [-725.8, 86.7], [-709.8, 90.1], [-715.6, 73.2], high(-718, 88, 30), 14, 2.2, { off: 0.6 });
  yield;
}

function* near(t) {
  // Where to go from the foot of the stair: the way to KL Tower begins along Jalan Sultan Ismail, to the south-east.
  const to = (x, z) => (px, pz) => Math.atan2(pz - z, px - x), at = to(-777, 166);
  signpost(t, -777, 166, [['armTower', 1.13], ['armLrt', at(-900, 160)], ['armBerjaya', at(-720, 190)]]);
  yield;
  yield* way(t);
  if (t.plain) return;
  // The same by the bus stop, and the yellow paving from the foot of the stair to it.
  const by = to(-762.2, 201.9);
  signpost(t, -762.2, 201.9, [['armTower', 1.13], ['armLrt', by(-900, 160)], ['armBerjaya', by(-720, 190)]]);
  tactile(t, [FOOT, [-770.5, 193.5]]);
}

// The posts along the way to KL Tower, from the foot of the stair of exit C to the foot of the stairs of the tower.
function* way(t) {
  for (const [i, [x, z, ahead, back]] of POSTS.entries()) {
    if (t.plain && !MAIN.includes(i)) continue;
    signpost(t, x, z, [[`tower${i}`, ahead], [`nanas${i}`, back]]);
    yield;
  }
}

// The door in the +v wall of the hall, from which the covered bridge leaves for the tower of Berjaya Central Park (the map has the bridge).
const doors = [{ u: 17.5, side: 1, board: 'toBerjaya' }];

// The middle of the circle is not the station: it lies between the station and KL Tower, so that the signs all along the way are inside.
export default {
  id: 'bukitnanas', x: -740, z: 400, r: 360,
  bare: [],
  boards,
  doors,
  far, near,
};
