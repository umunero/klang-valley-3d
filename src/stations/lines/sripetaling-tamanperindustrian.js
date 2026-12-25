// Taman Perindustrian Puchong (SP26): the vault is held by big arches of silver steel that show on top of the sheet, and under it a red slot
// of light runs along each side. Below the sheet it is as at the other newer stations. The photos are on Wikimedia Commons (only looked at,
// nothing taken from them).

import SP, { roofOf } from './sripetaling.js';
import { KIND } from '../../world/build.js';

const { codes: _codes, ...NEW } = SP;

// Six arches, one over every 24 m, and the two slots of light along the sides under the sheet.
function* arches({ b, plain }, { N, arch, inner, from, to }) {
  if (plain) return;
  b.use(0xf2f4f5, KIND.steel, { night: 0.35 });
  for (let u = from + 12; u < to - 6; u += 24) {
    const r = arch(u, 0.5);
    for (let k = 0; k < N; k += 2) b.beam(r[k], r[k + 2 > N ? N : k + 2], 0.4, 0.75);
    yield;
  }
  b.use(0xff2a1f, KIND.screen, { glow: 0.95 });
  for (const k of [N * 0.3, N * 0.7]) {
    const [, y, z] = inner[0][k];
    b.box(from + 1, to - 1, y - 0.2, y - 0.14, z - 0.06, z + 0.06, 'yxXzZ');
  }
}

export default {
  ...NEW,
  codes: ['SP26'],
  shell: { ...SP.shell, roof: roofOf({ sheet: [0xb3b9bd, KIND.panel], under: 0x6e747a, band: 0xb7bec2, rib: 0xe4e7e9, ribEvery: 8, skylight: false, extra: arches }) },
};
