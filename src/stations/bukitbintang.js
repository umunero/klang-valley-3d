// Bukit Bintang: the MRT station below the crossing (KG18A), the monorail above Jalan Sultan Ismail (MR6), the pavements
// between them and the malls around. Looked up on 24 December 2026 in photos on Wikipedia, Wikimedia Commons and
// klia2.info and in Google Street View; the entrances stand where OpenStreetMap has them. Simplified: the lifts at the
// entrances are missing, and the walls below ground have many more shades of red.

import { FLOOR, toWorld } from '../../shared/station.js';
import { KIND } from '../world/build.js';
import { UP, flat, mix } from '../world/fronts.js';
import { SHOPS } from './data/bukitbintang-shops.js';
import { boardAcross, board, busStop, clad, covered, crystal, motorbikes, nameOn, pylon, shopSign, signpost, stall, standing, tactile } from './parts.js';

const MRT = '#0b8a43', GREEN = 0x0b8a43;
const NIGHT = '#15181d', WHITE = '#f4f5f3';
const entrance = (letter) => ({ text: letter, sub: ['Pintu', 'Entrance'], ink: NIGHT, back: WHITE, w: 128, h: 320, tall: true });

const boards = {
  station: { text: 'Bukit Bintang', ink: NIGHT, back: WHITE, code: ['KG18A', MRT], w: 700, h: 124 },
  trains: { text: '↓  Tren MRT', sub: 'Escalator and stairs to the trains', back: MRT, w: 508, h: 140 },
  mono: { text: 'Bukit Bintang', ink: '#ffffff', back: '#5fa52a', code: ['MR6', '#2f6b12'], w: 1020, h: 128 },
  postA: entrance('A'), postC: entrance('C'), postD: entrance('D'), postE: entrance('E'), postF: entrance('F'), monoA: entrance('A'), monoC: entrance('C'),
  exits: {
    w: 680, h: 310, back: '#22262b', weight: 600,
    lines: [['A', 'Changkat Bukit Bintang, Jalan Alor'], ['C', 'Plaza Low Yat, Monorail'], ['D', 'Lot 10, Fahrenheit 88, Pavilion'], ['E', 'Hotels, Jalan Bukit Bintang'], ['F', 'Jalan Sultan Ismail, Ain Arabia']],
  },
  // In the hall below ground.
  wayOut: { lines: [[null, 'Keluar: Pintu A, C, D, E, F', 'up']], w: 390, h: 81, back: '#22262b' },
  goWest: { lines: [['D', 'Lot 10, Pavilion', 'up'], ['E', 'Jalan Bukit Bintang', 'up'], ['F', 'Jalan Sultan Ismail', 'up'], [null, 'A and C: behind you', 'down']], w: 510, h: 184, back: '#22262b' },
  goEast: { lines: [['C', 'Low Yat, monorail', 'up'], ['A', 'Jalan Alor', 'up'], [null, 'D, E and F: behind you', 'down']], w: 510, h: 184, back: '#22262b' },
  turnWest: { lines: [['F', 'Jalan Sultan Ismail', 'left'], ['D', 'Lot 10, Pavilion', 'up'], ['E', 'Jalan Bukit Bintang', 'up']], w: 510, h: 184, back: '#22262b' },
  turnEast: { lines: [['C', 'Low Yat, monorail', 'left'], ['A', 'Jalan Alor', 'up']], w: 510, h: 139, back: '#22262b' },
  turnEnd: { lines: [['E', 'Jalan Bukit Bintang', 'left'], ['D', 'Lot 10, Pavilion', 'right']], w: 510, h: 139, back: '#22262b' },
  ...Object.fromEntries(['up', 'left', 'right'].map((way) => [`trains${way[0].toUpperCase()}${way.slice(1)}`, { lines: [['1', 'to Kajang', way], ['2', 'to Kwasa Damansara', way]], w: 381, h: 118, back: MRT }])),
  platform1: { lines: [['1', 'to Kajang', 'down']], w: 381, h: 82, back: MRT }, platform2: { lines: [['2', 'to Kwasa Damansara', 'down']], w: 381, h: 82, back: MRT },
  ...Object.fromEntries([['A', 'Jalan Alor, Changkat'], ['C', 'Plaza Low Yat, monorail'], ['D', 'Lot 10, Pavilion'], ['E', 'Jalan Bukit Bintang'], ['F', 'Jalan Sultan Ismail']].flatMap(([k, words]) => [
    [`pintu${k}`, { lines: [[k, `Pintu ${k}: ${words}`, 'up']], w: 510, h: 89, back: '#22262b' }], [`floor${k}`, { text: k, ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 }],
  ])),
  desk: { text: 'Perkhidmatan Pelanggan', sub: 'Customer service', ink: NIGHT, back: WHITE, w: 345, h: 89 },
  toLot10: { text: 'Lot 10', back: '#1f8f63', w: 508, h: 84 }, toSungei: { text: 'Sungei Wang', back: '#d98a12', w: 508, h: 84 },
  // Arms of the signposts.
  armMrt: { text: 'MRT Bukit Bintang', back: MRT, w: 508, h: 84 }, armMono: { text: 'Monorel', back: '#5a9a10', w: 508, h: 84 },
  armPavilion: { text: 'Pavilion KL', back: '#5b4636', w: 508, h: 84 }, armLowYat: { text: 'Plaza Low Yat', back: '#5b4636', w: 508, h: 84 },
  armAlor: { text: 'Jalan Alor', back: '#5b4636', w: 508, h: 84 }, armSungei: { text: 'Sungei Wang', back: '#5b4636', w: 508, h: 84 },
  // Malls, hotels and shops.
  lot10: { text: 'LOT 10', back: '#148a5c', w: 508, h: 108, weight: 800 },
  sungei: { text: 'SUNGEI WANG', ink: '#7a3d0c', back: '#f3d27a', w: 508, h: 74, weight: 800 },
  fahrenheit: { text: 'fahrenheit88', back: '#c8202b', w: 508, h: 74, weight: 700 },
  yayasan: { text: 'YAYASAN SELANGOR', ink: '#f0e6d2', back: '#3d2a33', w: 508, h: 84, weight: 600 },
  wolo: { text: 'WOLO', ink: NIGHT, back: '#e9e4da', w: 360, h: 130, weight: 800 },
  starhill: { text: 'THE STARHILL', ink: '#f1d9a6', back: '#23201f', w: 508, h: 62, weight: 500 },
  pavilion: { text: 'PAVILION ELITE', ink: '#5b3a1e', back: '#efe5d2', w: 508, h: 62, weight: 600 },
  lowyat: { text: 'PLAZA LOW YAT', back: '#1c4c9c', w: 508, h: 74, weight: 800 },
  mcd: { text: "McDonald's", ink: '#ffc72c', back: '#b5121b', w: 508, h: 72 },
  kfc: { text: 'KFC', back: '#c8102e', w: 360, h: 110, weight: 800 },
  // Bus stops: the boards with the lines carry no numbers, because we did not find a list we can trust.
  busSungei: { text: 'Monorel Bukit Bintang / Sungei Wang', back: '#1d4f91', w: 508, h: 54 }, busWalk: { text: 'Bintang Walk', back: '#1d4f91', w: 508, h: 54 },
  bus: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 232, h: 310 },
  satay: { text: 'SATAY', ink: '#ffe9a8', back: '#8d1f16', w: 508, h: 120 }, coconut: { text: 'AIR KELAPA', back: '#1f7a3d', w: 508, h: 120 },
  lemak: { text: 'NASI LEMAK', ink: '#1b1b1b', back: '#f2c417', w: 508, h: 120 }, noodles: { text: 'CHAR KUEY TEOW', back: '#a8321f', w: 508, h: 120 },
};

