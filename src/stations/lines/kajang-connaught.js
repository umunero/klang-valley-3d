// Taman Connaught (KG26), the hall: the columns are steel blue (the thin round ones) and pale blue-grey (the big ones that open towards the
// ceiling), not brass and pale grey (two photos of the hall on Wikimedia Commons, only looked at). The rest is the look of the Kajang Line.

import KG, { stripes } from './kajang.js';
import { columns, guide, together } from './parts.js';

export default {
  ...KG,
  codes: ['KG26'],
  inside: {
    ...KG.inside,
    more: together(
      columns({ kind: 'tulip', color: 0xb6c4cf, foot: 0x3b3f43, wide: 0.7, flare: 2.2, every: 21, rows: [0.3] }),
      columns({ kind: 'round', color: 0x6c8fa8, foot: 0x3b3f43, wide: 0.42, every: 8, rows: [0.14, 0.86] }),
      guide({ color: 0xe0c24a, rib: 0xb89c2e, dot: 0xa88a20 }),
      stripes,
    ),
  },
};
