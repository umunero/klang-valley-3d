// A new skin for a whole building: all walls of its outline, one band above the other, with mitred corners and a lip on top. Made for the malls
// of Maluri, whose outlines in the map are long and bent. The skin stands `off` metres in front of the walls of the map, so what the city draws
// there (shopfronts, made-up names) is covered. The tool in parts.js (clad) does a chain of walls with one point inside; this one takes a closed
// outline of any shape, also with notches, and works out the outside from the way round the outline goes.

import { KIND } from '../../world/build.js';
import { flat, front, mix } from '../../world/fronts.js';

// Which way the outline goes: the front() of a wall looks outwards when this is positive.
const turn = (ring) => ring.reduce((s, [x, z], i) => { const [p, q] = ring[(i + 1) % ring.length]; return s + (x * q - p * z) / 2; }, 0);

// ring: the corners [x, z], not repeated at the end. from: the y of the foot. bands: from the bottom up, { to, color, kind, night, lit, glow, out } with
// y above the world (like clad() in parts.js); color can be a function of the number of the panel. panel: about how wide each panel is, on weak
// devices three times that. skip(i): true for walls that need no skin (a wall that touches another building). Gives the corners of the
// outer skin [x, z] in the order of the ring, so that a roof or a sign can stand on it.
export function wrap(t, ring, from, bands, { panel = 0, off = 0.4, skip = () => false } = {}) {
  const { b } = t, n = ring.length, sign = turn(ring) >= 0 ? 1 : -1;
  const sides = ring.map((p, i) => {
    const w = front(p, ring[(i + 1) % n]);
    return sign > 0 ? w : { ...w, out: w.out.map((v) => -v) };
  });
  // Where the outer skin has its corners: both walls pushed out, and met. Sharp corners are cut at 3 times the distance.
  const corner = (i, o) => {
    const [n0, n1] = [sides[(i + n - 1) % n].out, sides[i].out], k = Math.max(0.3, 1 + n0[0] * n1[0] + n0[2] * n1[2]);
    return [ring[i][0] + ((n0[0] + n1[0]) * o) / k, ring[i][1] + ((n0[2] + n1[2]) * o) / k];
  };
  const skin = ring.map((_, i) => corner(i, off));
  let along = 0, number = 0;
  sides.forEach((w, i) => {
    const count = panel ? Math.max(1, Math.round(w.long / (t.plain ? panel * 3 : panel))) : 1;
    if (skip(i)) { along += w.long; number += count; return; }
    for (let k = 0; k < count; k++, number++) {
      let low = from;
      const s0 = k / count, s1 = (k + 1) / count;
      for (const { to, color, kind = KIND.panel, night = 0.25, lit = 0, glow = 0, out = 0 } of bands) {
        const p = corner(i, off + out), q = corner((i + 1) % n, off + out), at = (s, y) => [mix(p[0], q[0], s), y, mix(p[1], q[1], s)];
        b.use(typeof color === 'function' ? color(number) : color, kind, { night, lit, glow });
        flat(b, [at(s0, low), at(s1, low), at(s1, to), at(s0, to)], w.out, [[along + s0 * w.long, low], [along + s1 * w.long, low], [along + s1 * w.long, to], [along + s0 * w.long, to]]);
        // The lip of a band that stands out, and the top of all: a thin plate back to the wall.
        if (out > 0.02 || to === bands.at(-1).to) {
          const back = (x, y, z) => [x - w.out[0] * (off + out), y, z - w.out[2] * (off + out)];
          for (const [y, dir] of [[to, 1], [low, -1]]) {
            const [a, c] = [at(s0, y), at(s1, y)];
            flat(b, [a, c, back(...c), back(...a)], [0, dir, 0]);
          }
        }
        low = to;
      }
    }
    along += w.long;
  });
  return skin;
}
