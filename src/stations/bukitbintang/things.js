// What stands and hangs on the two platforms of the MRT station Bukit Bintang: benches of folded steel, dark posts with the list of
// stations, blue displays, light boards that hang from the ceiling on two dark rods, green boxes that show the way out. Places after
// photos, see docs/places/bukitbintang-mrt.md. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { boardAcross } from '../parts.js';
import { LOW, at, range } from './kit.js';
import { CEILINGS, RED } from './plan.js';
import { ROW } from './signs.js';

const STEEL = 0xb9bab8, BLACK = 0x17181a, BODY = 0x34373b, LAMP = 0xf4f2ea;

// Along the platform and metres from the doors, for the lower platform and the upper one. An arrow points to what is ahead (the foot of
// an escalator, the stairs) or to the doors at the side: tests/bukitbintang-platforms.test.js holds the boards to it.
export const PLACES = [
  {
    displays: [[-37.2, 2.36], [-20.2, 2.36], [11.3, 1.8], [28.3, 2.36]],
    posts: [[-33.2, 5.3, 'post2'], [35.6, 7.85, 'post2']],
    benches: [[-27.3, 8.6, 1.9], [39, 6, 0.95], [4.4, 5.6, 2.4], [8.4, 5.6, 2.4]],
    // [along, from the doors, what those see who look to the east, and to the west]
    boards: [[-23.4, 6.1, 'leftTo2', 'keluar'], [24.2, 8, 'keluar', 'rightTo2'], [-20.9, 7.9, 'leftTo2', 'upTo1']],
    exits: [[-22.6, 2.44], [22.6, 2.44]],
  },
  {
    displays: [[-37.2, 2.36], [-8.5, 2.36], [25.5, 2.36]],
    posts: [[-35.4, 5.3, 'post1'], [35.6, 5.3, 'post1']],
    benches: [[17.1, 4.85, 1.9], [-41.6, 6.15, 1.9], [39.2, 6, 0.95], [31.4, 6.6, 1.9]],
    boards: [[25.9, 7.6, 'keluar', 'rightTo1'], [-24.4, 4.9, 'leftTo1', 'keluar'], [-23.6, 8.6, 'leftTo1', 'downTo2']],
    exits: [[-28.3, 2.44], [5.65, 2.44], [31, 2.44]],
  },
];

export function* things(k) {
  const mine = PLACES[k.level], y = (h) => k.F + h, slats = CEILINGS.upper;
  for (const [u, d] of mine.displays) screen(k, u, d);
  yield;
  for (const [u, d, name] of mine.posts) post(k, u, d, name);
  for (const [u, d, long] of mine.benches) bench(k, u, d, long);
  yield;
  for (const [u, d, east, west] of mine.boards) hang(k, u, at(d), y(2.45), 1.58, 0.474, { east, west, rods: [-0.55, 0.55], to: y(slats), row: ROW });
  // The way out is towards the red wall: to the right of those who look east, to the left of those who look west.
  for (const [u, d] of mine.exits) hang(k, u, at(d), y(2.62), 0.56, 0.17, { east: 'exitRight', west: 'exitLeft', rods: [-0.18, 0.18], to: y(LOW.high) });
  // Where the lift is: a small board that sticks out from the wall.
  hang(k, -29.35, RED + 0.36, y(2.42), 0.44, 0.22, { east: 'liftRight', west: 'liftLeft', rods: [], to: 0 });
}

// A board across the platform with its middle at u, v. east, west: what those see who look that way. row: only this share of it, at the
// top, is written on. It gets out of the way of the camera.
function hang(k, u, v, y, w, h, { east, west, rods, to, row = 1 }) {
  const { signs, part, move } = k, [cu, cv] = part('liftLeft'), out = 0.045, l = w / 2 + 0.025; // the case is as dark as the corner of that board
  const foot = h * (1 - row), face = (name, to) => {
    boardAcross(k, name, u + to * (out + 0.004), y + foot, v, w, h - foot, to);
    if (foot) boardAcross(k, 'rows', u + to * (out + 0.004), y, v, w, foot, to);
  };
  signs.hang(() => {
    // One who looks east sees the side that looks west.
    if (east) face(east, 1);
    if (west) face(west, -1);
    signs.case(move, u - out, u + out, y - 0.025, y + h + 0.025, v - l, v + l, [cu, cv]);
  }, () => {
    for (const s of rods) signs.case(move, u - 0.02, u + 0.02, y + h + 0.025, to, v + s - 0.02, v + s + 0.02, [cu, cv]);
  });
}