// The real shops: light and dark signs in turn.
const SIGNS = [['#ffffff', '#b3261e'], ['#1d2226', '#f2c417'], ['#ffffff', '#1f6b45'], ['#b3261e', '#f4f1e8'], ['#f3e3b3', '#2a2422'], ['#ffffff', '#1d4f91'], ['#ffffff', '#c4611a'], ['#1f4f3a', '#e9e4d2'], ['#ffffff', '#6b2a4d']];
const colours = (i) => SIGNS[(i * 5) % SIGNS.length];
SHOPS.forEach(([text], i) => { const [ink, back] = colours(i); boards[`shop${i}`] = { text, ink, back, w: 226, h: 36 }; });

// ---------- the MRT entrances ----------

const names = { name: 'station', down: 'trains' };
const entrances = {
  stone: 0x2d2e31,
  A: { w: 2.2, build: (t) => crystal(t, { x0: -5.3, x1: 14.5, w: 2.2, h0: 4.5, h1: 3.5, ...names, high: t.high }) },
  // The long one, like a wedge that sinks into the pavement. Towards the building it has fins but no glass.
  C: { w: 2.6, build: (t) => crystal(t, { x0: -5, x1: 33, w: 2.6, h0: 5.6, h1: 2.6, slant: 0.7, bare: -1, ...names, frame: 0xb3261e, high: t.high }) },
  // People walk in from the pavement of Lot 10, under a white roof at the end towards Pavilion.
  D: {
    w: 2.1,
    build(t) {
      crystal(t, { x0: -5.5, x1: 13.5, w: 2.1, h0: 4.3, h1: 3.5, slant: 0.2, ...names, high: t.high });
      porch(t, -14.5, -5.9, 2.1, -4.6);
    },
  },
  E: { w: 1.9, build: (t) => crystal(t, { x0: -5.4, x1: 13.5, w: 1.9, h0: 4.1, h1: 3.4, slant: -0.3, ...names, high: t.high }) },
  F: { w: 1.9, build: (t) => crystal(t, { x0: -5, x1: 6.5, w: 1.9, h0: 4.2, h1: 3.4, slant: 0.35, ...names, high: t.high }) },
};

// The place in front of the stairs of entrance D, from x0 to x1 and from the road (z0) to Lot 10 (z1): a low wall of dark
// granite towards the road, and a roof of white beams, higher towards Lot 10, with strips of light.
function porch({ b, g, plain, wall, high }, x0, x1, z0, z1) {
  const y = (z) => mix(3.2, 4.15, (z0 - z) / (z0 - z1)), n = plain ? 4 : 9, floor = (x) => high(x, 0);
  b.use(0x55565a, KIND.tile, { night: 0.7 });
  for (let i = 0; i < 3; i++) {
    const [p, q] = [mix(x0, x1 + 0.4, i / 3), mix(x0, x1 + 0.4, (i + 1) / 3)];
    b.face([[p, floor(p) + 0.05, z0], [q, floor(q) + 0.05, z0], [q, floor(q) + 0.05, -z0], [p, floor(p) + 0.05, -z0]]);
  }
  const low = Math.min(floor(x0), floor(x1)) - 0.4;
  b.use(0x2d2e31, KIND.tile, { night: 0.4 }).box(x0, x1 + 0.4, low, 1.1, z0 - 0.3, z0).box(x0, x0 + 0.3, low, 1.1, 0.3, z0 - 0.3);
  wall(x0, z0 - 0.15, x1 + 0.4, z0 - 0.15, -1.2, 3);
  wall(x0 + 0.15, 0.3, x0 + 0.15, z0, -1.2, 3);
  b.use(0xe9ebea, KIND.paint, { night: 0.6, lit: 0.05 });
  for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); b.beam([x, y(z0) - 0.1, z0 + 0.3], [x, y(z1) - 0.1, z1], 0.1, 0.24); }
  for (const z of [z0 + 0.3, z1]) b.beam([x0 - 0.1, y(z) - 0.1, z], [x1 + 0.1, y(z) - 0.1, z], 0.14, 0.28);
  for (const [x, z] of [[x0 + 0.25, z0 - 0.15], [x1 - 0.1, z0 - 0.15], [x0 + 0.25, -2.6], [x1 - 0.1, -2.6]]) {
    b.box(x - 0.09, x + 0.09, high(x, z) - 0.3, y(z) - 0.2, z - 0.09, z + 0.09, 'xXzZ');
    wall(x - 0.09, z, x + 0.09, z, -1, 3);
  }
  g.use(0xa9c8d0, KIND.glass, { glow: 0.08 }).face([[x0, y(z0) + 0.05, z0 + 0.3], [x1, y(z0) + 0.05, z0 + 0.3], [x1, y(z1) + 0.05, z1], [x0, y(z1) + 0.05, z1]]);
  b.use(0xfff4dc, 0, { glow: 0.95 });
  for (const z of plain ? [-1.2] : [0.6, -1.2, -3]) b.beam([x0 + 0.4, y(z) - 0.26, z], [x1 - 0.4, y(z) - 0.26, z], 0.09, 0.04);
}

