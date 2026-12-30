// The gap in the row of Jalan Sultan. House 5: a low food front with a flat roof before the two hotel towers. Two long black boards look over it to the crossing, a cream fringe goes round its corner to the street.
// 12: the fence that closes the rest of the gap along the street, up to the way out of the car park. This front changes often: it is made like a photo of about 2025. What the stalls look like inside is a guess.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, niche, opening, plate, soft, strip } from '../kit/shapes.js';
import { SERIF, awning, card, dice, pipe, post, sign } from '../kit/things.js';
import { FRONTS, local } from './plan.js';

const ROOF = 4.6, BACK = -6.1, BROWN = 0x54473c, BEIGE = 0xa99a84, CREAM = 0xe6e0cb, GREEN = 0x2b554f, WOOD = 0x6a5a48;
const STREET = local(FRONTS[5], FRONTS[8][0]); // where its side to the street ends, at house 8
const STALL = [0.9, 6.3, 2.85]; // the open part of the front: from x to x, how high

export const far = (o, n) => (n === 5 ? food(o) : fence(o));

function food(o) {
  const { b, plain, wide: w } = o;
  // The wall: dark on the left with an open stall, beige on the right with a door.
  b.use(BROWN, KIND.plaster, { night: 0.24, tint: 0.5 });
  plate(b, opening(0, 6.7, -0.9, ROOF), [opening(STALL[0], STALL[1], -0.7, STALL[2])]);
  niche(b, STALL[0], STALL[1], -0.7, STALL[2], -1.7, 0, 0.85, false);
  board(o, 'kitchen', [[STALL[0], 0.55, -1.68], [STALL[1], 0.55, -1.68], [STALL[1], STALL[2], -1.68], [STALL[0], STALL[2], -1.68]]);
  b.use(0x9c9a94, KIND.steel, { night: 0.35 }).box(1.3, 5.5, -0.7, 0.98, -0.75, -0.1, plain ? 'xXYZ' : 'xXYZz');
  b.use(BEIGE, KIND.plaster, { night: 0.24, tint: 0.7 });
  strip(b, 6.7, w, -0.9, ROOF, 0);
  b.use(0x3b2f27, KIND.paint, { night: 0.24 });
  strip(b, 7.95, 8.75, -0.9, 2.15, 0.014);
  board(o, 'poster', [[6.85, 0.1, 0.02], [7.65, 0.1, 0.02], [7.65, 1.75, 0.02], [6.85, 1.75, 0.02]]);
  // The flat roof with its edge, and the plain side to the car park.
  b.use(0x918c83, KIND.concrete, { night: 0.08 });
  b.face([[0, ROOF, 0], [w, ROOF, 0], [w + ((STREET[0] - w) * 6.4) / -STREET[1], ROOF, -6.4], [0, ROOF, BACK]]);
  b.box(-0.06, w + 0.04, ROOF - 0.24, ROOF + 0.12, -0.2, 0.05, 'xXyYzZ');
  beside(o, [0, BACK], [0, 0], (s) => {
    s.b.use(0xcac2b1, KIND.plaster, { night: 0.2, tint: 0.9 });
    strip(s.b, 0, s.wide, -0.9, ROOF, 0);
    s.wall(0, 0, s.wide, 0, -1, 4);
  });
  // The boards stand on the edge of the roof, on a frame of steel.
  sign(o, 'loft', 0.02, 8.4, 4.1, 5.45, { z: 0.06, thick: 0.2, frame: 0x26221f, rim: 0.02, night: 0.45 });
  sign(o, 'malatang', 0.02, 8.95, 5.47, 6.85, { z: 0.06, thick: 0.22, frame: 0x17181a, rim: 0.02 });
  b.use(0x2f7256, KIND.cloth, { night: 0.3 }).box(8.42, 9.02, 4.2, 5.4, 0.04, 0.24, 'xXyYZ');
  b.use(0x3a3b3d, 0, { night: 0.1 });
  strip(b, 8.95, 0.02, 4.62, 6.85, 0.055, 0.8, 0.8);
  if (!plain) for (const x of [0.6, 3.2, 5.8, 8.4]) b.beam([x, ROOF, -1.1], [x, 6.7, 0.02], 0.06).beam([x, ROOF, 0], [x, 6.8, 0], 0.06);
  board(o, 'face', [[3.5, 6.22, 0.34], [5.7, 6.22, 0.34], [5.7, 7.92, 0.34], [3.5, 7.92, 0.34]]);
  b.use(0x3a3b3d, 0, { night: 0.1 }).face(Array.from({ length: 10 }, (_, i) => [4.6 + Math.sin(i * 0.628) * 0.84, 7.03 + Math.cos(i * 0.628) * 0.73, 0.33])); // its back
  // The awnings: a cream fringe that goes round the corner, a dark green one below it, a small board with dishes.
  awning(b, 1.9, w, 3.74, 4.12, 0.55, CREAM, { hem: 0.24, every: 0.42, plain });
  awning(b, 0.75, 6.45, 2.95, 3.6, 1, GREEN, { hem: 0.12, wavy: false, every: 1.4, plain });
  b.use(CREAM, KIND.cloth, { night: 0.22 });
  for (const [p, q] of [[[w, 0.55], [w + 0.55, 0.55]], [[w + 0.55, 0.55], [w + 0.55, 0]]]) b.face([[p[0], 3.74, p[1]], [q[0], 3.74, q[1]], [w, 4.12, 0]]).face([[q[0], 3.73, q[1]], [p[0], 3.73, p[1]], [w, 4.11, 0]]);
  sign(o, 'dishes', 2.9, 5.7, 1.98, 2.74, { z: 0.95, thick: 0.04, frame: 0xd8d4ca, rim: 0.01, night: 0.4 });
  o.wall(0, 0, STALL[0], 0, -1, 4);
  o.wall(STALL[1], 0, w, 0, -1, 4);
  o.wall(STALL[0], -0.1, STALL[1], -0.1, -1, 1);
  beside(o, [w, 0], STREET, street);
}

