// Bandar Tasik Selatan, the KLIA Transit station (KT2): 123 m west of the LRT station (bandartasikselatan.js) and a separate building. Two island platforms
// on the ground under grey barrel vaults on white round columns, a ticket hall on a bridge over the tracks, and the covered footbridge (95 m in reality) that
// leads north-east to the bridge of the LRT and the bus terminal. See docs/places/bandartasikselatan.md.
// Places in this file: `shell` in station coordinates (u along the platforms to the south-west, v across them to the north-west, y up from the rails).

import KT from './lines/klia.js';
import { roof } from './lines/parts.js';
import { pylon, signpost } from './parts.js';
import { HALF, LOOK, bridge, piers } from './bandartasikselatan/bridge.js';
import { DOORS, ERL_BRIDGE, ERL_PIERS } from './bandartasikselatan/plan.js';

const { lines, ...line } = KT;
void lines;

const boards = {
  ...KT.boards,
  post: { text: 'ERL', sub: ['KLIA Transit', 'to the airport'], ink: '#ffffff', back: '#a3147a', w: 256, h: 640 },
  toLRT: { text: 'LRT Bandar Tasik Selatan', sub: 'Sri Petaling Line', ink: '#ffffff', back: '#1d4e9f', w: 520, h: 120 },
  toTBS: { text: 'Bus terminal TBS', sub: 'Terminal Bersepadu Selatan  ·  LRT', ink: '#ffffff', back: '#a3147a', w: 520, h: 120 },
};

function* far(t) {
  // The footbridge ends at the wall of the bridge of the LRT, 2 m short of its middle line.
  yield* bridge(t, ERL_BRIDGE[0], LOOK, { trimTo: HALF + 0.25 });
  piers(t, ERL_PIERS, ERL_BRIDGE);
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
  shell: { ...KT.shell, roof: roof('shed', { post: 0xf1f2f2, truss: 0xe2e5e6, rod: 0xb7bdc1, sheet: 0xdde0e2, under: 0xeff0f1, round: true }) },
  doors: [{ u: DOORS.KT2, side: 1, board: 'toTBS' }],
  far, near,
};
