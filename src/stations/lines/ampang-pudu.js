// Pudu (AG10, SP10) is the one old station where the front of the hall is orange: orange columns and a ceiling of dark orange slats over
// the stairs, as in the photos on Wikimedia Commons (only looked at, nothing taken from them). The rest is as at the other old stations.
// The orange columns come with `columns` of parts.js, when it is there (docs/handover/lines-ampang-sri-petaling.md).

import AG, { ceilingOf } from './ampang.js';

const { lines: _line, ...OLD } = AG;

export default {
  ...OLD,
  codes: ['AG10', 'SP10'],
  inside: { ...AG.inside, ceiling: ceilingOf({ bay: 0x8f3d2f, beam: 0xb8683a }) },
};
