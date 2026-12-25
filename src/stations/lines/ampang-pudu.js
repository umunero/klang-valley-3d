// Pudu (AG10, SP10) is the one old station where the front of the hall is orange: orange columns and a ceiling of dark orange slats over
// the stairs, and a salmon-pink floor, as in the photos on Wikimedia Commons (only looked at, nothing taken from them). The rest is as at the
// other old stations.

import AG, { moreOf } from './ampang.js';
import { beams } from './parts.js';

const { lines: _line, ...OLD } = AG;

export default {
  ...OLD,
  codes: ['AG10', 'SP10'],
  inside: { ...AG.inside, floor: 0xcdb0a5, ceiling: beams({ sheet: 0x8f3d2f, beam: 0xb8683a }), more: moreOf({ color: 0xe39a4e, foot: 0x6b4a32 }) },
};
