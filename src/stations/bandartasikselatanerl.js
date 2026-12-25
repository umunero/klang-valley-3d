// Bandar Tasik Selatan, the KLIA Transit station (KT2): 123 m west of the LRT station (bandartasikselatan.js) and a separate building. A platform on each side
// of the tracks, on the ground, under grey barrel vaults on white round columns, a ticket hall on a bridge over the tracks, and the covered footbridge (95 m in
// reality) that leads north-east to the bridge of the LRT and the bus terminal. See docs/places/bandartasikselatan.md.
// Places in this file: `shell` in station coordinates (u along the platforms to the south-west, v across them to the north-west, y up from the rails).

import KT from './lines/klia.js';
import { pylon, signpost } from './parts.js';
import { HALF, LOOK, bridge, hang, piers } from './bandartasikselatan/bridge.js';
import { DOORS, ERL_BRIDGE, ERL_PIERS } from './bandartasikselatan/plan.js';
import { vault } from './bandartasikselatan/vault.js';

const line = { ...KT }; // the look of the line stays; its list of codes is the line's, not ours
delete line.lines;

const boards = {
  ...KT.boards,
  post: { text: 'ERL', sub: ['KLIA Transit', 'to the airport'], ink: '#ffffff', back: '#a3147a', w: 256, h: 640 },
  toLRT: { text: 'LRT Bandar Tasik Selatan', sub: 'Sri Petaling Line', ink: '#ffffff', back: '#1d4e9f', w: 520, h: 120 },
  toTBS: { text: 'Bus terminal TBS', sub: 'Terminal Bersepadu Selatan  ·  LRT', ink: '#ffffff', back: '#a3147a', w: 520, h: 120 },
  // The sign under the roof of the footbridge, 8 m before it ends in the long bridge: two ways to choose from on the way in, the station on the way back.
  atJoin: { text: 'Left: Bus terminal TBS', sub: 'Right: LRT Bandar Tasik Selatan', ink: '#ffffff', back: '#1d4e9f', w: 640, h: 131 },
  toKLIA: { text: 'Straight on: KLIA Transit', sub: 'Airport  ·  KL Sentral', ink: '#ffffff', back: '#a3147a', w: 640, h: 131 },
};

function* far(t) {
  // The footbridge ends at the wall of the bridge of the LRT, 2 m short of its middle line.
  for (const [i, piece] of ERL_BRIDGE.entries()) yield* bridge(t, piece, LOOK, i === ERL_BRIDGE.length - 1 ? { trimTo: HALF + 0.25 } : {}); // the last piece ends at the wall of the other bridge
  piers(t, ERL_PIERS, ERL_BRIDGE);
  hang(t, ERL_BRIDGE[1], 0, 0.7, 'atJoin', 'toKLIA');
}

function* near(t) {
  // A white post with the name of the line at the foot of the stairs of entrance A, on the covered way that leads to the bridge.
  pylon(t, -172.2, 9062.6, 2.3, 'post', 0xa3147a);
  yield;
  if (t.plain) return;
  // Where the covered way leaves the stairs: to the bus terminal (up the stairs and over the bridge) and to the LRT.
  signpost(t, -171.8, 9056.6, [['toTBS', -0.7], ['toLRT', -0.7]]);
  signpost(t, -176.5, 9064.5, [['toTBS', 2.4]]);
}

export default {
  id: 'bandartasikselatanerl', x: -120, z: 9020, r: 100,
  ...line,
  boards,
  // Grey barrel vaults on white round columns (photos, 2026).
  shell: { ...KT.shell, high: 5.0, roof: vault({ top: 0xa9afb3, under: 0xd9dcde, arch: 0xeceeee, columns: 0xf1f2f2, spring: 3.4, rise: 1.7, every: 7.5, reach: 1.6 }) },
  doors: [{ u: DOORS.KT2, side: 1, board: 'toTBS' }],
  far, near,
};
