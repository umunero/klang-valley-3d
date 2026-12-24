// The bus hub under the LRT viaduct (HAB Pasar Seni): the bays with their boards, and what stands around them.
// `boards` are merged into the boards of the station. BAYS are from OpenStreetMap: [board, x, z, turn].

import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';
import { boardAcross, standing } from '../parts.js';

export const boards = {
  // One board for each bay, with the lines that stop there.
  bayB1: { lines: [['B', 'B1-B2: 750', null], ['B', 'B3-B4: 751', null]], w: 420, h: 150, back: '#1d4f91' },
  bayC: { lines: [['C', 'C1-C3: 640, 650', null]], w: 420, h: 90, back: '#1d4f91' },
  bayD: { lines: [['D', 'D1-D6: 772, 780', null]], w: 420, h: 90, back: '#1d4f91' },
  bayE: { lines: [['E', 'E1-E3: 600', null]], w: 420, h: 90, back: '#1d4f91' },
  bayF: { lines: [['F', 'Bay F', null]], w: 420, h: 90, back: '#1d4f91' },
  buses: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
};

export const BAYS = [['bayB1', -1816.4, 1689.5, 0], ['bayC', -1785, 1718, Math.PI], ['bayD', -1814, 1777, 0], ['bayE', -1799, 1830, Math.PI], ['bayF', -1874, 1663, 0]];

// What stands at the bays (called by the near part of the station).
export function* hub(t) {
  for (const [name, x, z, turn] of t.plain ? BAYS.slice(0, 2) : BAYS) {
    standing(t, x, t.ground(x, z), z, turn, (o) => {
      o.b.use(0x4b545c, KIND.steel, { night: 0.5 }).tube([0, -0.3, 0], [0, 3.1, 0], 0.05, 0.05, 8);
      o.b.use(0x1b1e22, 0, { night: 0.3 }).box(-0.03, 0.03, 2.1, 3.2, -0.62, 0.62);
      const h = name === 'bayB1' ? 1.1 : 0.62;
      for (const k of [-1, 1]) boardAcross(o, name, k * 0.04, 3.1 - h, 0, 1.2, h, k);
      o.wall(-0.06, 0, 0.06, 0, -0.5, 3);
    });
  }
}
