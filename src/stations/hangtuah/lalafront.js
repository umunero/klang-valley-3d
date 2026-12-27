// Before the north side of LaLaport: the gate of the Old Pudu Prison, Plaza Tuah 1895 with its white bands and the word TUAH, and
// the Grand Steps up into the mall. See docs/places/lalaport.md: where they stand is from the map, how they look is a guess.

import { KIND } from '../../world/build.js';
import { UP, area, flat, front, mix } from '../../world/fronts.js';
import { board } from '../parts.js';

// The two buildings of the map that this file draws itself, as circles [x, z, radius] (`hide` in shared/stations.js).
export const HIDE_FRONT = [[-445.3, 1796.1, 2], [-473.2, 1848.9, 3]];

export const BOARDS = { lalaTuah: { text: 'TUAH', ink: '#ffffff', back: '#6b3f34', w: 256, h: 72, weight: 700 } };

const WHITE = 0xecebe5, SHADE = 0xcfccc4, DARK = 0x262b2f, GLASS = 0x46606a, STEP_STONE = 0xbdb6aa, RISER = 0x8f887d;

// ---------- the gate ----------

// The map has one wall 16.2 m long and 2.9 m thick. Its front looks to the north-west: from GATE[0] to GATE[1] "out" is to the left.
export const GATE = [[-452.8, 1799.6], [-439.5, 1790.3]];
const THICK = 2.9, HIGH = 8.2, TOWER = 11, ARCH = { half: 2.1, spring: 3.4 };

function gate(t) {
  const { b, plain } = t, w = front(...GATE), mid = w.long / 2, foot = Math.min(t.ground(...GATE[0]), t.ground(...GATE[1])) - 0.4, y = t.ground(...GATE[0]);
  const n = plain ? 6 : 14, o = -0.25, back = -THICK + 0.25;
  const arc = (k) => { const a = (Math.PI * k) / n; return [mid - Math.cos(a) * ARCH.half, y + ARCH.spring + Math.sin(a) * ARCH.half]; };
  b.use(WHITE, KIND.paint, { night: 0.55, lit: 0.08 });
  // The wall between the towers: beside the arch, over it, and at the back.
  for (const [s0, s1] of [[1.6, mid - ARCH.half], [mid + ARCH.half, w.long - 1.6]]) flat(b, [w.at(s0, foot, o), w.at(s1, foot, o), w.at(s1, y + HIGH, o), w.at(s0, y + HIGH, o)], w.out);
  for (let k = 0; k < n; k++) {
    const [s0, y0] = arc(k), [s1, y1] = arc(k + 1);
    flat(b, [w.at(s0, y0, o), w.at(s1, y1, o), w.at(s1, y + HIGH, o), w.at(s0, y + HIGH, o)], w.out);
  }
  flat(b, [w.at(1.6, foot, back), w.at(w.long - 1.6, foot, back), w.at(w.long - 1.6, y + HIGH, back), w.at(1.6, y + HIGH, back)], [-w.out[0], 0, -w.out[2]]);
  flat(b, [w.at(1.6, y + HIGH, o), w.at(w.long - 1.6, y + HIGH, o), w.at(w.long - 1.6, y + HIGH, back), w.at(1.6, y + HIGH, back)], UP);
  // A cornice over the arch.
  b.use(SHADE, KIND.concrete, { night: 0.5, lit: 0.05 });
  for (const [h, out] of [[HIGH - 1.1, 0.12], [HIGH - 0.15, 0.25]]) flat(b, [w.at(1.6, y + h, o + out), w.at(w.long - 1.6, y + h, o + out), w.at(w.long - 1.6, y + h + 0.3, o + out), w.at(1.6, y + h + 0.3, o + out)], w.out);
  // The closed doors, set back in the arch.
  b.use(DARK, KIND.paint, { night: 0.3 });
  const deep = -1.1;
  flat(b, [w.at(mid - ARCH.half, foot, deep), w.at(mid + ARCH.half, foot, deep), w.at(mid + ARCH.half, y + ARCH.spring, deep), w.at(mid - ARCH.half, y + ARCH.spring, deep)], w.out);
  for (let k = 0; k < n; k++) {
    const [s0, y0] = arc(k), [s1, y1] = arc(k + 1);
    flat(b, [w.at(s0, y + ARCH.spring, deep), w.at(s1, y + ARCH.spring, deep), w.at(s1, y1, deep), w.at(s0, y0, deep)], w.out);
  }
  b.use(SHADE, KIND.concrete, { night: 0.4 });
  for (const [s, face] of [[mid - ARCH.half, 1], [mid + ARCH.half, -1]]) flat(b, [w.at(s, foot, o), w.at(s, foot, deep), w.at(s, y + ARCH.spring, deep), w.at(s, y + ARCH.spring, o)], [w.along[0] * face, 0, w.along[2] * face]);
  // The two towers: eight sides, a ring under the top and teeth on it.
  const sides = plain ? 6 : 8, r = 1.6;
  for (const s of [1.7, w.long - 1.7]) {
    const [x, , z] = w.at(s, 0, -THICK / 2);
    b.use(WHITE, KIND.paint, { night: 0.55, lit: 0.08 }).tube([x, foot, z], [x, y + TOWER, z], r, r * 0.94, sides, true);
    b.use(SHADE, KIND.concrete, { night: 0.5, lit: 0.05 }).tube([x, y + TOWER - 1.2, z], [x, y + TOWER - 0.8, z], r + 0.2, r + 0.2, sides, false);
    if (plain) continue;
    for (let k = 0; k < 8; k += 2) {
      const a = (Math.PI * k) / 4, px = x + Math.cos(a) * (r - 0.35), pz = z + Math.sin(a) * (r - 0.35);
      b.use(WHITE, KIND.paint, { night: 0.55 }).box(px - 0.25, px + 0.25, y + TOWER, y + TOWER + 0.6, pz - 0.25, pz + 0.25, 'xXYzZ');
    }
    b.use(DARK, KIND.paint, { night: 0.3 });
    for (const h of [4, 7.2]) flat(b, [w.at(s - 0.18, y + h, -THICK / 2 + r + 0.02), w.at(s + 0.18, y + h, -THICK / 2 + r + 0.02), w.at(s + 0.18, y + h + 1.1, -THICK / 2 + r + 0.02), w.at(s - 0.18, y + h + 1.1, -THICK / 2 + r + 0.02)], w.out);
  }
  const ring = [[0.1, 0], [w.long - 0.1, 0], [w.long - 0.1, -THICK], [0.1, -THICK]].map(([s, out]) => { const q = w.at(s, 0, out); return [q[0], q[2]]; });
  ring.forEach((p, i) => t.wall(...p, ...ring[(i + 1) % 4], foot - 0.6, y + HIGH));
}

