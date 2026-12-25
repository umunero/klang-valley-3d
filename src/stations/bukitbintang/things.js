// What stands and hangs on the two platforms of the MRT station Bukit Bintang: benches like three steps of steel, posts with the list of
// stations, blue displays, light boards that hang from the ceiling on two dark rods, green boxes that show the way out. Places after films
// and photos, see docs/places/bukitbintang-mrt.md. Nothing here needs three.js.

import { KIND, triangles } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { boardAcross } from '../parts.js';
import { LOW, REDFROM, at } from './kit.js';
import { CEILINGS, RED } from './plan.js';
import { ROW } from './signs.js';
import { endOf } from './under.js';

const STEEL = 0xb4b2ae, DULL = 0x7f7c7a, INSIDE = 0x4c4b4c, BLACK = 0x17181a, BODY = 0x383c42, METAL = 0xa8a49e;

// Along the platform and metres from the doors, for the lower platform and the upper one. An arrow points to what is ahead (the foot of
// an escalator, the stairs) or to the doors at the side: tests/bukitbintang-platforms.test.js holds the boards to it.
export const PLACES = [
  {
    displays: [[-31, 1.75], [-20.2, 2.36], [11.3, 1.8], [28.3, 2.36]],
    posts: [[-34.35, 5.25, 'post2'], [35.6, 7.85, 'post2']],
    // How long, and with a minus the high end is the one towards Low Yat.
    benches: [[-28.45, 8.1, 1.9], [39, 6, 1.9], [4.4, 5.6, 1.9], [8.4, 5.6, -1.9]],
    // [along, from the doors, what those see who look to the east, and to the west]
    boards: [[-25.9, 5.4, 'leftTo2', 'keluar'], [24.2, 8, 'keluar', 'rightTo2'], [-20.9, 7.9, 'leftTo2', 'upTo1']],
    exits: [[-25.6, 2.7], [25.6, 2.7]],
    // Small boards at the steel under the escalators: the lift is further on to the east. [along, across]
    lifts: [[endOf(0, 'lower') + 0.06, -5.48], [endOf(1, 'lower') + 0.06, -7.36]],
  },
  {
    displays: [[-20.2, 2.36], [25.5, 2.36], [31, 1.75]],
    posts: [[-34.3, 5.3, 'post1'], [33.85, 8, 'post1']],
    benches: [[17.1, 4.85, 1.9], [-8, 4.7, 1.9], [-38.6, 4.65, 1.9], [38.6, 5.9, 1.9], [-26.9, 4.5, -1.9]],
    boards: [[-37.6, 7.6, null, 'rightTo1'], [25.4, 8.15, 'keluar', 'rightTo1'], [-24.4, 4.9, 'leftTo1', 'keluar'], [-23.6, 8.6, 'leftTo1', 'downTo2']],
    exits: [[-23.7, 2.7], [5.65, 2.44], [31, 2.7]],
  },
];

export function* things(k) {
  const mine = PLACES[k.level], y = (h) => k.F + h, slats = CEILINGS.upper;
  for (const [u, d] of mine.displays) screen(k, u, d);
  yield;
  for (const [u, d, name] of mine.posts) post(k, u, d, name);
  for (const [u, d, long] of mine.benches) bench(k, u, d, long);
  yield;
  for (const [u, d, east, west] of mine.boards) hang(k, u, at(d), y(2.42), 1.58, 0.405, { east, west, rods: [-0.6, 0.6], to: y(slats), row: ROW });
  // The way out is towards the red wall: to the right of those who look east, to the left of those who look west.
  for (const [u, d] of mine.exits) out(k, u, at(d), y(2.6), y(d > LOW.to ? slats : LOW.high));
  for (const [u, v] of mine.lifts ?? []) hang(k, u, v, y(2.53), 0.5, 0.25, { east: 'liftAhead', rods: [], to: 0 });
  // Where the lift is: a small board on the edge of the red wall.
  hang(k, REDFROM, RED + 0.37, y(2.16), 0.5, 0.25, { east: 'liftRight', west: 'liftLeft', rods: [], to: 0 });
}

