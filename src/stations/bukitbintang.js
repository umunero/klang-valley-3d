// Bukit Bintang: the MRT station below the crossing (KG18A), the monorail above Jalan Sultan Ismail (MR6), the pavements
// between them and the malls around. Looked up on 24 December 2026 in photos on Wikipedia, Wikimedia Commons and
// klia2.info and in Google Street View; the entrances stand where OpenStreetMap has them. Simplified: the lifts at the
// entrances are missing. The MRT station below ground: bukitbintang/plan.js and docs/places/bukitbintang-mrt.md.

import { FLOOR } from '../../shared/station.js';
import { KIND } from '../world/build.js';
import { mix } from '../world/fronts.js';
import { CORNER_FOOT, FRONTS, POSTS, ROYAL, WAVES, alor, crystalFountain, cube, fahrenheitNear, fronts, hedges, lights, lot10Near, pavilionNear, railings, lantern, starhillNear, sungeiNear, wraps } from './bukitbintang/look.js';
import { bridgeRails, bridges } from './bukitbintang/bridges.js';
import { bands, boxes, ends } from './bukitbintang/deck.js';
import { room } from './bukitbintang/room.js';
import { shell } from './bukitbintang/shell.js';
import { rooms } from './bukitbintang/signs.js';
import { standin } from './bukitbintang/standin.js';
import { PICTURES } from './bukitbintang/pictures.js';
import { SHOPS } from './data/bukitbintang-shops.js';
import { board, busStop, crystal, motorbikes, nameOn, pylon, shopSign, signpost, stall, standing, tactile } from './parts.js';

const MRT = '#0b8a43', GREEN = 0x0b8a43;
const NIGHT = '#15181d', WHITE = '#f4f5f3';
const entrance = (letter) => ({ text: letter, sub: ['Pintu', 'Entrance'], ink: NIGHT, back: WHITE, w: 120, h: 300, tall: true });

const boards = {
  station: { text: 'Bukit Bintang', ink: NIGHT, back: WHITE, code: ['KG18A', MRT], w: 700, h: 96 },
  trains: { text: '↓  Tren MRT', sub: 'Escalator and stairs to the trains', back: MRT, w: 440, h: 120 },
  mono: { text: 'Bukit Bintang', ink: '#ffffff', back: '#5fa52a', code: ['MR6', '#2f6b12'], w: 700, h: 88 },
  postA: entrance('A'), postC: entrance('C'), postD: entrance('D'), postE: entrance('E'), postF: entrance('F'),
  exits: {
    w: 680, h: 300, back: '#22262b', weight: 600,
    lines: [['A', 'Changkat Bukit Bintang, Jalan Alor'], ['C', 'Plaza Low Yat, Monorail'], ['D', 'Lot 10, Fahrenheit 88, Pavilion'], ['E', 'Hotels, Jalan Bukit Bintang'], ['F', 'Jalan Sultan Ismail, Ain Arabia']],
  },
  // Of the old hall below ground. Who builds the new one takes what fits and throws the rest away.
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
  toLot10: { text: 'Lot 10', back: '#1f8f63', w: 336, h: 56 }, toSungei: { text: 'Sungei Wang', back: '#d98a12', w: 336, h: 56 },
  // Arms of the signposts.
  armMrt: { text: 'MRT Bukit Bintang', back: MRT, w: 336, h: 56 }, armMono: { text: 'Monorel', back: '#5a9a10', w: 336, h: 56 },
  armPavilion: { text: 'Pavilion KL', back: '#5b4636', w: 336, h: 56 }, armLowYat: { text: 'Plaza Low Yat', back: '#5b4636', w: 336, h: 56 },
  armAlor: { text: 'Jalan Alor', back: '#5b4636', w: 336, h: 56 }, armSungei: { text: 'Sungei Wang', back: '#5b4636', w: 336, h: 56 },
  // Malls, hotels and shops.
  ...PICTURES,
  lot10: { text: 'Lot 10', ink: '#f0303c', back: '#1a8558', w: 340, h: 146, weight: 800, slant: true },
  sungei: { text: 'Sungei Wang', ink: '#1f7a4a', back: '#bfe0d2', w: 408, h: 128, weight: 700 }, // at the door of the bridge (bridges.js)
  fahrenheit: { text: 'fahrenheit88', ink: '#d3202c', back: '#f2f3f1', w: 508, h: 74, weight: 700 },
  yayasan: { text: 'REDLAND', ink: '#d3202c', back: '#e3ddd0', w: 508, h: 52, weight: 800 },
  wolo: { text: 'WOLO', ink: '#ffffff', back: '#15171a', w: 340, h: 120, weight: 700 },
  starhill: { text: 'STARHILL', ink: '#ffffff', back: '#4a4f55', w: 508, h: 62, weight: 500 },
  lowyat: { text: 'PLAZA LOW YAT', back: '#1c4c9c', w: 508, h: 74, weight: 800 },
  mcd: { text: "McDonald's", ink: '#ffffff', back: '#a08f72', w: 440, h: 104, weight: 800 },
  kfc: { text: 'KFC', back: '#c8102e', w: 340, h: 104, weight: 800 },
  // Bus stops: the boards with the lines carry no numbers, because we did not find a list we can trust.
  busSungei: { text: 'Monorel Bukit Bintang / Sungei Wang', back: '#1d4f91', w: 508, h: 54 }, busWalk: { text: 'Bintang Walk', back: '#1d4f91', w: 508, h: 54 },
  bus: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  satay: { text: 'SATAY', ink: '#ffe9a8', back: '#8d1f16', w: 340, h: 80 }, coconut: { text: 'AIR KELAPA', back: '#1f7a3d', w: 340, h: 80 },
  lemak: { text: 'NASI LEMAK', ink: '#1b1b1b', back: '#f2c417', w: 340, h: 80 }, noodles: { text: 'CHAR KUEY TEOW', back: '#a8321f', w: 340, h: 80 },
};

