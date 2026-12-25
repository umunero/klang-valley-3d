// Bandar Tasik Selatan, the LRT station (SP15, Sri Petaling Line) with the bus terminal TBS and the covered bridge between them. Looked up on 25 December
// 2026 in OpenStreetMap, Google Street View and satellite view and in the guides of Rapid KL; see docs/places/bandartasikselatan.md. The KLIA Transit station
// (KT2) stands 123 m to the west and has its own file, bandartasikselatanerl.js: one station has one look, so each has a file. KTM stops here too; it is not
// built (no KTM in the game).
// Places in this file: `shell` in station coordinates (u along the platform to the south-west, v across it to the north-west, y up from the rails),
// `far` and `near` in metres of the world.

import AMPANG from './lines/ampang.js';
import { busStop, pylon } from './parts.js';
import { LOOK, bridge, hang, piers } from './bandartasikselatan/bridge.js';
import { DOORS, JOIN, LRT_BRIDGE, LRT_PIERS } from './bandartasikselatan/plan.js';
import { vault } from './bandartasikselatan/vault.js';
import { BOARDS as TBS_BOARDS, block, canopy, taxi } from './bandartasikselatan/tbs.js';

// The look of the line (the hall, the platform, the boards) stays; the building outside is made here. Its list of codes is the line's, not ours.
const line = { ...AMPANG };
delete line.lines;

const boards = {
  ...AMPANG.boards,
  ...TBS_BOARDS,
  toTBS: { text: 'Bus terminal TBS', sub: 'Terminal Bersepadu Selatan  ·  KLIA Transit', ink: '#ffffff', back: '#1d4e9f', w: 520, h: 120 },
  bus: { text: 'LRT Bandar Tasik Selatan', back: '#1d4f91', w: 640, h: 54 },
  busPost: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  post: { text: 'LRT', sub: ['Bandar Tasik', 'Selatan'], ink: '#ffffff', back: '#1d4f91', w: 256, h: 640 },
  // The signs under the roof of the bridge, where the footbridge of KLIA Transit comes in from the left. One is read on the way to TBS, one on the way back.
  toTBSat: { text: 'Straight on: Bus terminal TBS', sub: 'Left: KLIA Transit', ink: '#ffffff', back: '#1d4e9f', w: 640, h: 131 },
  toLRTat: { text: 'Straight on: LRT Bandar Tasik Selatan', sub: 'Right: KLIA Transit', ink: '#ffffff', back: '#1d4e9f', w: 640, h: 131 },
};

// The island platform lies under a white vault of corrugated sheet on white steel arches, on blue round columns with a red band (photos, 2026).
export const shell = {
  ...AMPANG.shell,
  high: 5.2,
  roof: vault({ top: 0xf0f2f2, under: 0xdde1e3, arch: 0xf4f5f5, columns: 0x1d4e9f, band: 0xc8242f, spring: 3.2, rise: 2.0, every: 7.5 }),
};

function* far(t) {
  yield* block(t);
  yield* canopy(t);
  // The covered bridge to the station: its door is in the north-west wall of the hall. The footbridge of KLIA Transit comes in from the left at JOIN.
  const gaps = [[JOIN[0], JOIN[1], 2.5, 1]];
  for (const piece of LRT_BRIDGE) yield* bridge(t, piece, LOOK, { gaps });
  piers(t, LRT_PIERS, LRT_BRIDGE);
  // Signs at the join: 10 m before it on the way to TBS, 6 m after it on the way back.
  hang(t, LRT_BRIDGE[1], 1, 0.46, 'toTBSat', null);
  hang(t, LRT_BRIDGE[1], 2, 0.5, null, 'toLRTat');
}

function* near(t) {
  // A white post with the name of the station at the foot of the stairs of entrance A.
  pylon(t, -7.4, 9076.2, 2.2, 'post', 0x1d4f91);
  yield;
  // The bus stops of OpenStreetMap (25 December 2026) at the station.
  busStop(t, -8.8, 8905.2, 2.2, 'bus', { buses: 'busPost' });
  yield;
  if (t.plain) return;
  busStop(t, 49.5, 9036.7, 2.2, 'bus', { buses: 'busPost' });
  yield* taxi(t);
}

export default {
  id: 'bandartasikselatan', x: -75, z: 8930, r: 215,
  ...line,
  boards,
  shell,
  doors: [{ u: DOORS.SP15, side: 1, board: 'toTBS' }],
  far, near,
};

