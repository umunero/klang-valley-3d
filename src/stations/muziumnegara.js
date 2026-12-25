// Muzium Negara (KG15, Kajang Line) and the towers and the museum around it. Looked up on 25 December 2026 in the pages named in
// docs/places/klsentral.md. The front of the National Museum (stair, porch, murals, roofs) is in muziumnegara/museum.js, made after
// Street View. The glass entrances and the bases of the towers are still simplified. Entrance A is south of Jalan Damansara (Q Sentral,
// Menara CIMB), B north of it, across from the National Museum. The walkway to KL Sentral starts inside the gates (entrance C, no street exit).

import { KIND } from '../world/build.js';
import { deepBoards } from './klsentral/link.js';
import { board, clad, crystal, nameOn, pylon, signpost, standing } from './parts.js';
import { boards as hallBoards, hall } from './muziumnegara/hall.js';
import { arms, jali, mural, museum } from './muziumnegara/museum.js';

const MRT = '#0b8a43', GREEN = 0x0b8a43, NIGHT = '#15181d', WHITE = '#f4f5f3';
const entrance = (letter) => ({ text: letter, sub: ['Pintu', 'Entrance'], ink: NIGHT, back: WHITE, w: 120, h: 300, tall: true });

const boards = {
  station: { text: 'Muzium Negara', ink: NIGHT, back: WHITE, code: ['KG15', MRT], w: 700, h: 96 },
  trains: { text: '↓  Tren MRT', sub: 'Escalator, stairs and lift to the trains', back: MRT, w: 440, h: 120 },
  postA: entrance('A'), postB: entrance('B'),
  exits: { w: 680, h: 160, back: '#22262b', weight: 600, lines: [['A', 'Q Sentral, Menara CIMB, St. Regis'], ['B', 'National Museum']] },
  // The museum, after Street View: long murals in earth tones, the dark screens in the porch, the round coat of arms on the gable.
  muralHistory: { paint: mural(11), w: 1020, h: 96 }, muralCrafts: { paint: mural(29), w: 1020, h: 96 },
  jali: { paint: jali, w: 480, h: 410 }, arms: { paint: arms, w: 128, h: 128 },
  locoNumber: { text: '321.01', ink: '#f2d27a', back: '#1c1d1f', w: 160, h: 56, weight: 700 },
  qsentral: { text: 'Q SENTRAL', ink: '#ffffff', back: '#2b3036', w: 340, h: 80, weight: 700 },
  cimb: { text: 'MENARA CIMB', ink: '#ffffff', back: '#7a1f2b', w: 340, h: 80, weight: 700 },
  hilton: { text: 'HILTON', ink: '#ffffff', back: '#1f3f73', w: 340, h: 80, weight: 700 },
  meridien: { text: 'LE MERIDIEN', ink: '#ffffff', back: '#3a2a22', w: 340, h: 80, weight: 700 },
  armMrt: { text: 'MRT Muzium Negara', back: MRT, w: 336, h: 56 }, armSentral: { text: 'KL Sentral', back: '#5b4636', w: 336, h: 56 },
  armMuseum: { text: 'Muzium Negara', back: '#5b4636', w: 336, h: 56 }, armQ: { text: 'Q Sentral', back: '#5b4636', w: 336, h: 56 },
  // In the hall below ground.
  ...hallBoards,
  // On the way to KL Sentral, below ground.
  ...deepBoards,
};

const names = { name: 'station', down: 'trains' };
// A lift in glass beside the stairs of entrance B, to the street and the museum.
function lift({ b, g, plain }, x0, x1, z0, z1, top) {
  b.use(0x2d2e31, KIND.tile, { night: 0.4 }).box(x0, x1, -0.4, 0.15, z0, z1);
  b.use(0xb7bcbf, KIND.steel, { night: 0.5 });
  for (const x of [x0, x1]) for (const z of [z0, z1]) b.box(x - 0.05, x + 0.05, 0, top, z - 0.05, z + 0.05, 'xXzZ');
  b.box(x0 - 0.1, x1 + 0.1, top, top + 0.12, z0 - 0.1, z1 + 0.1);
  g.use(0xa9c8d0, KIND.glass, { glow: 0.05 });
  const sides = plain ? [[x1, z0, x1, z1]] : [[x0, z0, x1, z0], [x1, z0, x1, z1], [x0, z1, x1, z1]];
  for (const [ax, az, cx, cz] of sides) g.face([[ax, 0.1, az], [cx, 0.1, cz], [cx, top, cz], [ax, top, az]]);
}

const entrances = {
  stone: 0x2d2e31,
  A: { w: 2.3, build: (t) => crystal(t, { x0: -5.3, x1: 14, w: 2.3, h0: 4.5, h1: 3.6, ...names, high: t.high }) },
  B: {
    w: 2.5,
    build(t) {
      // Glass roof, so that the museum can be seen through it; the lift stands beside it.
      crystal(t, { x0: -5.4, x1: 15, w: 2.5, h0: 4.6, h1: 3.6, slant: 0.25, ...names, high: t.high });
      lift(t, -3.2, -0.8, 3.6, 5.6, 3.2);
    },
  },
};

