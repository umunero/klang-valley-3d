// Suria KLCC from the side of Jalan Ampang, at the head of the two street stairs: the dark canopy over the covered drive, the doors
// under it, the big screen above and the name on the roof. Where the canopy stands is the roof of OpenStreetMap (way 567789248,
// 20 m by 25 m, with the covered road Persiaran Petronas under it, looked up on 25 December 2026). Its shape, its height and the
// rest are read off Street View (November 2018, July 2019, June 2024) and are good to about a metre or two: the canopy is a flat
// slab of dark panels about 8.6 m above the road, on stainless steel columns, with long slots of light in its ceiling. The white
// sail on green columns of an old photo (2008) is not there any more. The map's own roof is left out in shared/stations.js.

import { KIND } from '../../world/build.js';
import { DOWN, flat } from '../../world/fronts.js';
import { board } from '../parts.js';
import { wheel, write } from '../../landmarks/suria.js';

// The canopy and the wall of Suria behind it, in metres of the world; the doors stand on the axis x = MID.
export const CANOPY = { x0: 98, x1: 118, z0: -81.7, z1: -56.5, mid: 108, high: 8.6 };
// Stainless steel columns: x, z, radius. Two at the front corners, four along the wall of the mall (the two in the middle stand
// at the doors). Where exactly: by eye, from the photos.
export const COLUMNS = [[98.9, -79.6, 0.4], [117.1, -79.6, 0.4], [99.2, -58.8, 0.38], [103, -58.8, 0.33], [113, -58.8, 0.33], [116.8, -58.8, 0.38]];
// The screen on the wall, in metres from the ground.
const SCREEN = { x0: 94.5, x1: 134.5, y0: 12.5, y1: 21.2 };
const LIGHT = [0x9aa6ee, 0xb9a8ec, 0xa3c3ee, 0xc9b6ea, 0x94a4e2, 0xb0b8f0, 0xa9a2e6, 0xbfd0f0];

function column(t, x, z, r, top) {
  const { b, plain } = t, y = t.ground(x, z);
  b.use(0xa2aaaf, KIND.steel, { night: 0.6 }).tube([x, y - 0.2, z], [x, top, z], r, r, plain ? 8 : 14, true);
  if (!plain) b.use(0x6f777c, KIND.steel, { night: 0.5 }).tube([x, y - 0.2, z], [x, y + 0.35, z], r + 0.07, r + 0.07, 14, true);
  const ring = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
  ring.forEach(([x0, z0], i) => t.wall(x0, z0, ...ring[(i + 1) % 4], y - 0.5, top));
}

