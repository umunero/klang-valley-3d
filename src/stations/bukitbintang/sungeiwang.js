// Sungei Wang: golden plates full of small holes, and pale green glass where the name hangs.

import { KIND } from '../../world/build.js';
import { clad, nameOn } from '../parts.js';

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.
export const PICTURES = {};

const SUNGEI = [[-30.1, 1366.8], [-26, 1371], [-21.4, 1379.7], [-18.2, 1388.5], [-9.1, 1406], [2.2, 1438.2], [6.3, 1446.8], [17, 1478.9]];

// Sungei Wang: golden plates full of small holes, and pale green glass where the name hangs.
export function sungei(t, street) {
  const y = street([...SUNGEI, [-82.7, 1554.7], [-158.4, 1458.2], [-33.7, 1362.2]]);
  const inside = [-35, 1438], gold = (n) => [0xc79a33, 0xb5872a, 0xd6ae4c, 0xa87c28, 0xcfa440][(n * 7) % 5];
  clad(t, SUNGEI.slice(0, 4), inside, y + 9.2, [{ to: y + 10, color: 0xe6e6e0, kind: KIND.paint, night: 0.5, out: 0.9 }, { to: y + 25.4, color: 0xa9cfc2, kind: KIND.glass, night: 0.4, lit: 0.08 }, { to: y + 26.2, color: 0xe6e6e0, kind: KIND.paint, night: 0.4, out: 0.2 }], { panel: 3 });
  clad(t, SUNGEI.slice(3), inside, y + 9.2, [{ to: y + 10, color: 0xe6e6e0, kind: KIND.paint, night: 0.5, out: 0.4 }, { to: y + 15.5, color: gold, kind: KIND.louver, night: 0.45, lit: 0.05 }, { to: y + 21, color: (n) => gold(n + 3), kind: KIND.louver, night: 0.45, lit: 0.05 }, { to: y + 27, color: (n) => gold(n + 1), kind: KIND.louver, night: 0.45, lit: 0.05 }, { to: y + 27.8, color: 0xe6e6e0, kind: KIND.paint, night: 0.4, out: 0.2 }], { panel: 3 });
  nameOn(t, 'sungei', [-26, 1371], [-21.4, 1379.7], inside, y + 17.5, 9.4, 3, { off: 0.8, color: 0xa9cfc2 });
  nameOn(t, 'sungei', [-9.1, 1406], [2.2, 1438.2], inside, y + 18, 19, 6, { off: 0.8, color: 0xbfe0d2 });
}
