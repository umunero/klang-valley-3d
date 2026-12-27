// The signs of the coach for women only on both platforms of the MRT station Bukit Bintang. That coach is the middle of the train, so they are at
// the four doors in the middle: pink boards over the glass, between the green ones, pink pictures on the floor on both sides of the black fields,
// half a woman on each edge of a door. Places after two films, see docs/places/bukitbintang-mrt.md. Nothing here needs three.js.

import { KIND, triangles } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { board } from '../parts.js';
import { COLUMN, DOOR, ROOM, at } from './kit.js';
import { COLUMNS, DOORS } from './plan.js';
import { WOMAN } from './signs.js';

export const PINK = 0xd24a78, WOMEN = COLUMNS.every - COLUMN.half; // so far from the middle of the platform, to both sides
const SIGN = [-1.09, 1.23]; // the green board over a door with its pale frame, from the middle of the door
const BAND = [DOOR.high + 0.006, DOOR.joint - 0.006], TEXT = 1.95; // how high the pink boards hang, and how long the piece with the words is
const FLOOR = { from: 0.96, long: 1.15, near: 0.2, far: 1.4 }; // from the middle of a door along the platform, and metres from the doors
const TALL = 1.57, FOOT = 0.12, SLIM = 0.85; // the half figures

export const womenDoors = (doors) => doors.filter((m) => Math.abs(m) < WOMEN);

export function women(k) {
  const { b, F, lit } = k, y = (h) => F + h, mine = womenDoors(k.doors), posts = COLUMNS.platform.filter((u) => Math.abs(u) < WOMEN);
  // Over the glass, from one green board or column to the next. The reader looks at the doors: + u is on the left.
  const band = (a, c, name) => board(k, name, [[c, BAND[0]], [a, BAND[0]], [a, BAND[1]], [c, BAND[1]]].map(([u, h]) => [u, y(h), at(DOOR.out + 0.005)]));
  const stops = [...mine.map((m) => [m + SIGN[0], m + SIGN[1]]), ...posts.map((u) => [u - COLUMN.half, u + COLUMN.half]), [WOMEN, WOMEN]].sort((p, q) => p[0] - q[0]);
  let from = -WOMEN;
  for (const [a, c] of stops) {
    const m = (from + a) / 2, l = TEXT / 2;
    if (a - from > TEXT + 0.5) { band(from, m - l, 'pink'); band(m - l, m + l, 'women'); band(m + l, a, 'pink'); } else band(from, a, 'pink');
    from = c;
  }
  const outline = triangles(WOMAN);
  for (const m of mine) for (const s of [1, -1]) {
    // On the floor. Beside a column there is less room for it.
    const ends = COLUMNS.platform.filter((u) => (u - m) * s > 0).map((u) => (u - m) * s - COLUMN.half - 0.015), u0 = m + s * FLOOR.from, u1 = m + s * Math.min(FLOOR.from + FLOOR.long, ...ends), [left, right] = s > 0 ? [u1, u0] : [u0, u1];
    board(k, s > 0 ? 'womanLeft' : 'womanRight', [[left, FLOOR.far], [right, FLOOR.far], [right, FLOOR.near], [left, FLOOR.near]].map(([u, d]) => [u, F + 0.007, at(d)]));
    // Half a woman at each edge of the door, right before its leaves
    b.use(PINK, KIND.screen, { lit });
    const ring = WOMAN.map(([p, q]) => [m + s * (1.01 - p * TALL * SLIM), y(FOOT + (1 - q) * TALL), at(-0.11)]);
    for (const t of outline) flat(b, t.map((i) => ring[i]), ROOM);
  }
}
