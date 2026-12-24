// The ticket hall of the MRT station Merdeka (KG17), the station with the theme "independence", 30 m below Jalan Hang Jebat.
// Looked up on 25 December 2026 in Wikipedia (the levels and the art of the station), in photos on Wikimedia Commons (the lower
// hall, the platform, the wall of the Rukun Negara, the ceiling over the escalators, the mural of the flag), in a walking video
// of the MRT to the LRT and in OpenStreetMap (the outline of the station and the places of the entrances); see docs/places/merdeka.md.
// Three ways lead out of the hall: B in the east, to Stadium Negara, along a long corridor, and A and D in the west, to Jalan
// Hang Jebat and 118 Mall, all three behind ticket gates; and Entrance C, the way to the LRT Plaza Rakyat, which needs no ticket.
// Station coordinates: u along the platform, it grows to the west-north-west (to 118 Mall), v grows to the north-north-east (to
// Plaza Rakyat).
// Simplified: the real station has two halls on top of each other, an upper one (B1) with the entrances, the art walls and the way
// to 118 Mall, and a lower one (B2) with the ticket gates, the customer service and the way to the LRT. Here both are one level:
// three unpaid rooms, the ticket gates, and the paid hall with the wells. Its shape is made up: only the places of the entrances
// and the start of the link are from the map. Not known: the shops, the lift, the toilets, the customer service, how many pillars
// the hall has and in which order the states stand, and what the crests look like (they are not drawn).

import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { board } from '../parts.js';
import { frame, machines, onWall, rect, sides } from '../pasarseni/hall.js';

const SIGN = '#22262b', MRT = '#0b8a43';
const WHITE = 0xf1f2f0, BLACK = 0x15171a, GRANITE = 0xcfcdc8, GOLD = 0xe3ab12;
const toB = [-1, 0], toAD = [1, 0], north = [0, 1], south = [0, -1];

// ---------- pictures ----------

const exit = (letter, words) => ({ lines: [[letter, `Pintu ${letter}: ${words}`, 'up']], w: 600, h: 105, back: SIGN });
const C = { red: '#cc0001', navy: '#14237a', yellow: '#ffcc00', white: '#f4f4f2', black: '#0b0b0c', sky: '#6bb9ec', blue: '#2f5fc4', green: '#2c8a3d' };

// A disc with a smaller disc of the colour of the field cut out of it: the moon on a flag.
function moon(g, x, y, r, color, field) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = field;
  g.beginPath();
  g.arc(x + r * 0.35, y, r * 0.82, 0, Math.PI * 2);
  g.fill();
}
function star(g, x, y, r, n, color) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n - Math.PI / 2, d = i % 2 ? r * (n > 6 ? 0.55 : 0.4) : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
}

