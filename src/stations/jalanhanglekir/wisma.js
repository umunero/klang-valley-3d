// House 5 of Jalan Hang Lekir: Wisma 2000, pale pink, with three floors of deep balconies behind curved rails. Its two lowest floors stand open behind pillars, also to the lane at its right end:
// below a shop for dry fruits under a red board, over it a dark gallery with yellow shutters. x is counted from its left edge.
// How far back the shop lies is a guess, and so is the long side at the lane, which no photo shows.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, ledge, niche, opening, plate, soft, strip } from '../kit/shapes.js';
import { HAN, across, aircon, dice, lantern, sign, wire } from '../kit/things.js';

const PINK = 0xd6c7c4, SHADE = 0xbfafac, GREY = 0x86837f, DARK = 0x6a686a, RED = 0xa5302a, RAIL = 0x7f95a8;
const LONG = 34.9, SHOP = -2.4, GALLERY = -0.7, CEILING = 3.2, BEAM = [6.6, 7.4], TOP = 18.77; // metres: the side at the lane; how far back the shop and the gallery lie; the heights
const FLOORS = [[7.44, 10.06], [10.74, 13.52], [14.2, 16.97]], BAYS = [[0.5, 2.1], [4.4, 6.1], [8.2, 9.8]], DEEP = -0.95; // the balconies
const PIERS = [[3, 3.5], [7.1, 7.6], [10.6, 11.09]], SHUTTERS = [[0.35, 1.62], [1.7, 2.97], [5.9, 7.1], [9.25, 10.4]];
const plaster = (b, color, tint = 0.6, night = 0.2) => b.use(color, KIND.plaster, { night, tint });

export function far(o) {
  const { b, plain, wide: w } = o;
  plaster(b, PINK, 0.75, 0.18);
  plate(b, opening(0, w, BEAM[1], TOP), FLOORS.flatMap(([y0, y1]) => BAYS.map(([x0, x1]) => opening(x0, x1, y0, y1))));
  for (const [i, [y0, y1]] of FLOORS.entries()) for (const [k, [x0, x1]] of BAYS.entries()) {
    plaster(b, PINK, 0.5, 0.18);
    niche(b, x0, x1, y0, y1, DEEP, 0, 0.85);
    b.use(0x3a302d, KIND.louver, { night: 0.1 });
    strip(b, x0 + 0.06, x0 + 1.05, y0, y0 + 2.15, DEEP + 0.03, 1, 0.7);
    b.use([0x2c2a2b, 0x31353a][(i + k) % 2], KIND.room, { night: 0.12, tint: (i * 3 + k * 5) % 4 === 1 ? 0.7 : 0 });
    strip(b, x0 + 1.12, x1 - 0.08, y0 + 0.95, y0 + 2.1, DEEP + 0.03, 1, 0.8);
  }
  // Its side over the roof of house 4 is pale and grey.
  plaster(b, 0xc3c8cb, 0.9, 0.14).face([[0, 14, -3.05], [0, 14, 0], [0, TOP - 0.02, 0], [0, TOP - 0.02, -3.05]]);
  // Two thin ledges along each floor, the letters under the roof, and a slab on the roof itself.
  plaster(b, SHADE, 0.8, 0.18);
  for (const y of [7.4, 10.06, 10.66, 13.52, 14.12, 16.97, 17.58]) ledge(b, [[0, 0], [w, 0], [w, -0.3]], [[0, y, 0.5], [0.09, y, 0.75], [0.09, y + 0.08, 1.05], [0, y + 0.08, 1]], true);
  ledge(b, [[0, 0], [w, 0], [w, -LONG]], [[0, TOP - 0.16, 0.5], [0.1, TOP - 0.14, 0.8], [0.1, TOP, 1.05], [-0.25, TOP, 1]], true);
  board(o, 'wisma', [[2.5, 17.86, 0.015], [8.2, 17.86, 0.015], [8.2, 18.6, 0.015], [2.5, 18.6, 0.015]]);
  b.use(0x8f8b88, KIND.concrete, { night: 0.08 }).face([[0, TOP - 0.4, -0.2], [w, TOP - 0.4, -0.2], [w, TOP - 0.4, -3.1], [0, TOP - 0.4, -3.1]]);
  b.use(0x504c4e, KIND.concrete, { night: 0.08 }).box(0.1, 8.1, 19.8, 19.95, -4.2, -0.35);
  for (const x of plain ? [0.4, 7.8] : [0.4, 4.1, 7.8]) for (const z of [-0.6, -4]) b.box(x - 0.12, x + 0.12, 18, 19.8, z - 0.12, z + 0.12, 'xXzZ');
  lane(o);
  gallery(o);
  shop(o);
}

