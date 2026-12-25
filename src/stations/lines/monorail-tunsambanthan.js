// The look of MR2 Tun Sambanthan, rebuilt and different from the rest of the line (photos on Wikimedia Commons, only looked at, nothing taken
// from them): a roof of blue-grey metal over the platforms, white and light grey walls in the hall, not cream plaster, amber squares in the platform floor. The rest is the look
// of the line, see monorail.js and docs/handover/lines-monorail.md.

import { monorail } from './monorail.js';

export default {
  ...monorail({ roof: 0x6b7f95, stairs: 0xdde1e2, squares: 0xd9a24a }),
  codes: ['MR2'],
};
