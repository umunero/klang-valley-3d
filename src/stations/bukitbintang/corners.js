// What stands on the corners, the islands and the strips of the crossing: high lamp posts, white tubs, low posts of stone, bushes and fan palms. Where they stand and how
// high they are was measured in the photos that docs/places/bukitbintang.md names, to about 0.5 m. The ground there is shared/crossing.js, the traffic lights are in
// crossing.js, the hedges in street.js. The trees and the bushes are `trees` in shared/crossing.js: they are plants of the city.

import { BUKITBINTANG, onRaised } from '../../../shared/crossing.js';
import { KIND } from '../../world/build.js';
import { DOWN, UP, flat, mix } from '../../world/fronts.js';
import { KERB } from '../../world/walls.js';
import { standing } from '../parts.js';
import { LAMP, bar, lathe, rod } from './helpers.js';

// White round tubs with a dark bush: on the strip south of the crossing, in front of McDonald's, and three on the island in front of Plaza Redland
export const TUBS = [[-31.9, 1241.5], [-51.3, 1226.5], [-44.6, 1251.55], [-49.4, 1254.2], [-40.5, 1256.75]];
// Low posts that keep cars off, in rows, one every 0.6 m: in front of McDonald's, at Lot 10, at Plaza Redland and at WOLO. No walls: one gets through between them
const ROWS = [
  [[-53.6, 1240.1], [-52.3, 1238.5], [-51.55, 1237.2], [-50.95, 1235.6], [-50.45, 1234.2]], [[-49.85, 1231.95], [-49.1, 1229.85]], [[-19.05, 1235.4], [-19.1, 1237.5], [-19.5, 1239], [-20.1, 1240]],
  [[-49, 1262.85], [-47.5, 1263.85]], [[-45.05, 1264.4], [-43.85, 1264]], [[-25.5, 1200.75], [-24.95, 1201.05]], [[-23.2, 1202.5], [-23.1, 1202.55]],
];
export const STUBS = ROWS.flatMap((line) => {
  const out = [];
  let left = 0;
  line.slice(1).forEach(([x, z], i) => {
    const [a, c] = line[i], l = Math.hypot(x - a, z - c);
    for (; left <= l; left += 0.61) out.push([mix(a, x, left / l), mix(c, z, left / l), Math.atan2(z - c, x - a)]);
    left -= l;
  });
  return out;
});
// The high ones: two at every corner, a gate for who walks. [x, z, turn]. Those of McDonald's have a bar on top
export const GATE = [[-50.25, 1233.65, -1.8], [-50, 1232.45, -1.8], [-18.75, 1233.2, -1.3], [-18.6, 1233.75, -1.3], [-46.75, 1264.05, -0.2], [-45.6, 1264.3, -0.2], [-24.4, 1201.5, 0.6], [-23.6, 1202.1, 0.6]];
// Fan palms: four on the strip north of the crossing, four south of it. [x, z, height of the stem]
export const FANS = [[-48.5, 1194.8, 1.2], [-47.3, 1198.1, 1.3], [-46.35, 1202.2, 1.1], [-45.1, 1205.7, 1.3], [-28.9, 1250.4, 1.4], [-26.5, 1255.8, 1.6], [-25.6, 1259.5, 1.7], [-24.8, 1261.8, 1.5]];

// How high the ground is there, also on something raised
const ground = (t, x, z) => t.ground(x, z) + (onRaised(BUKITBINTANG, x, z) ? KERB : 0);

// A bed of sand, a rounded square. The bush on it is a plant of the city, but not on weak devices: there it is a simple shape
function bed(t, [x, z, turn, long, wide]) {
  standing(t, x, ground(t, x, z), z, turn, (o) => {
    const { b, plain } = o, n = plain ? 6 : 10, ring = (size, y) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = size / (c ** 4 + s ** 4) ** 0.25;
      return [(c * k * long) / 2, y, (-s * k * wide) / 2];
    });
    b.use(0x8b7650, KIND.concrete, { night: 0.45 }).face(ring(1.12, 0.03));
    if (plain) b.use(0x362627, KIND.cloth, { night: 0.45 }).skin([ring(0.86, 0), ring(1, 0.5), ring(0.6, 0.95)]).face(ring(0.6, 0.95));
    const [u, v] = [long * 0.42, wide * 0.42];
    for (const k of [-1, 1]) {
      o.wall(-u, v * k, u, v * k, -0.5, 0.95);
      o.wall(u * k, -v, u * k, v, -0.5, 0.95);
    }
  });
}

function tub(t, [x, z], i) {
  const { b, plain } = t, y = ground(t, x, z), n = plain ? 5 : 8;
  lathe(b.use(0xe6e4dc, KIND.plain, { night: 0.6 }), x, z, plain ? [[y, 0.4], [y + 0.72, 0.55]] : [[y, 0.36], [y + 0.36, 0.52], [y + 0.72, 0.55]], n, plain ? 't' : '');
  if (!plain) b.use(0x4a2436, KIND.cloth, { night: 0.5 }).face(Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return [x + Math.cos(a) * 0.54, y + 0.7, z - Math.sin(a) * 0.54]; }));
  lathe(b.use(i % 2 ? 0x2f5226 : 0x3a5f2c, KIND.cloth, { night: 0.5 }), x, z, [[y + 0.62, 0.24], [y + 0.95, 0.5], [y + 1.25 + (i % 3) * 0.12, 0.26]], n - 2, 't');
  t.wall(x - 0.45, z, x + 0.45, z, y - 0.5, y + 1);
  t.wall(x, z - 0.45, x, z + 0.45, y - 0.5, y + 1);
}