// ---------- the platforms below ground ----------

const REDS = [0xd8281c, 0xc21f17, 0xe5402c, 0xa81712, 0xcf2a20];

// Slanted panels in all shades of red, between u0 and u1 along the station. k: the side it looks to.
function* redWall({ b, plain }, { u0, u1, F, R, wall, k, n, rows, skip = () => false }) {
  if (plain) rows = 2;
  const high = (R - F - 0.45) / rows, slant = high * 0.55, lit = 0.84;
  for (let r = 0; r < rows; r++) {
    yield;
    const y0 = F + 0.22 + r * high, y1 = y0 + high - 0.05, lean = r % 2 ? -slant : slant;
    for (let u = u0 + 0.3; u < u1 - 1.2; ) {
      const long = (plain ? 4 : 1.5) + ((n * 29) % 7) * 0.32, to = Math.min(u1 - 0.7, u + long);
      n++;
      if (skip((u + to) / 2)) {
        u = to;
        continue;
      }
      const out = [0.045, 0.1, 0.07][n % 3], c = [[u, y0], [to - 0.05, y0], [to - 0.05 + lean, y1], [u + lean, y1]];
      const at = ([x, y], o) => [Math.max(u0, Math.min(u1, x)), y, wall(x) + k * o];
      b.use(REDS[(n * 7) % REDS.length], KIND.paint, { lit });
      flat(b, c.map((q) => at(q, out)), [0, 0, k]);
      if (!plain) c.forEach((q, i) => { const w = c[(i + 1) % 4]; flat(b, [at(q, 0), at(w, 0), at(w, out), at(q, out)], [w[1] - q[1], q[0] - w[0], 0]); });
      u = to;
    }
  }
}

const room = {
  wall: 0x9c1510, floor: 0xc9c7c2, ceiling: 0x25272b, thick: 0.13,
  // The red wall, and the dark floor in front of it.
  *build(t, { p, F, R, end, level }) {
    const { b, plain, st } = t, left = p.edges[0] < 0, k = left ? 1 : -1, wall = left ? p.a : p.b, lit = 0.84;
    // The escalators stand in front of some pieces.
    yield* redWall(t, { u0: -end, u1: end, F, R, wall, k, n: level * 3 + st.id, rows: 4, skip: (u) => Math.abs(u) > 7.4 && Math.abs(u) < 18.4 });
    // A black skirting, and dark red stone on the floor.
    b.use(0x17171a, KIND.paint, { lit }).box(-end, end, F, F + 0.2, wall(0), wall(0) + k * 0.12, k > 0 ? 'YZ' : 'Yz');
    b.use(0x6d1a16, KIND.tile, { lit });
    flat(b, [[-end, F + 0.004, wall(0)], [end, F + 0.004, wall(0)], [end, F + 0.004, wall(0) + k * 1.9], [-end, F + 0.004, wall(0) + k * 1.9]], UP);
    // White half columns with a red stripe.
    for (const u of [-46.5, -28.5, 28.5, 46.5]) {
      if (Math.abs(u) > end - 1) continue;
      const z = wall(u) + k * 0.12;
      b.use(0xe9e6df, KIND.panel, { lit }).tube([u, F, z], [u, R, z], 0.3, 0.3, plain ? 8 : 16, false);
      b.use(0xc21f17, KIND.paint, { lit }).tube([u, F + 1.3, z], [u, F + 1.42, z], 0.307, 0.307, plain ? 8 : 16, false);
      t.wall(u - 0.3, wall(u) + k * 0.42, u + 0.3, wall(u) + k * 0.42, F, R);
    }
    // Small lamps in the dark ceiling.
    b.use(0xfff4dc, 0, { glow: 1 });
    if (!plain) for (let u = -end + 2; u < end - 1; u += 2.4) for (const f of [0.28, 0.72]) { const z = mix(p.a(u), p.b(u), f); b.box(u - 0.09, u + 0.09, R - 0.03, R - 0.005, z - 0.09, z + 0.09, 'y'); }
    // The way up, over the foot of both escalators.
    for (const e of [-1, 1]) {
      const u = e * 18.2, z = wall(u) + k * 1.4, y = F + 2.5;
      b.use(0x15171a, 0, { night: 0.7 }).box(u - 0.03, u + 0.03, y - 0.03, y + 0.55, z - 1.3, z + 1.3);
      boardAcross(t, 'wayOut', u + e * 0.04, y, z, 2.5, 0.52, e);
    }
    // Which exit leads where, between a poster and a bench.
    yield;
    {
      const u = -1.5;
      const z = wall(u) + k * 0.17, h = k / 2;
      b.use(0x15171a, KIND.paint, { lit: 0.6 }).box(u - 1.66, u + 1.66, F + 0.88, F + 2.46, wall(u), wall(u) + k * 0.16);
      board(t, 'exits', [[u - 3.2 * h, F + 0.92, z], [u + 3.2 * h, F + 0.92, z], [u + 3.2 * h, F + 2.42, z], [u - 3.2 * h, F + 2.42, z]]);
    }
  },
};

