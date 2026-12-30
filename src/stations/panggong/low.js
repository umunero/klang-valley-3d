// Houses 3 and 6 of Jalan Panggong: two low old houses, white, with a roof of clay tiles. House 3 has purple signs and dark red awnings, house 6 is an art shop with a newer roof
// of grey sheets over its old one.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, ledge, niche, opening, plate, soft, strip } from '../kit/shapes.js';
import { HAN, across, aircon, awning, palm } from '../kit/things.js';
import { edge, roof } from '../kit/roof.js';

const WHITE = 0xf0eee9;
const ROOFS = {
  3: { eave: { out: 0.6, y: 8.55 }, ridge: { back: -5.2, y: 11.1 }, rear: { back: -10.8, y: 8.7 }, wall: 8.72, tile: 0x745646, side: WHITE },
  6: { eave: { out: 0.55, y: 8.34 }, ridge: { back: -5.2, y: 10.95 }, rear: { back: -10.8, y: 8.4 }, wall: 8.3, tile: 0x4a3f3a, side: WHITE, boards: 0x2b2523 },
};
// The air-con boxes of house 6: x, y and what aircon() wants. The last one hangs across the front, its fan looks to the station.
const COOLERS = [[1.3, 4.79, { w: 0.62 }], [-0.91, 2.98, { w: 0.76, z: 0.28 }], [-0.63, 2.38, { w: 0.62, z: 0.28 }]], CROSSWAYS = [0.1, 3.17, { w: 0.92, bare: true }];

export function far(o, n) {
  const { b, wide: w } = o, R = { x0: 0, x1: w, ...ROOFS[n] };
  roof(b, R);
  (n === 3 ? beauty : art)(o);
  if (n === 3) {
    board(o, 'beauty', [[0.35, 5.24, 0.362], [4.65, 5.24, 0.362], [4.65, 5.9, 0.362], [0.35, 5.9, 0.362]]);
    across(o, 'beauty2', 0.4, 6.2, 8.25, 0.25, 1.05, { thick: 0.05, frame: 0x33206e });
  } else board(o, 'arts', [[-0.35, 3.6, 0.362], [5.05, 3.6, 0.362], [5.05, 4.74, 0.362], [-0.35, 4.74, 0.362]]);
}

export function near(o, n) {
  const { b, wide: w, plain } = o;
  edge(o, { x0: 0, x1: w, ...ROOFS[n] });
  if (plain) return;
  if (n === 3) {
    for (const x of [0.75, 2.45, 4.15]) {
      // The slats of the white shutters.
      b.use(0xf4f2ec, 0, { night: 0.21 });
      for (const s of [0.07, 0.61]) for (let y = 5.33; y < 7.8; y += 0.11) soft(b, [[x + s, y, -0.055], [x + s + 0.47, y, -0.055], [x + s + 0.47, y + 0.095, -0.09], [x + s, y + 0.095, -0.09]], [1, 1, 0.66, 0.66]);
    }
    return;
  }
  for (const [x, y, how] of COOLERS) aircon(o, x, y, { ...how, near: true });
  crossways(o, true);
  // Posts that hold the newer roof, pots along the pavement.
  b.use(0x24262a, 0, { night: 0.12 });
  for (let x = 0.4; x < w; x += 1.3) b.beam([x, 8.3, 0.4], [x, 9.05, 0.67], 0.06);
  for (const [x, z, high, color] of [[0.42, 0.24, 1.1, 0x8a5a42], [1.12, 0.2, 0.8, 0x6d6a63], [2.32, 0.24, 1.0, 0x8a5a42], [4.95, 0.28, 1.25, 0x6d6a63], [5.6, 0.22, 0.9, 0x9a6a4c]]) palm(o, x, z, high, x * 3, color, o.low(x, z) + 0.1);
  // In the shop: the fields of the door, rolls of paper and pots with brushes on the shelves, two small warm lamps.
  b.use(0x52301e, 0, { night: 0.55, lit: 0.06 });
  for (const [x0, x1] of [[4.52, 4.83], [4.92, 5.23]]) for (const [y0, y1] of [[0, 1.0], [1.15, 2.3]]) b.box(x0, x1, y0, y1, -0.7, -0.685, 'Z');
  ['#cfc7b0', '#b9ab8c', '#8a4a35', '#d8d3c4', '#6f6a55', '#a58d5f', '#c9c2ad', '#4d5a55'].forEach((c, i) => {
    const x = 2.95 + (i % 4) * 0.3, y = 0.55 + Math.floor(i / 2) * 0.62;
    b.use(parseInt(c.slice(1), 16), 0, { night: 0.3, lit: 0.05 }).box(x, x + 0.22, y, y + 0.2 + (i % 3) * 0.09, -1.42, -1.2, 'xXYZ');
  });
  b.use(0xffc777, 0, { glow: 0.8 });
  for (const x of [3.3, 4.86]) b.tube([x, 2.74, -0.6], [x, 2.86, -0.6], 0.06, 0.035, 8, false);
  b.use(0x2a2320, 0, { night: 0.3 });
  for (const x of [3.3, 4.86]) b.tube([x, 2.86, -0.6], [x, 2.96, -0.6], 0.045, 0.02, 8, true).beam([x, 2.95, -0.6], [x, 3.7, -0.6], 0.014);
}

