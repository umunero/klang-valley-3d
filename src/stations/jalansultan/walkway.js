// The way from Entrance A of the MRT station to the crossing at Jalan Panggong: a pale square, the covered walkway on one row of steel posts, a hedge in a long box at the road.
// The posts and the roof were measured in photos of 2017 to about 2025, see docs/places/jalansultan.md. In reality the walkway begins 12 m farther to the west, inside the real
// entrance building; ours begins where our glass stair ends. How it ends at the crossing is not known.

import { KIND } from '../../world/build.js';
import { UP, lay, sides } from '../kit/ground.js';
import { facing, soft } from '../kit/shapes.js';
import { bed } from '../kit/things.js';

// The line behind the kerb stones of Jalan Sultan, from the mouth of the stair to Jalan Panggong. In its frame x goes to the east along the road and z away from it, over the square.
export const SQUARE = [[-1634.7, 1696.17], [-1616.4, 1699.1]];
export const EAST = [[18.25, 0], [18.88, 1.08], [20.35, 10.45]]; // its edge at the kerb of Jalan Panggong with the cut corner, in the metres of that frame
export const POSTS = [2.7, 5.7, 8.7, 11.7, 14.7], ROW = 6.45, ROOF = [1.95, 16.1, 2.95, 6.62]; // metres: the posts along the walkway and how far from the kerb; the roof, from x to x and from z to z
const STEEL = 0x5a615f, DARK = 0x474d4c, STEP = 10.2; // from here on the roof lies 0.3 m lower

const is = (v) => () => v;

export function far(t) {
  facing(t, SQUARE, (o) => {
    const { b, plain } = o, x0 = EAST[0][0], end = is(EAST[2][1]);
    // The square: pale concrete in long fields, below the roof dark grey stone.
    b.use(0x999079, KIND.tile, { night: 0.32 });
    lay(o, 0.12, x0, is(0), is(ROOF[2]), UP, { scale: 0.3 });
    lay(o, 0.12, x0, is(ROW + 0.2), end, UP, { scale: 0.3 });
    lay(o, 0.12, ROOF[0], is(ROOF[2]), is(ROW + 0.2), UP, { scale: 0.3 });
    lay(o, ROOF[1], x0, is(ROOF[2]), is(ROW + 0.2), UP, { scale: 0.3 });
    for (const [i, [q, z1]] of EAST.entries()) if (i) { const [p, z0] = EAST[i - 1]; lay(o, p, q, (x) => z0 + ((z1 - z0) * (x - p)) / (q - p), end, UP, { scale: 0.3 }); }
    b.use(0x7f7f7d, KIND.tile, { night: 0.4 });
    lay(o, ROOF[0], ROOF[1], is(ROOF[2]), is(ROW + 0.2), UP);
    b.use(0x928a78, KIND.concrete, { night: 0.3 });
    sides(o, 0.12, x0, is(0), end);
    roof(o);
    fence(o);
    hedge(o, plain);
  });
}

export function near(t) {
  facing(t, SQUARE, (o) => {
    const { b } = o;
    // Two of the double posts of black steel at the kerb, as high as a table.
    for (const x of [1.6, 4.1]) {
      const y = o.low(x, 0.55) + UP;
      b.use(0x1f2122, KIND.paint, { night: 0.15 }).box(x - 0.19, x - 0.09, y - 0.05, y + 0.98, 0.45, 0.65, 'xXzZ').box(x + 0.09, x + 0.19, y - 0.05, y + 0.98, 0.45, 0.65, 'xXzZ').box(x - 0.19, x + 0.19, y + 0.98, y + 1.06, 0.45, 0.65);
      o.wall(x - 0.19, 0.55, x + 0.19, 0.55, y - 1, y + 1);
    }
  });
}

// How high the lower side of the roof lies at x.
const under = (o, x) => o.low(x < STEP ? 4 : 13, ROW) + UP + (x < STEP ? 2.75 : 2.62);