// The gallery behind the red board: a grey beam, pillars, and in the wall behind them yellow shutters with a dark round field over each.
function gallery(o) {
  const { b, plain, wide: w } = o;
  b.use(GREY, KIND.concrete, { night: 0.2 }).box(0, w, BEAM[0], BEAM[1], -0.4, 0, 'yXZz');
  for (const [x0, x1] of PIERS) b.box(x0, x1, CEILING, BEAM[0], -0.4, 0, 'xXzZ');
  b.use(DARK, KIND.plaster, { night: 0.2, tint: 0.5 });
  strip(b, 0, w, CEILING, BEAM[0] + 0.02, GALLERY, 0.95, 0.6);
  soft(b, [[0, BEAM[0] + 0.02, GALLERY], [w, BEAM[0] + 0.02, GALLERY], [w, BEAM[0] + 0.02, -0.4], [0, BEAM[0] + 0.02, -0.4]], [0.5, 0.5, 0.7, 0.7]);
  soft(b, [[0, CEILING, GALLERY], [0, BEAM[0], GALLERY], [0, BEAM[0], 0], [0, CEILING, 0]].reverse(), [0.7, 0.6, 0.6, 0.7]);
  for (const [i, [x0, x1]] of SHUTTERS.entries()) {
    b.use(0x3d4055, 0, { night: 0.16 }); // no glass: it would mirror the blue sky
    plate(b, opening(x0, x1, 5.93 - 0.1, 6.55, 0.6, plain ? 5 : 8), [], { z: GALLERY + 0.03 });
    b.use(0x5a5d72, 0, { night: 0.16 });
    if (!plain) for (const k of [-0.3, 0, 0.3]) strip(b, (x0 + x1) / 2 + k - 0.015, (x0 + x1) / 2 + k + 0.015, 5.9, 6.53 - Math.abs(k) * 0.4, GALLERY + 0.04);
    b.use(0x9c8240, 0, { night: 0.18 }).box(x0, x1, 4.2, 5.93, GALLERY + 0.02, GALLERY + 0.06, 'xXY');
    board(o, 'leaves', [[x0, 4.2, GALLERY + 0.06], [x1, 4.2, GALLERY + 0.06], [x1, 5.93, GALLERY + 0.06], [x0, 5.93, GALLERY + 0.06]], i % 2 > 0);
  }
  // Two signs that one reads from the west.
  across(o, 'silc', 0.2, 5.1, 7, 0.42, 1.36, { thick: 0.18, frame: 0xd3d2d0 });
  across(o, 'durian', w + 0.12, 5, 7.1, 0.6, 2.1, { thick: 0.14, frame: 0xb09a58 });
}