// ---------- the hall between the platforms and the street ----------

// Simplified: the real one is longer and has shops. Its arms lead to the exits in the real order along Jalan Bukit Bintang.
const west = [-1, 0], east = [1, 0], north = [0, 1], south = [0, -1];
export const hall = {
  y: 16.2, high: 4,
  look: { floor: 0xc9c7c2, wall: 0xe9e6df, ceiling: 0x4a423b },
  // [from, to along the platform, from, to across it]
  rooms: [[-30, 40, -8, 8], [-58, -30, -3, 3], [-58, -52, -12, -3], [-58, -52, 3, 12], [-27, -21, 8, 17], [31, 37, -17, -8], [40, 60, -3, 3]],
  wells: [
    { level: 0, at: [2, -4.6], dir: east, board: 'platform2', way: [[0, -4.6]] },
    { level: 1, at: [-2, 4.6], dir: west, board: 'platform1', way: [[0, 4.6]] },
  ],
  exits: [
    { name: 'A', at: [60, 0], dir: east, board: 'pintuA', way: [[20, 0]] },
    { name: 'C', at: [34, -17], dir: south, board: 'pintuC', way: [[20, 0], [34, 0]] },
    { name: 'D', at: [-55, -12], dir: south, board: 'pintuD', way: [[-20, 0], [-55, 0]] },
    { name: 'E', at: [-55, 12], dir: north, board: 'pintuE', way: [[-20, 0], [-55, 0]] },
    { name: 'F', at: [-24, 17], dir: north, board: 'pintuF', way: [[-20, 0], [-24, 0]] },
  ],
  // Places from which one sees into the arms.
  corners: [[-55, 0], [-24, 0], [0, 0], [34, 0]],
  gates: [{ u: -14, v0: -8, v1: 8 }, { u: 14, v0: -8, v1: 8 }],
  boards: [
    { at: [-6, -2.4], dir: west, board: 'goWest', w: 3.6, h: 1.3, rear: 'trainsUp' },
    { at: [6, 2.4], dir: east, board: 'goEast', w: 3.6, h: 1.3, rear: 'trainsUp' },
    { at: [-19, 0], dir: west, board: 'turnWest', w: 3.6, h: 1.3, rear: 'trainsUp' },
    { at: [27, 0], dir: east, board: 'turnEast', w: 3.6, h: 0.98, rear: 'trainsUp' }, { at: [-49, 0], dir: west, board: 'turnEnd', w: 3.6, h: 0.98, rear: 'trainsUp' },
    { at: [54, 0], dir: west, board: 'trainsUp', w: 2.9, h: 0.9 },
    { at: [-57.93, 0], dir: west, board: 'turnEnd', w: 4.4, h: 1.2, low: 1.5 }, // on the wall where the corridor ends
    { at: [-55, -4.5], dir: north, board: 'trainsLeft', w: 2.9, h: 0.9 }, { at: [-55, 4.5], dir: south, board: 'trainsRight', w: 2.9, h: 0.9 },
    { at: [34, -9.5], dir: north, board: 'trainsRight', w: 2.9, h: 0.9 }, { at: [-24, 9.5], dir: south, board: 'trainsRight', w: 2.9, h: 0.9 },
  ],
  marks: [
    { at: [-3, -4.6], dir: west, letters: ['floorF', 'floorE', 'floorD'] }, { at: [3, 4.6], dir: east, letters: ['floorC', 'floorA'] },
    { at: [-10, 0], dir: west, letters: ['floorF', 'floorE', 'floorD'] }, { at: [10, 0], dir: east, letters: ['floorC', 'floorA'] },
    { at: [-21, 0], dir: west, letters: ['floorE', 'floorD'] }, { at: [-24, 6], dir: north, letters: ['floorF'] }, { at: [-40, 0], dir: west, letters: ['floorE', 'floorD'] },
    { at: [-55, -6.5], dir: south, letters: ['floorD'] }, { at: [-55, 6.5], dir: north, letters: ['floorE'] },
    { at: [30, 0], dir: east, letters: ['floorA'] }, { at: [34, -6], dir: south, letters: ['floorC'] }, { at: [48, 0], dir: east, letters: ['floorA'] },
  ],
  // The red wall, white columns, the round desk for questions and the ticket machines.
  *more(t, { F, R, lit, plain }) {
    const { b, wall } = t;
    yield* redWall(t, { u0: -30, u1: 31, F, R, wall: () => -8, k: 1, n: 5, rows: 4 });
    b.use(0x6d1a16, KIND.tile, { lit });
    flat(b, [[-30, F + 0.004, -8], [31, F + 0.004, -8], [31, F + 0.004, -6.4], [-30, F + 0.004, -6.4]], UP);
    for (const u of [-18, 18]) for (const v of [-3.6, 3.6]) {
      yield;
      b.use(0xf0eee9, KIND.panel, { lit }).box(u - 0.4, u + 0.4, F, R, v - 0.4, v + 0.4, 'xXzZ');
      b.use(0xc21f17, KIND.paint, { lit }).box(u - 0.41, u + 0.41, F, R, v - 0.12, v + 0.12, 'xX').box(u - 0.42, u + 0.42, F, F + 0.2, v - 0.42, v + 0.42, 'xXYzZ');
      for (const k of [-0.4, 0.4]) { wall(u - 0.4, v + k, u + 0.4, v + k, F - 0.2, R); wall(u + k, v - 0.4, u + k, v + 0.4, F - 0.2, R); }
    }
    yield;
    const u = 21.5, v = 5.6, n = plain ? 10 : 24;
    b.use(0xeceae4, KIND.paint, { lit }).tube([u, F, v], [u, F + 0.95, v], 1.6, 1.6, n, false);
    b.use(0x1b1e22, KIND.stone, { lit }).tube([u, F + 0.95, v], [u, F + 1.05, v], 1.75, 1.75, n);
    b.use(0xeceae4, KIND.paint, { lit: 0.95 }).tube([u, F + 2.6, v], [u, F + 3.4, v], 1.8, 1.8, n);
    b.use(0xdfe6e8, KIND.panel, { lit }).tube([u, F, v], [u, R, v], 0.5, 0.5, plain ? 6 : 12, false);
    for (const k of [-1, 1]) boardAcross(t, 'desk', u + k * 1.82, F + 2.68, v, 2.4, 0.62, k);
    for (let i = 0; i < 8; i++) { const [p, q] = [i, i + 1].map((j) => (j / 8) * Math.PI * 2); wall(u + Math.cos(p) * 1.7, v + Math.sin(p) * 1.7, u + Math.cos(q) * 1.7, v + Math.sin(q) * 1.7, F - 0.2, F + 2); }
    for (const [i, x] of [27, 28.3, 29.6].entries()) {
      b.use(0x1d4f91, KIND.paint, { lit }).box(x - 0.45, x + 0.45, F, F + 1.9, 7.35, 7.98, 'xXYz');
      b.use(0x9fd4ff, 0, { glow: 0.8 }).box(x - 0.28, x + 0.28, F + 1.15, F + 1.6, 7.33, 7.35, 'z');
      if (!i) wall(26.5, 7.3, 30.1, 7.3, F - 0.2, F + 2);
    }
  },
};