// The box that hangs across, on two arms from the wall. near: see aircon().
const crossways = (o, near) => beside(o, [5.72, 0], [5.72, 1.3], (s) => {
  aircon(s, ...CROSSWAYS.slice(0, 2), { ...CROSSWAYS[2], near });
  if (near) for (const z of [0.16, 0.38]) s.b.use(0x4a4844, 0, { night: 0.12 }).box(0, 1.05, 3.14, 3.17, z - 0.015, z + 0.015, 'XyYzZ');
});

// House 3. Its windows are hidden behind signs in all photos: the white shutters are a guess, as in the drawing.
function beauty(o) {
  const { b, wide: w, plain } = o, xs = [0.75, 2.45, 4.15];
  b.use(WHITE, KIND.plaster, { night: 0.21, tint: 0.35 });
  plate(b, opening(0, w, 3.9, 8.4), xs.map((x) => opening(x, x + 1.15, 5.25, 7.9)), { deep: 0.1 });
  strip(b, 0, w, 8.4, 8.74, 0, 1, 0.6);
  for (const x of [0.02, w - 0.4]) b.box(x, x + 0.38, 0, 8.5, 0, 0.07, 'xXZ');
  ledge(b, [[0, 0], [w, 0]], [[0, 4.72, 0.7], [0.1, 4.78, 0.85], [0.1, 5.0, 1.02], [0, 5.02]]);
  for (const x of xs) {
    b.use(plain ? 0xe9e6de : 0xb9b5aa, plain ? KIND.louver : 0, { night: 0.21 });
    strip(b, x, x + 1.15, 5.25, 7.9, -0.095, 0.9, 0.8);
    b.use(0xfbfaf6, 0, { night: 0.21 });
    for (const [x0, x1] of [[0, 0.07], [0.54, 0.61], [1.08, 1.15]]) strip(b, x + x0, x + x1, 5.25, 7.9, -0.045, 1, 0.85);
    for (const [y0, y1] of [[5.25, 5.33], [6.5, 6.58], [7.8, 7.9]]) strip(b, x, x + 1.15, y0, y1, -0.044, 1, 0.95);
    b.use(WHITE, 0, { night: 0.21 }).box(x - 0.08, x + 1.23, 5.14, 5.25, 0, 0.1, 'xXyYZ');
  }
  // The shop: a grey shutter, a door of glass in white frames.
  b.use(0x6b625b, 0, { night: 0.24 });
  niche(b, 0.4, w - 0.4, -0.4, 3.9, -0.9, 0, 0.75, false);
  o.wall(0, -0.9, w, -0.9, -1, 4);
  b.use(WHITE, 0, { night: 0.24 }).box(2.5, 2.78, -0.4, 3.9, -0.9, 0.02, 'xXZ');
  b.use(0x9a9a96, KIND.louver, { night: 0.24 });
  strip(b, 0.75, 2.3, -0.4, 2.85, -0.86, 0.9, 0.7);
  b.use(0xe2dfd8, 0, { night: 0.24 });
  for (const [x0, x1, y0, y1] of [[2.95, 3.05, -0.4, 2.9], [3.95, 4.03, -0.4, 2.9], [4.95, 5.05, -0.4, 2.9], [2.95, 5.05, 2.82, 2.92]]) b.box(x0, x1, y0, y1, -0.9, -0.82, 'xXyZ');
  b.use(0x2a2f31, KIND.paint, { night: 0.3, lit: 0.05 });
  strip(b, 3.05, 4.95, -0.4, 2.82, -0.87, 1, 0.8);
  // Two awnings, the boards.
  for (const [x0, x1] of [[0.35, 2.85], [2.95, 5.7]]) awning(b, x0, x1, 3.75, 4.68, 1.15, 0x5e262e, { plain, stripe: 0x572229 });
  b.use(0x5a4aa6, KIND.paint, { night: 0.3 }).box(0.3, 4.7, 5.2, 5.94, 0.28, 0.355);
}

