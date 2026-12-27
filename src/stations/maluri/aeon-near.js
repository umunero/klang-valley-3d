// The small things round AEON Maluri, close to the stations: the ways from the entrances A and D (and from B to its bus stop) with paving and
// yellow paving, the signs "AEON Maluri" on posts, the apron in front of the door that the way from A leads to, the two long covered walkways
// (OpenStreetMap: covered footways 1271441122, 1271441123 and 1271441124, 25 December 2026), hedges along the plinth and the two booths at the
// exit of the car park. The footways are those of OpenStreetMap where they exist; what is by eye is said in docs/places/maluri.md.
// B has no way to AEON on the street: Jalan Cheras (two carriageways) lies between. The real way is the passage below, so B only gets its
// footway to the bus stop.

import { KIND } from '../../world/build.js';
import { UP, flat, front, slab } from '../../world/fronts.js';
import { boardAcross, standing, tactile } from '../parts.js';
import { NEW_WING } from './aeon-new.js';

// The frame of an exit: x along the stairs (down), z to the right, as in shared/stations.js.
const frame = (x, z, a) => (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)];
const A = frame(1716.1, 3597.9, 0.96);
const F3 = front(NEW_WING[3], NEW_WING[4]), F2 = front(NEW_WING[2], NEW_WING[3]);
const at = (f, s, o) => { const [x, , z] = f.at(s, 0, o); return [x, z]; };

// The ways. Each is a list of places [x, z].
export const WAYS = {
  // From Entrance A round the north-east side of the pavilion, to the apron in front of the door. By eye, as the map has no footway here.
  a: [A(-9.5, -1.5), A(-9.5, -11.5), A(27, -11.5), [1750.2, 3617.4], at(F3, 38.6, 3.4)],
  // From Entrance B along the footways of the map to the bus stop and the road (footways 570476926 and 618166352).
  b: [[1708.6, 3692.6], [1714.2, 3698.3], [1724.8, 3699.3], [1732.5, 3700.6]],
  s: [[1726.3, 3702.6], [1725.4, 3699.4]],
  // From Entrance D (footway 1271441122, covered all the way), over the mouth of Jalan Jejaka (the crossing of the map) to the walkway of AEON.
  d: [[1795.7, 3723.8], [1802.7, 3715.4], [1796, 3711], [1780.1, 3683.8], [1778.9, 3675.9], [1775.3, 3668.4]],
  // The walkway along the south-east front (footways 1271441123, 1271441125, 1271441124 and 1271441126), 11 m from the wall.
  k: [[1775, 3667.9], [1801.8, 3652.5], [1808, 3649], [1821.6, 3641.2], [1826.4, 3638.4], [1831.6, 3635.4]],
  // From the walkway to the shop entrance of the south-east front.
  j: [at(F2, 19.5, 11.2), at(F2, 19.5, 0.9)],
};

// Paving along a line: slabs of light stone, a little above the ground. The bends get a square.
function paving(t, line, wide, color = 0xaca89f) {
  const { b } = t, h = wide / 2, y = (x, z) => t.ground(x, z) + 0.045;
  b.use(color, KIND.tile, { night: 0.45 });
  for (let i = 1; i < line.length; i++) {
    const w = front(line[i - 1], line[i]), n = Math.max(1, Math.ceil(w.long / (t.plain ? 8 : 4)));
    for (let k = 0; k < n; k++) {
      const s0 = (w.long * k) / n, s1 = (w.long * (k + 1)) / n;
      const c = [[s0, h], [s1, h], [s1, -h], [s0, -h]].map(([s, o]) => { const [x, , z] = w.at(s, 0, o); return [x, y(x, z), z]; });
      flat(b, c, UP, [[-h, s0], [-h, s1], [h, s1], [h, s0]]);
    }
  }
  for (const [x, z] of line.slice(1, -1)) flat(b, [[-h, -h], [h, -h], [h, h], [-h, h]].map(([i, k]) => [x + i, y(x, z) + 0.004, z + k]), UP);
}

