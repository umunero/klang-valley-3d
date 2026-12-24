// Central Market (Pasar Seni) on Jalan Hang Kasturi. Its own file. `boards` are merged into the boards of the station.

import { KIND } from '../../world/build.js';
import { UP, flat, front as lineOf } from '../../world/fronts.js';
import { clad, nameOn } from '../parts.js';

export const boards = {
  market: { text: 'CENTRAL MARKET', ink: '#12303f', back: '#f4f8f9', w: 1024, h: 110, weight: 700 },
  seni: { text: 'PASAR SENI', ink: '#12303f', back: '#f4f8f9', w: 640, h: 84, weight: 700 },
};

// Central Market: low, pale blue and white, with white pilasters, dark windows and a stepped bay in the middle. Its front is on
// Jalan Hang Kasturi. Colours and shapes from photos, simplified; the real windows and the flag are not copied.
export function* market(t) {
  const from = [-1756.3, 1287.5], to = [-1766.4, 1383.5], end = [-1767.4, 1407.5], inside = [-1795, 1340];
  const g = t.ground(-1762, 1380), w = lineOf(from, to);
  clad(t, [from, to, end], inside, g - 0.2, [
    { to: g + 1.1, color: 0x9db6c2, kind: KIND.tile },
    { to: g + 2.2, color: 0xb9d6e6, kind: KIND.paint, lit: 0.04 },
    { to: g + 6.6, color: (i) => (i % 2 ? 0x1d252b : 0xb9d6e6), kind: KIND.paint, lit: 0.04 },
    { to: g + 9.6, color: 0xe8f1f5, kind: KIND.paint, lit: 0.04, out: 0.12 },
  ], { panel: 6 });
  yield;
  const { b } = t;
  // White pilasters between the windows.
  b.use(0xf2f6f7, KIND.paint, { night: 0.6, lit: 0.05 });
  const n = t.plain ? 8 : 16;
  for (let i = 1; i < n; i++) {
    const s = (w.long * i) / n, [x, , z] = w.at(s, 0, 0.75);
    b.beam([x, g, z], [x, g + 9.9, z], 0.7, 0.5);
  }
  // The stepped bay of the main door.
  const mid = w.long * 0.55;
  b.use(0xe9f1f4, KIND.paint, { night: 0.6, lit: 0.05 });
  for (const [half, y0, y1, out] of [[8, 9.6, 11.2, 0.9], [5.6, 11.2, 12.6, 0.9], [3.2, 12.6, 13.6, 0.9]]) {
    const p = (o, k, y) => w.at(mid + k * half, y, o);
    flat(b, [p(out, -1, g + y0), p(out, 1, g + y0), p(out, 1, g + y1), p(out, -1, g + y1)], w.out);
    for (const k of [-1, 1]) flat(b, [p(0, k, g + y0), p(out, k, g + y0), p(out, k, g + y1), p(0, k, g + y1)], w.along.map((v) => v * k));
    flat(b, [p(0, -1, g + y1), p(out, -1, g + y1), p(out, 1, g + y1), p(0, 1, g + y1)], UP);
  }
  const [fx, , fz] = w.at(mid, 0, 0.5);
  b.use(0x8b8f93, KIND.steel, { night: 0.4 }).tube([fx, g + 13.6, fz], [fx, g + 18, fz], 0.06, 0.04, 6);
  b.use(0xc8372d, KIND.cloth, { night: 0.5 });
  flat(b, [[fx, g + 17.9, fz], [fx + w.out[0] * 0.01 + w.along[0] * 1.8, g + 17.9, fz + w.along[2] * 1.8], [fx + w.along[0] * 1.8, g + 16.9, fz + w.along[2] * 1.8], [fx, g + 16.9, fz]], w.out);
  yield;
  // The name over the middle of the front, and the other one on the corner of Jalan Tun Tan Cheng Lock.
  nameOn(t, 'market', from, to, inside, g + 5.6, 12, 1.5, { s: 0.55, off: 0.8, color: 0x1f2a31 });
  nameOn(t, 'seni', to, end, inside, g + 6.0, 8, 1.1, { s: 0.5, off: 0.8, color: 0x1f2a31 });
  yield;
}