// World places of the entrances (OpenStreetMap): [x, z, the way the stairs lead down].
export const LOCO = [-2606, 2224]; // east of the museum, as Street View shows (October 2018), a few metres north of the first guess, where there is room
const ENTRY = { A: [-2625.47, 2316.7, 6.18], B: [-2656.35, 2258.76, -0.06] };
const at = ([x, z, a], u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v];

// The posts at the entrances and the signposts beside them: [what, x, z, room it needs].
export const THINGS = [
  ['pylon', ...at(ENTRY.A, -7, 4.2), 0.45], ['pylon', ...at(ENTRY.B, -7, 4.2), 0.45],
  ['signpost', ...at(ENTRY.A, -9, -4), 0.2], ['signpost', ...at(ENTRY.B, -9, -4), 0.2],
];

function* far(t) {
  const at0 = (x, z, up) => t.ground(x, z) + up;
  yield* museum(t);
  // Neutral fronts at the foot of the towers: their real look is not known (see the notes).
  const foot = (line, inside, glass) => {
    const g = line.reduce((m, [x, z]) => Math.min(m, t.ground(x, z)), Infinity);
    clad(t, line, inside, g - 0.4, [
      { to: g + 4, color: 0x8d8a84, kind: KIND.stone, night: 0.6 },
      { to: g + 12, color: glass, kind: KIND.panel, night: 0.5, lit: 0.1, glow: 0.12, out: 0.1 },
      { to: g + 13, color: 0xd9d9d6, kind: KIND.paint, night: 0.4, out: 0.3 },
    ], { panel: 5, off: 0.1 });
  };
  foot([[-2738.6, 2346.1], [-2675.2, 2335.2], [-2667.8, 2333.9], [-2622.3, 2326]], [-2670, 2350], 0x5d7684);
  foot([[-2807.7, 2360.5], [-2757.3, 2352.1]], [-2780, 2375], 0x5d7684);
  yield;
  // Towers on the walkway, with their names where the way from the station passes.
  nameOn(t, 'qsentral', [-2667.8, 2333.9], [-2622.3, 2326], [-2670, 2350], at0(-2645, 2330, 12), 16, 3.3, { off: 0.4 });
  nameOn(t, 'cimb', [-2807.7, 2360.5], [-2757.3, 2352.1], [-2780, 2375], at0(-2780, 2356, 12), 16, 3.3, { off: 0.4 });
  nameOn(t, 'meridien', [-2796.8, 2451.8], [-2782.4, 2443.9], [-2785, 2456], at0(-2790, 2448, 70), 14, 3, { off: 0.4 });
  nameOn(t, 'hilton', [-2912.9, 2513.9], [-2880.2, 2496.1], [-2895, 2514], at0(-2896, 2505, 70), 14, 3, { off: 0.4 });
}

