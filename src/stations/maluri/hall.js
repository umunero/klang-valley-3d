// The ticket hall of the MRT station Maluri (KG22): a hall over the island platform with gates at both ends, free halls with the ways to A,
// AEON and B in the north-west and to D in the south-east, and the arm to Entrance C, where the long escalator to the LRT begins. Looked at in
// photos of Wikimedia Commons (25 December 2026, docs/places/maluri.md): white panelled walls, a dark brown ceiling with long white lamps,
// black polished floor between the gates, columns with thin green, yellow and blue stripes, and groups of mosaic panels (yellow, blue, green
// and white squares) on the walls. The shape of the rooms is in plan.js. Simplified: the real halls are curved and have shops and a counter.

import { KIND } from '../../world/build.js';
import { sides } from '../parts.js';
import { onWall, patch, rect } from '../pasarseni/hall.js';
import { PLAN } from './plan.js';

const NIGHT = '#15181d', WHITE = '#f1f1ee', GREEN = '#1c9b4a', YELLOW = '#f2b705';
const SQUARES = ['#f2c230', '#2f6fd0', '#2fa05a', '#f4f4f0', '#d9d9d4', '#f2c230', '#2f6fd0'];

const words = (g, text, x, y, size, color, align = 'left', weight = 600) => {
  g.fillStyle = color;
  g.font = `${weight} ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
};

// The sign over the gates: the two platforms, one under the other, in the green of the Kajang Line.
const platformsOf = (high) => ({ w: 600, h: high, paint(g, w, h) {
  g.fillStyle = WHITE;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d4d5d2';
  g.fillRect(0, 0, w, h * 0.04);
  g.fillRect(0, h * 0.96, w, h * 0.04);
  [['1', 'Kajang'], ['2', 'Kwasa Damansara']].forEach(([n, to], i) => {
    const y = h * (0.27 + i * 0.4);
    g.fillStyle = GREEN;
    g.fillRect(w * 0.04, y - h * 0.16, w * 0.92, h * 0.32);
    words(g, `Platform ${n}`, w * 0.08, y, h * 0.17, '#ffffff', 'left', 700);
    words(g, to, w * 0.4, y, h * 0.17, '#ffffff', 'left', 700);
    g.strokeStyle = '#ffffff';
    g.lineWidth = h * 0.035;
    const x = w * 0.9;
    g.beginPath();
    g.moveTo(x, y - h * 0.1);
    g.lineTo(x, y + h * 0.1);
    g.moveTo(x - h * 0.07, y + h * 0.03);
    g.lineTo(x, y + h * 0.1);
    g.lineTo(x + h * 0.07, y + h * 0.03);
    g.stroke();
  });
} });

// A way out: the letter (or the word) on yellow, "Keluar Exit", and where it leads.
const exit = (mark, text, text2) => ({ w: 640, h: 150, paint(g, w, h) {
  g.fillStyle = WHITE;
  g.fillRect(0, 0, w, h);
  g.fillStyle = YELLOW;
  g.fillRect(w * 0.03, h * 0.14, h * 0.72 * (mark.length > 1 ? 1.45 : 1), h * 0.72);
  words(g, mark, w * 0.03 + h * 0.36 * (mark.length > 1 ? 1.45 : 1), h * 0.52, h * (mark.length > 1 ? 0.27 : 0.55), NIGHT, 'center', 800);
  const x = h * 0.9 * (mark.length > 1 ? 1.2 : 1) + w * 0.04;
  words(g, 'Keluar  Exit', x, h * 0.25, h * 0.2, '#4a4d50', 'left', 500);
  words(g, text, x, h * 0.5, h * 0.25, NIGHT, 'left', 700);
  words(g, text2, x, h * 0.77, h * 0.2, '#4a4d50', 'left', 600);
} });

// A group of square panels in yellow, blue, green and white, as on the walls of the real hall.
const mosaic = (w, h) => ({ w, h, paint(g, pw, ph) {
  const n = 8, s = ph / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < Math.ceil(pw / s); x++) {
    g.fillStyle = SQUARES[(x * 5 + y * 3 + ((x * y) % 3)) % SQUARES.length];
    g.fillRect(x * s, y * s, s - 1.5, s - 1.5);
  }
} });

export const boards = {
  platforms: platformsOf(230),
  platformsFlat: platformsOf(178),
  down12: { lines: [['1', 'Kajang', 'down'], ['2', 'Kwasa Damansara', 'down']], w: 480, h: 150, back: GREEN },
  pintuA: exit('A', 'Jalan Cheras  Jalan Jejaka', 'Bas  Teksi'),
  pintuAeon: exit('A2', 'AEON Maluri', 'Underground passage'),
  pintuB: exit('B', 'Jalan Cheras  Sunway Velocity', 'Bas  Teksi'),
  pintuD: exit('D', 'Park & Ride  Bus depot', 'Bas  Teksi'),
  pintuC: exit('C', 'LRT Maluri', 'No ticket needed'),
  // Hanging signs: for those who walk NW and for those who come back.
  toNw: { lines: [['A', 'Jalan Cheras  Jalan Jejaka', 'up'], ['A2', 'AEON Maluri', 'right'], ['B', 'Jalan Cheras  Sunway Velocity', 'left']], w: 560, h: 200, back: WHITE, ink: NIGHT },
  toNwBack: { lines: [[null, 'Platform  Platform', 'down']], w: 400, h: 90, back: WHITE, ink: NIGHT },
  toSe: { lines: [['D', 'Park & Ride  Bus depot', 'up'], ['C', 'LRT Maluri', 'left']], w: 520, h: 150, back: WHITE, ink: NIGHT },
  toSeBack: { lines: [[null, 'Platform  Platform', 'down']], w: 400, h: 90, back: WHITE, ink: NIGHT },
  toLrt: { lines: [['C', 'LRT Maluri', 'up'], [null, 'Walk about 2 minutes, no ticket needed', 'up']], w: 560, h: 150, back: WHITE, ink: NIGHT },
  fromLrt: { lines: [[null, 'Platform  Platform', 'down']], w: 400, h: 90, back: WHITE, ink: NIGHT },
  ticket: { lines: [[null, 'Tiket  Ticket', 'down']], w: 330, h: 90, back: WHITE, ink: NIGHT },
  ...Object.fromEntries(['A', 'B', 'C', 'D'].map((k) => [`floor${k}`, { text: k, ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 }])),
  floorA2: { text: 'A2', ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 },
  mosaicWide: mosaic(480, 120),
  mosaicTall: mosaic(180, 270),
};

const nw = [1, 0], se = [-1, 0];
const BLACK = 0x1f2226, TILE = 0xd3cbb9;

// A column clothed in white, with a green, yellow and blue stripe on its faces along the hall and a black foot.
function pillar({ b, wall }, F, R, u, v, lit, plain) {
  b.use(0xf0f0ed, KIND.panel, { lit }).box(u - 0.35, u + 0.35, F + 0.2, R, v - 0.35, v + 0.35, 'xXYzZ');
  b.use(0x25282c, KIND.tile, { lit }).box(u - 0.37, u + 0.37, F, F + 0.2, v - 0.37, v + 0.37, 'xXYzZ');
  if (!plain) {
    for (const [s, color] of [[-0.1, 0x1c9b4a], [0, 0xe8b21c], [0.1, 0x2f6fd0]]) {
      b.use(color, KIND.paint, { lit, glow: 0.04 });
      for (const k of [-1, 1]) b.box(u + k * 0.355 - 0.01, u + k * 0.355 + 0.01, F + 0.2, R, v + s - 0.035, v + s + 0.035, 'xXzZ');
    }
  }
  for (const k of [-0.35, 0.35]) {
    wall(u - 0.35, v + k, u + 0.35, v + k, F - 0.2, R);
    wall(u + k, v - 0.35, u + k, v + 0.35, F - 0.2, R);
  }
}

// Silver ticket machines with a blue screen, at a wall at v (the room lies to the side of k).
function machines({ b, wall }, F, v, k, us, lit) {
  for (const n of us) {
    const front = v + k * 0.5, [z0, z1] = k > 0 ? [v, front] : [front, v];
    b.use(0x8d949a, KIND.steel, { lit }).box(n - 0.3, n + 0.3, F, F + 1.75, z0, z1, k > 0 ? 'xXYZ' : 'xXYz');
    b.use(0x9fd4ff, 0, { glow: 0.7 }).box(n - 0.2, n + 0.2, F + 1.05, F + 1.45, k > 0 ? front : front - 0.01, k > 0 ? front + 0.01 : front, k > 0 ? 'Z' : 'z');
    wall(n - 0.3, front, n + 0.3, front, F - 0.2, F + 1.8);
    for (const a of [n - 0.3, n + 0.3]) wall(a, front, a, v, F - 0.2, F + 1.8);
  }
}

export const hall = {
  ...PLAN,
  look: { floor: TILE, wall: 0xe9e8e4, ceiling: 0x4d413a },
  boards: [
    // In the hall over the platform, before each row of gates: where the platforms are, and (on the back) the way out.
    { at: [29.5, 0], dir: [-1, 0], board: 'platforms', w: 3.6, h: 1.38, rear: 'toNwBack' },
    { at: [-29.5, 6], dir: [1, 0], board: 'platforms', w: 3.6, h: 1.38, rear: 'toSeBack' },
    // In the free halls: where the ways out lead.
    { at: [31, 0], dir: nw, board: 'toNw', w: 4.2, h: 1.5, rear: 'platformsFlat' },
    { at: [-31, 3], dir: se, board: 'toSe', w: 3.9, h: 1.13, rear: 'platformsFlat' },
    // In the arm: the way to the LRT.
    { at: [-21, -14], dir: [0, -1], board: 'toLrt', w: 4.2, h: 1.13, rear: 'fromLrt' },
    { at: [-28.5, -26], dir: se, board: 'toLrt', w: 4.2, h: 1.13, rear: 'fromLrt' },
    { at: [-46, 4], dir: se, board: 'ticket', w: 2.4, h: 0.65, low: 2.15 },
  ],
  marks: [
    { at: [34, 1], dir: nw, letters: ['floorA'] }, { at: [36, -6], dir: [0, -1], letters: ['floorB'] }, { at: [36, 8], dir: [0, 1], letters: ['floorA2'] },
    { at: [-33, 4], dir: se, letters: ['floorD'] }, { at: [-23, -17], dir: se, letters: ['floorC'] },
  ],
  // The black stone between the gates, the white columns with their stripes, the ticket machines, the mosaic panels.
  *more(t, { F, R, lit, plain }) {
    const { b } = t;
    yield;
    // Black polished stone between the gates, with the openings of the two wells left out.
    const holes = PLAN.wells.map(rect).sort((p, q) => p[0] - q[0]), [W0, W1] = [PLAN.gates[1].u, PLAN.gates[0].u];
    b.use(BLACK, KIND.tile, { lit });
    for (const [a, c] of [[W0, holes[0][0]], [holes[0][1], holes[1][0]], [holes[1][1], W1]]) patch(b, F, a, c, -9, 9);
    for (const [u0, u1, v0, v1] of holes) { patch(b, F, u0, u1, -9, v0); patch(b, F, u0, u1, v1, 9); }
    for (const g of PLAN.gates) sides(t, F, g, lit);
    yield;
    for (const [u, v] of PLAN.posts) pillar(t, F, R, u, v, lit, plain);
    yield;
    // Ticket machines against the north wall of the free halls.
    machines(t, F, 14, -1, [34, 36.1, 38.2], lit);
    machines(t, F, 9, -1, [-52, -54.1, -56.2], lit);
    yield;
    // Mosaic panels on the long walls: two groups in each of the halls.
    for (const [u0, u1, v, k, name, h] of [[30, 36, -12, 1, 'mosaicWide', 1.5], [50, 56, 14, -1, 'mosaicWide', 1.5], [-6, 2, -9, 1, 'mosaicWide', 1.5], [-6, 2, 9, -1, 'mosaicWide', 1.5],
      [-56, -50, -3, 1, 'mosaicWide', 1.5], [-52, -38, -33, 1, 'mosaicWide', 1.5]]) {
      onWall(t, name, u0, u1, F + 1.5, h, v, k);
    }
    if (!plain) {
      onWall(t, 'mosaicTall', 14, 17, F + 1.2, 2.2, 9, -1);
      onWall(t, 'mosaicTall', -17, -14, F + 1.2, 2.2, -9, 1);
    }
    // A band of white light along the long walls, as in the photos: a pale strip high on the wall.
    if (!plain) {
      b.use(0xdfe3e4, KIND.panel, { lit });
      for (const [v, k] of [[-9, 1], [9, -1]]) b.box(-27.9, 27.9, R - 0.5, R - 0.45, v + k * 0.01, v + k * 0.03, k > 0 ? 'xXyYz' : 'xXyYZ');
    }
  },
};
