// The lid of the hall of a raised monorail station, for the decks of MR1 to MR11 (the folder is not a station: stations/index.js only loads *.js in the
// folder above). The monorail has one beam for each track and nothing between them, so from above one would look through the track into the hall. A slab
// of concrete closes it under the beams, from the edge of one platform to the edge of the other (at an end station to the far edge of the hall), as long
// as the hall, in pieces of 6 m so that it follows a curving track. Call it from a `deck` hook with the tools `b` and `L`.

import { KIND } from '../../world/build.js';

const LID = 0x9d9a92; // the grey of the beams
const TOP = -1.6, LOW = -2.0; // the top of the slab, as the ring around the hall has it, and its bottom

export function lid(b, L) {
  const H = L.hall.u, n = Math.ceil((2 * H) / 6), [p, q] = L.platforms;
  const edge = (u) => [p.b(u), q ? q.a(u) : L.v1];
  b.use(LID, KIND.concrete, { night: 0.2 });
  for (let i = 0; i < n; i++) {
    const u0 = -H + (2 * H * i) / n, u1 = -H + (2 * H * (i + 1)) / n, [a0, c0] = edge(u0), [a1, c1] = edge(u1);
    b.face([[u0, TOP, a0], [u0, TOP, c0], [u1, TOP, c1], [u1, TOP, a1]]);
  }
  for (const e of [-H, H]) {
    const [a, c] = edge(e), pts = [[e, LOW, a], [e, LOW, c], [e, TOP, c], [e, TOP, a]];
    b.face(e < 0 ? pts : pts.reverse());
  }
}