// ---------- the monorail ----------

// Where it stands, as in the data of the trains. The test compares them.
export const MONO_AT = { x: -11.03, y: 61.75, z: 1307.69, tx: -0.30029, tz: -0.95385, hall: 56.35, v0: -8.63, v1: 8.48, long: 27 };
// Two doors of the ticket hall lead to the bridges over the street.
const doors = [{ u: -18.4, side: 1, board: 'toLot10' }, { u: -18.4, side: -1, board: 'toSungei' }];

function* monorail(t) {
  const M = MONO_AT, { b, plain } = t;
  yield;
  standing(t, M.x, M.y, M.z, Math.atan2(M.tz, M.tx), (o) => {
    for (const [k, v] of [[-1, M.v0], [1, M.v1]]) {
      // White plates along the platforms, and a green band with the name.
      b.use(0xe9ebea, KIND.panel, { night: 0.3 }).box(-M.long, M.long, -1.95, FLOOR + 0.12, v, v + k * 0.1, k > 0 ? 'yYZ' : 'yYz');
      b.use(0x5fa52a, KIND.paint, { night: 0.5, lit: 0.06 }).box(-8.6, 8.6, -1.5, 0.75, v + k * 0.1, v + k * 0.62);
      b.box(-M.long, M.long, -1.95, -1.6, v + k * 0.1, v + k * 0.24, k > 0 ? 'yYZxX' : 'yYzxX');
      const z = v + k * 0.65, w = 8.2 * k;
      board(o, 'mono', [[-w, -1.4, z], [w, -1.4, z], [w, 0.65, z], [-w, 0.65, z]]);
      // The platforms end in round white balconies.
      const inner = k * 3.75, mid = (v + inner) / 2, r = Math.abs(v - inner) / 2, n = plain ? 6 : 14;
      for (const e of [-1, 1]) {
        const ring = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [e * (M.long + Math.sin(a) * r), mid + Math.cos(a) * r]; });
        const to = [e, 0, 0];
        for (let i = 0; i < n; i++) {
          const [p, q] = [ring[i], ring[i + 1]], dir = [e * Math.abs(p[1] - q[1]), 0, (p[1] + q[1]) / 2 - mid];
          b.use(0xf0f1ef, KIND.paint, { night: 0.45 });
          flat(b, [[p[0], -1.9, p[1]], [q[0], -1.9, q[1]], [q[0], FLOOR + 1.15, q[1]], [p[0], FLOOR + 1.15, p[1]]], dir);
          flat(b, [[p[0], -1.9, p[1]], [q[0], -1.9, q[1]], [q[0], FLOOR + 1.15, q[1]], [p[0], FLOOR + 1.15, p[1]]], dir.map((d) => -d));
          b.use(0x5fa52a, KIND.paint, { night: 0.5 });
          const f = 1.012, s = ([x, z]) => [e * M.long + (x - e * M.long) * f, mid + (z - mid) * f];
          const [ps, qs] = [s(p), s(q)];
          flat(b, [[ps[0], -0.6, ps[1]], [qs[0], -0.6, qs[1]], [qs[0], -0.2, qs[1]], [ps[0], -0.2, ps[1]]], dir);
        }
        b.use(0xbdb9b0, KIND.concrete, { night: 0.3 });
        for (const [y, d] of [[FLOOR - 0.02, 1], [-1.9, -1]]) flat(b, ring.map(([x, z]) => [x, y, z]), [0, d, 0]);
        void to;
      }
    }
  });
  // A round metal roof over the stairs to the street, with a green board.
  const st = { ...M, kind: 'high' };
  for (const [name, side, out, roof] of [['C', 1, 4.6, 0x6f9aa0], ['A', -1, 11.5, 0xc3c9cc]]) {
    yield;
    const v = (side > 0 ? M.v1 : M.v0) + side * (out + 1.6), top = 1.6;
    let run = 9.8;
    const place = (u) => toWorld(st, u, v);
    for (let i = 0; i < 4; i++) run = (M.hall - t.ground(...place(top + run))) * 1.6;
    const [x, z] = place(top), drop = run / 1.6;
    standing(t, x, M.hall, z, Math.atan2(M.tz, M.tx), (o) => {
      const n = plain ? 5 : 10, W = 2.12, arch = (a, up) => Array.from({ length: n + 1 }, (_, i) => { const q = Math.PI * (i / n); return [a, 2.7 - Math.max(0, (a / run) * drop) + Math.sin(q) * (1.25 + up), -Math.cos(q) * (W + up)]; });
      const from = -3.3, ends = [from, 0, run + 0.7], uvs = (r, i) => [[ends[r - 1], i * 0.5], [ends[r - 1], i * 0.5 + 0.5], [ends[r], i * 0.5 + 0.5], [ends[r], i * 0.5]];
      const outer = ends.map((a) => arch(a, 0.08)), inner = ends.map((a) => arch(a, 0));
      for (let r = 1; r < ends.length; r++) {
        for (let i = 0; i < n; i++) {
          const dir = [0, Math.sin(Math.PI * ((i + 0.5) / n)) + 0.05, -Math.cos(Math.PI * ((i + 0.5) / n))];
          b.use(roof, KIND.ribs, { night: 0.25 });
          flat(b, [outer[r - 1][i], outer[r - 1][i + 1], outer[r][i + 1], outer[r][i]], dir, uvs(r, i));
          b.use(0xe8eae8, 0, { night: 0.5, lit: 0.08 });
          flat(b, [inner[r - 1][i], inner[r - 1][i + 1], inner[r][i + 1], inner[r][i]], dir.map((d) => -d));
        }
      }
      // The front with the name of the station.
      const y = 2.7 - drop, a = run + 0.72;
      b.use(0x5fa52a, KIND.paint, { night: 0.6, lit: 0.06 });
      flat(b, [...arch(a, 0.08)], [1, 0, 0]);
      boardAcross(o, 'mono', a + 0.03, y + 0.1, 0, 3.6, 0.46, 1);
      void name;
    });
  }
  // A column where the way to the west side is longest.
  const [x, z] = toWorld(st, 0, M.v0 - 10.6), y = t.ground(x, z);
  b.use(0xb9b6ae, KIND.concrete, { night: 0.2 }).tube([x, y - 0.4, z], [x, M.hall - 0.42, z], 0.5, 0.5, plain ? 8 : 14, false);
}