// ---------- Plaza Tuah 1895 ----------

// The outline of the map's building (22 corners), clockwise seen from above.
export const PLAZA = [
  [-509.2, 1854.9], [-503.3, 1850.2], [-491.4, 1852.3], [-486.9, 1852.3], [-482.6, 1850.4], [-478.3, 1846.3], [-475.0, 1841.0], [-472.0, 1826.2],
  [-469.9, 1824.6], [-464.5, 1822.1], [-460.3, 1821.9], [-455.2, 1823.5], [-453.3, 1824.6], [-449.0, 1831.2], [-440.4, 1851.3], [-440.8, 1855.8],
  [-442.3, 1858.1], [-471.9, 1875.7], [-473.6, 1880.8], [-487.1, 1888.0], [-493.2, 1886.4], [-509.2, 1857.9],
];
const TOP = 14.1, BANDS = [4.2, 7.5, 10.8]; // the height of the map, and where the white bands run

function plaza(t) {
  const { b, plain } = t, y = PLAZA.reduce((s, p) => s + t.ground(...p), 0) / PLAZA.length;
  PLAZA.forEach((p, i) => {
    const q = PLAZA[(i + 1) % PLAZA.length], w = front(p, q), L = w.long, foot = Math.min(t.ground(...p), t.ground(...q)) - 0.5;
    const quad = (y0, y1, o) => flat(b, [w.at(0, y0, o), w.at(L, y0, o), w.at(L, y1, o), w.at(0, y1, o)], w.out, [[0, y0], [L, y0], [L, y1], [0, y1]]);
    b.use(GLASS, KIND.tower, { night: 0.2 });
    quad(foot, y + TOP - 0.7, -0.15);
    b.use(WHITE, KIND.paint, { night: 0.55, lit: 0.05 });
    for (const h of BANDS) {
      quad(y + h - 0.4, y + h + 0.45, 0.35);
      if (!plain) {
        flat(b, [w.at(0, y + h + 0.45, -0.15), w.at(L, y + h + 0.45, -0.15), w.at(L, y + h + 0.45, 0.35), w.at(0, y + h + 0.45, 0.35)], UP);
        flat(b, [w.at(0, y + h - 0.4, -0.15), w.at(L, y + h - 0.4, -0.15), w.at(L, y + h - 0.4, 0.35), w.at(0, y + h - 0.4, 0.35)], [0, -1, 0]);
      }
    }
    quad(y + TOP - 0.7, y + TOP + 0.3, 0.05);
    t.wall(...p, ...q, foot - 0.6, y + TOP);
  });
  b.use(0x8b877f, KIND.concrete, { night: 0.2 });
  area(b, PLAZA, y + TOP, UP);
  // The word, on the long side to the west-south-west and on the side to the east.
  for (const [i, wide] of [[20, 11], [13, 9]]) {
    const w = front(PLAZA[i], PLAZA[(i + 1) % PLAZA.length]), m = w.long / 2, high = (wide * BOARDS.lalaTuah.h) / BOARDS.lalaTuah.w, y1 = y + TOP - 0.2;
    board(t, 'lalaTuah', [w.at(m + wide / 2, y1 - high, 0.45), w.at(m - wide / 2, y1 - high, 0.45), w.at(m - wide / 2, y1, 0.45), w.at(m + wide / 2, y1, 0.45)]);
  }
}

