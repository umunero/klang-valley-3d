// Sri Damansara Barat (PY06), the platform: the seats are orange blocks with blue ones behind them (a photo of the platform on Wikimedia
// Commons, only looked at). The rest is the look of the Putrajaya Line.

import PY, { seatBlocks } from './putrajaya.js';

export default { ...PY, codes: ['PY06'], platform: { ...PY.platform, stands: seatBlocks(0xe2561f, 0x2447b5) } };