// The flags of the states, as simple as they are in the list of Wikipedia at a size of 50 dots: fields, moons and stars. Not drawn: the
// emblems on them. r: a box, m: a moon, s: a star, p: a piece with corners, all as fractions of the flag.
const FLAGS = {
  Johor: [['r', C.navy, 0, 0, 1, 1], ['r', C.red, 0, 0, 0.42, 0.5], ['m', 0.13, 0.25, 0.1, C.white, C.red], ['s', 0.3, 0.25, 0.07, 5, C.white]],
  Kedah: [['r', C.red, 0, 0, 1, 1], ['m', 0.22, 0.32, 0.14, C.yellow, C.red], ['s', 0.45, 0.32, 0.09, 5, C.yellow]],
  Kelantan: [['r', C.red, 0, 0, 1, 1], ['m', 0.45, 0.5, 0.2, C.white, C.red], ['s', 0.66, 0.5, 0.1, 5, C.white]],
  Melaka: [['r', C.red, 0, 0, 1, 0.5], ['r', C.white, 0, 0.5, 1, 1], ['r', C.navy, 0, 0, 0.42, 0.5], ['m', 0.13, 0.25, 0.1, C.yellow, C.navy], ['s', 0.3, 0.25, 0.07, 5, C.yellow]],
  'Negeri Sembilan': [['r', C.yellow, 0, 0, 1, 1], ['r', C.black, 0, 0, 0.45, 0.5], ['p', C.red, [[0.45, 0], [0.45, 0.5], [0.08, 0.5]]]],
  Pahang: [['r', C.white, 0, 0, 1, 0.5], ['r', C.black, 0, 0.5, 1, 1]],
  Perak: [['r', C.white, 0, 0, 1, 1 / 3], ['r', C.yellow, 0, 1 / 3, 1, 2 / 3], ['r', C.black, 0, 2 / 3, 1, 1]],
  Perlis: [['r', C.yellow, 0, 0, 1, 0.55], ['r', C.navy, 0, 0.55, 1, 1]],
  'Pulau Pinang': [['r', C.blue, 0, 0, 0.4, 1], ['r', C.white, 0.4, 0, 0.6, 1], ['r', '#fff200', 0.6, 0, 1, 1], ['r', C.green, 0.48, 0.3, 0.52, 0.7]],
  Sabah: [['r', C.sky, 0, 0, 0.5, 0.33], ['r', C.navy, 0.5, 0, 1, 0.33], ['r', C.white, 0, 0.33, 1, 0.66], ['r', C.red, 0, 0.66, 1, 1], ['p', '#1a2a55', [[0.05, 0.33], [0.25, 0.08], [0.45, 0.33]]]],
  Sarawak: [['r', C.yellow, 0, 0, 1, 1], ['p', C.black, [[0, 0], [0.5, 0], [1, 0.62], [1, 0.82], [0.4, 0.22], [0, 0.22]]], ['p', C.red, [[0, 0.3], [0.32, 0.3], [1, 1], [0.6, 1], [0, 0.55]]]],
  Selangor: [['r', C.yellow, 0, 0, 1, 1], ['r', C.red, 0, 0, 0.5, 0.5], ['r', C.red, 0.5, 0.5, 1, 1], ['m', 0.14, 0.25, 0.1, C.white, C.red], ['s', 0.33, 0.25, 0.07, 5, C.white]],
  Terengganu: [['r', C.black, 0, 0, 1, 1], ['m', 0.45, 0.5, 0.2, C.white, C.black], ['s', 0.66, 0.5, 0.1, 5, C.white]],
  'Kuala Lumpur': [['r', C.white, 0, 0, 1, 1], ...[0, 0.1, 0.2, 0.7, 0.8, 0.9].map((y) => ['r', C.red, 0, y, 1, y + 0.1]), ['r', C.navy, 0, 0.3, 1, 0.7], ['m', 0.2, 0.5, 0.14, C.yellow, C.navy], ['s', 0.42, 0.5, 0.09, 5, C.yellow]],
};
const STATES = Object.keys(FLAGS);

function flag(g, ops, x, y, w, h) {
  for (const [kind, ...a] of ops) {
    if (kind === 'r') {
      g.fillStyle = a[0];
      g.fillRect(x + a[1] * w, y + a[2] * h, (a[3] - a[1]) * w, (a[4] - a[2]) * h);
    } else if (kind === 'm') moon(g, x + a[0] * w, y + a[1] * h, a[2] * w, a[3], a[4]);
    else if (kind === 's') star(g, x + a[0] * w, y + a[1] * h, a[2] * w, a[3], a[4]);
    else {
      g.fillStyle = a[0];
      g.beginPath();
      a[1].forEach(([p, q]) => g.lineTo(x + p * w, y + q * h));
      g.closePath();
      g.fill();
    }
  }
}