// A slab of paving between four places.
function apron(t, corners, color = 0xaaa8a1) {
  const { b } = t;
  b.use(color, KIND.tile, { night: 0.5, lit: 0.04 });
  flat(b, corners.map(([x, z]) => [x, t.ground(x, z) + 0.05, z]), UP, corners.map(([x, z]) => [x, z]));
}

// A post with a plate "AEON Maluri" on both sides. It looks along `turn`: people who come along the way read it.
function waySign(t, x, z, turn) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b } = o;
    b.use(0x3b4046, KIND.steel, { night: 0.5 }).tube([0, -0.3, 0], [0, 2.35, 0], 0.05, 0.05, o.plain ? 5 : 6, false);
    b.use(0xc4177c, KIND.paint, { night: 0.7, lit: 0.1 }).box(-0.04, 0.04, 2.05, 2.66, -0.66, 0.66, 'xXYzZy');
    for (const k of [-1, 1]) boardAcross(o, 'aeonWay', k * 0.045, 2.1, 0, 1.2, 0.45, k);
    o.wall(-0.07, 0, 0.07, 0, -0.5, 2.7);
    o.wall(0, -0.07, 0, 0.07, -0.5, 2.7);
  });
}

// A barrel vault of white sheet on slim posts over a footway, with a white rail on both sides. line: places [x, z].
function vault(t, line, { half = 1.8, high = 3.2, rise = 0.95 } = {}) {
  const { b, plain } = t, arc = plain ? 3 : 5;
  for (let i = 1; i < line.length; i++) {
    const w = front(line[i - 1], line[i]), n = Math.max(1, Math.round(w.long / (plain ? 8 : 5))), p = (s, o, h) => { const [x, , z] = w.at(s, 0, o); return [x, t.ground(x, z) + h, z]; };
    b.use(0xdfe2e3, KIND.steel, { night: 0.5, lit: 0.04 });
    for (let k = 0; k <= n; k++) {
      for (const o of [-half, half]) {
        const [x, y, z] = p((w.long * k) / n, o, 0);
        b.box(x - 0.07, x + 0.07, y - 0.2, y + high, z - 0.07, z + 0.07, 'xXzZ');
        t.wall(x - 0.07, z - 0.07, x + 0.07, z + 0.07, y - 0.5, y + high);
      }
    }
    // The roof: arcs over the footway, a sheet between them. Corrugated, white.
    const row = (s) => Array.from({ length: arc + 1 }, (_, j) => { const a = (j / arc) * 2 - 1; return p(s, a * (half + 0.35), high + rise * (1 - a * a)); });
    for (let k = 0; k < n; k++) {
      const s0 = (w.long * k) / n, s1 = (w.long * (k + 1)) / n, r0 = row(s0), r1 = row(s1);
      b.use(0xf1f3f3, KIND.ribs, { night: 0.1 });
      for (let j = 0; j < arc; j++) flat(b, [r0[j], r1[j], r1[j + 1], r0[j + 1]], UP, [[0, 0], [s1 - s0, 0], [s1 - s0, 1], [0, 1]]);
      // The white rails at the sides, a metre high: a panel, seen from both sides.
      b.use(0xf4f5f5, KIND.paint, { night: 0.6, lit: 0.06 });
      for (const o of [-half, half]) {
        const [a, c] = [p(s0, o, 0.3), p(s1, o, 0.3)], up = (q) => [q[0], q[1] + 0.7, q[2]];
        flat(b, [a, c, up(c), up(a)], [Math.sign(o) * w.out[0], 0, Math.sign(o) * w.out[2]]);
        if (!plain) flat(b, [a, c, up(c), up(a)], [-Math.sign(o) * w.out[0], 0, -Math.sign(o) * w.out[2]]);
      }
    }
  }
}

