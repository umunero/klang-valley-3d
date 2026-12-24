// Muzium Negara (KG15, Kajang Line) and the towers and the museum around it. Looked up on 25 December 2026 in the pages named in
// docs/places/klsentral.md. No photo or Street View could be opened here, so the colours of the glass entrances, the
// murals and the roofs are simplified. Entrance A is south of Jalan Damansara (Q Sentral, Menara CIMB), B north of it, across from the
// National Museum. The walkway to KL Sentral starts inside the gates (entrance C, no street exit).

import { KIND } from '../world/build.js';
import { UP, flat, mix } from '../world/fronts.js';
import { board, boardAcross, clad, crystal, nameOn, pylon, signpost, standing } from './parts.js';

const MRT = '#0b8a43', GREEN = 0x0b8a43, NIGHT = '#15181d', WHITE = '#f4f5f3';
const entrance = (letter) => ({ text: letter, sub: ['Pintu', 'Entrance'], ink: NIGHT, back: WHITE, w: 120, h: 300, tall: true });

// Simplified mosaics: the two big murals on the front of the museum show Malay history and crafts, in flat bright pieces.
function mosaic(seed, colours) {
  return (g, w, h) => {
    let n = seed;
    const next = () => (n = (n * 16807) % 2147483647) / 2147483647;
    g.fillStyle = colours[0];
    g.fillRect(0, 0, w, h);
    const cell = h / 14;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        g.fillStyle = colours[1 + Math.floor(next() * (colours.length - 1))];
        g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
  };
}