// Its side to the street, 12 m up to house 8. A stall at the corner, a shutter, a second stall; over them a beige wall.
function street(s) {
  const { b, plain, wide: d } = s;
  b.use(BEIGE, KIND.plaster, { night: 0.24, tint: 0.7 });
  strip(b, 0, d, 2.75, ROOF, 0, 0.85, 1);
  b.use(BROWN, KIND.plaster, { night: 0.24, tint: 0.4 });
  strip(b, 0, d, -1.2, 2.75, 0, 0.8, 0.95);
  for (const [name, l, r] of [['stall', 0.45, 3.7], ['drinks', 6.75, 9.2], ['stall', 9.5, 12.1]]) board(s, name, [[l, 0, 0.012], [r, 0, 0.012], [r, 2.4, 0.012], [l, 2.4, 0.012]]);
  b.use(0x747a7a, KIND.louver, { night: 0.27 });
  strip(b, 4, 6.45, -1, 2.45, 0.014, 0.9, 0.7);
  if (!plain) {
    b.use(0x3a332d, KIND.paint, { night: 0.24 });
    for (const x of [0.33, 3.85, 6.6, 9.35, 12.2]) b.box(x - 0.09, x + 0.09, -1, 2.75, 0, 0.1, 'xXZ');
    b.use(0x92918c, KIND.steel, { night: 0.35 }).box(0.7, 3.3, -0.9, 0.62, 0.02, 0.42, 'xXYZ').box(9.8, 11.7, -0.9, 0.55, 0.02, 0.4, 'xXYZ');
  }
  // The edge of the roof, the black boards seen from the side, a red band, a grey sign.
  b.use(0x918c83, KIND.concrete, { night: 0.12 }).box(0, d, ROOF - 0.24, ROOF + 0.12, -0.2, 0.05, 'yYzZ');
  sign(s, 'side', 0.24, 3.1, ROOF + 0.14, 5.5, { z: -0.1, thick: 0.14, frame: 0x222326, rim: 0.02, night: 0.4 });
  sign(s, 'band', 7.1, d - 0.05, 2.62, 3.2, { thick: 0.1, frame: 0x7a2420, rim: 0.02 });
  awning(b, 0, 6.9, 3.74, 4.12, 0.55, CREAM, { hem: 0.24, every: 0.42, plain });
  // The laughing face on a post, a round orange sign that hangs across, two flags on slanting poles.
  board(s, 'face', [[2.1, 5.6, 0.1], [3.7, 5.6, 0.1], [3.7, 6.85, 0.1], [2.1, 6.85, 0.1]]);
  b.use(0x8f9192, KIND.steel, { night: 0.15 }).beam([2.9, ROOF, -0.14], [2.9, 6.5, -0.14], 0.06);
  const [x, y, r, z] = [0.75, 2.95, 0.5, 0.72];
  board(s, 'orange', [[x - 0.03, y - r, z - r], [x - 0.03, y - r, z + r], [x - 0.03, y + r, z + r], [x - 0.03, y + r, z - r]]);
  board(s, 'orange', [[x + 0.03, y - r, z + r], [x + 0.03, y - r, z - r], [x + 0.03, y + r, z - r], [x + 0.03, y + r, z + r]]);
  for (const f of [7.5, 10.4]) {
    b.use(0xb9b7b0, KIND.steel, { night: 0.15 }).beam([f, 3.3, 0.05], [f + 0.25, 4.6, 1.05], 0.035);
    const cloth = [[f + 0.12, 3.72, 0.42], [f + 0.04, 2.92, 0.6], [f + 0.22, 3.47, 1.2], [f + 0.27, 4.46, 0.98]]; // just below its pole
    board(s, 'jalur', [cloth[1], cloth[2], cloth[3], cloth[0]], true);
    board(s, 'jalur', [cloth[2], cloth[1], cloth[0], cloth[3]], true);
  }
  s.wall(0, 0, d, 0, -1.2, 4);
}