// Of pale stone, with a flat top that shines
function post(t, x, z, turn, high) {
  standing(t, x, ground(t, x, z), z, turn, ({ b }) => {
    const w = high > 1 ? 0.13 : 0.1;
    b.use(0x8f8a80, KIND.stone, { night: 0.5 }).box(-w, w, 0, high, -w, w, 'xXzZ');
    b.use(0xc9cac6, KIND.steel, { night: 0.5 }).box(-w, w, 0, high, -w, w, 'Y');
  });
}

// A fan palm: a thin stem, and round folded leaves on stalks. up: how far a leaf stands up, the lower ones hang
function fan(t, [x, z, stem], i) {
  const { b } = t, y = ground(t, x, z), top = [x + 0.05, y + stem, z - 0.04], n = 8, parts = 6;
  rod(b.use(0x5b4c3a, KIND.concrete, { night: 0.4 }), [x, y - 0.1, z], top, 0.14);
  for (let k = 0; k < n; k++) {
    const a = i * 1.7 + k * 2.4, c = Math.cos(a), s = Math.sin(a), up = mix(1.05, -0.05, k / (n - 1)), far = 0.42 + 0.12 * Math.cos(up), r = 0.5 + (k % 3) * 0.05, tilt = up - 0.75;
    const hub = [top[0] + c * far * Math.cos(up), top[1] + 0.12 + far * Math.sin(up), top[2] + s * far * Math.cos(up)];
    // From the end of the stalk to a point on the edge, so far round to the left or right. deep: every other one lies deeper, those are the folds
    const edge = (w, deep) => {
      const ahead = Math.cos(w) * r, side = Math.sin(w) * r;
      return [hub[0] + c * ahead * Math.cos(tilt) - s * side, hub[1] + ahead * Math.sin(tilt) - deep - Math.abs(w) * 0.05, hub[2] + s * ahead * Math.cos(tilt) + c * side];
    };
    rod(b.use(0x6f8a3a, KIND.cloth, { night: 0.45 }), top, hub, 0.03);
    const rim = Array.from({ length: parts + 1 }, (_, m) => edge(((m / parts) * 2 - 1) * 2.2, m % 2 ? 0.13 : 0));
    for (let m = 0; m < parts; m++) {
      b.use(m % 2 ? 0x3f7426 : [0x67a339, 0x74ad40, 0x5b9634][(i + k) % 3], KIND.cloth, { night: 0.5 }); // one side of a fold is darker
      for (const to of [UP, DOWN]) flat(b, [hub, rim[m], rim[m + 1]], to);
    }
  }
}

// A black post of 11 m with four curved arms and flat white lamps
function lampPost(t, x, z, turn) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b, plain } = o, black = () => b.use(0x17181a, KIND.paint, { night: 0.45 });
    if (plain) black().tube([0, -0.2, 0], [0, 11.2, 0], 0.13, 0.07, 4, false);
    else {
      black().tube([0, -0.2, 0], [0, 2.4, 0], 0.15, 0.13, 6, false).tube([0, 2.4, 0], [0, 11.4, 0], 0.09, 0.06, 6, false).box(-0.17, 0.17, 2.35, 2.5, -0.17, 0.17);
      b.use(0xb9bcbb, KIND.paint, { night: 0.5 }).box(-0.42, -0.13, 1.5, 2.15, -0.18, 0.18, 'xYyzZ'); // a box for the cables
    }
    for (const [c, s] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const at = (r, y) => [c * r, y, s * r], arm = plain ? [at(0.05, 9.9), at(2.1, 10.95)] : [at(0.05, 9.3), at(0.32, 10.3), at(1, 10.85), at(2.1, 10.95)], [w, d] = c ? [0.42, 0.17] : [0.17, 0.42], [mx, , mz] = at(2.5, 0);
      black();
      for (let i = 1; i < arm.length; i++) rod(b, arm[i - 1], arm[i], 0.07);
      b.use(0xe9ebec, KIND.paint, { night: 0.6 }).box(mx - w, mx + w, 10.9, 11.02, mz - d, mz + d, plain ? 'Y' : 'xXYzZ');
      b.use(LAMP, 0, { glow: 0.95 }).box(mx - w, mx + w, 10.9, 11.02, mz - d, mz + d, 'y');
    }
    o.wall(-0.15, 0, 0.15, 0, -0.5, 6);
    o.wall(0, -0.15, 0, 0.15, -0.5, 6);
  });
}

export function* corners(t) {
  for (const [x, z, turn] of BUKITBINTANG.lamps) lampPost(t, x, z, turn);
  yield;
  TUBS.forEach((at, i) => tub(t, at, i));
  BUKITBINTANG.beds.forEach((at) => bed(t, at));
  yield;
  if (t.plain) return;
  for (const [x, z, turn] of STUBS) post(t, x, z, turn, 0.55);
  for (const [x, z, turn] of GATE) post(t, x, z, turn, 1.15);
  bar(t.b.use(0x8f8a80, KIND.stone, { night: 0.5 }), ...GATE.slice(0, 2).map(([x, z]) => [x, ground(t, x, z) + 1.08, z]), 0.2, 0.16);
  yield;
  for (const [i, at] of FANS.entries()) {
    fan(t, at, i);
    if (i % 3 === 2) yield;
  }
}