// The shop: red pillars with golden letters, big lanterns, goods on shelves and tables. At the left a grey roller shutter.
function shop(o) {
  const { b, plain, wide: w } = o, x0 = PIERS[0][0], red = [RED, 0, { night: 0.3 }];
  sign(o, 'malaysia', -0.8, 10.7, CEILING, 4.62, { z: 0.3, thick: 0.5, frame: 0xbfbdba, rim: 0.05 });
  // The slab over the way in, and the ceiling of the shop.
  b.use(0x8e6a64, KIND.plaster, { night: 0.3, tint: 0.3 });
  soft(b, [[-0.55, CEILING - 0.01, 0], [w, CEILING - 0.01, 0], [w, CEILING - 0.01, 0.5], [-0.55, CEILING - 0.01, 0.5]], [0.7, 0.7, 1, 1]);
  b.use(GREY, KIND.concrete, { night: 0.16 }).face([[0, 4.6, 0.32], [w, 4.6, 0.32], [w, 4.6, 0], [0, 4.6, 0]]);
  strip(b, 10.6, w, CEILING, 4.6, 0.32);
  for (const [x, k] of [[0, 1], [w, -1]]) { const end = [[x, CEILING, 0], [x, CEILING, 0.32], [x, 4.6, 0.32], [x, 4.6, 0]]; b.face(k > 0 ? end : end.reverse()); }
  b.use(0xb7b0a8, KIND.plaster, { night: 0.36, tint: 0.3 });
  soft(b, [[0, CEILING - 0.02, SHOP], [w, CEILING - 0.02, SHOP], [w, CEILING - 0.02, 0], [0, CEILING - 0.02, 0]], [0.65, 0.65, 0.9, 0.9]);
  b.use(0xfff3dc, 0, { glow: 0.75 });
  for (const x of plain ? [5.4] : [4.3, 6.4, 9]) b.box(x - 0.6, x + 0.6, CEILING - 0.09, CEILING - 0.03, -1.3, -1.2, 'xXyzZ');
  for (const [p, q] of PIERS) b.use(...red).box(p, q, -0.9, CEILING, -0.55, 0.02, 'xXzZ');
  board(o, 'gold', [[3.13, 0.3, 0.032], [3.37, 0.3, 0.032], [3.37, 3, 0.032], [3.13, 3, 0.032]]);
  board(o, 'gold', [[7.23, 0.3, 0.032], [7.47, 0.3, 0.032], [7.47, 3, 0.032], [7.23, 3, 0.032]]);
  board(o, 'small', [[10.7, 0.5, 0.032], [11, 0.5, 0.032], [11, 2.9, 0.032], [10.7, 2.9, 0.032]]);
  // The left part: its wall is near, with the shutter and a dark red board over it.
  b.use(0x8c8781, KIND.plaster, { night: 0.3, tint: 0.5 });
  strip(b, 0, x0, -0.9, CEILING, -0.9, 0.9, 0.7);
  soft(b, [[0, -0.9, -0.55], [0, -0.9, -0.9], [0, CEILING, -0.9], [0, CEILING, -0.55]], [0.9, 0.7, 0.6, 0.8]);
  soft(b, [[x0, -0.9, -0.9], [x0, -0.9, -0.55], [x0, CEILING, -0.55], [x0, CEILING, -0.9]], [0.7, 0.9, 0.8, 0.6]);
  b.use(0x8f9294, KIND.louver, { night: 0.28 });
  strip(b, 1.3, 2.75, -0.9, 2.5, -0.88, 1, 0.75);
  b.use(0x5a2022, 0, { night: 0.35 }).box(0.9, 2.95, 2.5, 2.95, -0.88, -0.8, 'xyZ');
  // The right part, deeper, and open to the lane.
  b.use(0x7d4a40, KIND.plaster, { night: 0.36, tint: 0.4 });
  strip(b, x0, w, -0.9, CEILING, SHOP, 0.9, 0.7);
  soft(b, [[x0, -0.9, -0.55], [x0, -0.9, SHOP], [x0, CEILING, SHOP], [x0, CEILING, -0.55]], [0.9, 0.7, 0.6, 0.8]);
  for (const [l, r] of [[x0 + 0.1, 7], [7.05, w - 0.05]]) board(o, 'goods', [[l, 0.1, SHOP + 0.02], [r, 0.1, SHOP + 0.02], [r, 2.9, SHOP + 0.02], [l, 2.9, SHOP + 0.02]]);
  for (const [l, r, z0, z1, high] of [[0.15, 1.25, -0.86, -0.42, 1.5], [3.95, 6.5, -2, -1.25, 0.85], [8, 10.2, -2, -1.25, 0.85]]) table(o, l, r, z0, z1, high);
  for (const [x, r] of plain ? [[4.35, 0.3], [5.35, 0.3]] : [[4.35, 0.3], [5.35, 0.3], [8.7, 0.24]]) lantern(o, x, 2.58, -0.3, r);
  for (const [p, q] of PIERS) for (const [a, c, d, e] of [[p, 0.02, q, 0.02], [p, -0.55, q, -0.55], [p, -0.55, p, 0.02], [q, -0.55, q, 0.02]]) o.wall(a, c, d, e, -1, 4);
  for (const [a, c, d, e] of [[0, -0.88, x0, -0.88], [x0, -0.88, x0, SHOP], [x0, SHOP + 0.04, w, SHOP + 0.04], [0, 0, 0, -0.88]]) o.wall(a, c, d, e, -1, 4);
}