// The bridges of the map, as [x, z, metres above the ground]: from the station to Lot 10 and over the street to Sungei Wang.
const deck = (t, line) => line.map(([x, z, up]) => [x, z, t.ground(x, z) + up]);
const BRIDGES = [
  [[-14.6, 1328.8, 6.3], [-21.7, 1334.2, 5.8], [-18.3, 1344.7, 5.8], [-15.4, 1353.3, 5.8]],
  [[3.6, 1322.7, 6.4], [7.6, 1322.9, 5.9]],
  [[7.1, 1315, 5.8], [9.2, 1323, 5.8], [11.7, 1332.6, 5.8], [13.7, 1340.4, 5.8]],
  [[25.6, 1337.1, 5.8], [14.2, 1342.2, 5.8], [0, 1348.5, 5.8], [-13.4, 1354.5, 5.8]],
  [[-16.4, 1356.1, 5.8], [-21.6, 1359.1, 5.8], [-28.6, 1365.4, 5.8]],
];

// ---------- fronts and names ----------

const LOT10 = [[14.6, 1301.9], [-0.2, 1257.9], [-1.4, 1253.3], [-2.1, 1248.2], [-2, 1243.5], [-1.3, 1238.7], [0.6, 1233.8], [3.5, 1229], [7.1, 1225], [11.7, 1221], [28.2, 1208.6]];
const SUNGEI = [[-30.1, 1366.8], [-26, 1371], [-21.4, 1379.7], [-18.2, 1388.5], [-9.1, 1406], [2.2, 1438.2], [6.3, 1446.8], [17, 1478.9]];
const YAYASAN = [[-77.9, 1293.5], [-60.6, 1280.1], [-51.8, 1281.8], [-39.8, 1315.6], [-54.7, 1325.9]];
const FAHRENHEIT = [[79.2, 1171.7], [135.5, 1127.8], [139.5, 1126.2], [144.2, 1126], [148, 1127.4], [150.7, 1129.6], [177.5, 1163.6]];
// The height of the street in the middle of a building, as the map's own buildings have it.
function street(t, ring) {
  const all = ring.map(([x, z]) => t.ground(x, z));
  return (Math.min(...all) + Math.max(...all)) / 2;
}