// The fence: brown planks, then a dark green hoarding with scribbles, a post. Before it a white barrier of plastic, behind it plants.
function fence(o) {
  const { b, plain, wide: w } = o, H = 1.95, planks = [0.05, 6.3], hoard = [5.6, 9.9];
  b.use(0x64503f, KIND.louver, { night: 0.18 });
  strip(b, ...planks, -0.6, H, 0);
  strip(b, planks[1], planks[0], -0.6, H, -0.05);
  b.use(0x463628, 0, { night: 0.15 }).box(...planks, H, H + 0.05, -0.07, 0.02, 'xXyYzZ');
  board(o, 'scribbles', [[hoard[0], 0.09, 0.07], [hoard[1], 0.09, 0.07], [hoard[1], H + 0.065, 0.07], [hoard[0], H + 0.065, 0.07]], true);
  b.use(0x2c3a35, KIND.paint, { night: 0.15 }).box(...hoard, -0.6, H + 0.065, -0.06, 0.06, 'xXYz');
  post(b, w - 0.18, 0, -0.6, H + 0.25, 0.07, 0x5d5a55);
  if (!plain) for (const x of [0.12, 2.1, 4.1, 6.1]) post(b, x, -0.1, -0.6, H + 0.1, 0.05, 0x55504a);
  // The barrier: a foot, four fat ribs, a bar over them.
  b.use(0xe6e5e1, KIND.paint, { night: 0.24 });
  const [l, r] = [6.5, 7.75], foot = o.low(7.1, 1) + 0.12;
  b.box(l - 0.05, r + 0.05, foot, foot + 0.14, 0.78, 1.22, 'xXYzZ').box(l, r, foot + 0.66, foot + 0.85, 0.9, 1.1, 'xXyYzZ');
  for (let i = 0; i < 4; i++) { const x = l + 0.07 + i * 0.31; b.box(x, x + 0.19, foot + 0.1, foot + 0.7, 0.87, 1.13, 'xXzZ'); }
  o.wall(l, 0.78, r, 0.78, -1, 1);
  o.wall(l, 1.22, r, 1.22, -1, 1);
  for (const [x, h, k] of [[0.9, 2.7, 0], [1.9, 2.3, 1], [3.1, 2.9, 0.5], [4.7, 2.2, 1.4]]) for (const a of plain ? [0] : [0, 1.4]) card(o, 'shrub', x, o.low(x, -0.6) - 0.05, -0.65, h * 0.85, h, a + k, 0);
  o.wall(0, 0, w, 0, -1, 3);
  // The tall wooden pole at the way out of the car park.
  b.use(WOOD, KIND.plain, { night: 0.12 }).tube([w + 0.12, o.low(w + 0.12, 2) - 0.2, 2], [w + 0.3, 8, 1.9], 0.15, 0.11, plain ? 5 : 8, true);
}