// A booth with a green curved roof at a car park gate, on four posts, with a pay machine. At x, z, looking along `turn`.
function booth(t, x, z, turn) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b, plain } = o, arc = plain ? 4 : 6;
    b.use(0x3b4046, KIND.steel, { night: 0.5 });
    for (const [u, v] of [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]]) b.box(u - 0.05, u + 0.05, -0.3, 2.3, v - 0.05, v + 0.05, 'xXzZ');
    b.use(0x2f9e5f, KIND.paint, { night: 0.5, lit: 0.03 });
    const row = (u) => Array.from({ length: arc + 1 }, (_, j) => { const a = (j / arc) * Math.PI; return [u, 2.3 + Math.sin(a) * 0.55, -Math.cos(a) * 1.3]; });
    const r0 = row(-1.7), r1 = row(1.7);
    for (let j = 0; j < arc; j++) flat(b, [r0[j], r1[j], r1[j + 1], r0[j + 1]], UP);
    b.use(0xe9eceb, KIND.paint, { night: 0.6, lit: 0.05 }).box(-0.5, 0.5, -0.3, 1.25, 1.05, 1.35, 'xXYzZ');
    b.use(0x2a2e32, KIND.paint, { night: 0.5, lit: 0.1 }).box(-0.4, 0.4, 0.8, 1.15, 1.34, 1.37, 'Z');
    o.wall(-1.5, -1, 1.5, -1, -0.5, 2.5);
    o.wall(-1.5, 1, 1.5, 1, -0.5, 2.5);
  });
}

export function* aeonSmall(t) {
  const { b } = t, w = WAYS;
  // Paving of the ways and the yellow paving along the middle.
  for (const [key, wide] of [['a', 3], ['b', 2.4], ['s', 2.4], ['d', 3], ['k', 3.2], ['j', 3.4]]) {
    paving(t, w[key], wide);
    tactile(t, w[key]);
    yield;
  }
  // The apron in front of the door in the notch of the south-west front, under the canopy and out to the lobby of the passage.
  apron(t, [at(F3, 34.6, 0.3), at(F3, 43.1, 0.3), at(F3, 43.1, 4.1), at(F3, 34.6, 4.1)]);
  tactile(t, [at(F3, 39.4, 4.1), at(F3, 39.4, 0.9)]);
  yield;

  // Signs on posts, where the ways begin, bend and end.
  const read = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  waySign(t, ...A(-11.5, -6.5), 0.96 + Math.PI);
  waySign(t, ...A(10, -13.4), 0.96);
  waySign(t, ...at(F3, 31.8, 5.2), read(w.a[3], w.a[4]));
  waySign(t, 1799.6, 3708.4, read(w.d[2], w.d[3]));
  waySign(t, 1784, 3685.6, read(w.d[3], w.d[5]));
  waySign(t, ...at(F2, 6, 9.2), read(w.k[3], w.k[2]));
  yield;

  // The covered walkways: the one in front of the south-east wall (two pieces, as in the map) and that of Entrance D along the far side of Jalan Jejaka.
  vault(t, [[1775, 3667.9], [1801.8, 3652.5]]);
  vault(t, [[1808, 3649], [1821.6, 3641.2]]);
  yield;
  vault(t, [[1796, 3711], [1780.1, 3683.8], [1849.1, 3644.1]], { half: 1.5 });
  yield;

  // Hedges along the plinth of the south-west front and of the west wall: low and clipped, a metre from the wall.
  if (!t.plain) {
    b.use(0x3f6b36, KIND.cloth, { night: 0.3 });
    const hedge = (f, s0, s1) => {
      const g = Math.min(...[s0, (s0 + s1) / 2, s1].map((s) => { const [x, , z] = f.at(s, 0, 1.5); return t.ground(x, z); }));
      slab(b, f, s0, s1, g - 0.1, g + 0.95, 1.1, 1.9, true);
      const [x0, , z0] = f.at(s0, 0, 1.9), [x1, , z1] = f.at(s1, 0, 1.9);
      t.wall(x0, z0, x1, z1, g - 0.5, g + 1);
    };
    hedge(F3, 1, 22);
    hedge(F3, 31, 34);
    hedge(front(NEW_WING[7], NEW_WING[8]), 2, 43);
    yield;
    // The booths at the exit of the car park, one on each side of the lane that leaves the west wall (OpenStreetMap: service road 1230135092).
    const lane = front([1721.8, 3565], [1711, 3571.5]), turn = Math.atan2(6.5, -10.8);
    booth(t, ...at(lane, 5.5, 3.4), turn);
    booth(t, ...at(lane, 5.5, -3.4), turn);
  }
  yield;
}
