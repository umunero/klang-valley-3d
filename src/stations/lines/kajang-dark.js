// Kota Damansara (KG06) and Phileo Damansara (KG12), the hall: a dark polished floor, with no light stripes, under the dark slats (photos
// of the two halls on Wikimedia Commons, only looked at). The rest is the look of the Kajang Line.

import KG from './kajang.js';
import { columns, guide, together } from './parts.js';

export default {
  ...KG,
  codes: ['KG06', 'KG12'],
  inside: {
    ...KG.inside,
    floor: 0x34373c,
    more: together(
      columns({ kind: 'tulip', color: 0xd3d6d8, foot: 0x3b3f43, wide: 0.7, flare: 2.2, every: 21, rows: [0.3] }),
      columns({ kind: 'round', color: 0xb0a07f, foot: 0x3b3f43, wide: 0.42, every: 8, rows: [0.14, 0.86] }),
      guide({ color: 0xe0c24a, rib: 0xb89c2e, dot: 0xa88a20 }),
    ),
  },
};
