// The look of three monorail stations whose ways down have a roof of clear teal panels on white tubes: MR8 Bukit Nanas, MR9 Medan Tuanku and
// MR10 Chow Kit (photos on Wikimedia Commons, only looked at, nothing taken from them: the canopies over the stairs and the covered bridges).
// The other stations keep the tin of monorail.js. The rest is the look of the line, see monorail.js and docs/handover/lines-monorail.md.

import { KIND } from '../../world/build.js';
import { monorail } from './monorail.js';

export default {
  ...monorail({ way: 0x2fa9a0, wayKind: KIND.paint, wayInner: 0x86d3cb }),
  codes: ['MR8', 'MR9', 'MR10'],
};
