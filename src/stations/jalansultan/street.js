// The ground of Jalan Sultan on the side of the houses, and what stands on it. The pavements lie where `floors` of SITES in shared/stations.js takes away those of the city.

import { KIND } from '../../world/build.js';
import { UP, lay, sides } from '../kit/ground.js';
import { facing } from '../kit/shapes.js';
import { BACK, FRONTS } from './plan.js';

const is = (v) => () => v, STEP = 0.16; // metres: so much higher the walkway of house 1 lies than the pavement
// How far the pavement goes from the fronts, x metres along them: before house 1, the houses 2 to 4, and from the gap to the gate. It ends below the kerb stones, 0.33 m from the road.
export const EDGE = (x) => 2.84 - 0.0079 * x, PAIR_EDGE = (x) => Math.min(2.53 + 0.0646 * x, 3.63 + 0.0235 * x), ROW_EDGE = (x) => 2.21 + 0.0277 * x;
export const PAIR = [FRONTS[2][0], FRONTS[4][1]];

export function* far(t) {
  const { b } = t;
  facing(t, FRONTS[1], (o) => {
    b.use(0x8b8a87, KIND.stone, { night: 0.3 });
    lay(o, 0, 24, is(0.1), EDGE, UP, { scale: 1.3 });
    b.use(0xb3ad9f, KIND.concrete, { night: 0.3 });
    sides(o, 0, 24, is(-BACK.corner), EDGE);
    // The walkway, a step higher.
    b.use(0xb9a98c, KIND.tile, { night: 0.4 });
    lay(o, 0.37, 24.24, is(-BACK.corner), is(0.1), UP + STEP, { scale: 1.6 });
    sides(o, 0.37, 24.24, is(-BACK.corner), is(0.1), UP + STEP);
  });
  yield;
  facing(t, PAIR, (o) => {
    b.use(0x8b8a87, KIND.stone, { night: 0.3 });
    lay(o, 0, o.wide, is(-BACK.pair), PAIR_EDGE, UP, { scale: 1.3 });
    b.use(0xb3ad9f, KIND.concrete, { night: 0.3 });
    sides(o, 0, o.wide, is(-BACK.pair), PAIR_EDGE);
  });
  yield;
}

export function* near(t) {
  if (t.plain) return;
  yield;
}
