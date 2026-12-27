// AEON Taman Maluri, the Old Wing (OpenStreetMap way 1060208535; 19 corners, the map says 16 m). Looked at in photos of Street View (May and
// September 2024) and Wikimedia Commons on 26 December 2026:
//   - The long front along Jalan Jejaka (164 m): a huge white car park wall over a ground floor of timber slat shutters; three rows of dark
//     horizontal slots, staggered; a thin dark cap on top.
//   - The back (towards the loading bay and Lavile Road): dirty white walls over a brown ground floor, a dark grey band under the roof.
// The map has the wing as a plain box of 16 m from the middle of its ground (63.15); the skin goes up to the same height. The real wing is
// taller, about 18 to 21 m: with a `tall` of 20 for it in shared/stations.js the numbers below (OLD_TOP and the rows of slots) have to go up.

import { KIND } from '../../world/build.js';
import { UP, area } from '../../world/fronts.js';
import { OFF } from './aeon-new.js';
import { Skin, arrays, word } from './aeon-skin.js';

export const OLD_WING = [[1828.1, 3618.8], [1805.4, 3579.5], [1830.5, 3560.5], [1823.8, 3548.6], [1796.7, 3564.4], [1761.2, 3502.8], [1813.9, 3457.3], [1841.0, 3442.3],
  [1855.3, 3456.7], [1881.8, 3505.1], [1879.5, 3506.4], [1886.3, 3519.1], [1912.9, 3498.7], [1942.5, 3481.9], [1962.5, 3508.4], [1979.1, 3537.0], [1837.5, 3619.0],
  [1833.9, 3620.5], [1830.5, 3619.9]];

export const OLD_TOP = 63.4;
const C = { plinth: 0x8d8d88, timber: 0x73512f, white: 0xf0efec, cap: 0x3f4347, slot: 0x2b2e32, back: 0xb9b1a4, dirty: 0xe6e4de, band: 0x666b70 };

export function* oldWing(t) {
  const { b, plain } = t, k = new Skin(t, OLD_WING, { off: OFF, base: 100 }), side = (i) => k.sides[i], gr = (i, s) => k.ground(i, s);

  b.use(0x80858a, KIND.concrete, { night: 0.1 });
  area(b, OLD_WING, OLD_TOP - 0.12, UP);
  if (!plain) {
    // Dark panels on the roof, in rows along the long front.
    const f = side(15), [x0, , z0] = f.at(f.long - 10, 0, -20);
    arrays(t, OLD_WING, OLD_TOP - 0.06, [x0, z0], f.along.filter((_, i) => i !== 1).map((v) => -v), { rows: 3, count: 7, w: 15, d: 6, gap: 3.5 });
  }
  yield;

  // ---- the back: the north-west, north and north-east walls, and the notch of the outline ----
  const back = [
    { up: 0.7, color: C.plinth, kind: KIND.concrete, night: 0.3 },
    { up: 4.8, color: C.back, kind: KIND.paint, night: 0.3, lit: 0.03 },
    { to: OLD_TOP - 2.2, color: C.dirty, kind: KIND.concrete, night: 0.3, lit: 0.02 },
    { to: OLD_TOP, color: C.band, kind: KIND.paint, night: 0.3, out: plain ? 0 : 0.1 },
  ];
  // Wall 4 (towards the north corner) is the wall that both wings share, except for its last 10 m.
  k.run(4, side(4).long - 10.5, side(4).long, back, { panel: 6 });
  for (const i of [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]) k.run(i, 0, side(i).long, back, { panel: i === 9 ? 20 : 8 });
  yield;

  // ---- the long front along Jalan Jejaka (wall 15), and its three short walls at the west end ----
  const F = 15, long = side(F).long;
  const front = [
    { up: 0.6, color: C.plinth, kind: KIND.concrete, night: 0.3 },
    { up: 5.0, color: C.timber, kind: KIND.louver, night: 0.45, lit: 0.04 },
    { to: OLD_TOP - 0.7, color: C.white, kind: KIND.concrete, night: 0.3, lit: 0.03 },
    { to: OLD_TOP, color: C.cap, kind: KIND.paint, night: 0.3, out: plain ? 0 : 0.1 },
  ];
  k.run(F, 0, long, front, { panel: 8 });
  for (const i of [16, 17, 18]) k.run(i, 0, side(i).long, front, { panel: 20 });
  yield;
  if (!plain) {
    // Three rows of dark slots, a row shifted against the next; the name has its place near the west end.
    for (const [row, up, shift] of [[0, 6.8, 3], [1, 9.3, 11], [2, 11.8, 7]]) {
      for (let s = shift; s + 10 < long - 6; s += 17) {
        if (s + 10 > 134 && s < 150) continue;
        k.strip(F, s, s + 10, { up }, { up: up + 1.1 }, C.slot, KIND.paint, { o: 0.03, night: 0.4, lit: 0.12 });
      }
    }
    // Open shutters and doors at the foot: dark gaps in the timber, every 25 m.
    for (let s = 12; s < long - 8; s += 25) k.strip(F, s, s + 4.5, { up: 0.6 }, { up: 4.2 }, 0x24201c, KIND.paint, { o: 0.03, lit: 0.08 });
  }
  const h = 3.4, y0 = (s) => gr(F, s) + 7;
  word(b, (u, v) => k.at(F, 148.3 - u, y0(143) + v, OFF + 0.17), side(F).out, 'AEON', h, { plain });
  yield;
}