export function* entrance(t) {
  const { b, plain } = t, { x0, x1, z0, z1, mid, high } = CANOPY, gy = t.ground(mid, -69), under = gy + high, top = under + 0.6;
  // The canopy: a dark slab with a heavier edge at the front, and under it dark panels with slots of light along the drive.
  b.use(0x40454a, KIND.paint, { night: 0.25 }).box(x0, x1, under, top, z0, z1, 'xXYzZ');
  b.use(0x4d5359, KIND.paint, { night: 0.25 }).box(x0 - 0.1, x1 + 0.1, under - 0.2, top + 0.15, z0 - 0.15, z0 + 0.2, 'xXyYzZ');
  b.use(0x5b6167, KIND.panel, { night: 0.9, lit: 0.16 });
  flat(b, [[x0, under, z0 + 0.2], [x1, under, z0 + 0.2], [x1, under, z1], [x0, under, z1]], DOWN);
  b.use(0xfff0d2, 0, { glow: 0.85 });
  for (const x of plain ? [mid] : [mid - 5.5, mid, mid + 5.5]) flat(b, [[x - 0.17, under - 0.02, z0 + 0.7], [x + 0.17, under - 0.02, z0 + 0.7], [x + 0.17, under - 0.02, z1 - 0.3], [x - 0.17, under - 0.02, z1 - 0.3]], DOWN);
  if (!plain) {
    b.use(0x9fa9ae, 0, { glow: 0.08 });
    for (const x of [mid - 8.4, mid + 8.4]) flat(b, [[x - 0.7, under - 0.02, z0 + 0.7], [x + 0.7, under - 0.02, z0 + 0.7], [x + 0.7, under - 0.02, z1 - 0.3], [x - 0.7, under - 0.02, z1 - 0.3]], DOWN);
  }
  yield;
  for (const [x, z, r] of COLUMNS) column(t, x, z, r, under);

  // The doors: a front of glass with warm light, a grey wall over it with the name, and a white beam over all, as under the canopy.
  yield;
  const front = z1 - 0.12;
  b.use(0xf1dcb0, 0, { glow: 0.3 }).box(mid - 3.8, mid + 3.8, gy + 0.1, gy + 3.5, front - 0.02, front, 'z');
  b.use(0x6d7377, KIND.steel, { lit: 0.05 });
  for (const x of [-3.8, -1.9, 0, 1.9, 3.8]) b.box(mid + x - 0.05, mid + x + 0.05, gy, gy + 3.65, front - 0.12, front, 'xXzZ');
  b.box(mid - 3.85, mid + 3.85, gy + 3.5, gy + 3.65, front - 0.12, front, 'xXyYzZ');
  b.use(0x5c6266, KIND.panel, { night: 0.5, lit: 0.04 }).box(mid - 4.6, mid + 4.6, gy + 3.65, gy + 6.4, z1 - 0.15, z1, 'xXyzZ');
  b.use(0xe9e8e4, KIND.panel, { night: 0.6, lit: 0.06 }).box(mid - 5.6, mid + 5.6, gy + 6.4, gy + 7.2, z1 - 1.8, z1, 'xXyYzZ');
  b.use(0xfff0d0, 0, { glow: 0.7 });
  flat(b, [[mid - 5.2, gy + 6.38, z1 - 1.5], [mid + 5.2, gy + 6.38, z1 - 1.5], [mid + 5.2, gy + 6.38, z1 - 0.9], [mid - 5.2, gy + 6.38, z1 - 0.9]], DOWN);
  // The name plate, as the reader sees it: bottom left, bottom right, top right, top left (he looks south, so west is to the right).
  const pl = mid + 1.7, pr = mid - 1.7, pz = z1 - 0.17;
  board(t, 'suriaPlate', [[pl, gy + 4.35, pz], [pr, gy + 4.35, pz], [pr, gy + 4.93, pz], [pl, gy + 4.93, pz]]);

  // The big screen on the wall: bands of soft colour, as a screen that shows something, in a dark frame.
  yield;
  const { x0: sx0, x1: sx1, y0: sy0, y1: sy1 } = SCREEN, sz = z1 - 0.34, n = plain ? 2 : LIGHT.length, step = (sx1 - sx0) / n;
  b.use(0x1b1d20, KIND.paint, { night: 0.3 }).box(sx0 - 0.3, sx1 + 0.3, gy + sy0 - 0.3, gy + sy1 + 0.3, sz, z1, 'xXyYz');
  for (let i = 0; i < n; i++) {
    b.use(LIGHT[(i * (plain ? 3 : 1)) % LIGHT.length], 0, { glow: 0.5 });
    flat(b, [[sx1 - i * step, gy + sy0, sz - 0.06], [sx1 - (i + 1) * step, gy + sy0, sz - 0.06], [sx1 - (i + 1) * step, gy + sy1, sz - 0.06], [sx1 - i * step, gy + sy1, sz - 0.06]], [0, 0, -1]);
  }

  // The name on the roof: a purple wheel over grey letters, both on the axis of the doors. The letters stand a little in front.
  yield;
  const zs = z1 - 1.6, wheelY = gy + 33.2, letterY = gy + 28.9;
  wheel(b, (x, y) => [mid - x, wheelY + y, zs], [0, 0, -1], 1.03);
  b.use(0xa9afb3, KIND.steel, { night: 0.8 });
  write(b, 'SURIA KLCC', 0.347, (x, y) => [mid - x, letterY + y, zs - 0.25], 0.2);
  b.use(0x6d7377, KIND.steel, { night: 0.5 }).box(mid - 8.6, mid + 8.6, gy + 28.55, gy + 28.7, zs - 0.12, zs + 0.12, 'xXyYzZ');
}
