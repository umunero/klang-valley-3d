// House 10 of Jalan Sultan: the old yellow corner house right of the gate. Windows with round heads in a rim that comes down to a worn ledge, wide eaves with a grey gutter, square piers before dark shops.
// One sees its front and its side to Petaling Street. Both walls stand 0.3 m before the body that the city draws, so that windows and shops can lie deeper.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { arc, arched, beside, ledge, moulding, opening, pane, plate, soft, stepped, strip } from '../kit/shapes.js';
import { across, aircon, dice, pipe, sign, wire } from '../kit/things.js';

const WALL = 0xcdb27c, TRIM = 0xdac99a, FRAME = 0x6f403a, PALE = 0xd9d4c8, BLUE = 0x3c93a6, DARK = 0x3b464c, TILE = 0x726d69, GUTTER = 0x85827c;
const OUT = 0.3, LONG = 10.48; // metres: so far the walls stand before the body; so long its side is
const LINTEL = 3.2, SHELF = 3.75, SILL = 4.45, RAIL = 5.7, TOP = 6.36, EAVES = 7.02, WIDE = 1.02; // the heights, and how wide a window is
// The windows, by their left edges: colour of the round head, colour of the panes, how bright at night. x is counted from the corner on the front, and from the far end on the side.
const FRONT = [[0.78, 0xd6d3ca, BLUE, 0], [3.02, 0x8b7f70, BLUE, 0.6], [5.35, 0x8b7f70, BLUE, 0]];
const SIDE = [[0.55, DARK, DARK, 0], [1.85, DARK, DARK, 0.5], [3.95, DARK, DARK, 0], [5.4, DARK, DARK, 0], [7.35, 0xcfcac0, DARK, 0.55], [8.65, 0xa78a62, BLUE, 0]];
const BANDS = { front: [2.2, 4.6], side: [3.3, 6.86] }; // the flat posts between the windows
const PIERS = { front: [[0, 0.5], [3.4, 3.9], [6.65, 7.15]], side: [[0, 0.6], [3.2, 3.8], [6.75, 7.35], [9.78, 10.78]] };

const plaster = (b, color, tint = 0.9, night = 0.2) => b.use(color, KIND.plaster, { night, tint });

export function far(o) {
  const w = o.wide;
  beside(o, [-OUT, OUT], [w, OUT], (s) => wall(s, FRONT, BANDS.front, PIERS.front));
  beside(o, [-OUT, -LONG], [-OUT, OUT], (s) => wall(s, SIDE, BANDS.side, PIERS.side));
  // The ledge goes round the corner, and so does the gutter.
  const { b, plain } = o, line = [[-OUT, -LONG], [-OUT, OUT], [w, OUT]];
  plaster(b, TRIM, 1);
  ledge(b, line, plain ? [[0, SHELF, 0.6], [0.14, SHELF + 0.06], [0.14, SHELF + 0.24], [0, SHELF + 0.28]] : stepped(SHELF, [[0.07, 0.05], [0.12, 0.15], [0.06, 0.1]]), true);
  roof(o);
  // The end of the front where the next house begins.
  plaster(b, WALL);
  b.face([[w, -0.9, OUT], [w, -0.9, 0], [w, EAVES, 0], [w, EAVES, OUT]]);
  // A board of a fruit shop over the right half of the front, a green sign that hangs across, both with a durian.
  sign(o, 'fruit', 3.75, 6.75, 3.3, 4.32, { z: OUT + 0.06, thick: 0.1, frame: 0x2b2d2f, rim: 0.02 });
  across(o, 'durian', 3.3, 2.95, 4.1, OUT + 0.17, OUT + 1.07, { thick: 0.09, frame: 0x55732f });
  for (const [x0, z0, x1, z1] of [[-OUT, OUT, w, OUT], [-OUT, -LONG, -OUT, OUT], [w, OUT, w, 0]]) o.wall(x0, z0, x1, z1, -1, 4);
}