export function near(o, n) {
  const { b, plain, wide: w } = o, chance = dice(5);
  if (plain) return;
  if (n === 5) {
    // Lamps below the green awning, chains of the small board, pots on the counter, bottles.
    b.use(0xf6f1e2, 0, { night: 0.5, glow: 0.35 });
    for (const x of [1.2, 2.7, 4.2, 5.7]) b.tube([x, 2.72, 0.75], [x, 2.86, 0.75], 0.1, 0.05, 8, true);
    b.use(0x2b2b2b, 0, { night: 0.15 });
    for (const x of [1.2, 2.7, 4.2, 5.7]) b.beam([x, 2.86, 0.75], [x, 3.1, 0.75], 0.015);
    for (const x of [3.1, 5.5]) b.beam([x, 2.74, 0.97], [x, 3.0, 0.95], 0.015);
    b.use(0xb5b3ad, KIND.steel, { night: 0.35 });
    for (const [x, r, h] of [[1.75, 0.2, 0.3], [2.3, 0.24, 0.36], [3, 0.2, 0.26], [4.4, 0.22, 0.3]]) b.tube([x, 0.98, -0.42], [x, 0.98 + h, -0.42], r, r, 12, true);
    for (let i = 0; i < 6; i++) { const x = 3.5 + i * 0.11; b.use([0xb63a2a, 0x7b4a1e, 0xd8a432][i % 3], 0, { night: 0.35 }).tube([x, 0.98, -0.25], [x, 1.2, -0.25], 0.035, 0.03, 6, true); }
    b.use(0x2d2c2b, 0, { night: 0.1 });
    pipe(b, [[w + 0.02, 4.7, 0.3], [w + 0.4, 5.9, -0.4], [w + 1.2, 6.6, -1.4]], 0.02, 4);
  }
  if (n === 12) for (let i = 0; i < 5; i++) { const x = chance(0.4, 5.4); card(o, 'grass', x, o.low(x, 0.15) + 0.05, 0.14, 0.5, chance(0.25, 0.45), chance(-0.5, 0.5), 0.05); }
}

