// Houses 3 and 6 of Jalan Panggong: two low old houses, white, with a roof of clay tiles. House 3 has purple signs and dark red awnings, house 6 is an art shop.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { ledge, niche, opening, plate, soft, strip } from '../kit/shapes.js';
import { across, aircon, awning, palm, pipe } from '../kit/things.js';
import { edge, roof } from './roof.js';

const WHITE = 0xf0eee9;
const ROOFS = {
  3: { eave: { out: 0.6, y: 8.55 }, ridge: { back: -5.2, y: 11.1 }, rear: { back: -10.8, y: 8.7 }, wall: 8.72, tile: 0x745646, side: WHITE },
  6: { eave: { out: 0.6, y: 9.0 }, ridge: { back: -5.2, y: 11.5 }, rear: { back: -10.8, y: 9.1 }, wall: 9.15, tile: 0x54423a, side: WHITE },
};

export function far(o, n) {
  const { b, wide: w } = o, R = { x0: 0, x1: w, ...ROOFS[n] };
  roof(b, R);
  (n === 3 ? beauty : art)(o, R);
  if (n === 3) {
    board(o, 'beauty', [[0.35, 5.24, 0.362], [4.65, 5.24, 0.362], [4.65, 5.9, 0.362], [0.35, 5.9, 0.362]]);
    across(o, 'beauty2', 0.4, 6.2, 8.25, 0.25, 1.05, { thick: 0.05, frame: 0x33206e });
  } else board(o, 'arts', [[0.03, 4.1, 0.372], [5.67, 4.1, 0.372], [5.67, 5.32, 0.372], [0.03, 5.32, 0.372]]);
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
  aircon(o, 0.95, 5.5, { w: 0.85, near: true });
  aircon(o, -0.2, 3.4, { w: 0.95, z: 0.3, near: true });
  aircon(o, -0.05, 2.55, { w: 0.85, z: 0.3, near: true });
  aircon(o, 5.25, 3.3, { w: 0.95, z: 0.35, near: true, foot: 0.09 });
  // The gutter with its pipe at the right corner, pots along the pavement.
  b.use(0x9aa0a2, 0, { night: 0.12 });
  pipe(b, [[w - 0.1, 8.75, 0.55], [w - 0.1, 8.45, 0.35], [w - 0.1, 8.2, 0.09], [w - 0.1, 0.1, 0.09]], 0.045, 7);
  for (const [x, z, high, color] of [[0.42, 0.24, 1.1, 0x8a5a42], [1.12, 0.2, 0.8, 0x6d6a63], [4.3, 0.2, 0.95, 0x8a5a42], [4.95, 0.28, 1.25, 0x6d6a63], [5.6, 0.22, 0.9, 0x9a6a4c]]) palm(o, x, z, high, x * 3, color);
  // In the shop: the fields of the door, rolls of paper and pots with brushes on the shelves, one warm lamp.
  b.use(0x52301e, 0, { night: 0.55, lit: 0.06 });
  for (const [x0, x1] of [[2.82, 3.3], [3.42, 3.9]]) for (const [y0, y1] of [[0, 1.0], [1.15, 2.4]]) b.box(x0, x1, y0, y1, -1.6, -1.585, 'Z');
  ['#cfc7b0', '#b9ab8c', '#8a4a35', '#d8d3c4', '#6f6a55', '#a58d5f', '#c9c2ad', '#4d5a55'].forEach((c, i) => {
    const x = 4.24 + (i % 4) * 0.26, y = 0.55 + Math.floor(i / 2) * 0.62;
    b.use(parseInt(c.slice(1), 16), 0, { night: 0.3, lit: 0.05 }).box(x, x + 0.2, y, y + 0.2 + (i % 3) * 0.09, -1.42, -1.2, 'xXYZ');
  });
  b.use(0xffd9a0, 0, { glow: 0.9 });
  for (const x of [2.9, 3.5]) b.box(x, x + 0.14, 2.86, 2.98, -1.4, -1.26, 'xXyYZ');
}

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
function art(o, R) {
  const { b, wide: w, plain } = o, pairs = [0.45, 2.4, 4.35];
  b.use(WHITE, KIND.plaster, { night: 0.21, tint: 0.4 });
  plate(b, opening(0, w, 3.9, 8.8), pairs.map((x) => opening(x - 0.06, x + 1.21, 5.32, 7.7)), { deep: 0.12 });
  strip(b, 0, w, 8.8, 9.17, 0, 1, 0.6);
  for (const x of pairs) {
    // Two tall narrow windows side by side in white frames, a field of red brick over them.
    b.use(0xf8f7f3, 0, { night: 0.21 });
    plate(b, opening(x - 0.06, x + 1.21, 5.32, 7.7), [0.06, 0.66].map((s) => opening(x + s, x + s + 0.43, 5.42, 7.6)), { z: -0.06, deep: plain ? 0 : 0.05 });
    b.use(0x1f2427, KIND.room, { night: 0.15, tint: x < 1 || x > 4 ? 0 : 0.6 });
    strip(b, x, x + 1.15, 5.4, 7.62, -0.115, 1, 0.8);
    b.use(0x5f3b2d, 0, { night: 0.18 }).box(x - 0.06, x + 1.21, 7.82, 8.56, 0, 0.035, 'xXyYZ');
    b.use(0xa06e58, KIND.brick, { night: 0.18 });
    strip(b, x, x + 1.15, 7.88, 8.5, 0.045, 1, 0.9);
    if (!plain) b.use(0xd9d5cb, 0, { night: 0.18 }).box(x + 0.255, x + 0.285, 5.42, 7.6, -0.1, -0.08, 'xXZ').box(x + 0.855, x + 0.885, 5.42, 7.6, -0.1, -0.08, 'xXZ');
  }
  for (const x of [0, w - 0.3]) b.use(WHITE, KIND.plaster, { night: 0.21, tint: 0.4 }).box(x, x + 0.3, 3.9, 8.8, -0.1, 0.06, 'xXZ'); // back to the pillar of house 5
  // The shop is open and dark inside: a shutter at the left, a pale pillar, a door of brown wood farther back, shelves for paper and brushes.
  b.use(0x3d3127, 0, { night: 0.6, lit: 0.1 });
  niche(b, 0.4, w - 0.4, -0.4, 3.9, -2.6, 0, 0.7, false);
  o.wall(0, -1.2, w, -1.2, -1, 4);
  for (const x of [0, w - 0.4]) b.use(0xe4e0d7, KIND.plaster, { night: 0.27, tint: 0.7 }).box(x, x + 0.4, -0.5, 3.9, -0.5, 0.02, 'xXZ');
  b.use(0x55524d, KIND.louver, { night: 0.21 });
  strip(b, 0.4, 1.42, -0.4, 2.9, -0.3, 1, 0.8);
  b.use(0x34302c, 0, { night: 0.21 }).box(0.4, 1.42, 2.9, 3.9, -0.5, -0.24, 'yZ');
  b.use(0xcdc4b0, KIND.plaster, { night: 0.3, tint: 0.4 }).box(1.42, 1.95, -0.4, 3.9, -0.7, -0.08, 'xXZ');
  b.use(0x6f4128, 0, { night: 0.6, lit: 0.08 }).box(2.72, 4.0, -0.4, 2.55, -1.75, -1.6, 'xXYZ');
  b.use(0x4a3626, 0, { night: 0.3, lit: 0.06 });
  for (let i = 0; i < 4; i++) b.box(4.15, w - 0.45, 0.5 + i * 0.62, 0.55 + i * 0.62, -1.5, -1.15, 'yYZ');
  for (const x of [4.12, w - 0.5]) b.box(x, x + 0.06, -0.4, 2.6, -1.5, -1.12, 'xXZ');
  // The white board with its red strip. The pale old awning hangs lower, almost flat: right of the air conditioners at the left, below the one at the right.
  b.use(0xeef1f3, KIND.paint, { night: 0.55 }).box(0, 5.7, 4.03, 5.36, 0.22, 0.365);
  awning(b, 0.96, w - 0.05, 3.05, 3.21, 1.25, 0xc3bfb2, { plain, hem: 0.09, every: 0.7, stripe: 0xb7b2a4, z: 0.1 });
  for (const [x, y, s, z] of [[0.95, 5.5, 0.85, 0], [-0.2, 3.4, 0.95, 0.3], [-0.05, 2.55, 0.85, 0.3], [5.25, 3.3, 0.95, 0.35]]) aircon(o, x, y, { w: s, z });
  // Grey sheets lie over the lower edge of the tiles, and a gutter hangs there.
  const y = (z) => R.eave.y + ((z - R.eave.out) * (R.ridge.y - R.eave.y)) / (R.ridge.back - R.eave.out) + 0.07;
  b.use(0x868c8f, KIND.ribs, { night: 0.15 }).face([[0.02, y(0.75), 0.75], [w - 0.02, y(0.75), 0.75], [w - 0.02, y(-1.1), -1.1], [0.02, y(-1.1), -1.1]]);
  b.use(0x7b8184, 0, { night: 0.12 }).box(0, w, R.eave.y - 0.16, R.eave.y + 0.03, 0.62, 0.78, 'xXyZ');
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
      g.font = '600 46px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
      g.fillText('文化街藝坊', w * 0.81, h * 0.58, w * 0.3);
    },
  },
};
