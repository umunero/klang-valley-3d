// Sri Delima (PY12), the platform: the seats are blue blocks with yellow ones behind them (a photo of the platform on Wikimedia Commons,
// only looked at). The rest is the look of the Putrajaya Line.

import PY, { seatBlocks } from './putrajaya.js';

export default { ...PY, codes: ['PY12'], platform: { ...PY.platform, stands: seatBlocks(0x1f4fb0, 0xf2b705) } };