// A steam locomotive on a short piece of track, east of the museum: green with a yellow stripe, the number 321.01 on the cab
// (Street View, October 2018). The museum has more of them in a row behind it; one is enough here. Its front looks west.
function locomotive(t) {
  standing(t, LOCO[0], t.ground(...LOCO), LOCO[1], 0, (o) => {
    const { b, g } = o, GREEN_L = 0x1f6b3a, BLACK = 0x1c1d1f, YELLOW_L = 0xe5b81b, BRASS = 0xb08a2e;
    // The track: rails on sleepers.
    b.use(0x3b2f27, KIND.tile, { night: 0.3 });
    for (let x = -8.2; x < 8.3; x += 0.75) b.box(x - 0.13, x + 0.13, 0.02, 0.16, -1.2, 1.2);
    b.use(0x74777a, KIND.steel, { night: 0.5 });
    for (const k of [-1, 1]) b.box(-8.4, 8.4, 0.16, 0.28, k * 0.72 - 0.04, k * 0.72 + 0.04);
    // The frame, the wheels and their rods.
    b.use(BLACK, KIND.steel, { night: 0.4 }).box(-5.4, 5.4, 0.55, 1.0, -0.78, 0.78);
    for (const [x, r] of [[-4.5, 0.36], [-3.5, 0.36], [-1.5, 0.66], [0.3, 0.66], [2.1, 0.66]]) for (const k of [-1, 1]) b.tube([x, r, k * 0.9], [x, r, k * 0.96], r, r, 14);
    b.use(0x8d959a, KIND.steel, { night: 0.5 });
    for (const k of [-1, 1]) b.beam([-1.5, 0.66, k * 1.0], [2.1, 0.66, k * 1.0], 0.05, 0.05);
    // The boiler, with the yellow stripe along it, and the black smokebox with its door.
    b.use(GREEN_L, KIND.paint, { night: 0.5 }).tube([-4.0, 1.95, 0], [2.6, 1.95, 0], 0.96, 0.96, 16);
    b.use(YELLOW_L, KIND.paint, { night: 0.6 });
    for (const k of [-1, 1]) b.box(-4.0, 2.6, 1.9, 1.99, k * 0.96 - 0.015, k * 0.96 + 0.015, k > 0 ? 'Z' : 'z');
    for (const x of [-2.6, -0.4, 1.6]) b.tube([x, 1.95, 0], [x + 0.1, 1.95, 0], 0.98, 0.98, 16, false);
    b.use(BLACK, KIND.steel, { night: 0.4 }).tube([-5.3, 1.95, 0], [-4.0, 1.95, 0], 0.96, 0.96, 16);
    b.use(0x2a2c2f, KIND.steel, { night: 0.3 }).tube([-5.31, 1.95, 0], [-5.3, 1.95, 0], 0.78, 0.78, 16);
    // The chimney, the dome and the sand box on top.
    b.use(BLACK, KIND.steel, { night: 0.4 }).tube([-4.8, 2.8, 0], [-4.8, 3.55, 0], 0.3, 0.46, 12);
    b.use(BRASS, KIND.gold, { night: 0.5 }).tube([-1.2, 2.85, 0], [-1.2, 3.4, 0], 0.4, 0.3, 12);
    b.use(GREEN_L, KIND.paint, { night: 0.5 }).tube([0.7, 2.85, 0], [0.7, 3.25, 0], 0.32, 0.26, 10);
    // The cab, with a roof, and the red buffer beam at the front.
    b.use(GREEN_L, KIND.paint, { night: 0.5 });
    for (const k of [-1, 1]) b.box(2.6, 5.4, 0.85, 3.15, k * 1.1 - 0.05, k * 1.1 + 0.05, k > 0 ? 'Z' : 'z');
    b.box(5.3, 5.4, 0.85, 3.15, -1.1, 1.1, 'X').box(2.6, 5.4, 0.8, 0.9, -1.1, 1.1, 'Y');
    b.use(0x2a2c2f, KIND.paint, { night: 0.4 }).box(2.5, 5.6, 3.15, 3.32, -1.3, 1.3);
    g.use(0x6f8794, KIND.glass, { glow: 0.02 });
    for (const k of [-1, 1]) g.face(k > 0 ? [[3.0, 2.0, 1.16], [4.5, 2.0, 1.16], [4.5, 2.9, 1.16], [3.0, 2.9, 1.16]] : [[4.5, 2.0, -1.16], [3.0, 2.0, -1.16], [3.0, 2.9, -1.16], [4.5, 2.9, -1.16]]);
    b.use(0x9b1b1b, KIND.paint, { night: 0.5 }).box(-5.9, -5.55, 0.6, 1.15, -1.25, 1.25);
    b.use(0x8d959a, KIND.steel, { night: 0.5 });
    for (const k of [-1, 1]) b.tube([-5.9, 0.88, k * 0.85], [-6.3, 0.88, k * 0.85], 0.1, 0.17, 8);
    board(o, 'locoNumber', [[3.1, 1.15, 1.17], [4.4, 1.15, 1.17], [4.4, 1.6, 1.17], [3.1, 1.6, 1.17]]);
    board(o, 'locoNumber', [[4.4, 1.15, -1.17], [3.1, 1.15, -1.17], [3.1, 1.6, -1.17], [4.4, 1.6, -1.17]]);
    o.wall(-6, -1.3, 5.6, -1.3, -0.5, 3.5); o.wall(-6, 1.3, 5.6, 1.3, -0.5, 3.5); o.wall(-6, -1.3, -6, 1.3, -0.5, 3.5); o.wall(5.6, -1.3, 5.6, 1.3, -0.5, 3.5);
  });
}

function* near(t) {
  const to = (x, z, px, pz) => Math.atan2(pz - z, px - x);
  const [pa, pb, sa, sb] = THINGS;
  pylon(t, pa[1], pa[2], ENTRY.A[2], 'postA', GREEN);
  pylon(t, pb[1], pb[2], ENTRY.B[2], 'postB', GREEN);
  yield;
  signpost(t, sa[1], sa[2], [['armMrt', to(sa[1], sa[2], ...at(ENTRY.A, 0, 0))], ['armSentral', to(sa[1], sa[2], -2740, 2560)], ['armQ', to(sa[1], sa[2], -2678, 2351)], ['armMuseum', to(sa[1], sa[2], -2692, 2233)]]);
  yield;
  signpost(t, sb[1], sb[2], [['armMrt', to(sb[1], sb[2], ...at(ENTRY.B, 0, 0))], ['armMuseum', to(sb[1], sb[2], -2692, 2233)]]);
  yield;
  if (t.plain) return;
  locomotive(t);
}

export default {
  id: 'muziumnegara', x: -2720, z: 2370, r: 200,
  bare: [],
  boards, entrances, hall, seat: 0x33363b, far, near,
  // The shaft over the escalators at the platform: the white of the ceiling, not the blue-grey of the usual station, so that it does not look like a closed
  // wall. (`inside.stairs` is read once the branch `roof-light` is in; before that it does nothing.)
  inside: { stairs: 0xeef0ef },
};
