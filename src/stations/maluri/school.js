// SMK Yaacob Latiff, the secondary school north-west of the stations (OpenStreetMap way 768071184). The map has its seven blocks as flat civic boxes of
// 11.5 and 15.2 m with rows of windows; this file puts a skin over each of them and a hip roof on top, and builds the high wall along Lorong Peel.
// school-near.js has the gate with the guardhouse and the name, the covered walkway, the flagpole and the palms. Looked at on 25 December 2026:
// Street View of May 2024 from Lorong Peel (at the south corner, and in front of the first block): classroom wings of 3 and 4 floors, cream walls with a dark
// red column at every bay (about 4.5 m) and a dark red band at every floor, ribbons of windows with louvres, low roofs of red-brown tiles, a long covered
// walkway of grey corrugated zinc along the street, in front of a high wall of mustard yellow with openings of red and white balusters, a coral low fence
// at the gate with a white guardhouse. The crest on Wikipedia is a logo and not copied.

import { KIND } from '../../world/build.js';
import { UP, flat, front, middle } from '../../world/fronts.js';
import { nameOn } from '../parts.js';
import { boards as near } from './school-near.js';
import { A, BLOCKS, CREAM, D, MAROON, MUSTARD, TILE, WALL, WINDOW } from './school-data.js';
import { wrap } from './wrap.js';

export const boards = {
  ...near,
  // The name of the school on the face of the first block, in cream letters on dark red.
  schoolMain: { text: 'SMK Yaacob Latiff', ink: '#f5e7c0', back: '#8f3730', w: 960, h: 110, weight: 700 },
};

const FLOOR = 3.8;

export function* school(t) {
  for (const [i, block] of BLOCKS.entries()) {
    wing(t, block);
    if (i % 2) yield;
  }
  yield;
  wall(t);
  name(t);
}

// One block: bands from the ground to the roof, columns at every bay, a hip roof.
function wing(t, { ring, h }) {
  const { plain } = t, foot = Math.min(...ring.map(([x, z]) => t.ground(x, z))) - 0.3, floors = Math.round(h / FLOOR), top = foot + h, floor = h / floors;
  const bands = [];
  if (plain) bands.push({ to: top, color: CREAM, kind: KIND.paint, night: 0.2 });
  else {
    for (let f = 0; f < floors; f++) {
      const y = foot + floor * f, k = floor / FLOOR;
      // A dark red slab, cream wall, a ribbon of louvred windows, cream wall.
      bands.push(
        { to: y + 0.35 * k, color: MAROON, kind: KIND.paint, night: 0.15 },
        { to: y + 1.15 * k, color: CREAM, kind: KIND.paint, night: 0.2 },
        { to: y + 2.75 * k, color: WINDOW, kind: KIND.louver, night: 0.2 },
        { to: y + floor, color: CREAM, kind: KIND.paint, night: 0.2 },
      );
    }
  }
  bands.push({ to: top + 0.45, color: MAROON, kind: KIND.paint, night: 0.15, out: 0.08 });
  const skin = wrap(t, ring, foot, bands, { off: 0.4 });
  if (!plain) columns(t, skin, ring, foot, top);
  hip(t, ring, top + 0.45);
}

// The turn of an outline: positive when the front() of each wall looks outwards.
const turn = (ring) => ring.reduce((s, [x, z], i) => { const [p, q] = ring[(i + 1) % ring.length]; return s + (x * q - p * z) / 2; }, 0);

// A dark red column at every bay (about 4.5 m) of the long walls, a little in front of the skin.
function columns(t, skin, ring, foot, top) {
  const { b } = t, sign = turn(ring) >= 0 ? 1 : -1;
  b.use(MAROON, KIND.paint, { night: 0.15 });
  skin.forEach((p, i) => {
    const q = skin[(i + 1) % skin.length], w = front(p, q);
    if (w.long < 20) return;
    const out = w.out.map((v) => v * sign), n = Math.round(w.long / 4.5);
    for (let k = 0; k <= n; k++) {
      const s = Math.min(w.long - 0.3, Math.max(0.3, (w.long * k) / n)), at = (a, y) => { const c = w.at(s + a, y, 0); return [c[0] + out[0] * 0.07, y, c[2] + out[2] * 0.07]; };
      flat(b, [at(-0.22, foot + 0.35), at(0.22, foot + 0.35), at(0.22, top), at(-0.22, top)], out);
    }
  });
}

