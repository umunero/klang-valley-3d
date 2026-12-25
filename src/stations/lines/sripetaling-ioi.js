// IOI Puchong Jaya (SP24): a long silver vault, and on both sides of it a band of louvres that are red and white, one panel after the other.
// Below the sheet it is as at the other newer stations. The photos are on Wikimedia Commons (only looked at, nothing taken from them).

import SP, { roofOf } from './sripetaling.js';
import { KIND } from '../../world/build.js';

const { codes: _codes, ...NEW } = SP;
const RED = 0xb8404a, WHITE = 0xeceeee, SILVER = 0xb3b9bd;

// A panel is 2.4 m long (4.8 m on weak devices), and goes up the side of the vault for five rings (three on weak devices).
function* louvres({ b, plain }, { arch, from, to }) {
  const step = plain ? 4.8 : 2.4, bands = plain ? [[1, 4], [6, 9]] : [[3, 8], [12, 17]];
  let i = 0;
  for (let u = from + 2; u + step <= to - 2; u += step, i++) {
    const [r0, r1] = [arch(u, 0.27), arch(u + step - 0.04, 0.27)];
    b.use(i % 2 ? WHITE : RED, KIND.louver, { night: 0.1 });
    for (const [k0, k1] of bands) for (let k = k0; k < k1; k++) b.face([r0[k], r0[k + 1], r1[k + 1], r1[k]]);
    if (i % 8 === 7) yield;
  }
}

export default {
  ...NEW,
  codes: ['SP24'],
  shell: { ...SP.shell, roof: roofOf({ sheet: [SILVER, KIND.panel], band: 0xa4abaf, rib: 0xc9cfd2, extra: louvres }) },
};