// A blue display in a black case across the platform, under a dark rod. Each platform has its own half of the picture, see signs.js.
function screen(k, u, d) {
  const { led, level, move, F } = k, part = level ? [0, 0, 0.5, 1] : [0.5, 0, 1, 1], w = 0.77, h = 0.36, y = F + 1.98, v = at(d), out = 0.05, dark = [part[0], 0];
  led.hang(() => {
    for (const to of [1, -1]) {
      const x = u + to * (out + 0.004), q = (to * w) / 2;
      led.add([[x, y, v + q], [x, y, v - q], [x, y + h, v - q], [x, y + h, v + q]].map((p) => move(...p)), part);
    }
    led.case(move, u - out, u + out, y - 0.03, y + h + 0.03, v - w / 2 - 0.03, v + w / 2 + 0.03, dark);
  }, () => led.case(move, u - 0.03, u + 0.03, y + h + 0.03, F + LOW.high, v + 0.12, v + 0.18, dark));
}

// A dark post with a plate on both sides: the number of the platform and the stations one can get to from here.
function post(k, u, d, name) {
  const { b, F, lit } = k, v = at(d), y = (h) => F + h;
  b.use(BLACK, KIND.steel, { lit }).box(u - 0.11, u + 0.11, y(0), y(0.1), v - 0.33, v + 0.33);
  b.use(BODY, KIND.steel, { lit }).box(u - 0.075, u + 0.075, y(0.1), y(2.67), v - 0.295, v + 0.295);
  for (const to of [1, -1]) boardAcross(k, name, u + to * 0.079, y(0.93), v, 0.451, 1.57, to);
  // A lit strip at the top.
  b.use(LAMP, KIND.plain, { glow: 0.5 });
  for (const to of [1, -1]) k.across(u + to * 0.078, y(2.58), y(2.61), v - 0.22, v + 0.22, to);
  k.wall(u - 0.08, v - 0.3, u - 0.08, v + 0.3, F, y(2.67));
  k.wall(u + 0.08, v - 0.3, u + 0.08, v + 0.3, F, y(2.67));
}

// A bench: a sheet of steel folded into a seat with a slanted front, between two black sides. Both long sides are the same.
function bench(k, u, d, long) {
  const { b, F, lit, plain } = k, v = at(d), y = (h) => F + h, a = u - long / 2, c = u + long / 2;
  b.use(STEEL, KIND.steel, { lit });
  const fold = [[-0.17, 0.06], [-0.26, 0.4], [-0.23, 0.45], [0.23, 0.45], [0.26, 0.4], [0.17, 0.06]];
  for (let i = 1; i < fold.length; i++) {
    const [p, h0] = fold[i - 1], [q, h1] = fold[i];
    flat(b, [[a, y(h0), v + p], [c, y(h0), v + p], [c, y(h1), v + q], [a, y(h1), v + q]], [0, i === 3 ? 1 : 0.2, i < 3 ? -1 : i > 3 ? 1 : 0]);
  }
  b.use(BLACK, KIND.paint, { lit });
  const side = [[-0.2, 0], [-0.29, 0.4], [-0.25, 0.475], [0.25, 0.475], [0.29, 0.4], [0.2, 0]];
  for (const [e, to] of [[a, -1], [c, 1]]) {
    for (const x of [e, e + to * 0.035]) flat(b, side.map(([p, h]) => [x, y(h), v + p]), [x === e ? -to : to, 0, 0]);
    for (let i = 1; i < side.length; i++) {
      const [p, h0] = side[i - 1], [q, h1] = side[i];
      flat(b, [[e, y(h0), v + p], [e + to * 0.035, y(h0), v + p], [e + to * 0.035, y(h1), v + q], [e, y(h1), v + q]], [0, i === 3 ? 1 : 0, i < 3 ? -1 : i > 3 ? 1 : 0]);
    }
  }
  if (!plain && long > 1.2) {
    // Thin joints between the seats.
    b.use(0x5b5c5c, KIND.plain, { lit: 0.6 });
    for (const x of range(a, c, 0.6).slice(1, -1)) k.floor(x - 0.006, x + 0.006, v - 0.23, v + 0.23, y(0.453));
  }
  for (const s of [-0.27, 0.27]) k.wall(a, v + s, c, v + s, F, y(0.55));
  for (const e of [a, c]) k.wall(e, v - 0.27, e, v + 0.27, F, y(0.55));
}
