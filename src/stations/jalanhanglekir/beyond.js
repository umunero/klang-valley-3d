// Beyond Jalan Tun H.S. Lee: the red and white corner house that closes the view along the street. Two photos show it from far, from its first floor on. Its shops below are not known: they stay as the
// city draws them. The windows of its long side follow those that one sees at its near end.

import { KIND } from '../../world/build.js';
import { facing, ledge, local, opening, pane, plate, strip } from '../kit/shapes.js';
import { FRONTS, rise } from './plan.js';

const RED = 0x9a3a2a, BRICK = 0x935040, PALE = 0xb0aea6, WHITE = 0xcfccc3, GLASS = 0x2b2f31;
const OUT = 0.14, MEET = 0.09, FOOT = 4.05, TOP = 14.8, ROOF = 15.9; // metres: how far its walls stand before those of the city, and how much longer they are therefore where they meet
const ROWS = [[5.34, 7.12], [8.86, 10.6], [12.55, 14.2]], BANDS = [[FOOT, 5.3], [7.6, 8.82], [11.1, 12.5]]; // the windows of the long side, the red bands below them
const plaster = (b, color, tint = 0.8, night = 0.2) => b.use(color, KIND.plaster, { night, tint });

export function* far(t) {
  facing(t, FRONTS[12], corner, rise(FRONTS[12], t.ground));
  facing(t, FRONTS[13], side, rise(FRONTS[13], t.ground));
}

function window(o, x0, x1, y0, y1, up, level = [], room = 0) {
  pane(o, { x0, x1, y0, y1, z: OUT + (o.plain ? 0.014 : -0.07), side: 0.07, frame: WHITE, glass: GLASS, bars: [up, level], bar: 0.06, room });
}

// The cut corner: pale below, one white band, over it a red wall with a wide window. And the edge of the roof round all sides.
function corner(o) {
  const { b, plain, wide: w } = o, wide = [0.79, 4.62, 12.55, 14.2], small = [3.7, 4.85, 8.95, 10.35], x1 = w + MEET, deep = { z: OUT, deep: 0.08 };
  plaster(b, PALE);
  plate(b, [[0, FOOT], [x1, FOOT], [x1, BANDS[2][0]], [0, BANDS[2][0]]], plain ? [] : [opening(...small)], deep);
  window(o, ...small, [0.5]);
  plaster(b, RED, 0.6);
  plate(b, [[0, BANDS[2][1]], [x1, BANDS[2][1]], [x1, TOP], [0, TOP]], plain ? [] : [opening(...wide)], deep);
  window(o, ...wide, [0.25, 0.5, 0.75], plain ? [] : [0.76], 0.3);
  plaster(b, WHITE, 0.7, 0.22).box(0, x1, ...BANDS[2], 0, OUT + 0.1, 'xXyYZ').box(0, x1, 7.55, 8.5, 0, OUT + 0.06, 'xXyYZ');
  const line = [[-1656.6, 1481], ...FRONTS[12], FRONTS[13][1], [-1620.3, 1485.3]].map((p) => local(FRONTS[12], p));
  ledge(b, line, [[0, TOP - 0.03, 0.55], [0.45, TOP + 0.04, 0.75], [0.45, 15.2, 1.05], [0.3, 15.2, 1]]);
  ledge(b, line, [[0, FOOT - 0.1, 0.5], [0.22, FOOT - 0.08, 0.7], [0.22, FOOT + 0.02, 1], [OUT, FOOT + 0.02, 1]]);
  plaster(b, RED, 0.6);
  ledge(b, line, [[0.32, 15.19, 0.85], [0.32, ROOF, 1], [-0.3, ROOF, 0.9]]);
}

function side(o) {
  const { b, plain, wide: w } = o, n = 8, step = w / n, list = ROWS.flatMap(([y0, y1]) => Array.from({ length: n }, (_, i) => [i * step + 0.6, (i + 1) * step - 0.6, y0, y1]));
  plaster(b, PALE);
  plate(b, [[-MEET, FOOT], [w, FOOT], [w, TOP], [-MEET, TOP]], plain ? [] : list.map((at) => opening(...at)), { z: OUT, deep: 0.08 });
  if (plain) {
    b.use(GLASS, KIND.room, { night: 0.1 });
    for (const at of list) strip(b, ...at, OUT + 0.014, 1, 0.85);
  } else for (const [i, at] of list.entries()) window(o, ...at, [1 / 3, 2 / 3], [], i % 5 === 2 ? 0.5 : 0);
  plaster(b, BRICK, 0.8, 0.18);
  for (const [i, [y0, y1]] of BANDS.entries()) b.box(i === 2 ? 0.02 : -MEET, w, y0, y1, 0, OUT + 0.05, 'xXyYZ'); // the highest one ends at the white band of the corner
}
