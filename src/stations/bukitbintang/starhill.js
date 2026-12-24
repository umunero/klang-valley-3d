// The Starhill: a round corner of warm glass below, and above it plates that stand out like a cut stone.

import { KIND } from '../../world/build.js';
import { flat, mix } from '../../world/fronts.js';
import { clad, nameOn } from '../parts.js';
import { outside, round } from './helpers.js';

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.
export const PICTURES = {};

const STARHILL = [[180, 1136], [174, 1127], [173, 1124], [175, 1121], [178, 1120], [180, 1118], [181, 1114], [184, 1110], [186, 1107], [189, 1106]];

// The Starhill: a round corner of warm glass below, and above it plates that stand out like a cut stone.
export function starhill(t, street) {
  const y = street(STARHILL);
  const inside = [215, 1150], line = round(STARHILL, 0), { b, plain } = t, s = outside(line, inside, 0.6);
  clad(t, line, inside, y + 4.6, [{ to: y + 5.4, color: 0xf0ede6, kind: KIND.paint, night: 0.6, lit: 0.1, out: 1.6 }, { to: y + 10.4, color: (k) => [0x9a7a4c, 0x5d4c36, 0xb08d58][k % 3], kind: KIND.glass, night: 0.6, lit: 0.22, out: 0.4 }, { to: y + 11.2, color: 0xf0ede6, kind: KIND.paint, night: 0.6, lit: 0.1, out: 1.8 }], { panel: 2 });
  const n = plain ? 5 : 11, rows = [11.2, 16.5, 22, 28], long = s.at.length - 1;
  const spot = (i, r) => {
    const v = Math.min(long, Math.max(0, ((i + (r % 2 ? 0.5 : 0)) / n) * long)), k = Math.min(long - 1, Math.floor(v)), o = s.outs[k], lean = [1.9, 0.5, 2.3, 0.7][(i + r * 3) % 4];
    return [mix(s.at[k][0], s.at[k + 1][0], v - k) + o[0] * lean, y + rows[r], mix(s.at[k][1], s.at[k + 1][1], v - k) + o[2] * lean];
  };
  const tones = [0xd5d8dc, 0x9aa0a8, 0x5c636c, 0xb9bec5, 0x7a828b, 0xe6e8ea];
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
    const o = s.outs[Math.min(long - 1, Math.floor(((i + 0.5) / n) * long))], [a, c, d, e] = [spot(i, r), spot(i + 1, r), spot(i, r + 1), spot(i + 1, r + 1)];
    for (const [k, tri] of (r % 2 ? [[a, c, e], [a, e, d]] : [[a, c, d], [c, e, d]]).entries()) {
      b.use(tones[(i * 5 + r * 3 + k * 2) % 6], KIND.panel, { night: 0.35, lit: 0.03 });
      flat(b, tri, o);
    }
  }
  nameOn(t, 'starhill', [173, 1124], [184, 1110], inside, y + 11.6, 13, 1.8, { off: 3.6, color: 0x4a4f55 });
}
