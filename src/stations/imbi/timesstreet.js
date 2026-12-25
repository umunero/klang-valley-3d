// Berjaya Times Square: small things at the foot of the front. Only built close by. See docs/places/timessquare.md.

import { KIND } from '../../world/build.js';
import { front, mix } from '../../world/fronts.js';
import { C, footAt, pier } from './timesparts.js';
import { BAYS, FRONT, PORCH, at, pilaster } from './timesplan.js';

const IN = 6.5; // how deep the porch is, as in timesfront.js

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

  // A warm light at the foot of every pilaster, shining up the stone at night.
  if (plain) return;
  b.use(C.lamp, KIND.paint, { glow: 0.9, night: 0.5 });
  for (let k = 0; k <= BAYS; k++) {
    const s = pilaster(k);
    pier(b, w, s - 0.3, s + 0.3, gr(s), gr(s) + 0.3, 0.45, 0.8, 3);
  }
}