// One of the two walls, x from left to right as one sees it.
function wall(s, windows, bands, piers) {
  const { b, plain, wide: w } = s, n = plain ? 4 : 8, z = plain ? 0.014 : -0.1;
  plaster(b, WALL);
  plate(b, opening(0, w, LINTEL, EAVES), plain ? [] : windows.map(([x]) => opening(x, x + WIDE, SILL, TOP, WIDE / 2, n)), { deep: 0.13 });
  for (const [x, head, glass, room] of windows) {
    // The brown frame with its head, and over its lower part two panes in a pale frame.
    arched(s, { x0: x, x1: x + WIDE, y0: SILL, y1: TOP, z, side: 0.09, frame: FRAME, glass: head, bars: [[], [(RAIL - SILL - 0.05) / (TOP - SILL - 0.18)]], bar: 0.09 });
    pane(s, { x0: x + 0.09, x1: x + WIDE - 0.09, y0: SILL + 0.06, y1: RAIL - 0.04, z: z + 0.012, side: 0.045, frame: PALE, glass, bars: [[0.5], []], bar: 0.05, room, deep: 0.005 });
  }
  // The rim round each window comes down to the ledge.
  plaster(b, TRIM, 0.7);
  const rim = plain ? [[0.06, 0, 0.7], [0.06, 0.05], [0.2, 0.05], [0.2, 0]] : [[0.06, 0, 0.6], [0.06, 0.05, 0.95], [0.13, 0.06, 1.05], [0.13, 0.025, 0.7], [0.19, 0.025, 1], [0.19, 0, 0.9]];
  for (const [x] of windows) moulding(b, [[x, SHELF + 0.25], ...arc(x, x + WIDE, TOP - WIDE / 2, WIDE / 2, n), [x + WIDE, SHELF + 0.25]], rim);
  for (const x of bands) {
    b.box(x, x + 0.34, SHELF + 0.25, EAVES, 0, 0.055, plain ? 'Z' : 'xXZ');
    if (!plain) ledge(b, [[x, 0], [x, 0.055], [x + 0.34, 0.055], [x + 0.34, 0]], stepped(6.42, [[0.06, 0.03], [0.09, 0.07], [0.05, 0.1]]), true);
  }
  // The shops: dark rooms between the piers, a picture of goods in some.
  plaster(b, 0xd8c9a2, 1);
  for (const [l, r] of piers) { strip(b, l, r, -0.9, LINTEL, 0, 0.8, 1); if (!plain) { strip(b, l - 0.03, r + 0.03, LINTEL - 0.3, LINTEL - 0.16, 0.03, 1.05, 1.05); } }
  for (let i = 1; i < piers.length; i++) {
    const l = piers[i - 1][1], r = piers[i][0], back = 0.13 - OUT; // at its far end the side of the map stands 8 cm farther out than at the corner
    plaster(b, 0xbfa877, 1);
    soft(b, [[l, -0.9, back], [l, -0.9, 0], [l, LINTEL, 0], [l, LINTEL, back]], [0.5, 0.85, 0.75, 0.4]);
    soft(b, [[r, -0.9, 0], [r, -0.9, back], [r, LINTEL, back], [r, LINTEL, 0]], [0.85, 0.5, 0.4, 0.75]);
    soft(b, [[l, LINTEL, back], [r, LINTEL, back], [r, LINTEL, 0], [l, LINTEL, 0]], [0.4, 0.4, 0.6, 0.6]);
    if ((i + piers.length) % 3 === 2) { b.use(0x565a5b, KIND.louver, { night: 0.24 }); strip(b, l, r, -0.9, LINTEL, back, 0.95, 0.65); }
    else board(s, i % 2 ? 'crates' : 'fruitshop', [[l, -0.25, back], [r, -0.25, back], [r, LINTEL, back], [l, LINTEL, back]]);
  }
}

// Wide eaves on both sides, with a gutter. The ridge goes along the street, the end to Petaling Street slopes as well.
function roof(o) {
  const { b, plain, wide: w } = o, far = 0.62, y0 = EAVES + 0.13, y1 = 8.5, l = -OUT - far, f = OUT + far, back = -LONG - 0.35, mid = (f + back) / 2, tip = l + (f - mid) * 0.95, long = Math.hypot(f - mid, y1 - y0);
  b.use(TILE, KIND.clay, { night: 0.1 });
  b.face([[l, y0, f], [w, y0, f], [w, y1, mid], [tip, y1, mid]], null, [[l, 0], [w, 0], [w, long], [tip, long]]);
  b.face([[l, y0, back], [l, y0, f], [tip, y1, mid]], null, [[back, 0], [f, 0], [mid, long]]);
  b.face([[w, y0, back], [l, y0, back], [tip, y1, mid], [w, y1, mid]], null, [[w, 0], [l, 0], [tip, long], [w, long]]);
  b.use(0x87807a, KIND.clay, { night: 0.1 }).box(tip - 0.1, w, y1 - 0.06, y1 + 0.09, mid - 0.11, mid + 0.11, 'xYzZ');
  if (!plain) b.beam([l, y0 + 0.04, f], [tip, y1 + 0.03, mid], 0.16, 0.1);
  plaster(b, WALL, 1, 0.12);
  b.face([[w, 6.5, f - far], [w, 6.5, back + far], [w, y0, back], [w, y1 - 0.03, mid], [w, y0, f]]);
  // What one sees of the eaves from below, and the gutter with its shadow.
  b.use(0x57514b, KIND.ribs, { night: 0.2 });
  soft(b, [[-OUT, EAVES - 0.03, OUT], [w, EAVES - 0.03, OUT], [w, y0 - 0.06, f], [l, y0 - 0.06, f]], [0.5, 0.5, 0.9, 0.9]);
  soft(b, [[-OUT, EAVES - 0.03, back + far], [-OUT, EAVES - 0.03, OUT], [l, y0 - 0.06, f], [l, y0 - 0.06, back]], [0.5, 0.5, 0.9, 0.9]);
  soft(b, [[w, EAVES - 0.03, back + far], [-OUT, EAVES - 0.03, back + far], [l, y0 - 0.06, back], [w, y0 - 0.06, back]], [0.5, 0.5, 0.9, 0.9]);
  b.use(GUTTER, KIND.paint, { night: 0.16 });
  ledge(b, [[l, back], [l, f], [w, f]], [[-0.1, y0 - 0.17, 0.6], [0.07, y0 - 0.17, 0.75], [0.09, y0 + 0.02, 1], [0.03, y0 + 0.02, 1.05], [0.03, y0 - 0.02, 0.6]]);
}