// The real shops: light and dark signs in turn.
const SIGNS = [['#ffffff', '#b3261e'], ['#1d2226', '#f2c417'], ['#ffffff', '#1f6b45'], ['#b3261e', '#f4f1e8'], ['#f3e3b3', '#2a2422'], ['#ffffff', '#1d4f91'], ['#ffffff', '#c4611a'], ['#1f4f3a', '#e9e4d2'], ['#ffffff', '#6b2a4d']];
const colours = (i) => SIGNS[(i * 5) % SIGNS.length];
SHOPS.forEach(([text], i) => { const [ink, back] = colours(i); boards[`shop${i}`] = { text, ink, back, w: 182, h: 30 }; });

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
      // Higher than the others (6 to 7 m), of dark glass, and covered with adverts along both long sides.
      crystal(t, { x0: -5.5, x1: 13.5, w: 2.1, h0: 6.4, h1: 5.6, slant: 0.2, tint: 0x2e3f47, ...names, high: t.high });
      porch(t, -14.5, -5.9, 2.1, -4.6);
      for (const k of [-1, 1]) for (const [i, x] of [2.4, 6.2, 10].entries()) {
        const d = k * 2.3, hw = i === 1 ? 1.5 : 1.1, [y0, y1] = i === 1 ? [1.4, 4.4] : [1.4, 4.0];
        board(t, ['festive', 'cube', 'bloom'][i], [[x - hw * k, y0, d], [x + hw * k, y0, d], [x + hw * k, y1, d], [x - hw * k, y1, d]]);
      }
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

// ---------- the monorail ----------

// Where it stands, as in the data of the trains. The test compares them.
export const MONO_AT = { x: -11.03, y: 61.75, z: 1307.69, tx: -0.30029, tz: -0.95385, hall: 56.35, v0: -8.63, v1: 8.48, long: 27 };
// Two doors of the ticket hall lead to the bridges over the street.
const doors = [{ u: -18.4, side: 1, board: 'toLot10' }, { u: -18.4, side: -1, board: 'toSungei' }];

function* monorail(t) {
  const M = MONO_AT, { b } = t;
  yield;
  standing(t, M.x, M.y, M.z, Math.atan2(M.tz, M.tx), (o) => {
    for (const [k, v] of [[-1, M.v0], [1, M.v1]]) {
      // White plates along the platforms, and a green band with the name.
      b.use(0xe9ebea, KIND.panel, { night: 0.3 }).box(-M.long, M.long, -1.95, FLOOR + 0.12, v, v + k * 0.1, k > 0 ? 'yYZ' : 'yYz');
      b.use(0x5fa52a, KIND.paint, { night: 0.5, lit: 0.06 }).box(-8.6, 8.6, -1.5, 0.75, v + k * 0.1, v + k * 0.62);
      b.box(-M.long, M.long, -1.95, -1.6, v + k * 0.1, v + k * 0.24, k > 0 ? 'yYZxX' : 'yYzxX');
      const z = v + k * 0.65, w = 8.2 * k;
      board(o, 'mono', [[-w, -1.4, z], [w, -1.4, z], [w, 0.65, z], [-w, 0.65, z]]);
    }
  });
  // The platform ends, open, with pale green glass, and the cream bands across both ends of the deck.
  ends(t, M);
  bands(t, M);
  boxes(t);
}

// ---------- fronts and names ----------

// The height of the street in the middle of a building, as the map's own buildings have it.
function street(t, ring) {
  const all = ring.map(([x, z]) => t.ground(x, z));
  return (Math.min(...all) + Math.max(...all)) / 2;
}

