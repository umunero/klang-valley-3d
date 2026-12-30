// Hang Tuah: the covered link from the hall of the monorail station over the street, along the roof of the round building and on over the
// square to LaLaport. After OpenStreetMap (a corridor on layer 1, 25 December 2026) and Street View (Jun 2024: a bridge with green glass
// where it leaves the station). The link is the same line as `links` in shared/stations.js (`LINK`), and a test checks it. The map has no
// such footway: the game makes the floor and the walls to walk against (`own`), and this file draws the rest.
// Heights are metres above the ground. The hall is 7.9 m above the street here, so the link falls slowly to the door of LaLaport.

import { KIND } from '../../world/build.js';
import { UP, front, flat, mix } from '../../world/fronts.js';
import { DRUM } from './hub.js';

export const LINK = [[-612.9, 1911.8, 8.05], [-602.9, 1927.3, 8], [-591.1, 1930.8, 7.6], [-529, 1921.8, 6.6]];
export const WIDTH = 3.2; // between the posts

const HALF = WIDTH / 2, WHITE = 0xe4e6e2, GREEN = 0x8fc9b9, ROOF = 0xb9bdbe;

export function* link(t) {
  const { b, g, plain } = t;
  for (let i = 1; i < LINK.length; i++) {
    yield;
    const from = LINK[i - 1], to = LINK[i], w = front(from, to), y0 = t.ground(from[0], from[1]) + from[2], y1 = t.ground(to[0], to[1]) + to[2], long = w.long;
    const p = (s, o, h) => { const q = w.at(s, 0, o); return [q[0], mix(y0, y1, s / long) + h, q[2]]; };
    const a = i === 1 ? 0 : -HALF, e = i === LINK.length - 1 ? long + 0.3 : long + HALF; // the pieces overlap at the bends
    // The floor and the beam under it. At the bends it lies a little higher than the floor of the game.
    t.floor([p(a, -HALF, 0), p(e, -HALF, 0), p(e, HALF, 0), p(a, HALF, 0)]);
    b.use(0xa9aaa7, KIND.concrete, { night: 0.3 }).beam(p(a, 0, -0.25), p(e, 0, -0.25), WIDTH + 0.5, 0.5);
    b.use(0x56595c, KIND.steel, { night: 0.3 });
    for (let s = Math.max(1, a + 1); s < e - 0.5; s += plain ? 7 : 3.5) b.beam(p(s, -HALF - 0.2, -0.55), p(s, HALF + 0.2, -0.55), 0.14, 0.3);
    // The roof: flat, grey, with a pale edge and a lamp strip below.
    b.use(ROOF, KIND.ribs, { night: 0.1 }).beam(p(a, 0, 3.0), p(e, 0, 3.0), WIDTH + 0.9, 0.22);
    b.use(0xf0f1ee, KIND.paint, { night: 0.5, lit: 0.1 });
    flat(b, [p(a, -HALF - 0.4, 2.88), p(e, -HALF - 0.4, 2.88), p(e, HALF + 0.4, 2.88), p(a, HALF + 0.4, 2.88)], [0, -1, 0]);
    for (const k of [-1, 1]) {
      // A white panel up to the rail, then green glass up to the roof, and posts of white steel. The link comes to the door of the hall at a slant, 8 degrees: both sides begin
      // at the wall of the hall.
      const from = i === 1 ? -0.04 - 0.14 * k * HALF : a;
      b.use(WHITE, KIND.panel, { night: 0.4 }).beam(p(from, k * HALF, 0.5), p(e, k * HALF, 0.5), 0.1, 1.0);
      g.use(GREEN, KIND.glass, { glow: 0.04 });
      flat(g, [p(from, k * HALF, 1.0), p(e, k * HALF, 1.0), p(e, k * HALF, 2.9), p(from, k * HALF, 2.9)], UP);
      b.use(WHITE, KIND.paint, { night: 0.45 });
      for (let s = a + 0.3; s < e; s += plain ? 7 : 3.5) b.beam(p(s, k * HALF, 0.05), p(s, k * HALF, 2.95), 0.12, 0.14);
    }
    if (!plain) {
      b.use(0xfff4dc, 0, { glow: 0.9 });
      for (let s = 1.5; s < long - 1; s += 4.5) flat(b, [p(s, -0.1, 2.86), p(s + 1.4, -0.1, 2.86), p(s + 1.4, 0.1, 2.86), p(s, 0.1, 2.86)], [0, -1, 0]);
    }
    // Round white columns under the long pieces, not where the link runs over the round building.
    for (let s = 6; s < long - 3; s += 15) {
      const [x, y, z] = p(s, 0, 0);
      if (Math.hypot(x - DRUM.x, z - DRUM.z) < DRUM.r + 1.5) continue;
      const low = t.ground(x, z) - 0.3;
      if (y - low < 3) continue;
      b.use(0xe9e8e2, KIND.concrete, { night: 0.2 }).tube([x, low, z], [x, y - 0.5, z], 0.42, 0.42, plain ? 8 : 12, false);
      b.box(x - 1.3, x + 1.3, y - 0.5, y - 0.45, z - 0.45, z + 0.45, 'xXyYzZ');
      t.wall(x - 0.4, z - 0.4, x + 0.4, z + 0.4, low, y - 0.5);
    }
  }
}