// ---------- the Grand Steps ----------

// The slot between the two walls of the mall, from its mouth in the north to its end: the x of the west wall and of the glass wall at z.
const WEST = [[1842, -432.5], [1861.7, -432.5], [1861.8, -429.3], [1903.2, -416.1]];
const EAST = [[1844.9, -421.8], [1854.8, -422.7], [1866.5, -422.2], [1876.2, -420.3], [1888.4, -416.1], [1900.7, -411.4]];
const onLine = (line, z) => {
  const found = line.findIndex(([v]) => v >= z), i = found < 0 ? line.length - 1 : Math.max(1, found);
  const [z0, x0] = line[i - 1], [z1, x1] = line[i];
  return mix(x0, x1, (z - z0) / (z1 - z0));
};
// [from z, to z, how high the foot stands, how high it ends]: a flight climbs, a terrace is flat. Heights above the foot of the first step.
export const FLIGHTS = [[1850, 1855, 0, 2.2], [1855, 1866, 2.2, 2.2], [1866, 1871, 2.2, 4.4], [1871, 1881, 4.4, 4.4], [1881, 1885, 4.4, 6], [1885, 1900.5, 6, 6]];
const RISE = 0.17;

function steps(t) {
  const { b, plain } = t, z0 = FLIGHTS[0][0], end = FLIGHTS.at(-1)[1], base = Math.min(t.ground(-432.5, z0), t.ground(-422.5, z0));
  const span = (z) => [onLine(WEST, z) + 0.02, onLine(EAST, z) - 0.02];
  const level = (za, zb, y) => {
    // Cut where the walls of the slot bend, so that no corner sticks out.
    const marks = [za, ...[...WEST, ...EAST].map(([z]) => z).filter((z) => z > za + 0.05 && z < zb - 0.05).sort((p, q) => p - q), zb];
    for (let k = 1; k < marks.length; k++) {
      const [w0, e0] = span(marks[k - 1]), [w1, e1] = span(marks[k]);
      flat(b, [[w0, y, marks[k - 1]], [e0, y, marks[k - 1]], [e1, y, marks[k]], [w1, y, marks[k]]], UP);
    }
  };
  for (const [za, zb, lo, hi] of FLIGHTS) {
    if (lo === hi) {
      b.use(STEP_STONE, KIND.tile, { night: 0.45, lit: 0.05 });
      level(za, zb, base + hi);
      continue;
    }
    const n = Math.max(1, Math.round((hi - lo) / (plain ? RISE * 3 : RISE))), tread = (zb - za) / n;
    for (let k = 0; k < n; k++) {
      const z = za + k * tread, y0 = base + mix(lo, hi, k / n), y1 = base + mix(lo, hi, (k + 1) / n), [x0, x1] = span(z);
      b.use(RISER, KIND.concrete, { night: 0.45 });
      flat(b, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, -1]);
      b.use(STEP_STONE, KIND.tile, { night: 0.45, lit: 0.05 });
      level(z, z + tread, y1);
    }
  }
  // The west side of the lower part is open: a wall of pale stone up to each level, and planters on the terraces.
  b.use(SHADE, KIND.concrete, { night: 0.4 });
  const x = WEST[0][1] + 0.02;
  for (const [za, zb, lo, hi] of FLIGHTS) {
    if (za >= 1861.7) break;
    const z1 = Math.min(zb, 1861.7), top = mix(lo, hi, (z1 - za) / (zb - za));
    flat(b, [[x, base - 0.6, za], [x, base - 0.6, z1], [x, base + top + 0.3, z1], [x, base + lo + 0.3, za]], [-1, 0, 0]);
  }
  for (const [za, zb, lo, hi] of FLIGHTS) {
    if (lo !== hi || plain) continue;
    for (let z = za + 2; z < zb - 1.5; z += 4) {
      const [w, e] = span(z), px = mix(w, e, 0.15), y = base + hi;
      b.use(0x8a8781, KIND.concrete, { night: 0.35 }).box(px - 0.45, px + 0.45, y, y + 0.55, z - 0.9, z + 0.9, 'xXYzZ');
      b.use(0x3f7a3a, KIND.cloth, { night: 0.25 }).tube([px, y + 0.5, z], [px, y + 1.5, z], 0.6, 0.25, 6, true);
    }
  }
  // Nobody gets on: walls across the foot and along the open side. The walls of the mall close the rest. The walls across reach into the
  // mall, whose walls run a little differently on weak devices.
  const [w0, e0] = span(z0);
  t.wall(w0, z0, e0 + 1.5, z0, base - 1.5, base + 9);
  t.wall(x, z0, x, 1861.7, base - 1.5, base + 9);
  t.wall(x, 1861.7, -429.3, 1861.7, base - 1.5, base + 9);
  const [w1, e1] = span(end);
  t.wall(w1 - 1.5, end, e1 + 1.5, end, base - 1.5, base + 9);
}

export function* lalaFront(t) {
  gate(t);
  yield;
  plaza(t);
  yield;
  steps(t);
}
