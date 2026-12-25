// Hang Tuah: what stands in the street in front of the monorail station. The covered footway on the north-west side from entrance A to
// entrance B, under the edge of the station, with its fence of panels with a pattern of stars (Street View, Jun 2024; in OpenStreetMap it
// is a footway through a building passage). The line is that of the map, from the foot of the stairs of A to the foot of the stairs of B.

import { KIND } from '../../world/build.js';
import { front } from '../../world/fronts.js';
import { board, covered } from '../parts.js';

export const PICTURES = {
  // Four diamonds with an eight-pointed star in each, in grey on pale grey: a pierced metal panel.
  stars: { w: 256, h: 64, paint(g, w, h) {
    g.fillStyle = '#e4e6e4';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8b9296';
    g.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const cx = (w * (i + 0.5)) / 4, cy = h / 2, r = h * 0.44;
      g.beginPath();
      g.moveTo(cx, cy - r);
      g.lineTo(cx + r, cy);
      g.lineTo(cx, cy + r);
      g.lineTo(cx - r, cy);
      g.closePath();
      g.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4;
        g.beginPath();
        g.moveTo(cx - Math.cos(a) * r * 0.72, cy - Math.sin(a) * r * 0.72);
        g.lineTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
        g.stroke();
      }
    }
  } },
};

// From the foot of the stairs of A to the foot of those of B, along the street. [x, z]
export const PATH = [[-642.2, 1903.1], [-637.3, 1898], [-604.8, 1871.3]];

export function* coveredPath(t) {
  const { b, plain } = t, line = PATH.map(([x, z]) => [x, z, t.ground(x, z)]);
  covered(t, line, { half: 1.5, color: 0xe4e6e2, roof: 0xc9cdce, high: 2.8 });
  yield;
  // The fence on the street side (south-east, which is to the right of the way from A to B): panels 2.4 m wide and 1.1 m high on a low foot.
  const side = -1.62;
  for (let i = 1; i < PATH.length; i++) {
    const w = front(PATH[i - 1], PATH[i]), n = Math.max(1, Math.round(w.long / 2.4));
    const p = (s, h, o = side) => { const q = w.at(s, 0, o); return [q[0], t.ground(q[0], q[2]) + h, q[2]]; };
    b.use(0xd5d8d6, KIND.concrete, { night: 0.3 }).beam(p(0, 0.09), p(w.long, 0.09), 0.12, 0.18);
    for (let k = 0; k < n; k++) {
      if (plain) continue;
      const s0 = (w.long * k) / n, s1 = (w.long * (k + 1)) / n;
      board(t, 'stars', [p(s0, 0.2), p(s1, 0.2), p(s1, 1.25), p(s0, 1.25)]);
      board(t, 'stars', [p(s1, 0.2, side - 0.03), p(s0, 0.2, side - 0.03), p(s0, 1.25, side - 0.03), p(s1, 1.25, side - 0.03)].map(([x, y, z]) => [x, y, z]));
    }
    const [x0, , z0] = p(0, 0), [x1, , z1] = p(w.long, 0);
    t.wall(x0, z0, x1, z1, t.ground(x0, z0) - 0.3, t.ground(x0, z0) + 1.2);
  }
}
