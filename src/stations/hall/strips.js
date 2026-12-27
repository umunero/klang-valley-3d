// Strips with grooves in the floor of a hall. People who cannot see feel them with a stick and follow them. Where a strip turns at a right angle
// lies a square with raised dots, in line with its outer edges; where it begins, ends or leaves another one, the square lies in its middle. Other
// bends are cut to fit.

import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';

const GROOVES = 0x7a7673, DOTS = 0x7a7673, SIDE = 0.42;
const BELOW = 0.05; // so far a strip reaches below a square. Else one sees a line of the floor between them.
const PERIOD = 0.3; // of the ribs that KIND.ribs paints: four of them fit into a strip
const towards = ([u, v], [u1, v1]) => { const l = Math.hypot(u1 - u, v1 - v); return [(u1 - u) / l, (v1 - v) / l]; };
const step = ([u, v], [a, c], l) => [u + a * l, v + c * l], left = ([a, c]) => [-c, a];

// F: the floor. lines: [[u, v], ...] from bend to bend, in the middle of the strip.
export function strips({ b }, F, lines, { wide = 0.3, lit = 0.84 } = {}) {
  const half = wide / 2, squares = new Map();
  const square = (p, d) => squares.set(p.map((q) => q.toFixed(2)).join(), [p, d]);
  // Both corners, left and right of the way d, of the end of a piece at p. next: the way of the piece it meets there. to: 1 where it begins.
  const cut = (p, d, next, to) => {
    const c = next ? d[0] * next[0] + d[1] * next[1] : 0;
    if (Math.abs(c) < 0.1) return [half, -half].map((q) => step(step(p, d, to * ((next ? SIDE - half : SIDE / 2) - BELOW)), left(d), q));
    return [half, -half].map((q) => step(step(p, left(d), q / (1 + c)), left(next), q / (1 + c)));
  };
  b.use(GROOVES, KIND.ribs, { lit });
  for (const line of lines) {
    const ways = line.slice(1).map((p, i) => towards(line[i], p));
    ways.forEach((d, i) => {
      const [a0, a1] = cut(line[i], d, ways[i - 1], 1), [c0, c1] = cut(line[i + 1], d, ways[i + 1], -1), along = ([u, v]) => (u - line[i][0]) * d[0] + (v - line[i][1]) * d[1];
      flat(b, [a0, a1, c1, c0].map(([u, v]) => [u, F + 0.004, v]), UP, [[0, along(a0)], [PERIOD * 4, along(a1)], [PERIOD * 4, along(c1)], [0, along(c0)]]);
      if (i && Math.abs(d[0] * ways[i - 1][0] + d[1] * ways[i - 1][1]) < 0.1) square(step(step(line[i], ways[i - 1], half - SIDE / 2), d, SIDE / 2 - half), d);
    });
    square(line[0], ways[0]);
    square(line.at(-1), ways.at(-1));
  }
  b.use(DOTS, KIND.bumps, { lit });
  for (const [p, d] of squares.values()) {
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    flat(b, corners.map(([x, z]) => step(step(p, d, (x * SIDE) / 2), left(d), (z * SIDE) / 2)).map(([u, v]) => [u, F + 0.008, v]), UP, corners.map(([x, z]) => [((x + 1) * SIDE) / 2, ((z + 1) * SIDE) / 2]));
  }
}
