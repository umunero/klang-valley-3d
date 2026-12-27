// Parked motorbikes, a little lighter than the ones in parts.js: 8-sided wheels, thin parts as rods, one flat plate for the light.
// There are 20 of them at the crossing, so every piece counts. The shape and the colours are the same.

import { KIND } from '../../world/build.js';
import { back, flat, front } from '../../world/fronts.js';
import { standing } from '../parts.js';
import { bar } from './helpers.js';

const COLORS = [0xb3261e, 0x1d3f8a, 0x202327, 0xd8d9d6, 0x0f6b4f, 0xe07b1a];
const at2 = (w, s, o) => { const [x, , z] = w.at(s, 0, o); return [x, z]; };

// Parked motorbikes in a row: they stand side by side along the line from a to c, all leaning the same way.
export function motorbikes(t, a, c, gap = 0.85) {
  const w = front(a, c), n = Math.floor(w.long / gap), turn = Math.atan2(w.out[2], w.out[0]);
  for (let i = 0; i < n; i++) {
    if ((i * 7 + 3) % 11 === 0) continue; // somebody is out for a ride
    if (t.plain && i % 2) continue;
    const [x, , z] = w.at((i + 0.5) * gap);
    standing(t, x, t.ground(x, z), z, turn + (((i * 37) % 9) - 4) * 0.025, (o) => bike(o, COLORS[(i * 5) % COLORS.length]));
  }
  const p = w.at(0), y = t.ground(p[0], p[2]);
  for (const o of [-0.8, 0.8]) t.wall(...at2(w, 0, o), ...at2(w, w.long, o), y - 1, y + 1.1);
  t.wall(...at2(w, 0, -0.8), ...at2(w, 0, 0.8), y - 1, y + 1.1);
  t.wall(...at2(w, w.long, -0.8), ...at2(w, w.long, 0.8), y - 1, y + 1.1);
}

function bike({ b, plain }, color) {
  const lean = (y) => y * 0.12, rim = plain ? 6 : 8;
  b.use(0x17181a, KIND.plain, { night: 0.4 });
  for (const x of [-0.62, 0.62]) b.tube([x, 0.29, lean(0.29) - 0.05], [x, 0.29, lean(0.29) + 0.05], 0.29, 0.29, rim);
  b.use(color, KIND.paint, { night: 0.5 });
  const body = (ring, z) => { // a side view [x, y], drawn on both sides and closed around
    const s = (k) => ring.map(([x, y]) => [x, y, lean(y) + k * z]);
    const l = s(-1), r = s(1);
    flat(b, r, [0, 0, 1]);
    flat(b, l, [0, 0, -1]);
    const mx = ring.reduce((v, p) => v + p[0], 0) / ring.length, my = ring.reduce((v, p) => v + p[1], 0) / ring.length;
    ring.forEach((p, i) => {
      const k = (i + 1) % ring.length, q = ring[k], n = [q[1] - p[1], p[0] - q[0], 0], out = n[0] * ((p[0] + q[0]) / 2 - mx) + n[1] * ((p[1] + q[1]) / 2 - my) < 0 ? back(n) : n;
      // Undersides that look almost straight down, below the knees: nobody looks from there.
      if (out[1] < -0.8 * Math.hypot(out[0], out[1]) && Math.max(p[1], q[1]) < 0.7) return;
      flat(b, [l[i], r[i], r[k], l[k]], out);
    });
  };
  body([[-0.75, 0.56], [0.1, 0.36], [0.34, 0.62], [0.12, 0.6], [-0.2, 0.7], [-0.82, 0.76]], 0.1); // tail and engine cover
  body([[0.34, 0.36], [0.5, 0.42], [0.42, 0.94], [0.3, 0.96]], 0.17); // leg shield
  b.use(0x1a1b1d, KIND.cloth, { night: 0.4 });
  body([[-0.72, 0.76], [0.1, 0.68], [0.12, 0.76], [-0.74, 0.84]], 0.13); // seat
  if (plain) return;
  b.use(0x3c4146, KIND.steel, { night: 0.5 });
  bar(b, [0.62, 0.3, lean(0.3)], [0.4, 0.92, lean(0.92)], 0.07); // fork
  bar(b, [0.32, 1.0, lean(1) - 0.33], [0.32, 1.0, lean(1) + 0.33], 0.035); // handlebar
  bar(b, [-0.62, 0.3, lean(0.3) + 0.12], [0.02, 0.32, lean(0.3) + 0.12], 0.07); // exhaust
  bar(b, [-0.1, 0.02, 0.2], [-0.1, 0.34, lean(0.34)], 0.03); // stand
  // The light in front: a pale plate that looks forwards.
  b.use(0xe8e9e6, KIND.paint, { night: 0.5 }).box(0.46, 0.46, 0.86, 0.98, lean(0.9) - 0.07, lean(0.9) + 0.07, 'X');
}