const boards = {
  station: { text: 'Muzium Negara', ink: NIGHT, back: WHITE, code: ['KG15', MRT], w: 700, h: 96 },
  trains: { text: '↓  Tren MRT', sub: 'Escalator, stairs and lift to the trains', back: MRT, w: 440, h: 120 },
  postA: entrance('A'), postB: entrance('B'),
  exits: { w: 680, h: 160, back: '#22262b', weight: 600, lines: [['A', 'Q Sentral, Menara CIMB, St. Regis'], ['B', 'National Museum']] },
  museum: { text: 'MUZIUM NEGARA', sub: 'National Museum', ink: '#f6e7b4', back: '#5b3b22', w: 508, h: 96, weight: 700 },
  muralHistory: { paint: mosaic(11, ['#1d4f91', '#c8372d', '#f2c417', '#f3efe2', '#0f6b4f', '#1d4f91']), w: 508, h: 200 },
  muralCrafts: { paint: mosaic(29, ['#8d1f16', '#f2c417', '#1d4f91', '#f3efe2', '#d98a12', '#8d1f16']), w: 508, h: 200 },
  qsentral: { text: 'Q SENTRAL', ink: '#ffffff', back: '#2b3036', w: 340, h: 80, weight: 700 },
  cimb: { text: 'MENARA CIMB', ink: '#ffffff', back: '#7a1f2b', w: 340, h: 80, weight: 700 },
  hilton: { text: 'HILTON', ink: '#ffffff', back: '#1f3f73', w: 340, h: 80, weight: 700 },
  meridien: { text: 'LE MERIDIEN', ink: '#ffffff', back: '#3a2a22', w: 340, h: 80, weight: 700 },
  armMrt: { text: 'MRT Muzium Negara', back: MRT, w: 336, h: 56 }, armSentral: { text: 'KL Sentral', back: '#5b4636', w: 336, h: 56 },
  armMuseum: { text: 'Muzium Negara', back: '#5b4636', w: 336, h: 56 }, armQ: { text: 'Q Sentral', back: '#5b4636', w: 336, h: 56 },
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
export const LOCO = [-2733, 2262];
const ENTRY = { A: [-2625.47, 2316.7, 6.18], B: [-2656.35, 2258.76, -0.06] };
const at = ([x, z, a], u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v];

// The posts at the entrances and the signposts beside them: [what, x, z, room it needs].
export const THINGS = [
  ['pylon', ...at(ENTRY.A, -7, 4.2), 0.45], ['pylon', ...at(ENTRY.B, -7, 4.2), 0.45],
  ['signpost', ...at(ENTRY.A, -9, -4), 0.2], ['signpost', ...at(ENTRY.B, -9, -4), 0.2],
];

// A Rumah Gadang roof with horns over the middle of the museum, simplified: two layers of a steep gable with up-curved ends.
function* roof(t, x0, x1, z0, z1, y) {
  const { b, plain } = t, rid = (z0 + z1) / 2;
  for (const [i, k] of (plain ? [0] : [0, 1]).entries()) {
    const w = (x1 - x0) * (1 - 0.18 * i) / 2, d = (z1 - z0) * (1 - 0.15 * i) / 2, c = (x0 + x1) / 2, base = y + i * 3.6, top = base + 4.2;
    b.use(i ? 0x4a2f1c : 0x6a3b22, KIND.paint, { night: 0.4 });
    for (const s of [-1, 1]) {
      const p = [[c - w, base, rid + s * d], [c + w, base, rid + s * d], [c + w + 2.2, top + 1.6, rid], [c - w - 2.2, top + 1.6, rid]];
      flat(b, s > 0 ? p : [...p].reverse(), [0, d / 4.2, s * 1]);
    }
    for (const e of [-1, 1]) {
      const x = c + e * w;
      flat(b, [[x, base, rid - d], [x, base, rid + d], [x + e * 2.2, top + 1.6, rid]], [e, 0, 0]);
    }
    void k;
    yield;
  }
}

function* far(t) {
  const { b } = t, y = (x, z) => t.ground(x, z);
  // The museum: two murals on the front, the name over the porch, a roof with horns.
  const at0 = (x, z, up) => y(x, z) + up;
  nameOn(t, 'muralHistory', [-2745.8, 2246.1], [-2697.3, 2245.2], [-2720, 2235], at0(-2720, 2246, 3), 40, 6.6, { s: 0.5, off: 0.15 });
  nameOn(t, 'muralCrafts', [-2683.8, 2245.3], [-2637.6, 2244.4], [-2660, 2235], at0(-2660, 2245, 3), 40, 6.6, { s: 0.5, off: 0.15 });
  nameOn(t, 'museum', [-2697.3, 2248.7], [-2683.7, 2248.5], [-2690, 2235], at0(-2690, 2248, 7.4), 11, 1.6, { off: 0.3 });
  yield;
  // The porch: low steps and a row of columns in front of the middle of the facade.
  {
    const { b, plain } = t, z = 2249.4, g = y(-2690, z), n = plain ? 3 : 7;
    b.use(0xb9b6ae, KIND.stone, { night: 0.4 }).box(-2699, -2681, g - 0.3, g + 0.35, z, z + 2.2, 'xXYz').box(-2698, -2682, g + 0.35, g + 0.7, z, z + 1.2, 'xXYz');
    b.use(0xe4e0d4, KIND.paint, { night: 0.5 });
    for (let i = 0; i < n; i++) { const x = mix(-2696.6, -2684.4, i / (n - 1)); b.tube([x, g + 0.7, 2249], [x, g + 7, 2249], 0.3, 0.3, plain ? 6 : 10, false); }
    b.box(-2697.4, -2683.6, g + 7, g + 7.4, 2248.6, 2249.5);
  }
  yield;
  yield* roof(t, -2716, -2664, 2221, 2244, y(-2690, 2232) + 11.2);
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
  void b;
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
  // A low wall of dark stone and grass, where the front of the museum meets the pavement.
  const { b } = t, z0 = 2252;
  for (const [x0, x1] of [[-2745, -2700], [-2682, -2640]]) {
    const ya = t.ground(x0, z0), yb = t.ground(x1, z0), low = Math.min(ya, yb) - 0.3;
    b.use(0x4b4f52, KIND.tile, { night: 0.4 }).box(x0, x1, low, Math.max(ya, yb) + 0.35, z0, z0 + 0.3);
    t.wall(x0, z0 + 0.15, x1, z0 + 0.15, low, low + 2);
  }
  // A steam locomotive on a short piece of track: the museum keeps one among its outdoor exhibits. Where exactly is not known.
  standing(t, LOCO[0], t.ground(...LOCO), LOCO[1], 0, (o) => {
    const { b } = o;
    b.use(0x2a2c2f, KIND.steel, { night: 0.5 }).box(-6, 6, 0.05, 0.22, -0.8, 0.8).box(-6.4, 6.4, 0, 0.1, -0.95, -0.85).box(-6.4, 6.4, 0, 0.1, 0.85, 0.95);
    b.tube([-3.4, 1.85, 0], [2.8, 1.85, 0], 0.95, 0.95, 14);
    b.use(0x7a1f1a, KIND.paint, { night: 0.5 }).box(2.8, 5.2, 0.4, 3.2, -1.05, 1.05).box(2.6, 5.4, 3.2, 3.4, -1.2, 1.2);
    b.use(0x2a2c2f, KIND.steel, { night: 0.5 }).tube([-3, 2.8, 0], [-3, 3.9, 0], 0.32, 0.45, 10).tube([-0.6, 2.8, 0], [-0.6, 3.3, 0], 0.4, 0.4, 10);
    for (const x of [-3.2, -1.7, -0.2, 1.3]) for (const k of [-1, 1]) b.tube([x, 0.62, k * 0.98], [x, 0.62, k * 1.02], 0.62, 0.62, 12);
    o.wall(-6, -1, 6, -1, -0.5, 3.5); o.wall(-6, 1, 6, 1, -0.5, 3.5); o.wall(-6, -1, -6, 1, -0.5, 3.5); o.wall(6, -1, 6, 1, -0.5, 3.5);
  });
  void UP; void mix; void board; void boardAcross;
}

export default {
  id: 'muziumnegara', x: -2720, z: 2370, r: 200,
  bare: [],
  boards, entrances, seat: 0x33363b, far, near,
};