function* malls(t) {
  // Lot 10: bright green above grey, around the corner of the crossing.
  let y = street(t, [...LOT10, [77.5, 1274.3], [86.9, 1305.9], [44.9, 1339.9], [27.4, 1336.3]]);
  const green = (n) => [0x149565, 0x12895c, 0x1a9f6e][n % 3], glass = { color: 0x31474a, kind: KIND.glass, night: 0.2, out: -0.12 };
  clad(t, LOT10, [33, 1278], y + 8.6, [
    { to: y + 9.5, color: 0xc4232b, kind: KIND.paint, night: 0.5, lit: 0.05, out: 0.14 }, { to: y + 18, color: green, night: 0.35 }, { to: y + 19.7, ...glass },
    { to: y + 28.2, color: green, night: 0.35 }, { to: y + 29.9, ...glass }, { to: y + 43.2, color: green, night: 0.35 }, { to: y + 44.9, color: 0xe8ebe9, kind: KIND.paint, night: 0.4, out: 0.2 },
  ], { panel: 4.5 });
  nameOn(t, 'lot10', [-1.3, 1238.7], [-2.1, 1248.2], [33, 1278], y + 33, 9.6, 2.06, { off: 1.5, color: 0x0d6b46 });
  nameOn(t, 'lot10', [14.6, 1301.9], [-0.2, 1257.9], [33, 1278], y + 33, 14, 3, { off: 0.75, color: 0x0d6b46 });
  nameOn(t, 'lot10', [11.7, 1221], [28.2, 1208.6], [33, 1278], y + 33, 12, 2.6, { off: 0.75, color: 0x0d6b46 });
  yield;
  // Sungei Wang: cream with yellow and orange.
  y = street(t, [...SUNGEI, [-82.7, 1554.7], [-158.4, 1458.2], [-33.7, 1362.2]]);
  const cream = (n) => (n % 5 === 2 ? 0xe9a93a : n % 5 === 4 ? 0xd97a2b : 0xe9dcc0);
  clad(t, SUNGEI, [-35, 1438], y + 9.2, [{ to: y + 10, color: 0xd97a2b, kind: KIND.paint, night: 0.4, out: 0.12 }, { to: y + 27, color: cream, night: 0.35 }, { to: y + 28.6, color: 0xf0e6cf, kind: KIND.paint, night: 0.4, out: 0.15 }], { panel: 3.6 });
  nameOn(t, 'sungei', [-9.1, 1406], [2.2, 1438.2], [-35, 1438], y + 20, 20, 2.9, { off: 0.8, color: 0xb86a1c });
  nameOn(t, 'sungei', [-26, 1371], [-21.4, 1379.7], [-35, 1438], y + 14, 8.4, 1.22, { off: 0.85, color: 0xb86a1c });
  yield;
  // Yayasan Selangor: a tower of dark purple brown with bands of windows.
  y = street(t, YAYASAN);
  const bands = [{ to: y + 6.4, color: 0x5b4650, kind: KIND.paint, out: 0.15 }];
  for (let k = 0; k < 8; k++) bands.push({ to: y + 8.2 + k * 3.5, color: 0x46313a, kind: KIND.panel, out: 0.1 }, { to: y + 9.9 + k * 3.5, color: 0x22282e, kind: KIND.tower, night: 0.1 });
  bands.push({ to: y + 36.8, color: 0x3d2a33, kind: KIND.panel, out: 0.12 });
  clad(t, YAYASAN.slice(0, 4), [-57, 1299], y + 5.4, bands, { off: 0.35 });
  nameOn(t, 'yayasan', [-51.8, 1281.8], [-39.8, 1315.6], [-57, 1299], y + 34.9, 16, 1.6, { off: 0.6, color: 0x3d2a33 });
  nameOn(t, 'yayasan', [-77.9, 1293.5], [-60.6, 1280.1], [-57, 1299], y + 34.9, 16, 1.6, { off: 0.6, color: 0x3d2a33 });
  yield;
  // Fahrenheit 88: a long red canopy over the pavement and a corner of glass.
  y = street(t, FAHRENHEIT);
  // Shops stand in front of the western half.
  const open = [117.5, 1141.8];
  clad(t, [open, FAHRENHEIT[1]], [130, 1202], y + 6.2, [{ to: y + 6.5, color: 0x8e1820, kind: KIND.paint, night: 0.4, out: 1.9 }, { to: y + 8.6, color: 0xc8202b, kind: KIND.paint, night: 0.6, lit: 0.08, out: 1.9 }, { to: y + 8.8, color: 0x8e1820, kind: KIND.paint, night: 0.4, out: 1.9 }], { off: 0.3 });
  clad(t, FAHRENHEIT.slice(1), [130, 1202], y + 6.2, [{ to: y + 8.8, color: 0xc8202b, kind: KIND.paint, night: 0.5, out: 0.2 }, { to: y + 28, color: (n) => [0x2f8f96, 0x3aa1a6, 0x2b7f88][n % 3], kind: KIND.glass, night: 0.3 }, { to: y + 28.8, color: 0xe4e6e4, kind: KIND.paint, out: 0.2 }], { panel: 2.4, off: 0.35 });
  nameOn(t, 'fahrenheit', open, FAHRENHEIT[1], [130, 1202], y + 6.62, 13.2, 1.9, { off: 2.24, color: 0xc8202b });
  nameOn(t, 'fahrenheit', FAHRENHEIT[0], FAHRENHEIT[1], [130, 1202], y + 21.5, 20, 2.9, { s: 0.5, off: 0.7, color: 0x8e1820 });
  yield;
  // The names of the others, on the fronts where people come from the station.
  const name = (board, from, to, inside, up, w, h, more) => nameOn(t, board, from, to, inside, t.ground(...from) + up, w, h, more);
  name('wolo', [58, 1146.5], [-1.9, 1190.8], [2, 1165], 9, 8.3, 3, { s: 0.55 });
  name('mcd', [-65.1, 1220.8], [-69.1, 1233], [-81, 1224], 4.1, 7.6, 1.2, { off: 0.8 });
  name('kfc', [-159.8, 1309.3], [-152.4, 1310.8], [-160, 1300], 4.2, 3.9, 1.2, { off: 0.8 });
  name('starhill', [180.3, 1136.1], [240, 1208.8], [229, 1144], 14, 22, 2.7, { s: 0.3 });
  name('pavilion', [86.5, 1067.9], [107.8, 1093.6], [117, 1071], 12, 18, 2.2);
  name('lowyat', [-161.5, 1479.1], [-116.9, 1531.5], [-175, 1527], 22, 22, 3.2, { s: 0.6, off: 3 });
}

