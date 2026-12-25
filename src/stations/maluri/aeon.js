// AEON Maluri: the New Wing beside Jalan Cheras and Jalan Jejaka, with the name in magenta letters on a white block. First version: one skin over
// all walls of the map's outline (pale panels over a dark ground floor) and the name on the south front. Photos of Wikimedia Commons (looked at
// on 25 December 2026): "a large pale box with a taller square tower at the corner, the name in magenta at the top".

import { KIND } from '../../world/build.js';
import { nameOn } from '../parts.js';
import { wrap } from './wrap.js';

// The outline of the New Wing as the city has it (OpenStreetMap way 1060208538, 25 December 2026).
export const NEW_WING = [[1828.1, 3618.8], [1814.4, 3626.6], [1817, 3631.1], [1775.2, 3655.3], [1753.6, 3618.4], [1760.7, 3613.3], [1754.4, 3602.5], [1746.5, 3606.9],
  [1719.2, 3559.3], [1718.9, 3557.5], [1719.7, 3555.8], [1721, 3554.4], [1724.8, 3552.5], [1723.2, 3550.3], [1723.1, 3548.9], [1725.3, 3546.3], [1766.3, 3511.7],
  [1796.7, 3564.4], [1784.8, 3571.2], [1794.5, 3587.7], [1805.4, 3579.5]];

export const boards = {
  aeon: { text: 'AEON', ink: '#c4177c', back: '#f4f4f2', w: 640, h: 170, weight: 800 },
};

export function* aeon(t) {
  const y = Math.min(...NEW_WING.map(([x, z]) => t.ground(x, z))) - 0.3, top = y + 24.3;
  wrap(t, NEW_WING, y, [
    { to: y + 5.5, color: 0x565b61, kind: KIND.paint, night: 0.5, lit: 0.04, glow: 0.1 },
    { to: top, color: (n) => (n % 5 === 2 ? 0xd0d4d8 : 0xe2e5e7), kind: KIND.panel, night: 0.3, lit: 0.03, out: 0.1 },
  ], { panel: 4, off: 0.5 });
  yield;
  // The name on the south front, over the car park.
  nameOn(t, 'aeon', NEW_WING[3], NEW_WING[2], [1780, 3600], y + 14, 17, 4.5, { s: 0.5, off: 0.5, color: 0xe9e9e6 });
  yield;
}

// Small things close by: the doors, the paving to them, signs. Not made yet.
export function* aeonNear() {}
