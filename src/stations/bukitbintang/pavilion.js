// Pavilion: silver walls on both sides of a high open gate that carries the name, and the crystal fountain before it.

import { KIND } from '../../world/build.js';
import { UP, flat, front } from '../../world/fronts.js';
import { clad, nameOn, standing } from '../parts.js';
import { outside } from './helpers.js';

// The pictures of this place's fronts, painted into the second sheet of the station (`pictures` in the file of the station).
// Names must be different from all other boards and pictures, so begin them with the name of the place.
export const PICTURES = {};

// Pavilion: silver walls on both sides of a high open gate that carries the name.
export function pavilion(t, street) {
  const y = street([[145.1, 1042.8], [187.6, 1070.9]]);
  const inside = [190, 1030], [p, q] = [[158.3, 1051.7], [172.3, 1061]], { b, plain } = t, w = outside([p, q], inside, 0), f = front(w.line[0], w.line[1]);
  const wall = [{ to: y + 6.4, color: 0x35302c, kind: KIND.paint, night: 0.5, out: 0.5 }, { to: y + 13, color: (n) => (n % 3 ? 0x6a5d49 : 0x2f2c29), kind: KIND.glass, night: 0.5, lit: 0.16 }, { to: y + 28.6, color: (n) => (n % 2 ? 0xc4c8c9 : 0xb2b7b9), kind: KIND.ribs, night: 0.4, lit: 0.03, out: 0.2 }, { to: y + 30.2, color: 0xdadddc, kind: KIND.paint, night: 0.4, out: 0.3 }];
  clad(t, [[145.1, 1042.8], p], inside, y + 5, wall, { panel: 5 });
  clad(t, [q, [187.6, 1070.9]], inside, y + 5, wall, { panel: 5 });
  clad(t, [[199.4, 1063.6], [304.8, 1053.8]], inside, y + 5, wall, { panel: 12 });
  const at = (s, h, o) => f.at(s, y + h, o);
  b.use(0xc9cdcd, KIND.steel, { night: 0.5, lit: 0.04 });
  for (const s of [0.5, f.long - 0.5]) b.beam(at(s, -0.5, 1), at(s, 29, 1), 0.9).beam(at(s, 28.6, -8), at(s, 28.6, 5), 0.8);
  for (let i = 0, n = plain ? 3 : 6; i <= n; i++) b.beam(at(0.5, 28.8, -8 + (13 * i) / n), at(f.long - 0.5, 28.8, -8 + (13 * i) / n), 0.3, 0.6);
  nameOn(t, 'pavilion', p, q, inside, y + 24.8, 15, 2.2, { off: 5.2, color: 0x6d7475 });
}

// The crystal fountain in front of it: three bowls with flowers above each other, in a round pool.
export function crystalFountain(t, x, z) {
  standing(t, x, t.ground(x, z), z, 0, (o) => {
    const { b, g, plain } = o, n = plain ? 8 : 16, R = 6.4, ring = (r, h, m = n) => Array.from({ length: m }, (_, i) => [Math.cos((i / m) * 6.2832) * r, h, Math.sin((i / m) * 6.2832) * r]);
    b.use(0x4a4d50, KIND.stone, { night: 0.6 }).tube([0, -0.4, 0], [0, 0.6, 0], R, R, n, true);
    b.use(0x8fc7d6, KIND.glass, { night: 0.6, lit: 0.25 });
    flat(b, ring(R - 0.35, 0.63), UP);
    const bowls = [[0.6, 2.2, 1.1, 2.5, 0x2f6b46], [2.5, 3.9, 0.9, 1.95, 0xb8322b], [4.2, 5.4, 0.7, 1.45, 0x2f6b46]];
    b.use(0x3a3d40, KIND.steel, { night: 0.5 }).tube([0, 0.5, 0], [0, 4.4, 0], 0.5, 0.4, n);
    for (const [y0, y1, r0, r1, color] of bowls) {
      b.use(color, KIND.gold, { night: 0.7, lit: 0.12 }).tube([0, y0 + 0.2, 0], [0, y1, 0], r0, r1, n);
      b.use(0xf2a53a, KIND.paint, { night: 0.7, lit: 0.2 }).tube([0, y1, 0], [0, y1 + 0.12, 0], r1 + 0.05, r1 + 0.05, n);
      b.use(0x9fd3df, KIND.glass, { night: 0.6, lit: 0.25 });
      flat(b, ring(r1, y1 + 0.125), UP);
    }
    // Water in arcs, from the edge towards the bowls.
    g.use(0xeaf6fa, KIND.plain, { glow: 0.3 });
    for (let i = 0, m = plain ? 6 : 12; i < m; i++) {
      const a = (i / m) * 6.2832, c = Math.cos(a), s = Math.sin(a), p = (k) => [c * (5.6 - 3 * k), 0.7 + 13 * k * (1 - k), s * (5.6 - 3 * k)], parts = plain ? 3 : 5;
      for (let k = 0; k < parts; k++) g.beam(p(k / parts), p((k + 1) / parts), 0.09);
    }
    ring(R, 0, 10).forEach(([u, , v], i, all) => { const [p, , q] = all[(i + 1) % 10]; o.wall(u, v, p, q, -1, 1.4); });
  });
}
