// Tun Razak Exchange, Putrajaya Line (PY23): the same station, the other line. It has a file of its own because it has a hall of its
// own (see trx.js): every file has one hall, and this line lies 17.5 m to the east of the Kajang Line, a platform each over the other.
// Here: the MRT Plaza with its canopy, the kerb in front of Entrance B, and the lower concourse of this line.

import { boards } from './trx/boards.js';
import { plan } from './trx/hall.js';
import { putrajaya } from './trx/rooms.js';
import { entranceA, entranceB, kerbs, plaza } from './trx/street.js';

// This platform points south: its upper platform (level 0, platform 3, Putrajaya Sentral) lies on the east side, the lower one (level 1,
// platform 4, Kwasa Damansara) on the west side. The hall is 8.2 m over the upper platform, at the same height as that of the Kajang Line.
export const hall = plan({ y: 8.22, k: -1, west: 1, east: 0, boardsFor: { west: 'down4', east: 'down3', sign: 'platformsPY', flat: 'platformsPYflat' }, mall: false });

const entrances = { stone: 0x77777a, A: { w: 2.6, build: entranceA }, B: { w: 2.9, build: entranceB } };

export default {
  id: 'trxputrajaya', x: 925, z: 1660, r: 120,
  bare: [[890, 1634, 904, 1639, 7], [936, 1704, 944, 1714, 6]],
  boards, entrances, room: putrajaya, hall, seat: 0x33363b, escalator: 0x9aa3a8,
  *far(t) { yield* plaza(t); },
  *near(t) { yield* kerbs(t); },
};