function roof(o) {
  const { b, plain } = o, [x0, x1, z0, z1] = ROOF;
  for (const [p, q] of [[x0, STEP + 0.3], [STEP, x1]]) {
    const y = under(o, (p + q) / 2);
    b.use(STEEL, KIND.paint, { night: 0.3 }).box(p, q, y, y + 0.34, z0, z1, 'xXzZ');
    b.use(0x8f9694, KIND.ribs, { night: 0.12 }).box(p, q, y, y + 0.335, z0 + 0.01, z1 - 0.01, 'Y');
    b.use(0xb7b9b4, KIND.panel, { night: 0.55 });
    soft(b, [[p + 0.05, y + 0.12, z0 + 0.05], [q - 0.05, y + 0.12, z0 + 0.05], [q - 0.05, y + 0.12, z1 - 0.05], [p + 0.05, y + 0.12, z1 - 0.05]], [1, 1, 0.8, 0.8], null, [[p, z0], [q, z0], [q, z1], [p, z1]]);
    b.use(STEEL, KIND.paint, { night: 0.3 });
    for (const z of [z0, z1 - 0.12]) b.box(p, q, y, y + 0.12, z, z + 0.12, 'yzZ');
  }
  for (const x of POSTS) {
    const foot = o.low(x, ROW) + UP - 0.1, y = under(o, x);
    // The post, a beam across, and a knee that bends from one to the other.
    b.use(STEEL, KIND.paint, { night: 0.3 }).box(x - 0.13, x + 0.13, foot, y + 0.1, ROW - 0.13, ROW + 0.13, 'xXzZ').box(x - 0.1, x + 0.1, y - 0.14, y + 0.12, z0 + 0.12, ROW, 'xXyz');
    const knee = plain ? [[0, -0.95], [-0.95, -0.1]] : [[0, -1.05], [-0.12, -0.68], [-0.42, -0.34], [-0.85, -0.16], [-1.15, -0.1]];
    for (let i = 1; i < knee.length; i++) b.beam([x, y + knee[i - 1][1], ROW - 0.1 + knee[i - 1][0]], [x, y + knee[i][1], ROW - 0.1 + knee[i][0]], 0.18, 0.12);
    b.use(DARK, KIND.paint, { night: 0.2 }).box(x - 0.19, x + 0.19, foot, foot + 0.14, ROW - 0.19, ROW + 0.19, 'xXYzZ');
    o.wall(x - 0.13, ROW, x + 0.13, ROW, foot - 1, y);
    o.wall(x, ROW - 0.13, x, ROW + 0.13, foot - 1, y);
    b.use(0xfff0d4, 0, { glow: 0.85 }).box(x + 0.9, x + 2.1, y + 0.07, y + 0.1, (z0 + z1) / 2 - 0.06, (z0 + z1) / 2 + 0.06, 'xXyzZ');
  }
}

// A fence of upright bars between the posts. The first field is open: there one steps out to the square.
function fence(o) {
  const { b, plain } = o;
  for (let i = 2; i < POSTS.length; i++) {
    const [p, q] = [POSTS[i - 1] + 0.13, POSTS[i] - 0.13], y = (x) => o.low(x, ROW) + UP, bar = (h, thick) => b.beam([p, y(p) + h, ROW], [q, y(q) + h, ROW], thick, 0.04);
    b.use(0x868c8a, KIND.steel, { night: 0.3 });
    bar(1.02, 0.07);
    bar(0.14, 0.05);
    const n = plain ? 5 : 22;
    for (let k = 1; k < n; k++) { const x = p + ((q - p) * k) / n; b.box(x - 0.012, x + 0.012, y(x) + 0.14, y(x) + 1, ROW - 0.012, ROW + 0.012, plain ? 'zZ' : 'xXzZ'); }
    o.wall(p, ROW, q, ROW, y(p) - 1, y(p) + 1.1);
  }
}

// The hedge between the road and the walkway, in a long box of dark concrete.
function hedge(o, plain) {
  const [x0, x1, z0, z1] = [6.4, 16.2, 0.28, 1.18], { b } = o, y = (x) => o.low(x, 0.7) + UP;
  for (let i = 0; i < 3; i++) {
    const [p, q] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / 3), top = y((p + q) / 2) + 0.44;
    b.use(0x63625e, KIND.concrete, { night: 0.2 }).box(p, q, top - 0.7, top, z0, z1, i === 0 ? 'xzZ' : i === 2 ? 'XzZ' : 'zZ');
    b.use(0x3b2f26).box(p, q, top - 0.05, top - 0.04, z0, z1, 'Y');
    for (const [k, z] of (plain ? [0.73] : [0.5, 0.75, 1]).entries()) bed(o, 'shrub', p + 0.35, q - 0.35, z, 0.12, plain ? 0.8 : 0.7, plain ? 1.5 : 1.05, { foot: is(top - 0.06), seed: i * 5 + k + 11 });
  }
  for (const z of [z0, z1]) o.wall(x0, z, x1, z, y(x1) - 1, y(x0) + 1.2);
  for (const x of [x0, x1]) o.wall(x, z0, x, z1, y(x) - 1, y(x) + 1.2);
}
