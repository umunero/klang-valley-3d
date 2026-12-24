// Along the monorail: the long boards below its beams, and the screens round its columns at the crossing.

import { KIND } from '../../world/build.js';
import { board, boardAcross, standing } from '../parts.js';
import { DARK, screen } from './helpers.js';

// Long boards along the two beams of the monorail, beside the trains and below them.
const BEAMS = [[[-28.5, 1261, 61.6], [-33.5, 1246.4, 61.6], [-39.9, 1227.6, 61.4], [-45.9, 1208.6, 61.3]], [[-23, 1264, 61.6], [-29.6, 1245.2, 61.4], [-36, 1226.4, 61.2], [-42, 1207.4, 61.1]]];
export function ribbons(t) {
  BEAMS.forEach((line, i) => screen(t, 'ribbon', line.map(([x, z]) => [x, z]), i ? [-60, 1236] : [0, 1236], 58.1, 60.3, { out: 0.75, deep: 0.25, edge: 0.12 }));
}

// The columns of the monorail at the crossing get screens all around, above the heads. The columns themselves are in the map.
// [x, z, the way of the line, height].
export const COLUMNS = [[-28.2, 1244.54, -1.91, 7.4], [-36.25, 1215.9, -1.89, 6.7], [-18.95, 1273.2, -1.89, 8.1]];
export function wraps(t) {
  COLUMNS.forEach(([x, z, turn, top], i) => standing(t, x, t.ground(x, z), z, turn, (o) => {
    const a = 0.8, c = 1.3;
    o.b.use(DARK, KIND.paint, { night: 0.5 }).box(-a, a, -0.4, 2.7, -a, a, 'xXzZ').box(-c, c, 2.7, top, -c, c, 'xXyYzZ');
    const low = 2.95, high = top - 0.25, w = c * 0.93;
    for (const to of [-1, 1]) {
      const d = to * (c + 0.03);
      boardAcross(o, i % 2 ? 'cube' : 'festive', d, low, 0, w * 2, high - low, to);
      board(o, i % 2 ? 'festive' : 'cube', [[-w * to, low, d], [w * to, low, d], [w * to, high, d], [-w * to, high, d]]);
    }
  }));
}
