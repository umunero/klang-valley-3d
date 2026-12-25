// Bukit Jalil (SP17), the sports station: a white roof of cloth under orange-red steel arches over the platforms, blue columns, pale green
// tiles; in the hall an orange-red truss under a beige ceiling and a floor of red-brown tiles. The photos are on Wikimedia Commons (only
// looked at, nothing taken from them). The rest is as at the other old stations.

import AG, { roofOf } from './ampang.js';
import { beams } from './parts.js';
import { KIND } from '../../world/build.js';

const { lines: _line, ...OLD } = AG;
const STEEL = 0xd9542d, CLOTH = 0xf8f6ef;

export default {
  ...OLD,
  codes: ['SP17'],
  inside: { ...AG.inside, floor: 0xa8665a, ceiling: beams({ sheet: 0xd8cdb8, beam: 0xc4573a }) },
  platform: { ...AG.platform, floor: 0xd0d9d0 },
  shell: { ...AG.shell, roof: roofOf({ top: [CLOTH, CLOTH], under: CLOTH, band: STEEL, arches: STEEL, every: 2, strip: false, thick: 0.16, skin: KIND.cloth }) },
};
