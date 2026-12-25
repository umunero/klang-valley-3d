// Puchong Perdana (SP28): a white roof like a wing: it rises over one platform and sweeps down over the other, and under it the soffit is
// light grey. Below the sheet it is as at the other newer stations. The photos are on Wikimedia Commons (only looked at, nothing taken
// from them).

import SP, { roofOf } from './sripetaling.js';
import { KIND } from '../../world/build.js';

const { codes: _codes, ...NEW } = SP;

export default {
  ...NEW,
  codes: ['SP28'],
  shell: { ...SP.shell, roof: roofOf({ sheet: [0xf2f3f3, KIND.panel], under: 0xb9bec2, band: 0xdfe2e3, rib: 0xf2f3f3, ribEvery: 20, skylight: false, lean: 0.55, droop: 0.5 }) },
};