const back = (g, w, h, color) => { g.fillStyle = color; g.fillRect(0, 0, w, h); };
const middle = (g, font, ink, at = 'center') => { g.textAlign = at; g.textBaseline = 'middle'; g.font = font; g.fillStyle = ink; };
export const boards = {
  malatang: {
    w: 704, h: 108,
    paint(g, w, h) {
      back(g, w, h, '#1c1d20');
      g.fillStyle = 'rgba(255,255,255,0.04)';
      for (let i = 0; i < 9; i++) g.fillRect((w * i) / 9, 0, 2, h);
      // A small house with a pointed arch, then the name.
      g.strokeStyle = '#d9b266';
      g.lineWidth = 5;
      g.beginPath(); g.moveTo(26, 96); g.lineTo(26, 62); g.quadraticCurveTo(30, 36, 76, 24); g.quadraticCurveTo(122, 36, 126, 62); g.lineTo(126, 96); g.stroke();
      g.fillStyle = '#e8cf97';
      g.beginPath(); g.moveTo(46, 96); g.lineTo(46, 74); g.quadraticCurveTo(50, 54, 76, 46); g.quadraticCurveTo(102, 54, 106, 74); g.lineTo(106, 96); g.fill();
      g.fillStyle = '#1c1d20';
      for (const x of [58, 76, 94]) { g.beginPath(); g.arc(x, 82, 6, Math.PI, 0); g.lineTo(x + 6, 96); g.lineTo(x - 6, 96); g.fill(); }
      middle(g, '700 74px Arial, sans-serif', '#f0dc3c', 'left');
      g.fillText('MA LA TANG', 150, h * 0.62, 420);
      // Smaller letters at its end, too small to read in the photo.
      g.strokeStyle = '#dedcd4';
      g.lineWidth = 4;
      for (const [y, n] of [[36, 5], [78, 4]]) for (let i = 0; i < n; i++) { const x = 600 + i * 19; g.beginPath(); g.moveTo(x, y + (i % 2 ? 8 : -6)); g.quadraticCurveTo(x + 9, y + 14, x + 15, y - (i % 3) * 5); g.stroke(); }
    },
  },
  loft: {
    w: 640, h: 104,
    paint(g, w, h) {
      back(g, w, h, '#2f2826');
      const round = (x, y, a, c, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, a, c, 0, 0, 7); g.fill(); };
      // A burger and a croissant.
      round(104, 34, 40, 22, '#b9793c');
      round(104, 27, 34, 13, '#cf9250');
      g.fillStyle = '#6d9a42'; g.fillRect(64, 46, 80, 7);
      g.fillStyle = '#5a2f20'; g.fillRect(66, 53, 76, 12);
      g.fillStyle = '#e7bd4e'; g.fillRect(64, 65, 80, 5);
      round(104, 78, 40, 11, '#b9793c');
      for (let i = 0; i < 7; i++) { const t = i / 6; round(186 + t * 128, 62 - Math.sin(t * Math.PI) * 18, 15, 15 + Math.sin(t * Math.PI) * 13, i % 2 ? '#c77a52' : '#b4643f'); }
      middle(g, `700 48px ${SERIF}`, '#efeae0', 'left');
      g.fillText('D LOFT', 352, h * 0.38, 210);
      middle(g, `700 24px ${SERIF}`, '#efeae0', 'left');
      g.fillText('HOTEL', 452, h * 0.76);
    },
  },
  // A laughing face with round ears.
  face: {
    w: 160, h: 126,
    paint(g, w, h) {
      g.clearRect(0, 0, w, h);
      back(g, w, h, 'rgba(240,240,244,0.2)');
      const part = (path, fill, line = 5) => { g.beginPath(); path(); g.closePath(); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = '#26262c'; g.lineWidth = line; g.stroke(); } }, white = '#eeeef3';
      for (const x of [16, w - 16]) part(() => g.ellipse(x, 58, 13, 17, 0, 0, 7), white);
      part(() => g.ellipse(w / 2, 66, 62, 55, 0, 0, 7), white);
      part(() => { g.moveTo(44, 22); g.quadraticCurveTo(w / 2, -4, w - 44, 22); g.quadraticCurveTo(w / 2, 12, 44, 22); }, '#26262c', 1);
      part(() => { g.moveTo(46, 74); g.quadraticCurveTo(w / 2, 86, w - 46, 74); g.quadraticCurveTo(w / 2 + 4, 116, w / 2, 112); g.quadraticCurveTo(54, 110, 46, 74); }, '#8d2f35');
      g.strokeStyle = '#26262c';
      g.lineWidth = 6;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 44, 44); g.lineTo(w / 2 + s * 16, 54); g.lineTo(w / 2 + s * 42, 60); g.stroke(); }
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(w / 2 - 9, 66); g.quadraticCurveTo(w / 2, 72, w / 2 + 9, 66); g.stroke();
    },
  },
  dishes: {
    w: 352, h: 96,
    paint(g, w, h) {
      back(g, w, h, '#f1efe8');
      for (const [x, y, r, c, d] of [[160, 40, 30, '#c0582b', '#e2a04a'], [254, 62, 27, '#a83428', '#d8763a']]) {
        g.fillStyle = '#d9d5cb'; g.beginPath(); g.ellipse(x, y, r * 1.25, r, 0, 0, 7); g.fill();
        g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.76, 0, 0, 7); g.fill();
        g.fillStyle = d;
        for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(x + Math.cos(i * 2.2) * r * 0.55, y + Math.sin(i * 2.2) * r * 0.38, 5, 0, 7); g.fill(); }
      }
      for (const [x, c] of [[40, '#d8a24a'], [88, '#cf5b45']]) { g.fillStyle = '#3a2c26'; g.beginPath(); g.arc(x, 34, 13, 0, 7); g.fill(); g.fillStyle = c; g.fillRect(x - 14, 48, 28, 30); }
      g.fillStyle = '#4a4640';
      for (let i = 0; i < 3; i++) g.fillRect(140 + i * 16, 82, 10, 4);
      g.fillRect(302, 22, 36, 6); g.fillRect(302, 36, 28, 5); g.fillRect(302, 48, 34, 5);
    },
  },
  // A kitchen behind the counter: a white wall of tiles, shelves with pots, a menu with lamps.
  kitchen: {
    w: 384, h: 160,
    paint(g, w, h) {
      back(g, w, h, '#b7ab97');
      g.fillStyle = 'rgba(90,78,62,0.25)';
      for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
      for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
      ['#d8472e', '#e9b83a', '#f0ece2', '#d8472e', '#e9b83a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(16 + i * 72, 8, 64, 40); g.fillStyle = 'rgba(40,30,24,0.55)'; for (let k = 0; k < 4; k++) g.fillRect(22 + i * 72, 15 + k * 8, 30 + ((i + k) % 3) * 9, 3); });
      for (const y of [86, 132]) {
        g.fillStyle = '#6f6a62'; g.fillRect(8, y, w - 16, 5);
        for (let i = 0; i < 17; i++) { const x = 16 + i * 21, high = 12 + ((i * 7 + y) % 5) * 4; g.fillStyle = ['#8f8d88', '#a5442f', '#c9c4b8', '#5e4a38', '#c29a3c'][(i * 3 + y) % 5]; g.fillRect(x, y - high, 14, high); }
      }
    },
  },
  stall: {
    w: 288, h: 212,
    paint(g, w, h) {
      back(g, w, h, '#5b4a3b');
      const glow = g.createLinearGradient(0, 40, 0, h);
      glow.addColorStop(0, 'rgba(255,214,140,0.55)'); glow.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = glow; g.fillRect(0, 40, w, h - 40);
      ['#cf4b38', '#efe7d4', '#e2ae3c', '#47806a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(6 + i * 70, 8, 66, 34); g.fillStyle = 'rgba(40,28,22,0.6)'; for (let k = 0; k < 3; k++) g.fillRect(13 + i * 70, 15 + k * 8, 28 + ((i + k) % 3) * 11, 4); });
      g.fillStyle = '#2f2721'; g.fillRect(0, 92, w, 5);
      for (let i = 0; i < 13; i++) { g.fillStyle = ['#c9c4b9', '#9c3f2d', '#d9a441', '#6b6f6d'][(i * 5) % 4]; g.fillRect(8 + i * 22, 92 - 14 - (i % 4) * 5, 15, 14 + (i % 4) * 5); }
      g.fillStyle = '#a5a39c'; g.fillRect(0, 142, w, h - 142);
      g.fillStyle = '#8b8981'; for (let x = 0; x < w; x += 48) g.fillRect(x, 142, 2, h - 142);
      for (const [x, r] of [[40, 20], [96, 24], [150, 18], [222, 26]]) { g.fillStyle = '#c4c2bb'; g.fillRect(x - r, 142 - r, 2 * r, r); g.fillStyle = '#7f7d77'; g.fillRect(x - r, 142 - r, 2 * r, 4); }
    },
  },
  drinks: {
    w: 220, h: 212,
    paint(g, w, h) {
      back(g, w, h, '#23282b');
      for (let k = 0; k < 2; k++) {
        g.fillStyle = '#d5dcdf'; g.fillRect(8 + k * 106, 8, 98, 20);
        g.fillStyle = k ? '#c4392f' : '#2f6fb0'; g.fillRect(14 + k * 106, 12, 60, 12);
        g.fillStyle = '#47525a'; g.fillRect(8 + k * 106, 32, 98, h - 44);
        for (let r = 0; r < 5; r++) { for (let i = 0; i < 9; i++) { g.fillStyle = ['#c0392b', '#e8b63a', '#3f8f5a', '#e6e2d8', '#3b6fb0', '#d9782f'][(i * 5 + r * 3 + k) % 6]; g.fillRect(12 + k * 106 + i * 10.3, 40 + r * 32, 8, 22); } g.fillStyle = '#aab3b8'; g.fillRect(8 + k * 106, 63 + r * 32, 98, 3); }
      }
    },
  },
  poster: {
    w: 72, h: 148,
    paint(g, w, h) {
      back(g, w, h, '#a8362a');
      g.fillStyle = '#e0a23c'; g.beginPath(); g.ellipse(w / 2, 58, 25, 21, 0, 0, 7); g.fill();
      g.fillStyle = '#6a2a1c'; g.beginPath(); g.ellipse(w / 2, 58, 17, 13, 0, 0, 7); g.fill();
      g.fillStyle = '#f2e6cc'; for (let i = 0; i < 4; i++) g.fillRect(12, 98 + i * 11, 48 - (i % 2) * 14, 5);
      g.fillRect(12, 14, 48, 10);
    },
  },
  side: {
    w: 256, h: 72,
    paint(g, w, h) {
      back(g, w, h, '#2b2d31');
      g.fillStyle = '#d9c24a'; for (let i = 0; i < 8; i++) g.fillRect(120 + i * 15, 24, 10, 22);
      g.fillStyle = '#8c8f94'; g.fillRect(16, 16, 84, 40);
    },
  },
  band: {
    w: 400, h: 48,
    paint(g, w, h) {
      back(g, w, h, '#a33229');
      g.fillStyle = '#f1e3c4'; for (let i = 0; i < 12; i++) g.fillRect(24 + i * 30, 14, 20, 20);
    },
  },
  orange: {
    w: 96, h: 96,
    paint(g, w, h) {
      g.clearRect(0, 0, w, h);
      back(g, w, h, 'rgba(222,110,46,0.2)');
      const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.fill(); };
      disc(47, '#de6e2e'); disc(39, '#ee8a3c');
      g.fillStyle = '#7a2f14'; g.fillRect(24, 38, 48, 8); g.fillRect(30, 54, 36, 7);
      g.fillStyle = '#f5d9a8'; g.beginPath(); g.arc(w / 2, 27, 8, 0, 7); g.fill();
    },
  },
  // The flag of Malaysia: 14 stripes, a blue field with a crescent and a star.
  jalur: {
    w: 112, h: 64,
    paint(g, w, h) {
      for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#f2f0ec' : '#c02a30'; g.fillRect(0, (h * i) / 14, w, h / 14 + 0.5); }
      g.fillStyle = '#1f2f6b'; g.fillRect(0, 0, w / 2, (h * 8) / 14);
      g.fillStyle = '#efc53a'; g.beginPath(); g.arc(22, 18, 12, 0, 7); g.fill();
      g.fillStyle = '#1f2f6b'; g.beginPath(); g.arc(26, 18, 10, 0, 7); g.fill();
      g.fillStyle = '#efc53a'; g.beginPath(); g.arc(36, 18, 7, 0, 7); g.fill();
    },
  },
  scribbles: {
    w: 384, h: 200,
    paint(g, w, h) {
      back(g, w, h, '#2f3f39');
      g.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 1; i < 4; i++) g.fillRect((w * i) / 4, 0, 3, h);
      const chance = dice(9);
      g.lineCap = g.lineJoin = 'round';
      for (const [x0, x1, y, n, c, wide] of [[14, 176, 92, 17, '#8d9c94', 3], [22, 170, 112, 13, '#74847c', 3], [30, 120, 74, 9, '#a3b0a8', 2], [204, 306, 64, 12, '#83928a', 3], [214, 290, 82, 8, '#9aa8a0', 2], [296, 372, 152, 10, '#8f9d95', 3]]) {
        g.strokeStyle = c; g.lineWidth = wide;
        g.beginPath(); g.moveTo(x0, y);
        for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; g.quadraticCurveTo(x - chance(2, 18), y + chance(-34, 34), x, y + chance(-17, 17)); }
        g.stroke();
      }
    },
  },
};
