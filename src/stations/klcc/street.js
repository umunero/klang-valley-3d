// What stands in the street around the two stairs of KLCC: the purple posts of Suria KLCC, the bus stops and the stairs themselves.
// Places are from OpenStreetMap (24 December 2026); the shapes from photos on Wikimedia Commons.

import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';
import { boardAcross, busStop, standing } from '../parts.js';

// The bus stops of the KLCC hub (OpenStreetMap names and numbers): the turn is towards the road.
export const STOPS = [
  { x: 75, z: -116, turn: -1.29, name: 'stopUtara' },
  { x: 77, z: -155, turn: -1.41, name: 'stopOpp' },
];

// A slim purple post with a board on both sides, beside the head of each stairs.
export const POSTS = [[127.5, -99.3, 0], [96.5, -96.7, 0]];

export function post(t, x, z, turn) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b } = o;
    b.use(0x2a2a2e, KIND.paint, { night: 0.4 }).box(-0.14, 0.14, -0.2, 0.3, -0.3, 0.3, 'xXzZ');
    b.use(0x3b2a68, KIND.paint, { night: 0.7, lit: 0.08 }).box(-0.12, 0.12, 0.3, 3.4, -0.26, 0.26, 'xXYzZ');
    for (const k of [-1, 1]) boardAcross(o, 'suriaPost', k * 0.125, 0.4, 0, 0.5, 2.9, k);
    o.wall(-0.14, 0, 0.14, 0, -0.5, 3.4);
    o.wall(0, -0.3, 0, 0.3, -0.5, 3.4);
  });
}

// The orange sign near the stairs: only buses may stop here. [x, z, turn]
export const RULES = [[119.5, -100.5, 0.1], [106.5, -104.2, 0.1]];

function rule(t, x, z, turn) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    o.b.use(0x4b545c, KIND.steel, { night: 0.5 }).tube([0, -0.3, 0], [0, 2.3, 0], 0.04, 0.04, 6, true);
    for (const k of [-1, 1]) boardAcross(o, 'busRule', k * 0.03, 1.55, 0, 0.5, 0.8, k);
    o.b.use(0xe8801c, KIND.paint, { night: 0.5 }).box(-0.03, 0.03, 1.55, 2.35, -0.25, 0.25, 'yYzZ');
    o.wall(-0.05, 0, 0.05, 0, -0.5, 2.4);
  });
}

// Tall palms on the pavement near the stairs, as on the photos. Where exactly: not known, so they stand about here.
export const PALMS = [[112, -88], [121, -85], [133, -91], [92, -92], [86, -99]];

function palm(t, x, z, seed) {
  const { b, plain } = t, y = t.ground(x, z), h = 8 + (seed % 3), n = plain ? 5 : 9;
  b.use(0x8b7a62, KIND.paint, { night: 0.3 }).tube([x, y - 0.3, z], [x + 0.25, y + h, z], 0.15, 0.1, plain ? 5 : 8, false);
  b.use(0x3d7a3a, KIND.paint, { night: 0.3, lit: 0.05 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed, c = Math.cos(a), s = Math.sin(a), top = y + h, px = x + 0.25;
    const at = (d, side, up) => [px + c * d - s * side, top + up, z + s * d + c * side];
    flat(b, [at(0, 0, 0), at(1.5, 0.45, -0.1), at(3.4, 0, -1.3), at(1.5, -0.45, -0.1)], UP);
    flat(b, [at(0, 0, 0), at(1.5, -0.45, -0.1), at(3.4, 0, -1.3), at(1.5, 0.45, -0.1)], [0, -1, 0]);
  }
}

export function* street(t) {
  for (const [x, z, turn] of POSTS) post(t, x, z, turn);
  for (const [x, z, turn] of RULES.slice(0, t.plain ? 1 : 2)) rule(t, x, z, turn);
  yield;
  PALMS.slice(0, t.plain ? 2 : 5).forEach(([x, z], i) => palm(t, x, z, i * 1.7));
  yield;
  for (const { x, z, turn, name } of STOPS.slice(0, t.plain ? 1 : 2)) {
    busStop(t, x, z, turn, name, { buses: 'bus' });
    yield;
  }
}

// The stairs: no roof, walls of grey granite with a steel rail in the middle and along both walls, a plate with the LRT sign
// on the end of the right wall, and a yellow and black strip at the top. x runs down the stairs, z to the right.
export function stairs(t) {
  const { b, plain } = t, l0 = -3.3, l1 = 3.8, w = 2.5, deep = -(9 - 1.9) / 1.6;
  const y = (x) => 1.02 + ((x - l0) / (l1 - l0)) * deep;
  // The strip at the head of the stairs, a little above the stone, which ends at 0.03.
  b.use(0xe9b220, KIND.paint, { night: 0.7, lit: 0.05 }).box(-3.95, -3.55, 0.005, 0.036, -w + 0.1, w - 0.1, 'xXY');
  b.use(0x1b1d20, KIND.paint, { night: 0.4 });
  for (let z = -w + 0.25; z < w - 0.3; z += plain ? 0.6 : 0.3) b.box(-3.95, -3.55, 0.01, 0.042, z, z + 0.13, 'Y');
  // Steel rails.
  b.use(0x9aa3a8, KIND.steel, { night: 0.6 });
  const rail = (z) => {
    b.tube([l0 + 0.2, y(l0 + 0.2), z], [l1 - 0.7, y(l1 - 0.7), z], 0.035, 0.035, plain ? 5 : 8, true);
    for (const x of [l0 + 0.2, l1 - 0.7]) b.tube([x, y(x) - 1.0, z], [x, y(x), z], 0.03, 0.03, 5, true);
  };
  rail(0);
  if (!plain) for (const k of [-1, 1]) rail(k * 1.22);
  // The plate with the LRT sign, on the end of the right wall.
  boardAcross(t, 'lrt', -3.32, 0.4, 1.9, 0.8, 0.3, -1);
}