// ---------- the street ----------

// Yellow paving from the crossings to every entrance.
export const PAVING = [
  [[-54.6, 1236.2], [-62.2, 1222], [-63.3, 1208.6], [-60.6, 1208.9]], // F
  [[-16.4, 1237.6], [-8.6, 1241.2], [-5, 1234.7], [1.2, 1229.3], [7.2, 1224.4], [8.4, 1220.4]], // D
  [[-25.4, 1203], [-15.7, 1202.4], [-8, 1199.4], [8, 1187.2], [11.6, 1191.6], [9.6, 1193.2]], // E
  [[-50.4, 1269.6], [-56, 1273.6], [-81.1, 1293.2], [-92, 1301.2], [-98.6, 1300]], // C
  [[-184.2, 1292.6], [-181.8, 1294]], // A
  [[-51, 1271.6], [-47.6, 1276.6], [-39.6, 1302], [-35.8, 1304.9]], // monorail, west side
  [[-9, 1243], [-5, 1254.4], [-2, 1263.8], [-6, 1265], [-10.4, 1270], [-8, 1277.8], [-4.6, 1290.8], [-1.2, 1293.4]], // monorail, east side
];

// Everything that stands in the way of somebody: [what, x, z, how much room it needs around it].
export const THINGS = [
  ['pylon', -183.4, 1300.6, 0.45], ['pylon', -101.6, 1297.2, 0.45], ['pylon', 17.4, 1205.2, 0.45], ['pylon', -2.9, 1198.7, 0.45], ['pylon', -63.6, 1236.6, 0.45],
  ['signpost', -58.5, 1262.8, 0.2], ['signpost', -13.6, 1240.9, 0.2], ['signpost', -12, 1196.3, 0.2],
  ['stop', -29.6, 1321.4, 1], ['stop', 119.6, 1135, 0.8],
  ['stall', -163.9, 1321.2, 1.2], ['stall', -20.6, 1366.2, 1.2], ['stall', -16.4, 1376.2, 1.2], ['stall', 7.1, 1317.6, 1.2],
];

function* near(t) {
  for (const [i, shop] of SHOPS.entries()) {
    if (i % 12 === 0) yield;
    shopSign(t, `shop${i}`, shop, parseInt(colours(i)[1].slice(1), 16));
  }
  for (const line of PAVING) {
    tactile(t, line);
    yield;
  }
  // Posts at the entrances. The board of the monorail hangs on its roof.
  const [a, c, d, e, f] = THINGS;
  pylon(t, a[1], a[2], 0.925, 'postA', GREEN);
  pylon(t, c[1], c[2], 2.49, 'postC', GREEN);
  pylon(t, d[1], d[2], 2.49, 'postD', GREEN);
  pylon(t, e[1], e[2], 2.454, 'postE', GREEN);
  pylon(t, f[1], f[2], 1.237, 'postF', GREEN);
  const way = (x, z) => (px, pz) => Math.atan2(pz - z, px - x);
  for (const [[, x, z], arms] of [
    [THINGS[5], [['armMrt', -101, 1300], ['armMono', -36, 1304], ['armLowYat', -140, 1450], ['armAlor', -300, 1350]]],
    [THINGS[6], [['armMrt', 4, 1220], ['armMono', -1, 1292], ['armPavilion', 200, 1080], ['armSungei', -15, 1390]]],
    [THINGS[7], [['armMrt', 5, 1196], ['armPavilion', 200, 1080], ['armAlor', -300, 1350]]],
  ]) {
    const to = way(x, z);
    signpost(t, x, z, arms.map(([name, px, pz]) => [name, to(px, pz)]));
  }
  yield;
  // Buses. The shelters look at the road.
  busStop(t, THINGS[8][1], THINGS[8][2], -0.30, 'busSungei', { buses: 'bus' });
  busStop(t, THINGS[9][1], THINGS[9][2], -2.234, 'busWalk', { buses: 'bus' });
  yield;
  motorbikes(t, ...BIKES[0]);
  yield;
  if (!t.plain) motorbikes(t, ...BIKES[1]);
  yield;
  stall(t, THINGS[10][1], THINGS[10][2], -2.3, 'noodles', [0xc8372d, 0xf3efe2], { tables: 1 });
  yield;
  stall(t, THINGS[11][1], THINGS[11][2], -0.35, 'satay', [0xb8301f, 0xf2c417], { tables: 1 });
  if (t.plain) return;
  stall(t, THINGS[12][1], THINGS[12][2], -0.35, 'coconut', [0x1f7a3d, 0xf3efe2], { tables: 0 });
  yield;
  stall(t, THINGS[13][1], THINGS[13][2], -2.85, 'lemak', [0xf2c417, 0xf3efe2], { tables: 0 });
}

// Parked motorbikes: rows behind entrance C and at the monorail.
export const BIKES = [[[-142.5, 1330.6], [-134.2, 1324.3]], [[4.2, 1300.6], [1.5, 1291.8]]];

export default {
  id: 'bukitbintang', x: -20, z: 1290, r: 190,
  // Strips without trees: [x, z, x, z, width].
  bare: [[-181, 1295, -166, 1315, 9], [-101, 1301, -140, 1331, 11], [18, 1208, -9, 1229, 12], [9, 1193, -7, 1206, 9], [-62, 1206, -54, 1226, 9], [-25, 1318, -32, 1322, 9], [-20, 1362, -15, 1380, 9], [-164, 1321, -165, 1322, 8], [4, 1290, 10, 1332, 8]],
  boards, entrances, room, hall, doors, seat: 0x33363b,
  *far(t) {
    yield* malls(t);
    yield* monorail(t);
    for (const line of BRIDGES) {
      yield;
      covered(t, deck(t, line));
    }
  },
  near,
};
