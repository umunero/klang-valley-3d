// Berjaya Times Square: small things at the foot of the front. Only built close by. See docs/places/timessquare.md.

import { KIND } from '../../world/build.js';
import { flat, front, mix } from '../../world/fronts.js';
import { C, footAt, ledge, pier } from './timesparts.js';
import { BAYS, FRONT, PORCH, PORCH_DEEP as IN, at, pilaster } from './timesplan.js';

// The strip of hedge between the pavement and the road, 13.2 m out: [from, to] metres along the front. The gaps are where paths cross, and
// at the pillar of the screen. See docs/places/timessquare.md.
export const HEDGE = [[46, 62], [64, 80], [82, 96], [100, 111], [120, 140]];
export const HEDGE_O = 13.2;

export function* street(t) {
  const { b, plain } = t, w = front(at(0, 0), at(FRONT, 0)), gr = (s) => footAt(t, w, s), [p0, p1] = PORCH.map(pilaster);

  // Round bollards of dark steel in front of the porch, 4.5 m from the wall, and a small wall for each so that nobody walks through.
  b.use(0x3d4348, KIND.steel, { night: 0.4 });
  const n = plain ? 5 : 9;
  for (let k = 0; k < n; k++) {
    const [x, , z] = w.at(mix(p0, p1, k / (n - 1)), 0, 4.5), y = t.ground(x, z);
    b.tube([x, y - 0.05, z], [x, y + 0.9, z], 0.11, 0.11, plain ? 5 : 8, true);
    t.wall(x - 0.11, z, x + 0.11, z, y - 0.5, y + 1);
  }

  // The glass doors: dark posts and bars in front of the picture of the lobby.
  const a0 = p0 + 1, a1 = p1 - 1, doors = Math.round((a1 - a0) / 6.5), tall = (a1 - a0) / doors / 1.2308;
  b.use(0x1e2327, KIND.steel, { night: 0.4 });
  for (let k = 0; k <= doors * 2; k++) {
    const s = mix(a0, a1, k / (doors * 2));
    pier(b, w, s - 0.06, s + 0.06, gr(s) + 0.1, gr(s) + 0.1 + tall, -IN + 0.06, -IN + 0.2, 3);
  }
  for (const h of [2.4, tall - 0.1]) pier(b, w, a0, a1, gr(a0) + h, gr(a0) + h + 0.12, -IN + 0.06, -IN + 0.2, 0);
  yield;

  // The hedge: a low box of leaves on a kerb. People walk round it through the gaps.
  for (const [s0, s1] of HEDGE) {
    const [x0, , z0] = w.at(s0, 0, HEDGE_O), [x1, , z1] = w.at(s1, 0, HEDGE_O), y0 = gr(s0), y1 = gr(s1);
    b.use(0x8a8781, KIND.concrete, { night: 0.4 });
    ledge(b, w, s0, s1, [y0 - 0.2, y1 - 0.2], [y0 + 0.15, y1 + 0.15], HEDGE_O - 0.5, HEDGE_O + 0.5);
    b.use(0x3f6f35, KIND.cloth, { night: 0.25 });
    ledge(b, w, s0, s1, [y0 + 0.15, y1 + 0.15], [y0 + 0.85, y1 + 0.85], HEDGE_O - 0.35, HEDGE_O + 0.35);
    if (!plain) for (const [s, dir] of [[s0, -1], [s1, 1]]) {
      const y = dir < 0 ? y0 : y1;
      flat(b, [w.at(s, y + 0.15, HEDGE_O - 0.35), w.at(s, y + 0.15, HEDGE_O + 0.35), w.at(s, y + 0.85, HEDGE_O + 0.35), w.at(s, y + 0.85, HEDGE_O - 0.35)], [w.along[0] * dir, 0, w.along[2] * dir]);
    }
    t.wall(x0, z0, x1, z1, Math.min(y0, y1) - 0.5, Math.max(y0, y1) + 1);
  }
  yield;

  // A warm light at the foot of every pilaster, shining up the stone at night.
  if (plain) return;
  b.use(C.lamp, KIND.paint, { glow: 0.9, night: 0.5 });
  for (let k = 0; k <= BAYS; k++) {
    const s = pilaster(k);
    pier(b, w, s - 0.3, s + 0.3, gr(s), gr(s) + 0.3, 0.45, 0.8, 3);
  }
}