export function near(o) {
  const { b, plain, wide: w } = o, chance = dice(10);
  if (plain) return;
  // Brackets below the gutter, a line where its pieces meet.
  b.use(0x453f3a, 0, { night: 0.15 });
  for (let x = 0.4; x < w; x += 1.3) b.box(x - 0.04, x + 0.04, EAVES - 0.16, EAVES - 0.02, OUT, OUT + 0.55, 'xXyZ');
  for (let z = -9.6; z < 0.2; z += 1.3) b.box(-OUT - 0.55, -OUT, EAVES - 0.16, EAVES - 0.02, z - 0.04, z + 0.04, 'xyzZ');
  // Two pale pipes from the gutter: aslant to the wall, down beside a post, and over the ledge.
  b.use(0xc9c4b8, KIND.paint, { night: 0.18 });
  const x = 2.75;
  pipe(b, [[x + 0.45, EAVES + 0.02, OUT + 0.6], [x, 6.3, OUT + 0.1], [x, 4.1, OUT + 0.1], [x, 3.95, OUT + 0.24], [x, 3.6, OUT + 0.24], [x, 3.45, OUT + 0.08], [x, 0.1, OUT + 0.08]], 0.055, 7);
  pipe(b, [[-OUT - 0.6, EAVES + 0.02, -2.9], [-OUT - 0.1, 6.2, -3.35], [-OUT - 0.1, 4.1, -3.35], [-OUT - 0.24, 3.95, -3.35], [-OUT - 0.24, 3.5, -3.35], [-OUT - 0.08, 3.35, -3.35], [-OUT - 0.08, 0.1, -3.35]], 0.055, 7);
  // The cables that hang down at the corner, and along both walls over the ledge.
  b.use(0x3a3632, 0, { night: 0.14 });
  for (let i = 0; i < 5; i++) wire(b, [chance(0.02, 0.4), chance(5.6, 6.4), OUT + 0.03], [chance(0.1, 1.9), chance(4.05, 4.4), OUT + 0.03], chance(0.15, 0.6), 0.007, 6);
  for (let i = 0; i < 3; i++) wire(b, [-OUT - 0.03, chance(5.4, 6.3), chance(-0.5, 0.1)], [-OUT - 0.03, chance(4.05, 4.3), chance(-2.2, -0.8)], chance(0.2, 0.5), 0.007, 6);
  for (let k = 0; k < 5; k++) wire(b, [k * 1.42, 4.08, OUT + 0.12], [(k + 1) * 1.42, 4.08, OUT + 0.12], 0.05, 0.011, 3);
  for (let k = 0; k < 7; k++) wire(b, [-OUT - 0.12, 4.08, 0.2 - k * 1.45], [-OUT - 0.12, 4.08, 0.2 - (k + 1) * 1.45], 0.05, 0.011, 3);
  beside(o, [-OUT, -LONG], [-OUT, OUT], (s) => { aircon(s, 4.65, 4.12, { w: 0.74 }); aircon(s, 4.65, 4.12, { w: 0.74, near: true }); });
  // Boxes with fruit before the shop.
  for (let i = 0; i < 6; i++) {
    const at = 4 + i * 0.42, y = o.low(at, OUT + 0.3);
    b.use([0xb8793a, 0x8a9a45, 0xc6532f][i % 3], KIND.paint, { night: 0.28 }).box(at, at + 0.38, y, y + 0.34 + (i % 2) * 0.24, OUT + 0.06, OUT + 0.44, 'xXYZ');
  }
}