// A board across the platform with its middle at u, v. east, west: what those see who look that way. row: only this share of it, at the
// top, is written on. It gets out of the way of the camera.
function hang(k, u, v, y, w, h, { east, west, rods, to, row = 1 }) {
  // The case has the colour of the corner of one of the boards.
  const { signs, part, move } = k, [cu, cv] = part('liftLeft'), out = 0.045, l = w / 2 + 0.025;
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

// The way out: a thin green plate, lit from the white case above it.
function out(k, u, v, y, to) {
  const { signs, part, move } = k, white = part('rows'), w = 0.52, h = 0.145;
  signs.hang(() => {
    boardAcross(k, 'exitRight', u + 0.007, y, v, w, h, 1); // one who looks east sees the side that looks west
    boardAcross(k, 'exitLeft', u - 0.007, y, v, w, h, -1);
    signs.case(move, u - 0.035, u + 0.035, y + h, y + h + 0.09, v - w / 2 - 0.01, v + w / 2 + 0.01, white);
  }, () => { for (const s of [-0.18, 0.18]) signs.case(move, u - 0.008, u + 0.008, y + h + 0.09, to, v + s - 0.008, v + s + 0.008, white); });
}

// A blue display in a black case across the platform, under a dark rod. Each platform has its own half of the picture, see signs.js.
function screen(k, u, d) {
  const { led, level, move, F } = k, part = level ? [0, 0, 0.5, 1] : [0.5, 0, 1, 1], w = 0.8, h = 0.4, y = F + 2.1, v = at(d), out = 0.05, dark = [part[0], 0];
  led.hang(() => {
    for (const to of [1, -1]) {
      const x = u + to * (out + 0.004), q = (to * w) / 2;
      led.add([[x, y, v + q], [x, y, v - q], [x, y + h, v - q], [x, y + h, v + q]].map((p) => move(...p)), part);
    }
    led.case(move, u - out, u + out, y - 0.03, y + h + 0.03, v - w / 2 - 0.03, v + w / 2 + 0.03, dark);
  }, () => led.case(move, u - 0.03, u + 0.03, y + h + 0.03, F + LOW.high, v + 0.12, v + 0.18, dark));
}

// A slab in a dark frame, on both sides a plate with the number of the platform and the stations one can get to from here, metal below it.
function post(k, u, d, name) {
  const { b, F, lit } = k, v = at(d), y = (h) => F + h;
  b.use(BLACK, KIND.steel, { lit }).box(u - 0.085, u + 0.085, y(0), y(0.18), v - 0.255, v + 0.255, 'xXYzZ');
  b.use(BODY, KIND.steel, { lit }).box(u - 0.075, u + 0.075, y(0.18), y(2.7), v - 0.245, v + 0.245, 'xXYzZ');
  b.use(METAL, KIND.steel, { lit });
  for (const to of [1, -1]) k.across(u + to * 0.078, y(0.18), y(0.78), v - 0.22, v + 0.22, to);
  for (const to of [1, -1]) boardAcross(k, name, u + to * 0.079, y(0.78), v, 0.44, 1.76, to);
  k.wall(u - 0.08, v - 0.26, u - 0.08, v + 0.26, F, y(2.67));
  k.wall(u + 0.08, v - 0.26, u + 0.08, v + 0.26, F, y(2.67));
}

// A bench, from the side like a wedge with two steps: a band of steel, open at both sides, one looks a little into it. It stands only on the foot
// under its low end, the high end floats. Seen from the side: [along, up].
const SIDE = [[0, 0.49], [0.47, 0.49], [0.55, 0.44], [0.97, 0.44], [1.05, 0.38], [1.6, 0.38], [1.9, 0.07], [1.12, 0.07], [1, 0.17], [0.66, 0.17], [0.56, 0.235], [0.2, 0.235]], CORE = triangles(SIDE);
function bench(k, u, d, long) {
  const { b, F, lit, plain } = k, v = at(d), turn = Math.sign(long), half = 0.25, l = Math.abs(long) / 2, deep = half - (plain ? 0.004 : 0.13);
  const ring = SIDE.map(([s, h]) => [u + turn * (s - 0.95) * (l / 0.95), F + h]), edge = (i) => [ring[i], ring[(i + 1) % ring.length]];
  ring.forEach((_, i) => {
    const [[p, h0], [q, h1]] = edge(i);
    b.use(plain ? DULL : STEEL, plain ? KIND.steel : KIND.gold, { lit, tint: plain ? 0 : 48 / 255 }); // it mirrors what stands around it, see mirror.js
    flat(b, [[p, h0, v - half], [q, h1, v - half], [q, h1, v + half], [p, h0, v + half]], [(h0 - h1) * turn, (q - p) * turn, 0]);
    if (plain) return;
    // The rim of the sheet, 2 cm thick
    const l = Math.hypot(q - p, h1 - h0), n = [((h1 - h0) * turn * 0.02) / l, (-(q - p) * turn * 0.02) / l];
    for (const e of [-1, 1]) flat(b, [[p, h0, v + e * half], [q, h1, v + e * half], [q + n[0], h1 + n[1], v + e * half], [p + n[0], h0 + n[1], v + e * half]], [0, 0, e]);
    b.use(INSIDE, KIND.steel, { lit });
    for (const e of [-1, 1]) flat(b, [[p + n[0], h0 + n[1], v + e * half], [q + n[0], h1 + n[1], v + e * half], [q + n[0], h1 + n[1], v + e * deep], [p + n[0], h0 + n[1], v + e * deep]], [n[0], n[1], 0]);
  });
  b.use(plain ? DULL : INSIDE, KIND.steel, { lit });
  b.box(u + turn * 0.22, u + turn * 0.86, F, F + 0.07, v - 0.17, v + 0.17, 'xXzZ');
  b.use(BLACK, KIND.paint, { lit });
  for (const e of [-1, 1]) for (const t of CORE) flat(b, t.map((i) => [...ring[i], v + e * deep]), [0, 0, e]);
  for (const e of [-0.27, 0.27]) k.wall(u - l, v + e, u + l, v + e, F, F + 0.55);
  for (const e of [-l, l]) k.wall(u + e, v - 0.27, u + e, v + 0.27, F, F + 0.55);
}
