// Bandar Tasik Selatan (KT2) on its own: the platforms lie under a white canopy of round steel posts, light struts and a pale ribbed
// roof, and not under the concrete deck of the other stations of KLIA Transit. Everything else is the look of the line (klia.js).

import KT from './klia.js';
import { roof } from './parts.js';

export default {
  ...KT,
  codes: ['KT2'],
  shell: {
    ...KT.shell,
    roof: roof('shed', { post: 0xf1f2f2, truss: 0xe2e5e6, rod: 0xb7bdc1, sheet: 0xdde0e2, under: 0xeff0f1, round: true }),
  },
};
