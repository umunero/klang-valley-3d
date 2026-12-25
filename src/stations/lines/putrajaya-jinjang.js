// Jinjang (PY11), the hall: a pale floor with a dark path for blind people, white walls and white columns (a photo of the hall on
// Wikimedia Commons, only looked at). The rest is the look of the Putrajaya Line.

import PY, { fans, wallsOf } from './putrajaya.js';
import { columns, guide, together } from './parts.js';

export default {
  ...PY,
  codes: ['PY11'],
  inside: {
    ...PY.inside,
    floor: 0xcfcdc8,
    stairs: 0xd9d8d4,
    walls: wallsOf(0xe6e5e1, 0xd3d2ce),
    more: together(
      columns({ kind: 'tulip', color: 0xe6e5e1, foot: 0x3d4146, wide: 0.8, flare: 2.1, every: 12, rows: [0.3, 0.7] }),
      guide({ color: 0x5d6064, rib: 0x4b4e52, dot: 0x3f4246 }),
      fans,
    ),
  },
};
