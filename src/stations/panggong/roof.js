// The tile roofs of the low houses of Jalan Panggong: a slope to the street, one behind it, boards below the eaves, the ends of the walls between two houses.

import { KIND } from '../../world/build.js';
import { eaves, soft, strip, tiles } from '../kit/shapes.js';

// x0, x1: from where to where. eave: { out, y }, the lower edge before the wall. ridge and rear: { back, y }, the top and the lower edge of the slope behind. wall: how high the
// wall below it is. tile, side: colours of the tiles and of the walls between the houses. free: where the wall of the right side stands, if one sees that side from below; whoever says so
// draws that wall.
export function roof(b, { x0, x1, eave, ridge, rear, wall, tile, side, boards = 0x4c2a24, free = 0 }) {
  const y = (z) => eave.y + ((z - eave.out) * (ridge.y - eave.y)) / (ridge.back - eave.out);
  tiles(b, x0, x1, eave.out, eave.y, ridge.back, ridge.y, tile);
  tiles(b, x0, x1, rear.back, rear.y, ridge.back, ridge.y, tile);
  b.use(boards, KIND.ribs, { night: 0.21 });
  soft(b, [[x0, wall - 0.02, 0], [x1, wall - 0.02, 0], [x1, eave.y - 0.17, eave.out], [x0, eave.y - 0.17, eave.out]], [0.55, 0.55, 0.95, 0.95]);
  b.use(boards, 0, { night: 0.18 });
  strip(b, x0, x1, eave.y - 0.17, eave.y, eave.out, 1.1, 1.1);
  b.use(0xcfc8bb, 0, { night: 0.1 }).box(x0, x1, ridge.y - 0.06, ridge.y + 0.09, ridge.back - 0.1, ridge.back + 0.1, free ? 'XYZz' : 'YZz');
  b.use(side, KIND.plaster, { night: 0.12, tint: 0.6 });
  // They reach 0.3 m below the eaves, behind the walls of the city and of the house beside it, or one looks in below them.
  for (const [x, turn] of free ? [[x0 + 0.02, true]] : [[x0 + 0.02, true], [x1 - 0.02, false]]) {
    const gable = [[x, wall - 0.3, 0], [x, rear.y - 0.35, rear.back], [x, ridge.y - 0.06, ridge.back], [x, y(0) - 0.05, 0]];
    b.face(turn ? [gable[0], gable[3], gable[2], gable[1]] : gable);
  }
  // The ends of the eaves, and what one sees below the tiles that stand out over a free side.
  b.use(boards, 0, { night: 0.18 });
  for (const [x, turn] of [[x0 + 0.01, true], [free ? x1 : x1 - 0.01, false]]) {
    const end = [[x, eave.y - 0.17, eave.out], [x, wall - 0.02, 0], [x, y(0) - 0.005, 0], [x, eave.y - 0.005, eave.out]];
    b.face(turn ? [...end].reverse() : end);
  }
  if (free) for (const [p, q] of [[[eave.y - 0.05, eave.out], [ridge.y - 0.05, ridge.back]], [[ridge.y - 0.05, ridge.back], [rear.y - 0.05, rear.back]]]) b.face([[free, ...p], [free, ...q], [x1, ...q], [x1, ...p]]);
}

// From close by: the round ends of the rows of tiles, and the rafters.
export function edge(o, { x0, x1, eave, ridge, wall, tile, rafters = 0x33231f }) {
  const { b, plain } = o;
  eaves(b, x0, x1, eave.out + 0.03, eave.y + 0.01, ridge.back, ridge.y, tile, { long: plain ? 0.2 : 0.8 });
  if (plain) return;
  b.use(rafters, 0, { night: 0.21 });
  for (let x = x0 + 0.14; x < x1; x += 0.42) b.beam([x, wall - 0.07, 0], [x, eave.y - 0.19, eave.out - 0.05], 0.07, 0.09);
}
