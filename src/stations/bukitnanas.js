// Bukit Nanas (MR8) on the KL Monorail, raised over Jalan Sultan Ismail, and what stands around it. Looked up on 25 December 2026, see
// docs/places/dangwangi.md for every source. The ways down and the roofs of clear teal panels are those of the line (lines/monorail-teal.js).
// This file adds what is special here: the bus stop, the signposts to the LRT and to KL Tower, and the door to the covered bridge to
// Berjaya Central Park. The way on foot to Dang Wangi is in src/transit/walks/dangwangi.js.

import { busStop, signpost, tactile } from './parts.js';

const arm = (text, back = '#5b4636') => ({ text, back, w: 336, h: 56 });

const boards = {
  busBukitNanas: { text: 'Stesen Monorel Bukit Nanas', sub: 'Bus stop', ink: '#ffffff', back: '#1d4f91', w: 300, h: 80 },
  armTower: arm('KL Tower', '#2e6b43'), armLrt: arm('LRT Dang Wangi', '#e0115f'), armBerjaya: arm('Berjaya Central Park'),
  toBerjaya: { text: 'Berjaya Central Park', sub: 'Covered bridge', ink: '#ffffff', back: '#1d4f91', w: 360, h: 88 },
};

// The foot of the long west stair (exit A of OpenStreetMap), and the bus stop on the west side of Jalan Sultan Ismail (OpenStreetMap).
const FOOT = [-783.2, 169.1];
const BUS = [-765.6, 194.6];

function* far(t) {
  // Facing the road, which is 8 m to the east-north-east. Weak devices get the post and its board, without the shelter.
  busStop(t, BUS[0], BUS[1], -0.43, 'busBukitNanas', { shelter: !t.plain });
  yield;
}

function* near(t) {
  // Where to go from the foot of the stair: the way to KL Tower begins along Jalan Sultan Ismail, to the south-east.
  const to = (x, z) => (px, pz) => Math.atan2(pz - z, px - x), at = to(-777, 166);
  signpost(t, -777, 166, [['armTower', 1.13], ['armLrt', at(-900, 160)], ['armBerjaya', at(-720, 190)]]);
  yield;
  if (t.plain) return;
  // The same by the bus stop, and the yellow paving from the foot of the stair to it.
  const by = to(-762.2, 201.9);
  signpost(t, -762.2, 201.9, [['armTower', 1.13], ['armLrt', by(-900, 160)], ['armBerjaya', by(-720, 190)]]);
  tactile(t, [FOOT, [-770.5, 193.5]]);
}

// The door in the +v wall of the hall, from which the covered bridge leaves for the tower of Berjaya Central Park (the map has the bridge).
const doors = [{ u: -0.7, side: 1, board: 'toBerjaya' }];

export default {
  id: 'bukitnanas', x: -750, z: 195, r: 190,
  bare: [],
  boards,
  doors,
  far, near,
};
