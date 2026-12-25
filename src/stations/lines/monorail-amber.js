// The look of three monorail stations whose black platform floors have amber squares, orange and tan on the photos (Wikimedia Commons, only looked
// at, nothing taken from them), where the others have cream ones: MR3 Maharajalela, MR7 Raja Chulan and MR11 Titiwangsa. The rest is the look
// of the line, see monorail.js and docs/handover/lines-monorail.md.

import { monorail } from './monorail.js';

export default {
  ...monorail({ squares: 0xd9a24a }),
  codes: ['MR3', 'MR7', 'MR11'],
};
