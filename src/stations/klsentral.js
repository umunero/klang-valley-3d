// KL Sentral: the Kelana Jaya Line (KJ15), KLIA Transit (KT1) and the KL Monorail (MR1), with the main hall, NU Sentral between
// them and the towers and hotels along the walkway to Muzium Negara (see muziumnegara.js). Looked up on 25 December 2026 in the
// pages named in docs/places/klsentral.md; no photo or Street View could be opened, so shapes and colours are simplified and
// the real signs are not known. No KTM, although its trains stop in the same building.

import { KIND } from '../world/build.js';
import { boardAcross, busStop, clad, motorbikes, nameOn, pylon, signpost } from './parts.js';

const MONO = '#5fa52a', SLATE = '#2b3036';
// Colours seen in Street View, Jalan Stesen Sentral, March 2024 (see docs/handover/klsentral.md): the building beside the road is clad in
// pink-brown granite with rows of arches (its name is not known); the NU Sentral podium is dark grey louvres in front of glass.
const GRANITE = 0xc2a395, ARCH = 0x7d6a64, LOUVRE = 0x3b4046;

const boards = {
  hall: { text: 'KL SENTRAL', ink: '#ffffff', back: '#2f3a46', w: 508, h: 96, weight: 700 },
  nu: { text: 'NU SENTRAL', ink: '#ffffff', back: '#1f2430', w: 508, h: 96, weight: 700 },
  parkson: { text: 'PARKSON', ink: '#ffffff', back: '#3b3f46', w: 340, h: 72, weight: 600 },
  allianz: { text: 'MENARA ALLIANZ SENTRAL', ink: '#ffffff', back: '#1d4f91', w: 508, h: 64, weight: 700 },
  tower: { text: 'NU TOWER 2', ink: '#ffffff', back: SLATE, w: 340, h: 72, weight: 700 },
  mono: { text: 'KL Sentral', ink: '#ffffff', back: MONO, code: ['MR1', '#2f6b12'], w: 600, h: 88 },
  postMono: { text: 'M', sub: ['Monorel', 'Monorail'], ink: '#ffffff', back: MONO, w: 120, h: 300, tall: true },
  armMono: { text: 'Monorail', back: '#5a9a10', w: 336, h: 56 }, armNu: { text: 'NU Sentral', back: '#5b4636', w: 336, h: 56 },
  armSentral: { text: 'KL Sentral', back: '#5b4636', w: 336, h: 56 }, armKlia: { text: 'KLIA Transit', back: '#17607a', w: 336, h: 56 },
  armMrt: { text: 'MRT Muzium Negara', back: '#0b8a43', w: 336, h: 56 }, armLrt: { text: 'LRT Kelana Jaya', back: '#b0176a', w: 336, h: 56 },
  busSentral: { text: 'KL Sentral / Jalan Tun Sambanthan', back: '#1d4f91', w: 508, h: 54 },
  bus: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
};

// Where the monorail stands, as in the data of the trains (src/transit data, MR1). The test compares them.
export const MONO_AT = { x: -2637.2, z: 2785.56, tx: 0.68324, tz: 0.7302 };
const at = (u, v) => [MONO_AT.x + MONO_AT.tx * u - MONO_AT.tz * v, MONO_AT.z + MONO_AT.tz * u + MONO_AT.tx * v];

// Things that stand in the open place around the monorail: [what, x, z, room it needs].
export const THINGS = [
  ['signpost', -2648, 2770, 0.2], ['pylon', -2640, 2775, 0.45], ['stop', -2667, 2789, 1],
];
// Rows of parked motorbikes under the monorail: klia2 says they stand in the open space under the station.
export const BIKES = [[at(-16, 7), at(-4, 7)], [at(6, 7), at(16, 7)]];

// The building of pink-brown granite with rows of arches, next to the road (22.6 m high on the map): its four walls from the ground to
// the top in bands: a dark base, then granite and a dark slit for each floor, so that from far away the rows of arches show.
function arches(t) {
  const ring = [[-2735.2, 2620.5], [-2694.9, 2598.9], [-2676.6, 2632.6], [-2717.1, 2654.4]], base = ring.reduce((m, [x, z]) => m + t.ground(x, z), 0) / ring.length;
  const low = ring.reduce((m, [x, z]) => Math.min(m, t.ground(x, z)), Infinity), top = base + 22.7, bands = [{ to: low + 5, color: ARCH, night: 0.5, lit: 0.1, glow: 0.1 }];
  for (let y = low + 5; y < top - 0.05; y += 3.2) {
    bands.push({ to: Math.min(y + 2.3, top), color: GRANITE, kind: KIND.stone, night: 0.45, out: 0.06 }, { to: Math.min(y + 3.2, top), color: ARCH, night: 0.3, glow: 0.14 });
  }
  clad(t, [...ring, ring[0]], [-2706, 2627], low - 0.4, bands, { panel: 6, off: 0.12 });
}