// A table with a cloth, and boxes with dry fruits that slope up to the back.
function table(o, x0, x1, z0, z1, high) {
  const { b } = o, y = o.low((x0 + x1) / 2, z1) + 0.19, back = y + high + 0.45;
  b.use(0x7a3b30, KIND.cloth, { night: 0.34 }).box(x0, x1, y - 0.1, y + high, z0, z1, 'xXZ');
  board(o, 'fruits', [[x0, y + high, z1], [x1, y + high, z1], [x1, back, z0], [x0, back, z0]], true);
  for (const [x, k] of [[x0, 1], [x1, -1]]) { const end = [[x, y + high, z0], [x, y + high, z1], [x, back, z0]]; b.face(k > 0 ? end : end.reverse()); }
  for (const [p, q, r, s] of [[x0, z1, x1, z1], [x0, z0, x1, z0], [x0, z0, x0, z1], [x1, z0, x1, z1]]) o.wall(p, q, r, s, -1, 1.5);
}

// The long side at the lane: not known, so it is a plain wall with a band along each floor and traces of rain. The two lowest floors are open at the corner.
function lane(o) {
  const { wide: w, plain } = o;
  beside(o, [w, 0], [w, -LONG], (s) => {
    const { b } = s;
    plaster(b, 0xc4b5b2, 0.95, 0.14);
    plate(b, [[0, BEAM[1]], [-GALLERY, BEAM[1]], [-GALLERY, CEILING], [-SHOP, CEILING], [-SHOP, -0.9], [LONG, -0.9], [LONG, TOP - 0.02], [0, TOP - 0.02]]);
    s.wall(-SHOP, 0, LONG, 0, -1, 4);
    plaster(b, 0xb0a19f, 0.9, 0.12);
    for (const y of [7, 10.36, 13.82, 17.26]) strip(b, 0.7, LONG, y, y + 0.26, 0.012, 0.95, 1);
    if (plain) return;
    b.use(0x9b9693, KIND.paint, { night: 0.12 });
    for (const x of [8.2, 21.5]) b.tube([x, -0.9, 0.09], [x, TOP - 0.3, 0.09], 0.055, 0.055, 6, false);
  });
}

export function near(o) {
  const { b, plain } = o, chance = dice(6);
  if (plain) return;
  // The rails: eight thin bars, each bent out like a bow, and a short post at the right.
  for (const [y0] of FLOORS) for (const [x0, x1] of BAYS) {
    const bow = [[0, 0.02], [0.18, 0.16], [0.42, 0.25], [0.7, 0.2], [1, 0.06]].map(([t, z]) => [x0 + (x1 - x0 - 0.06) * t, z]);
    b.use(RAIL, KIND.paint, { night: 0.18 });
    for (let k = 0; k < 8; k++) for (let i = 1; i < bow.length; i++) {
      const y = y0 + 0.25 + k * 0.1, [[p, u], [q, v]] = [bow[i - 1], bow[i]];
      b.face([[p, y, u], [q, y, v], [q, y + 0.028, v], [p, y + 0.028, u]]).face([[q, y, v], [p, y, u], [p, y + 0.028, u], [q, y + 0.028, v]]).face([[p, y, u - 0.02], [q, y, v - 0.02], [q, y, v], [p, y, u]]);
    }
    for (const [x, z] of [bow[4], bow[2]]) b.box(x - 0.014, x + 0.014, y0 + 0.2, y0 + 1, z - 0.03, z - 0.004, 'xXyYZz');
  }
  aircon(o, 0.95, 12.1, { w: 0.8, z: -0.75 });
  aircon(o, 0.95, 12.1, { w: 0.8, z: -0.75, near: true });
  // Aerials on the roof, cables over the beam, the handles of the shutters.
  b.use(0x6c6d70, KIND.steel, { night: 0.1 });
  for (const [x, z, h] of [[1.2, -1, 2.6], [5.6, -2, 3.1], [8.9, -0.8, 2.2]]) { b.beam([x, 18.4, z], [x, 18.4 + h, z], 0.035); for (let i = 0; i < 5; i++) b.beam([x - 0.4, 18 + h - i * 0.12, z], [x + 0.4, 18 + h - i * 0.12, z], 0.014); }
  b.use(0x29282a, 0, { night: 0.14 });
  for (let i = 0; i < 3; i++) wire(b, [0, 6.75 + i * 0.12, 0.02], [11, 6.7 + i * 0.13, 0.02], chance(0.04, 0.14), 0.009, 10);
  for (let i = 0; i < 4; i++) wire(b, [chance(-0.4, 0), chance(4.4, 4.9), 0.08], [chance(-0.5, -0.1), chance(3.3, 3.9), 0.08], chance(0.05, 0.3), 0.009, 6);
}

