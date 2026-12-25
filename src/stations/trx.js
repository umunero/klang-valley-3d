// Tun Razak Exchange, Kajang Line (KG20): the station below Jalan Tun Razak, and what lies on its ways. Made from photos, walking videos
// and the map of OpenStreetMap, looked up on 25 December 2026; the list of sources and of what still differs is docs/places/trx.md.
//   Street: Entrance A on the MRT Plaza under a flat steel canopy, Entrance B of dark glass at the bus stop and the taxi bay, and
//   along the plaza the front of The Exchange TRX with its red-brown fins.
//   Station: from the platforms up into the lower concourse (paid area, gates at both ends, free halls with machines and a desk),
//   and from the north hall the way to The Exchange TRX. The Putrajaya Line has a file of its own: trxputrajaya.js.

import { boards } from './trx/boards.js';
import { plan } from './trx/hall.js';
import { kajang } from './trx/rooms.js';
import { building, entranceA, entranceB, mallFront, stopAndBikes } from './trx/street.js';

// Level 0 is the lower platform on the west side (Kwasa Damansara, platform 2), level 1 the upper one on the east side (Kajang, platform 1).
export const hall = plan({ y: 16.45, k: 1, west: 0, east: 1, boardsFor: { west: 'down2', east: 'down1', sign: 'platformsKG', flat: 'platformsKGflat' }, mall: true });

const entrances = { stone: 0x77777a, A: { w: 2.6, build: entranceA }, B: { w: 2.9, build: entranceB } };

export default {
  id: 'trx', x: 912, z: 1664, r: 150,
  // No trees on the stairs, at the bus stop and under the canopy.
  bare: [[897, 1634, 910, 1638, 7], [940, 1660, 946, 1676, 6], [931, 1698, 940, 1730, 8]],
  boards, entrances, room: kajang, hall, seat: 0x33363b, escalator: 0x9aa3a8,
  *far(t) { yield* mallFront(t); yield* building(t); },
  *near(t) { yield* stopAndBikes(t); },
};
