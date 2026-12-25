// Miharja (AG12) and Pandan Jaya (AG14): the hall is a pale building at street level with banks of louvred windows between white posts,
// as in the photos of their entrances on Wikimedia Commons (only looked at, nothing taken from them). At the other old stations the
// windows are clear glass.

import AG from './ampang.js';
import { KIND } from '../../world/build.js';

const { lines: _line, ...OLD } = AG;

const LOUVRE = 0xd3d8da, HALL = { night: 0.8 };

export default {
  ...OLD,
  codes: ['AG12', 'AG14'],
  inside: {
    ...AG.inside,
    // The usual wall, and over its glass a bank of louvres in every field between the posts (inside the posts, so no face lies in
    // the plane of another).
    *walls(t, facts) {
      yield* AG.inside.walls(t, facts);
      const { wide, high, door, end } = facts;
      if (door || end) return;
      const x = wide / 2, n = Math.max(1, Math.round(wide / 2.4));
      t.b.use(LOUVRE, KIND.louver, HALL);
      for (let i = 0; i < n; i++) t.b.box(-x + (wide * i) / n + 0.06, -x + (wide * (i + 1)) / n - 0.06, 0.97, high - 0.33, 0.03, 0.09, 'zZ');
    },
  },
};
