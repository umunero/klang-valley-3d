// The two stations of Masjid Jamek and the way between them, see place.js.

import { joined } from './place.js';

export { by, line, network, planner, stations, stop, terrain, world } from './place.js';
export const { low: KJ, high: AG, passage, boards, sight, looksInto } = joined('KJ13', 'AG7');
