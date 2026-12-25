// Kepong Baru (PY10), the platform: the seats are red blocks with amber ones behind them (a photo of the platform on Wikimedia Commons,
// only looked at). The rest is the look of the Putrajaya Line.

import PY, { seatBlocks } from './putrajaya.js';

export default { ...PY, codes: ['PY10'], platform: { ...PY.platform, stands: seatBlocks(0xc8302f, 0xe8a317) } };
