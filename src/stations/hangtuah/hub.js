// Hang Tuah: the white building of the link beside the LRT station (three floors of louvres over shops with shutters) and the round building
// at its north end, over whose roof the bridge from the monorail runs. Places from OpenStreetMap (25 December 2026), the look from
// Street View (Jun 2024), see docs/places/hangtuah.md. The heights are guessed from the pictures. It is not a mall: it has no shop names.

import { KIND } from '../../world/build.js';
import { UP, flat, mix } from '../../world/fronts.js';
import { board } from '../parts.js';

// The round building: its middle, its radius, and how high its roof is above the street. The link lies 0.6 m higher than the roof.
export const DRUM = { x: -599, z: 1926, r: 14.5, top: 7.4 };
// The white building: the corners of its walls as OpenStreetMap has them (the last wall is a chord of the round building).
export const HUB = [[-613.7, 1926.5], [-646.7, 1963.1], [-633, 1975], [-617.6, 1965.6], [-606.7, 1952], [-601, 1941.4]];
const HIGH = 15.8, SHOPS = 4.4;

export const BOARDS = {
  bbcc: { text: 'BBCC - Hang Tuah', back: '#3b4a96', w: 640, h: 96 },
};

const unit = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
const middle = (ring) => ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]);

// A wall between two places, in bands from the street up: [to, color, kind, options]. It looks away from `from`, a place inside.
function wall(t, a, c, y, bands, from) {
  const { b } = t, [nx, nz] = unit(c[1] - a[1], a[0] - c[0]), side = Math.sign(nx * ((a[0] + c[0]) / 2 - from[0]) + nz * ((a[1] + c[1]) / 2 - from[1]));
  const out = [nx * side, 0, nz * side];
  let low = y;
  for (const [to, color, kind, options] of bands) {
    b.use(color, kind, options);
    flat(b, [[a[0], low, a[1]], [c[0], low, c[1]], [c[0], y + to, c[1]], [a[0], y + to, a[1]]], out);
    low = y + to;
  }
}

export function* hub(t) {
  const { b, plain } = t, mid = middle(HUB);
  const LOUVRE = [0xe9eae6, KIND.louver, { night: 0.5, lit: 0.04 }], WHITE = [0xf2f2ee, KIND.paint, { night: 0.5 }], SHUTTER = [0x757a7e, KIND.louver, { night: 0.35 }];
  // The shops below have shutters, then a white band, and two floors of white louvres under a flat roof.
  const bands = plain
    ? [[SHOPS, ...SHUTTER], [HIGH, ...LOUVRE], [HIGH + 0.5, ...WHITE]]
    : [[SHOPS, ...SHUTTER], [SHOPS + 0.8, ...WHITE], [SHOPS + 5.4, ...LOUVRE], [SHOPS + 6.1, ...WHITE], [HIGH, ...LOUVRE], [HIGH + 0.5, ...WHITE]];
  for (let i = 0; i < HUB.length; i++) {
    yield;
    const a = HUB[i], c = HUB[(i + 1) % HUB.length], y = t.ground(...a) - 0.2;
    wall(t, a, c, y, bands, mid);
    t.wall(a[0], a[1], c[0], c[1], y - 0.3, y + HIGH);
  }
  // The roof, with a lift house.
  const top = t.ground(...mid) + HIGH + 0.5;
  b.use(0xb7b9b6, KIND.concrete, { night: 0.2 });
  flat(b, HUB.map(([x, z]) => [x, top, z]), UP);
  b.use(0xd8dad6, KIND.paint, { night: 0.4 }).box(mid[0] - 5, mid[0] + 2, top, top + 3, mid[1] - 3, mid[1] + 3, 'xXyYzZ');
  yield;
  // The round building: grey ribs on a grey wall with a dark band of vents at the foot, and a flat roof.
  const { x, z, r } = DRUM, y0 = t.ground(x, z) - 0.2, n = plain ? 12 : 28, top2 = y0 + DRUM.top;
  const at = (i, k = 0) => [x + (r + k) * Math.cos((i / n) * 2 * Math.PI), z + (r + k) * Math.sin((i / n) * 2 * Math.PI)];
  b.use(0xaeb2b3, KIND.panel, { night: 0.35 });
  for (let i = 0; i < n; i++) {
    const p = at(i), q = at(i + 1), a = ((i + 0.5) / n) * 2 * Math.PI;
    flat(b, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], top2, q[1]], [p[0], top2, p[1]]], [Math.cos(a), 0, Math.sin(a)]);
    t.wall(p[0], p[1], q[0], q[1], y0 - 0.3, top2);
  }
  if (!plain) {
    yield;
    b.use(0x8b9093, KIND.paint, { night: 0.35 });
    for (let i = 0; i < n; i++) {
      const p = at(i, 0.12), w = 0.22;
      b.box(p[0] - w, p[0] + w, y0, top2 + 0.3, p[1] - w, p[1] + w, 'xXyYzZ');
    }
    b.use(0x6f7478, KIND.louver, { night: 0.3 });
    for (let i = 0; i < n; i++) {
      const p = at(i, 0.04), q = at(i + 1, 0.04), a = ((i + 0.5) / n) * 2 * Math.PI;
      flat(b, [[p[0], y0 + 0.2, p[1]], [q[0], y0 + 0.2, q[1]], [q[0], y0 + 3.6, q[1]], [p[0], y0 + 3.6, p[1]]], [Math.cos(a), 0, Math.sin(a)]);
    }
  }
  b.use(0x9ea2a3, KIND.concrete, { night: 0.2 });
  flat(b, Array.from({ length: n }, (_, i) => { const p = at(i, 0.3); return [p[0], top2 + 0.3, p[1]]; }), UP);
  // The banner with the name, on the side towards the monorail station.
  const a = Math.atan2(-14, -14), face = [Math.cos(a), Math.sin(a)], right = [Math.sin(a), -Math.cos(a)], w = 7.5, h = 1.12, lift = y0 + 3.9;
  const base = [x + face[0] * (r + 0.1), z + face[1] * (r + 0.1)];
  board(t, 'bbcc', [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([i, k]) => [base[0] + right[0] * i * (w / 2), lift + k * h, base[1] + right[1] * i * (w / 2)]));
}

export function* hubNear(t) {
  const { b, plain } = t, mid = middle(HUB);
  // White posts along the shops of the west side, where the pavement is covered.
  const a = HUB[0], c = HUB[1], long = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(long / (plain ? 8 : 4));
  const [nx, nz] = unit(c[1] - a[1], a[0] - c[0]), side = Math.sign(nx * (a[0] - mid[0]) + nz * (a[1] - mid[1]));
  b.use(0xf2f2ee, KIND.paint, { night: 0.5 });
  for (let i = 1; i < n; i++) {
    const k = i / n, x = mix(a[0], c[0], k) + nx * side * 0.9, z = mix(a[1], c[1], k) + nz * side * 0.9, y = t.ground(x, z);
    b.box(x - 0.2, x + 0.2, y, y + SHOPS, z - 0.2, z + 0.2, 'xXyYzZ');
    t.wall(x - 0.2, z - 0.2, x + 0.2, z + 0.2, y - 0.3, y + SHOPS);
  }
  yield;
}
