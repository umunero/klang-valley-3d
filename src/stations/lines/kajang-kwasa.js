// Kwasa Damansara (KG04), the hall: thick round columns in pale olive green and a grey floor, no stripes, under the dark slats (photos
// of the hall on Wikimedia Commons, only looked at). The rest is the look of the Kajang Line.

import KG from './kajang.js';
import { columns, guide, together } from './parts.js';

export default {
  ...KG,
  codes: ['KG04'],
  inside: {
    ...KG.inside,
    floor: 0xb4b4b1,
    more: together(
      columns({ kind: 'round', color: 0xa3b080, foot: 0x3b3f43, wide: 0.9, every: 9, rows: [0.25, 0.75] }),
      guide({ color: 0xe0c24a, rib: 0xb89c2e, dot: 0xa88a20 }),
    ),
  },
};
