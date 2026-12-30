// The ground of Jalan Sultan on the side of the houses, and what stands on it. The pavements lie where `floors` of SITES in shared/stations.js takes away those of the city.

import { KIND } from '../../world/build.js';
import { UP, lay, sides } from '../kit/ground.js';
import { facing } from '../kit/shapes.js';
import { BACK, FRONTS, local } from './plan.js';

const is = (v) => () => v, STEP = 0.16; // metres: so much higher the walkway of house 1 lies than the pavement
// How far the pavement goes from the fronts, x metres along them: before house 1, the houses 2 to 4, and from the gap to the gate. It ends below the kerb stones, 0.33 m from the road.
export const EDGE = (x) => 2.84 - 0.0079 * x, PAIR_EDGE = (x) => Math.min(2.53 + 0.0646 * x, 3.63 + 0.0235 * x), ROW_EDGE = (x) => 2.21 + 0.0277 * x;
export const PAIR = [FRONTS[2][0], FRONTS[3][1]];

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
    const at = local(PAIR, FRONTS[3][0])[0], [from, to] = [at + 0.3, at + 17], back = is(-2.2), inner = (x) => (x < at ? -BACK.pair : 0.02);
    b.use(0x8b8a87, KIND.stone, { night: 0.3 });
    lay(o, 0, at, is(-BACK.pair), PAIR_EDGE, UP, { scale: 1.3 });
    lay(o, at, o.wide, is(0.02), PAIR_EDGE, UP, { scale: 1.3 });
    b.use(0xb3ad9f, KIND.concrete, { night: 0.3 });
    sides(o, 0, o.wide, inner, PAIR_EDGE);
    // The walkway of the houses 3 and 4 lies a step higher: pale tiles, then red ones.
    for (const [x0, x1, color] of [[from, at + 4.6, 0xb7b0a8], [at + 4.6, to, 0x9a5f49]]) {
      b.use(color, KIND.tile, { night: 0.4 });
      lay(o, x0, x1, back, is(0.02), UP + STEP, { scale: 1.9 });
    }
    b.use(0xa9a196, KIND.concrete, { night: 0.35 });
    sides(o, from, to, back, is(0.02), UP + STEP);
  });
  yield;
}

export function* near(t) {
  if (t.plain) return;
  yield;
}