// ---------- the boards ----------

const fill = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
const text = (g, words, x, y, size, color, { font = 'Arial, sans-serif', align = 'center', weight = 700, wide } = {}) => { g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(words, x, y, wide); };
const FRUITS = ['#8a5a30', '#6f3a26', '#b5843c', '#7c7a3c', '#a5552c', '#c2a25a', '#5d4430', '#93703f'];
export const boards = {
  // Two wings with thin slats, their paint a little uneven.
  leaves: {
    w: 128, h: 174,
    paint(g, w, h) {
      const chance = dice(23);
      fill(g, '#b2964c', 0, 0, w, h);
      for (const x of [0, w / 2]) {
        fill(g, '#c1a457', x + 2, 2, w / 2 - 4, h - 4);
        for (const [y0, y1] of [[9, 82], [92, 165]]) {
          fill(g, '#8a7236', x + 9, y0, w / 2 - 18, y1 - y0);
          for (let y = y0 + 1; y < y1 - 2; y += 5) { g.globalAlpha = chance(0.8, 1); fill(g, '#bd9f52', x + 9, y, w / 2 - 18, 3); }
          g.globalAlpha = 1;
        }
        fill(g, '#6f5b2c', x, 0, 1.5, h);
      }
    },
  },
  malaysia: {
    w: 900, h: 104,
    paint(g, w, h) {
      fill(g, '#b4453c', 0, 0, w, h);
      text(g, 'MALAYSIA', 26, 35, 62, '#e3b64e', { align: 'left', wide: 438 });
      text(g, 'NATIVE PRODUCTS & DRY FRUITS', 26, 80, 31, '#e3b64e', { align: 'left', wide: 446 });
      text(g, '马来西亚唐人街土产店', 484, 54, 54, '#e3b64e', { align: 'left', font: HAN, wide: 400 });
    },
  },
  // Raised letters of the same colour as the wall: one sees them by their shadow.
  wisma: {
    w: 512, h: 66,
    paint(g, w, h) {
      g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(130,116,114,0.2)'; g.fillRect(0, 0, w, h);
      text(g, 'WISMA 2000', w / 2 + 3, h / 2 + 5, 62, '#7d6f6d', { wide: w - 12, weight: 800 });
      text(g, 'WISMA 2000', w / 2, h / 2 + 2, 62, '#d6c8c6', { wide: w - 12, weight: 800 });
    },
  },
  silc: {
    w: 112, h: 224,
    paint(g, w, h) {
      fill(g, '#dedede', 0, 0, w, h);
      for (let i = 0; i < 4; i++) fill(g, '#c4283c', 4 + i * 26, 78 - i * 25, w - 8 - i * 26, 26);
      for (let i = 0; i < 4; i++) fill(g, '#6f7a86', 8, 8 + i * 9, 40 - i * 6, 4);
      text(g, 'SiLC', w - 10, 92, 27, '#f1efee', { align: 'right' });
      fill(g, '#5d1e30', 4, 116, w - 8, 104);
      text(g, 'WISMA 2000', w / 2, 131, 17, '#efe6e8', { wide: 96 });
      text(g, 'ARAS 3', w / 2, 158, 32, '#efe6e8', { wide: 96 });
      fill(g, '#a57a86', 12, 180, w - 24, 2); fill(g, '#cdb6bc', 12, 192, w - 24, 5); fill(g, '#cdb6bc', 12, 204, w - 44, 5);
    },
  },
  // A green durian on gold.
  durian: {
    w: 150, h: 210,
    paint(g, w, h) {
      const gold = g.createLinearGradient(0, 0, 0, h);
      [[0, '#c6a45a'], [0.5, '#d2b26a'], [1, '#c29a58']].forEach(([t, c]) => gold.addColorStop(t, c));
      g.fillStyle = gold; g.fillRect(0, 0, w, h);
      text(g, '土产', 116, 20, 24, '#a8322a', { font: HAN });
      const x = w / 2, y = 104, r = 60;
      g.fillStyle = '#2f7a58'; g.beginPath();
      for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, q = r * (i % 2 ? 1.05 : 0.96); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      g.fill();
      for (let i = 0; i < 190; i++) { const a = i * 2.39996, q = r * 0.95 * Math.sqrt(i / 190), s = 4.4; g.fillStyle = i % 3 ? '#57a481' : '#7fbf9c'; g.beginPath(); g.moveTo(x + Math.cos(a) * q - s, y + Math.sin(a) * q + s * 0.7); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q - s); g.lineTo(x + Math.cos(a) * q + s, y + Math.sin(a) * q + s * 0.7); g.fill(); }
      fill(g, '#4d3a22', x - 5, 28, 10, 18);
      text(g, 'MALAYSIA', x, 178, 19, '#5d4a26', { wide: 124 });
      text(g, 'NATIVE PRODUCTS', x, 197, 13, '#5d4a26', { wide: 130 });
    },
  },
  gold: {
    w: 34, h: 384,
    paint(g, w, h) { fill(g, '#a8352d', 0, 0, w, h); for (const [i, c] of [...'马来西亚土产干果'].entries()) text(g, c, w / 2, 26 + i * 47, 30, '#dcb04c', { font: HAN }); },
  },
  small: {
    w: 48, h: 384,
    paint(g, w, h) { fill(g, '#a8352d', 0, 0, w, h); for (let i = 0; i < 6; i++) { fill(g, ['#c9a14a', '#d8c8a0', '#b98a3a'][i % 3], 6, 12 + i * 62, 36, 46); fill(g, '#7c3a26', 11, 24 + i * 62, 26, 5); fill(g, '#7c3a26', 11, 36 + i * 62, 18, 5); } },
  },
  // Shelves with packets, jars and boxes, everything brown, red and yellow.
  goods: {
    w: 400, h: 280,
    paint(g, w, h) {
      const chance = dice(12), rows = 6;
      fill(g, '#3b2a22', 0, 0, w, h);
      for (let r = 0; r < rows; r++) {
        const step = h / rows, foot = step * (r + 0.93);
        for (let x = 2; x < w - 6;) {
          const n = Math.floor(chance(2, 7)), wide = chance(9, 20), high = step * chance(0.45, 0.78), c = FRUITS[Math.floor(chance(0, 8))];
          for (let i = 0; i < n && x < w - 5; i++, x += wide) { fill(g, c, x, foot - high, wide - 1.5, high); g.globalAlpha = 0.7; fill(g, i % 2 ? '#d9c48e' : '#c9402f', x + 2, foot - high * 0.72, wide - 6, high * 0.3); g.globalAlpha = 1; }
          x += chance(1, 5);
        }
        const shade = g.createLinearGradient(0, step * r, 0, step * (r + 0.55));
        shade.addColorStop(0, 'rgba(24,14,8,0.7)'); shade.addColorStop(1, 'rgba(24,14,8,0)');
        g.fillStyle = shade; g.fillRect(0, step * r, w, step * 0.55);
        fill(g, '#8d7a62', 0, foot, w, 3);
      }
      for (let i = 0; i < 5; i++) fill(g, '#e6ddc4', 24 + i * 80, 62 + (i % 3) * 47, 26, 12);
    },
  },
  fruits: {
    w: 256, h: 88,
    paint(g, w, h) {
      const chance = dice(14);
      fill(g, '#4a3222', 0, 0, w, h);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
        const x = 2 + c * 42.5, y = 2 + r * 43, color = FRUITS[(r * 3 + c * 5) % 8];
        fill(g, '#2d1d14', x, y, 40, 40);
        for (let i = 0; i < 46; i++) { g.fillStyle = color; g.globalAlpha = chance(0.55, 1); g.beginPath(); g.ellipse(x + chance(4, 36), y + chance(4, 36), chance(2, 5), chance(1.6, 3.4), chance(0, 3), 0, 7); g.fill(); }
        g.globalAlpha = 1; fill(g, '#e4d9bd', x + 12, y + 1, 17, 9);
      }
    },
  },
};