// House 6.
function art(o) {
  const { b, wide: w, plain } = o, pairs = [0.46, 2.32, 4.2], WIDE = 1.04;
  b.use(WHITE, KIND.plaster, { night: 0.21, tint: 0.4 });
  plate(b, opening(0, w, 3.7, 7.9), pairs.map((x) => opening(x, x + WIDE, 4.85, 6.8)), { deep: 0.12 });
  strip(b, 0, w, 7.9, 8.32, 0, 1, 0.6);
  for (const [i, x] of pairs.entries()) {
    // Two tall narrow windows side by side in white frames, a field of brown brick over them.
    b.use(0xf8f7f3, 0, { night: 0.21 });
    plate(b, opening(x, x + WIDE, 4.85, 6.8), [0.09, 0.58].map((s) => opening(x + s, x + s + 0.37, 4.95, 6.7)), { z: -0.06, deep: plain ? 0 : 0.05 });
    b.use(0x1f2427, KIND.room, { night: 0.15, tint: i === 1 ? 0.6 : 0 });
    strip(b, x + 0.06, x + WIDE - 0.06, 4.93, 6.72, -0.115, 1, 0.8);
    b.use(0x5d5048, 0, { night: 0.18 }).box(x, x + WIDE, 6.92, 7.57, 0, 0.035, 'xXyYZ');
    b.use(0x8a7468, KIND.brick, { night: 0.18 });
    strip(b, x + 0.04, x + WIDE - 0.04, 6.96, 7.53, 0.045, 1, 0.9);
    if (!plain) b.use(0xd9d5cb, 0, { night: 0.18 }).box(x + 0.26, x + 0.29, 4.95, 6.7, -0.1, -0.08, 'xXZ').box(x + 0.75, x + 0.78, 4.95, 6.7, -0.1, -0.08, 'xXZ');
  }
  // The flat pillars at both ends, the right one dark with a pale block on it. They go back to the pillar of house 5.
  b.box(0, 0.3, 3.7, 7.9, -0.1, 0.06, 'xXZ');
  b.use(0x6e5346, KIND.plaster, { night: 0.18, tint: 0.5 }).box(w - 0.3, w, 3.7, 7.8, -0.1, 0.06, 'xXZ');
  b.use(0xb8a27c, KIND.plaster, { night: 0.18, tint: 0.5 }).box(w - 0.33, w, 7.8, 8.2, -0.1, 0.09, 'xXyYZ');
  // The shop is open and dark inside: a shutter at the left, a pale pillar, a door of brown wood at the right, shelves for paper and brushes between them.
  b.use(0x3d3127, 0, { night: 0.6, lit: 0.1 });
  niche(b, 0.4, w - 0.4, -0.4, 3.7, -2.6, 0, 0.7, false);
  o.wall(0, -1.2, w, -1.2, -1, 4);
  for (const x of [0, w - 0.4]) b.use(0xe4e0d7, KIND.plaster, { night: 0.27, tint: 0.7 }).box(x, x + 0.4, -0.5, 3.7, -0.5, 0.02, 'xXZ');
  b.use(0x55524d, KIND.louver, { night: 0.21 });
  strip(b, 0.4, 1.7, -0.4, 2.37, -0.3, 1, 0.8);
  b.use(0x34302c, 0, { night: 0.21 }).box(0.4, 1.7, 2.37, 3.7, -0.5, -0.24, 'yZX');
  b.use(0xcdc4b0, KIND.plaster, { night: 0.3, tint: 0.4 }).box(2.02, 2.65, -0.4, 3.7, -0.7, -0.08, 'xXZ');
  b.use(0x6f4128, 0, { night: 0.6, lit: 0.08 }).box(4.45, 5.3, -0.4, 2.45, -0.85, -0.7, 'xXYZ');
  b.use(0x4a3626, 0, { night: 0.3, lit: 0.06 });
  for (let i = 0; i < 4; i++) b.box(2.8, 4.25, 0.5 + i * 0.62, 0.55 + i * 0.62, -1.5, -1.15, 'yYZ');
  for (const x of [2.78, 4.22]) b.box(x, x + 0.06, -0.4, 2.6, -1.5, -1.12, 'xXZ');
  // The white board with its red strip; it begins before house 5. The pale old awning hangs lower, almost flat, below the box at the right.
  b.use(0xeef1f3, KIND.paint, { night: 0.55 }).box(-0.38, 5.08, 3.57, 4.77, 0.22, 0.355);
  awning(b, 0.02, w - 0.05, 3.05, 3.13, 1.2, 0xc3bfb2, { plain, hem: 0.09, every: 0.7, stripe: 0xb7b2a4, z: 0.1 });
  for (const [x, y, how] of COOLERS) aircon(o, x, y, how);
  crossways(o, false);
  // The newer roof: grey sheets on a frame over the old tiles, with a gutter. Between the two it is dark.
  const at = (z, y) => [[0.02, y, z], [w - 0.02, y, z]], [low, high] = [[0.72, 9.2], [-5.2, 11.35]], quad = ([p, q], [r, s]) => [p, q, s, r];
  b.use(0x8b9296, KIND.ribs, { night: 0.15 }).face(quad(at(...low), at(...high)));
  b.use(0x868c8f, 0, { night: 0.1 }).face(quad(at(high[0], 10.9).reverse(), at(...high).reverse()));
  b.use(0x1c1d1f, 0, { night: 0.1 }).face(quad(at(high[0], high[1] - 0.04), at(low[0] - 0.03, low[1] - 0.04)));
  const end = [[8.34, 0.5], [10.95, -5.2], [11.35, -5.2], [9.15, 0.68]].map(([y, z]) => [w - 0.02, y, z]);
  b.face(end).face(end.map(([x, y, z]) => [x - 0.01, y, z]).reverse()); // where it ends over house 7, seen from both sides
  b.use(0x6b737a, 0, { night: 0.12 }).box(0.02, w, 9, 9.21, 0.69, 0.75, 'xXyzZ');
}