// A durian: a prickly green-brown fruit, one half open with yellow flesh.
function durian(g, x, y, r) {
  g.fillStyle = '#7f7f3a';
  g.beginPath();
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2, q = r * (i % 2 ? 1 : 0.86); g.lineTo(x + Math.cos(a) * q * 0.82, y + Math.sin(a) * q); }
  g.fill();
  g.fillStyle = '#a39a52';
  for (let i = 0; i < 18; i++) { const a = i * 2.4, q = r * 0.7 * Math.sqrt((i + 1) / 18); g.beginPath(); g.moveTo(x + Math.cos(a) * q * 0.8 - 4, y + Math.sin(a) * q + 3); g.lineTo(x + Math.cos(a) * q * 0.8, y + Math.sin(a) * q - 5); g.lineTo(x + Math.cos(a) * q * 0.8 + 4, y + Math.sin(a) * q + 3); g.fill(); }
  g.fillStyle = '#e9d9a0';
  g.beginPath(); g.ellipse(x + r * 0.95, y + r * 0.28, r * 0.52, r * 0.8, 0.3, 0, 7); g.fill();
  g.fillStyle = '#e8bf45';
  for (const [dx, dy] of [[0.86, -0.08], [1.02, 0.34], [0.88, 0.68]]) { g.beginPath(); g.ellipse(x + r * dx, y + r * dy, r * 0.27, r * 0.19, 0.4, 0, 7); g.fill(); }
}
const back = (g, w, h, color) => { g.fillStyle = color; g.fillRect(0, 0, w, h); };
export const boards = {
  fruit: {
    w: 512, h: 172,
    paint(g, w, h) {
      back(g, w, h, '#2a2c30');
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#efede6';
      g.font = '700 38px Arial, sans-serif';
      g.fillText('KEDAI BUAH-BUAHAN', w / 2, 30, w * 0.92);
      durian(g, 96, 110, 48);
      durian(g, 300, 114, 44);
    },
  },
  durian: {
    w: 124, h: 156,
    paint(g, w, h) {
      const sky = g.createLinearGradient(0, 0, 0, h);
      [[0, '#6d8f34'], [0.45, '#4e9a3c'], [1, '#3c7d34']].forEach(([t, c]) => sky.addColorStop(t, c));
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#f0dc4a'; g.font = '700 27px Arial, sans-serif'; g.fillText('BUAH', w / 2, 26, w * 0.9);
      g.fillStyle = '#f4f2e6'; g.font = '700 24px Arial, sans-serif'; g.fillText('Durian', w / 2, 66, w * 0.9);
      g.fillStyle = '#d98224'; g.beginPath(); g.arc(w / 2, 116, 28, 0, 7); g.fill();
      g.fillStyle = '#eda94a'; g.beginPath(); g.arc(w / 2 - 7, 108, 17, 0, 7); g.fill();
    },
  },
  // What one sees between the piers: a dark room, a lamp or two, goods in its lower half.
  fruitshop: {
    w: 224, h: 256,
    paint(g, w, h) {
      dim(g, w, h, [60, 160]);
      const colors = ['#6f7430', '#a8652a', '#8f3226', '#a88a34', '#56763a', '#6d3546'];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        const x = 6 + c * 54, y = 128 + r * 38;
        g.fillStyle = '#57432e'; g.fillRect(x, y + 14, 50, 20);
        g.fillStyle = colors[(r * 3 + c * 5) % 6];
        for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(x + 6 + (i % 5) * 9.5, y + 13 - Math.floor(i / 5) * 7, 6, 0, 7); g.fill(); }
      }
    },
  },
  crates: {
    w: 224, h: 256,
    paint(g, w, h) {
      dim(g, w, h, [112]);
      const chance = dice(3);
      // Clothes on two rails, one behind the other, and boxes.
      for (const [y, tone] of [[70, 0.5], [104, 1]]) {
        g.fillStyle = '#4d5050'; g.fillRect(4, y, w - 8, 3);
        for (let i = 0; i < 21; i++) { const x = 5 + i * 10.3; g.globalAlpha = tone; g.fillStyle = ['#7d2d2a', '#28405f', '#a39d90', '#34543f', '#93742f', '#463049', '#2b2a2c'][(i * 5) % 7]; const long = chance(48, 74); g.beginPath(); g.moveTo(x + 3, y + 3); g.lineTo(x + 7, y + 3); g.lineTo(x + 10, y + 14); g.lineTo(x + 9, y + long); g.lineTo(x + 1, y + long); g.lineTo(x, y + 14); g.fill(); }
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 5; i++) { g.fillStyle = ['#5c4932', '#4a3d2e', '#665036'][i % 3]; g.fillRect(6 + i * 43, 206 + (i % 2) * 12, 40, 50); }
    },
  },
};
function dim(g, w, h, lamps) {
  back(g, w, h, '#26231f');
  for (const x of lamps) { const light = g.createRadialGradient(x, 26, 3, x, 40, 120); light.addColorStop(0, 'rgba(255,232,186,0.8)'); light.addColorStop(0.12, 'rgba(255,214,150,0.3)'); light.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = light; g.fillRect(0, 0, w, h); }
}