// A low hip roof of red-brown tiles, as wide as the block and 0.9 m more on each side.
function hip(t, ring, y) {
  const { b } = t, [p0, p1, , p3] = ring, m = middle(ring);
  let a = [p1[0] - p0[0], p1[1] - p0[1]], c = [p3[0] - p0[0], p3[1] - p0[1]];
  if (Math.hypot(...a) < Math.hypot(...c)) [a, c] = [c, a];
  const la = Math.hypot(...a), lc = Math.hypot(...c), ua = a.map((v) => v / la), uc = c.map((v) => v / lc), over = 0.9, rise = 2.7;
  const at = (i, j, h) => [m[0] + ua[0] * i + uc[0] * j, y + h, m[1] + ua[1] * i + uc[1] * j];
  const L = la / 2 + over, C = lc / 2 + over, R = (la - lc) / 2;
  b.use(TILE, KIND.ribs, { night: 0.1 });
  for (const k of [-1, 1]) {
    // The long slopes: the folds run down the slope.
    flat(b, [at(-L, k * C, 0), at(L, k * C, 0), at(R, 0, rise), at(-R, 0, rise)], [uc[0] * rise * k, C, uc[1] * rise * k], [[-L, 0], [L, 0], [R, C], [-R, C]]);
    // The hips at the ends.
    flat(b, [at(k * L, -C, 0), at(k * L, C, 0), at(k * R, 0, rise)], [ua[0] * rise * k, C, ua[1] * rise * k], [[0, 0], [2 * C, 0], [C, C]]);
  }
}

// The high wall along Lorong Peel: mustard yellow on a grey foot, 2.1 m, with the openings of balusters at every 9 m. The street is to the south-east.
function wall(t) {
  const { b, plain } = t, w = front(A, D), ground = (s, o = 0) => { const [x, , z] = w.at(s, 0, o); return t.ground(x, z); };
  const street = w.out.map((v) => -v);
  for (const [s0, s1] of WALL) {
    const at = (s, h, o = 0) => { const [x, , z] = w.at(s, 0, o); return [x, ground(s, o) + h, z]; };
    for (const [o, dir] of [[-0.12, street], [0.12, w.out]]) {
      b.use(0x8e9296, KIND.concrete, { night: 0.2 });
      flat(b, [at(s0, 0, o), at(s1, 0, o), at(s1, 0.4, o), at(s0, 0.4, o)], dir);
      b.use(MUSTARD, KIND.paint, { night: 0.3 });
      flat(b, [at(s0, 0.4, o), at(s1, 0.4, o), at(s1, 2.1, o), at(s0, 2.1, o)], dir);
    }
    b.use(MUSTARD, KIND.paint, { night: 0.3 });
    flat(b, [at(s0, 2.1, -0.12), at(s1, 2.1, -0.12), at(s1, 2.1, 0.12), at(s0, 2.1, 0.12)], UP);
    // The two ends, where the drive crosses.
    for (const [e, dir] of [[s0, w.along.map((v) => -v)], [s1, w.along]]) flat(b, [at(e, 0, -0.12), at(e, 0, 0.12), at(e, 2.1, 0.12), at(e, 2.1, -0.12)], dir);
    // The openings (on the street side only): red, with white balusters.
    if (!plain) {
      for (let s = s0 + 5; s + 2.2 < s1; s += 9) {
        b.use(0x9b3a2e, KIND.paint, { night: 0.3 });
        flat(b, [at(s, 1.45, -0.125), at(s + 2.2, 1.45, -0.125), at(s + 2.2, 2.0, -0.125), at(s, 2.0, -0.125)], street);
        b.use(0xf1ede2, KIND.louver, { night: 0.35 });
        flat(b, [at(s + 0.1, 1.5, -0.135), at(s + 2.1, 1.5, -0.135), at(s + 2.1, 1.95, -0.135), at(s + 0.1, 1.95, -0.135)], street, [[1.5, s + 0.1], [1.5, s + 2.1], [1.95, s + 2.1], [1.95, s + 0.1]]);
      }
    }
    const [x0, , z0] = w.at(s0, 0, 0), [x1, , z1] = w.at(s1, 0, 0);
    t.wall(x0, z0, x1, z1, Math.min(ground(s0), ground(s1)) - 0.5, Math.max(ground(s0), ground(s1)) + 2.1);
  }
}

// The name of the school on the face of the first block (the one on the gate is in school-near.js).
function name(t) {
  const { ring } = BLOCKS[0], foot = Math.min(...ring.map(([x, z]) => t.ground(x, z))) - 0.3;
  nameOn(t, 'schoolMain', ring[3], ring[2], middle(ring), foot + 12.1, 13.6, 1.56, { s: 0.5, off: 0.75, color: MAROON });
}

export { schoolNear } from './school-near.js';