// Writes a text so that it fits.
function fit(g, text, x, y, max, size, weight = 600) {
  do g.font = `${weight} ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
  while (g.measureText(text).width > max && (size -= 1) > 6);
  g.fillText(text, x, y);
}

// The Jalur Gemilang, small: 14 stripes, the canton with the moon and the star of 14 points.
function jalur(g, w, h) {
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 ? C.white : C.red;
    g.fillRect(0, (i * h) / 14, w, h / 14 + 0.5);
  }
  g.fillStyle = C.navy;
  g.fillRect(0, 0, w * 0.5, (h * 8) / 14);
  moon(g, w * 0.17, h * 0.285, h * 0.2, C.yellow, C.navy);
  star(g, w * 0.32, h * 0.285, h * 0.17, 14, C.yellow);
}

// A pillar of the lower hall bears the crest, the flag and the name of a state: black, with a ring of gold where the crest
// would be (not known: the crests are not drawn).
const pillar = (name) => ({
  w: 70, h: 200,
  paint(g, w, h) {
    g.fillStyle = '#0d0e10';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b79a4a';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(w / 2, 50, 22, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#b79a4a';
    g.beginPath();
    g.arc(w / 2, 50, 9, 0, Math.PI * 2);
    g.fill();
    flag(g, FLAGS[name], 6, 90, w - 12, (w - 12) / 2);
    g.fillStyle = '#e6e6e3';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fit(g, name.toUpperCase(), w / 2, 142, w - 8, 12, 600);
  },
});

// Letters with a shadow and a light edge: what the Rukun Negara looks like in the stone of the wall.
function relief(g, text, x, y, max, size) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(36, 28, 17, 0.8)';
  fit(g, text, x + 1.6, y + 1.6, max, size, 500);
  g.fillStyle = 'rgba(255, 249, 232, 0.5)';
  fit(g, text, x - 1, y - 1, max, size, 500);
  g.fillStyle = '#b6a98f';
  fit(g, text, x, y, max, size, 500);
}
// The five principles of the Rukun Negara of 1970, one on every slab.
function rukun(g, w, h) {
  g.fillStyle = '#a99d85';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(40, 32, 20, 0.5)';
  for (let i = 1; i < 5; i++) g.fillRect((i * w) / 5 - 1, 0, 2, h);
  g.fillRect(0, h * 0.5 - 1, w, 2);
  const words = [['kepercayaan', 'kepada Tuhan'], ['kesetiaan kepada', 'raja dan negara'], ['keluhuran', 'perlembagaan'], ['kedaulatan', 'undang-undang'], ['kesopanan dan', 'kesusilaan']];
  words.forEach(([a, b], i) => {
    relief(g, a, ((i + 0.5) * w) / 5, h * 0.27, w / 5 - 18, 40);
    relief(g, b, ((i + 0.5) * w) / 5, h * 0.7, w / 5 - 18, 40);
  });
  relief(g, 'rukun negara 1970', w / 2, h * 0.5 + 1, w * 0.2, 17);
}

// The flag in black and white dots, waving: what the glass wall of the upper hall shows.
function mural(g, w, h) {
  g.fillStyle = '#0c0d0e';
  g.fillRect(0, 0, w, h);
  const step = 5, bands = 7, cw = w * 0.45, ch = h * (4 / 7), wave = (x) => Math.sin((x / w) * Math.PI * 3.2) * h * 0.07;
  const R = ch * 0.34, cx = cw * 0.34, cy = ch * 0.5, sx = cw * 0.68, sr = ch * 0.3;
  const inStar = (x, y) => {
    // a star of 14 points: inside if closer than the radius at its angle
    const a = Math.atan2(y - cy, x - sx), d = Math.hypot(x - sx, y - cy), k = (((a / (Math.PI * 2)) * 14) % 1 + 1) % 1, t = Math.abs(k - 0.5) * 2;
    return d < sr * (0.5 + 0.5 * t);
  };
  g.fillStyle = '#e9e9e6';
  g.beginPath();
  for (let gx = 0; gx < w; gx += step) {
    for (let gy = 0; gy < h; gy += step) {
      const x = gx + step / 2, y = gy + step / 2 - wave(gx + step / 2);
      let l;
      if (y < ch && x < cw) {
        const moonDisc = Math.hypot(x - cx, y - cy) < R && Math.hypot(x - (cx + R * 0.35), y - cy) > R * 0.82;
        l = moonDisc || inStar(x, y) ? 1 : 0.12;
      } else l = Math.floor(y / (h / bands)) % 2 ? 0.95 : 0.4;
      l *= 0.72 + 0.28 * Math.cos((x / w) * Math.PI * 3.2 + 0.6);
      const r = (step / 2) * Math.sqrt(Math.max(0, Math.min(1, l))) * 1.1;
      if (r < 0.4) continue;
      g.moveTo(gx + step / 2 + r, gy + step / 2);
      g.arc(gx + step / 2, gy + step / 2, r, 0, Math.PI * 2);
    }
  }
  g.fill();
}

export const boards = {
  pintuA: exit('A', 'Jalan Hang Jebat'), pintuB: exit('B', 'Stadium Negara'), pintuD: exit('D', '118 Mall'),
  pintuC: { lines: [['C', 'Plaza Rakyat LRT', 'up']], w: 600, h: 105, back: SIGN },
  // For those who walk to B, and on its back for those who walk the other way; and the same for the other side.
  toB: { lines: [['B', 'Stadium Negara', 'up'], [null, 'A, C, D: behind you', 'down']], w: 510, h: 139, back: SIGN },
  toAD: { lines: [['A', 'Jalan Hang Jebat', 'up'], ['D', '118 Mall', 'up']], w: 381, h: 118, back: SIGN },
  goAD: { lines: [['A', 'Jalan Hang Jebat', 'up'], ['D', '118 Mall', 'up'], ['C', 'Plaza Rakyat LRT', 'right']], w: 510, h: 184, back: SIGN },
  backB: { lines: [['B', 'Stadium Negara', 'up'], ['C', 'Plaza Rakyat LRT', 'left']], w: 381, h: 118, back: SIGN },
  toTrains: { lines: [[null, 'to Kajang', 'up'], [null, 'to Kwasa Damansara', 'up']], w: 381, h: 118, back: MRT },
  platform: { lines: [[null, 'to Kajang', 'down'], [null, 'to Kwasa Damansara', 'down']], w: 600, h: 131, back: MRT },
  ...Object.fromEntries(['A', 'B', 'C', 'D'].map((k) => [`floor${k}`, { text: k, ink: '#15181d', back: '#f2c417', w: 88, h: 88, weight: 800 }])),
  ...Object.fromEntries(STATES.map((name, i) => [`state${i}`, pillar(name)])),
  rukun: { w: 900, h: 212, paint: rukun },
  mural: { w: 880, h: 224, paint: mural },
  flag: { w: 56, h: 28, paint: jalur },
};

// ---------- the hall ----------

// A board on a wall at u, from v0 to v1, as somebody sees it who stands in the room. k: the room lies to the side of k.
function onWallU(t, name, u, v0, v1, y, h, k) {
  const x = u + k * 0.05, [p, q] = k > 0 ? [v1, v0] : [v0, v1];
  board(t, name, [[x, y, p], [x, y, q], [x, y + h, q], [x, y + h, p]]);
}

// A square pillar, white, with the black panel of a state on the two sides along the hall.
function post(t, F, R, u, v, name, lit, plain) {
  const { b, wall } = t;
  b.use(WHITE, KIND.panel, { lit }).box(u - 0.5, u + 0.5, F, R, v - 0.75, v + 0.75, 'xXzZ');
  if (!plain) b.use(BLACK, KIND.paint, { lit }).box(u - 0.51, u + 0.51, F, F + 0.2, v - 0.76, v + 0.76, 'xXzZ');
  for (const k of plain ? [] : [-1, 1]) {
    b.use(BLACK, KIND.paint, { lit });
    flat(b, [[u + k * 0.505, F + 0.2, v - 0.3], [u + k * 0.505, F + 0.2, v + 0.3], [u + k * 0.505, R, v + 0.3], [u + k * 0.505, R, v - 0.3]], [k, 0, 0]);
    const x = u + k * 0.51, [p, q] = k > 0 ? [v + 0.28, v - 0.28] : [v - 0.28, v + 0.28];
    board(t, name, [[x, F + 1.0, p], [x, F + 1.0, q], [x, F + 2.6, q], [x, F + 2.6, p]]);
  }
  for (const k of [-0.5, 0.5]) wall(u + k, v - 0.75, u + k, v + 0.75, F - 0.2, R);
  for (const k of [-0.75, 0.75]) wall(u - 0.5, v + k, u + 0.5, v + k, F - 0.2, R);
}

// Over every row of gates a white wall hangs down from the ceiling. On it the arms of the star of the Federation, 14 folded blades
// of yellow, on the side of those who come in from the street.
function blades(t, { R, lit, F }, { u, v0, v1 }, s) {
  const { b } = t, n = 14, w = (v1 - v0) / n;
  b.use(WHITE, KIND.panel, { lit }).box(u - 0.06, u + 0.06, F + 2.65, R, v0, v1, 'xXy');
  b.use(GOLD, KIND.paint, { lit });
  for (let i = 0; i < n; i++) {
    const c = v0 + (i + 0.5) * w, x0 = u + s * 0.06, x1 = u + s * 0.46, top = R - 0.04, low = top - (1.0 + 0.6 * Math.sin((Math.PI * (i + 0.5)) / n));
    flat(b, [[x0, top, c - w / 2], [x1, top, c], [x0, low, c]], [s, 0, -0.7]);
    flat(b, [[x1, top, c], [x0, top, c + w / 2], [x0, low, c]], [s, 0, 0.7]);
  }
}

export const hall = {
  y: 9, high: 4.2,
  look: { floor: GRANITE, wall: WHITE, ceiling: 0x3a3d41 },
  // The paid hall over the platform | the unpaid corridor to B | the unpaid hall to A and D, and its two arms.
  // [from, to along the platform, from, to across it]
  // The two arms are short, so that the stairs of A and D end beside the stairs from the street, not under them.
  rooms: [[-28, 16, -13, 12], [-72, -28, -13, -5], [16, 34, -6, 6], [20, 30, 6, 13], [20, 30, -11, -6]],
  wells: [
    { level: 0, at: [8, 5], dir: toB, board: 'platform', way: [[12, 0], [9, 2]] },
    { level: 0, at: [-8, -5], dir: toAD, board: 'platform', way: [[-12, -3]] },
  ],
  exits: [
    { name: 'A', at: [25, 13], dir: north, board: 'pintuA', way: [[12, 0], [22, 0], [25, 9]] },
    { name: 'B', at: [-72, -9], dir: toB, board: 'pintuB', way: [[-24, -8.2], [-34, -8.2]] },
    { name: 'D', at: [25, -11], dir: south, board: 'pintuD', way: [[12, 0], [22, 0], [25, -9]] },
  ],
  // The way to the LRT: no street, no ticket. For now the stairs change the station.
  links: [{ name: 'C', at: [11, 12], dir: north, board: 'pintuC', way: [[9, 2], [10, 9]] }],
  // The gates let through only those who walk straight, so the corners lie on the lines through them (v = -8.2 in the west, v = 0 in the east).
  // The guide only points at places that a person (0.35 m to each side) can walk to in a straight line, also through the gates.
  body: 0.35,
  corners: [[-22, -8.2], [-34, -8.2], [-55, -8.2], [-10, -2], [0, 0], [9, 2], [12, 0], [20, 0], [25, 9], [25, -9], [10, 9]],
  // Five gates in the west (the way to B leads through the fourth gap) and eight in the east (the way to A and D through the middle one).
  gates: [{ u: -28, v0: -13, v1: -5 }, { u: 16, v0: -6, v1: 6 }],
  boards: [
    { at: [-14, 1.6], dir: toB, board: 'toB', w: 3.6, h: 0.98, rear: 'toAD' },
    { at: [12, -2.2], dir: toAD, board: 'goAD', w: 3.6, h: 1.3, rear: 'backB' },
    { at: [-45, -8.2], dir: toAD, board: 'toTrains', w: 2.9, h: 0.9 }, { at: [19.5, 0], dir: toB, board: 'toTrains', w: 2.9, h: 0.9 },
  ],
  marks: [
    { at: [-20, -8.2], dir: toB, letters: ['floorB'] }, { at: [-38, -8.2], dir: toB, letters: ['floorB'] }, { at: [-60, -8.2], dir: toB, letters: ['floorB'] },
    { at: [10, 0], dir: toAD, letters: ['floorA', 'floorD'] }, { at: [25, 3], dir: north, letters: ['floorA'] }, { at: [25, -3], dir: south, letters: ['floorD'] },
    { at: [8, 8.5], dir: north, letters: ['floorC'] }, { at: [-12, -1.5], dir: toB, letters: ['floorB'] },
  ],
  // Black stone round the wells, the white pillars with the states, the gold blades over the gates, the wall of the Rukun Negara,
  // the mural of the flag, small flags, black beams in the ceiling, ticket machines.
  *more(t, { F, R, lit, plain }) {
    const { b } = t;
    b.use(BLACK, KIND.tile, { lit });
    for (const w of hall.wells) frame(b, F, rect(w), 1);
    for (const g of hall.gates) sides(t, F, g, lit);
    yield;
    // Two rows of seven pillars in the paid hall, one for every state and the federal territory of Kuala Lumpur. Not known: the real ones.
    for (let i = 0; i < 7; i++) {
      post(t, F, R, -22.5 + 4.9 * i, -10.6, `state${i}`, lit, plain);
      post(t, F, R, -22.5 + 4.9 * i, 9, `state${7 + i}`, lit, plain);
    }
    yield;
    if (!plain) {
      blades(t, { F, R, lit }, hall.gates[0], -1);
      blades(t, { F, R, lit }, hall.gates[1], 1);
      b.use(BLACK, KIND.paint, { lit });
      for (let u = -25; u < 15; u += 5.5) b.box(u - 0.15, u + 0.15, R - 0.4, R, -13, 12, 'xXy');
    }
    yield;
    // The relief on the north wall of the corridor to B, and the mural on the end wall of the hall to A and D.
    onWall(t, 'rukun', -63, -49, F + 0.25, 3.3, -5, -1);
    onWallU(t, 'mural', 34, -5.5, 5.5, F + 0.45, 2.8, -1);
    b.use(BLACK, KIND.paint, { lit });
    flat(b, [[33.97, F, -5.7], [33.97, F, 5.7], [33.97, F + 0.45, 5.7], [33.97, F + 0.45, -5.7]], [-1, 0, 0]);
    if (!plain) {
      // Small flags: a row over the mural, and some on the glass of the wells.
      for (let i = 0; i < 14; i++) onWallU(t, 'flag', 34, -5.2 + i * 0.8, -4.8 + i * 0.8, F + 3.5, 0.2, -1);
      for (let u = 1.9; u < 7.4; u += 1.15) {
        onWall(t, 'flag', u, u + 0.5, F + 0.55, 0.28, 3.46, -1);
        onWall(t, 'flag', -u - 0.5, -u, F + 0.55, 0.28, -3.46, 1);
      }
    }
    yield;
    // Ticket machines before the gates.
    machines(t, F, -13, 1, -44, lit);
    machines(t, F, 6, -1, 30.8, lit);
  },
};

// The platform: black stone on the floor, white walls, silver under the ceiling.
export const room = { wall: 0xe9eae6, floor: 0x2f3237, ceiling: 0xbfc3c7 };