function* far(t) {
  const up = (x, z, y) => t.ground(x, z) + y;
  // Fronts at the foot of the big buildings. The main hall: pink-brown granite below, as the building next to it. NU Sentral: dark louvres.
  const foot = (line, inside, glass, stone = 0x8d8a84, kind = KIND.panel) => {
    const y = line.reduce((m, [x, z]) => Math.min(m, t.ground(x, z)), Infinity);
    clad(t, line, inside, y - 0.4, [
      { to: y + 3.6, color: stone, kind: KIND.stone, night: 0.6 },
      { to: y + 10, color: glass, kind, night: 0.5, lit: 0.1, glow: 0.12, out: 0.1 },
      { to: y + 11, color: 0xd9d9d6, kind: KIND.paint, night: 0.4, out: 0.3 },
    ], { panel: 5, off: 0.1 });
  };
  foot([[-2727.7, 2660], [-2855.5, 2728.6]], [-2800, 2677], 0x6f8794, GRANITE);
  foot([[-2873.9, 2694.8], [-2745.8, 2626.1]], [-2800, 2677], 0x6f8794, GRANITE);
  yield;
  arches(t);
  yield;
  foot([[-2692.7, 2698], [-2658.8, 2667.4], [-2681.4, 2643.3]], [-2720, 2690], LOUVRE, 0x8a8985, KIND.louver);
  // The main hall, on its long sides.
  nameOn(t, 'hall', [-2873.9, 2694.8], [-2745.8, 2626.1], [-2800, 2677], up(-2800, 2660, 15), 24, 4.5, { s: 0.45, off: 0.5 });
  nameOn(t, 'hall', [-2727.7, 2660], [-2855.5, 2728.6], [-2800, 2677], up(-2790, 2695, 15), 24, 4.5, { s: 0.5, off: 0.5 });
  yield;
  // NU Sentral: towards the street and the monorail, and on the side of the shopping floors.
  nameOn(t, 'nu', [-2692.7, 2698], [-2658.8, 2667.4], [-2720, 2690], up(-2675, 2683, 14), 22, 4.2, { s: 0.5, off: 0.5 });
  nameOn(t, 'parkson', [-2733.1, 2734.2], [-2773.8, 2770.8], [-2770, 2725], up(-2753, 2752, 14), 16, 3.4, { s: 0.5, off: 0.5 });
  yield;
  // The towers on top: Menara Allianz Sentral and NU Tower 2.
  nameOn(t, 'allianz', [-2804, 2829.3], [-2768.3, 2796.3], [-2786, 2815], up(-2786, 2813, 85), 30, 2.7, { s: 0.5, off: 0.5 });
  nameOn(t, 'tower', [-2831.2, 2800.1], [-2805.6, 2777.3], [-2810, 2800], up(-2818, 2789, 85), 16, 3.2, { s: 0.5, off: 0.5 });
  yield;
  // An open place under the monorail with a concrete floor and a low wall, so that it does not look like a field.
  if (t.plain) return;
  const { b } = t;
  b.use(0xb9b6ae, KIND.concrete, { night: 0.3 });
  for (const [u0, u1] of [[-18, -9], [-5, 5], [9, 18]]) {
    const p = [at(u0, 12), at(u1, 12), at(u1, 13), at(u0, 13)].map(([x, z]) => [x, t.ground(x, z) + 0.05, z]);
    b.face(p, [0, 1, 0]);
  }
}

function* near(t) {
  const [s, p, stop] = THINGS;
  const to = (x, z, px, pz) => Math.atan2(pz - z, px - x);
  signpost(t, s[1], s[2], [
    ['armMono', to(s[1], s[2], ...at(0, 0))], ['armNu', to(s[1], s[2], -2690, 2700)], ['armSentral', to(s[1], s[2], -2780, 2650)],
    ['armKlia', to(s[1], s[2], -2780, 2650)], ['armMrt', to(s[1], s[2], -2695, 2298)],
  ]);
  yield;
  pylon(t, p[1], p[2], Math.atan2(MONO_AT.tz, MONO_AT.tx), 'postMono', 0x5fa52a);
  yield;
  busStop(t, stop[1], stop[2], -2.6, 'busSentral', { buses: 'bus' });
  yield;
  motorbikes(t, ...BIKES[0]);
  yield;
  if (!t.plain) motorbikes(t, ...BIKES[1]);
  void boardAcross;
}

// The way on foot from Muzium Negara, see src/transit/walks/klsentral.js: inside the main building it has no windows and no columns. The
// columns of the walkway keep clear of the two streets below it.
const inside = { windows: null, posts: [] };
const walk = {
  legs: {
    walkway: { posts: [4.5, 25.5, 38.5, 52.5, 65.5, 84.5, 98.5, 112.5, 137.5] },
    entrance: inside, 'main hall': inside, arcade: inside, corner: inside, 'stairs to the LRT': inside, gates: inside,
  },
};

export default {
  id: 'klsentral', x: -2730, z: 2705, r: 200,
  bare: [],
  boards, seat: 0x33363b, far, near, walk,
};