function* malls(t) {
  yield* fronts(t, (ring) => street(t, ring));
  yield;
  // The names of the others, on the fronts where people come from the station.
  const name = (board, from, to, inside, up, w, h, more) => nameOn(t, board, from, to, inside, t.ground(...from) + up, w, h, more);
  name('kfc', [-159.8, 1309.3], [-152.4, 1310.8], [-160, 1300], 4.2, 3.9, 1.2, { off: 0.8 });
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
  ['cube', -15.8, 1253.6, 3.6], ['lantern', -62.6, 1246.6, 0.2], ['lantern', -11.6, 1230.2, 0.2], ['lantern', -57, 1276, 0.2],
  ['stall', -163.9, 1321.2, 1.2], ['stall', -20.6, 1366.2, 1.2], ['stall', -16.4, 1376.2, 1.2], ['stall', 7.1, 1317.6, 1.2],
  ['lift', -27.3, 1323, 1.3],
  // Before the food houses: the columns of the wavy canopies, the palms, the foot of the big roof, the kiosk and two sign posts.
  ...WAVES.map(([x, z]) => ['column', x, z, 0.35]), ...ROYAL.map(([x, z]) => ['palm', x, z, 0.4]), ['column', ...CORNER_FOOT, 0.5], ['kiosk', 25.35, 1382.35, 1.5],
  ...POSTS.map(([x, z]) => ['sign post', x, z, 0.3]),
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
  pylon(t, d[1], d[2], 2.49, 'postD', GREEN, { body: 0x3b3f44, top: 5.2 });
  pylon(t, e[1], e[2], 2.454, 'postE', GREEN);
  pylon(t, f[1], f[2], 1.237, 'postF', GREEN);
  const way = (x, z) => (px, pz) => Math.atan2(pz - z, px - x);
  for (const [[, x, z], arms] of [
    [THINGS[5], [['armMrt', -101, 1300], ['armMono', -36, 1304], ['armLowYat', -140, 1450], ['armAlor', -250, 1146]]],
    [THINGS[6], [['armMrt', 4, 1220], ['armMono', -1, 1292], ['armPavilion', 200, 1080], ['armSungei', -15, 1390]]],
    [THINGS[7], [['armMrt', 5, 1196], ['armPavilion', 200, 1080], ['armAlor', -250, 1146]]],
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
  cube(t, THINGS[10][1], THINGS[10][2]);
  yield* lot10Near(t);
  yield* fahrenheitNear(t);
  yield* starhillNear(t);
  yield* sungeiNear(t);
  [['drink', 0.7], ['malaysia', -0.9], ['bloom', 0.5]].forEach(([picture, turn], i) => lantern(t, THINGS[11 + i][1], THINGS[11 + i][2], turn, picture));
  yield;
  wraps(t);
  lights(t);
  railings(t);
  yield* hedges(t);
  yield* bridgeRails(t);
  crystalFountain(t, 165, 1066);
  yield* pavilionNear(t);
  yield* alor(t);
  yield;
  stall(t, THINGS[14][1], THINGS[14][2], -2.3, 'noodles', [0xc8372d, 0xf3efe2], { tables: 1 });
  yield;
  stall(t, THINGS[15][1], THINGS[15][2], -0.35, 'satay', [0xb8301f, 0xf2c417], { tables: 1 });
  if (t.plain) return;
  stall(t, THINGS[16][1], THINGS[16][2], -0.35, 'coconut', [0x1f7a3d, 0xf3efe2], { tables: 0 });
  yield;
  stall(t, THINGS[17][1], THINGS[17][2], -2.85, 'lemak', [0xf2c417, 0xf3efe2], { tables: 0 });
}

// Parked motorbikes: rows behind entrance C and at the monorail.
export const BIKES = [[[-142.5, 1330.6], [-134.2, 1324.3]], [[4.2, 1300.6], [1.5, 1291.8]]];

export default {
  id: 'bukitbintang', x: -20, z: 1290, r: 190,
  // Strips without trees: [x, z, x, z, width].
  bare: [[-24, 1250, -8, 1257, 13], [-215, 1089, -248, 1143, 13], [-181, 1295, -166, 1315, 9], [-101, 1301, -140, 1331, 11], [18, 1208, -9, 1229, 12], [9, 1193, -7, 1206, 9], [-62, 1206, -54, 1226, 9], [-25, 1318, -32, 1322, 9], [-20, 1362, -15, 1380, 9], [-164, 1321, -165, 1322, 8], [4, 1290, 10, 1332, 8]],
  boards, entrances, doors, seat: 0x33363b, shell, rooms,
  // Below ground: both platforms, and with the lower one all that leads through the station.
  room: { ...room, *build(t, place) { yield* room.build(t, place); if (place.level === 0) yield* standin(t); } },
  // The pictures on the fronts of the malls, in a second sheet. Left out as long as no place has one.
  pictures: Object.keys(FRONTS).length ? FRONTS : undefined,
  *far(t) {
    yield* malls(t);
    yield* monorail(t);
    yield* bridges(t);
  },
  near,
};