export const boards = {
  beauty: { text: 'Super Beauty', ink: '#f3cf7a', back: '#6a59b4', w: 512, h: 80, slant: true },
  beauty2: {
    w: 100, h: 256,
    paint(g, w, h) {
      g.fillStyle = '#40298a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f3cf7a';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'italic 700 34px Georgia, serif';
      for (const [t, y] of [['Super', 0.32], ['Beauty', 0.5]]) {
        g.save();
        g.translate(w * 0.5, h * y);
        g.rotate(-0.28);
        g.fillText(t, 0, 0, w * 0.92);
        g.restore();
      }
    },
  },
  arts: {
    w: 768, h: 168,
    paint(g, w, h) {
      g.fillStyle = '#eef1f3';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#dc8f86';
      g.fillRect(0, h * 0.84, w, h * 0.16);
      g.fillStyle = '#39414a';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '600 32px "Arial Narrow", "Segoe UI", Arial, sans-serif';
      g.fillText('PEMBEKAL ALAT-ALAT LUKISAN DAN KALIGRAFI', w / 2, h * 0.24, w * 0.94);
      g.font = 'italic 500 50px Georgia, serif';
      g.fillText('Culture Street Arts', w * 0.36, h * 0.58, w * 0.56);
      g.font = `600 46px ${HAN}`;
      g.fillText('文化街藝坊', w * 0.81, h * 0.58, w * 0.3);
    },
  },
};
