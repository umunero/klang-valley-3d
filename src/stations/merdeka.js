// Merdeka: the MRT station below Jalan Hang Jebat (KG17) and the raised LRT station Plaza Rakyat (AG8, SP8) 275 m to the
// north-west, joined by a covered link. Around them 118 Mall with the Merdeka 118 tower, Stadium Negara and Stadium Merdeka.
// Looked up on 25 December 2026, see docs/places/merdeka.md for every source. The exits stand where OpenStreetMap has them.
// Simplified: D, which really leads up inside 118 Mall, is the door of the mall on Jalan Hang Jebat, and the covered bridge from
// Plaza Rakyat to Pudu Sentral is not built. The stadiums only get their names.

import { SITES } from '../../shared/stations.js';
import { KIND } from '../world/build.js';
import { boardAcross, nameOn, pylon, signpost, standing, tactile } from './parts.js';
import { entrances } from './merdeka/entrances.js';
import { boards as hallBoards, hall, room } from './merdeka/hall.js';
import { boards as negaraBoards, negara } from './merdeka/negara.js';
import { boards as stadiumBoards, stadium } from './merdeka/stadium.js';
import { boards as walkBoards, walkway } from './merdeka/walkway.js';

const MRT = '#0b8a43', GREEN = 0x0b8a43, NIGHT = '#15181d', WHITE = '#f4f5f3';
const entrance = (letter) => ({ text: letter, sub: ['Pintu', 'Entrance'], ink: NIGHT, back: WHITE, w: 120, h: 300, tall: true });
const arm = (text, back = '#5b4636') => ({ text, back, w: 336, h: 56 });

const boards = {
  station: { text: 'Merdeka', ink: NIGHT, back: WHITE, code: ['KG17', MRT], w: 700, h: 96 },
  trains: { text: '↓  Tren MRT', sub: 'Escalator and stairs to the trains', back: MRT, w: 440, h: 120 },
  postA: entrance('A'), postB: entrance('B'), postD: entrance('D'),
  armMall: arm('118 Mall, Merdeka 118'), armNegara: arm('Stadium Negara'), armMerdeka: arm('Stadium Merdeka'), armPudu: arm('Pudu Sentral'),
  armMrt: arm('MRT Merdeka', MRT), armSchool: arm('Victoria Institution'),
  mall: { text: '118 MALL', ink: '#ffffff', back: '#3b4047', w: 700, h: 100, weight: 700 },
  negara: { text: 'STADIUM NEGARA', ink: '#ffffff', back: '#1f4e8c', w: 760, h: 90, weight: 700 },
  pudu: { text: 'PUDU SENTRAL', ink: '#ffffff', back: '#1d4f91', w: 640, h: 90, weight: 700 },
  door: { text: '118 MALL', ink: '#ffffff', back: '#3b4047', w: 520, h: 80, weight: 700 },
  merdeka: { text: 'STADIUM MERDEKA', ink: '#ffffff', back: '#8b1a1a', w: 800, h: 90, weight: 700 },
  // The ticket hall, the stadiums and the walkway to Pudu Sentral have boards of their own, in their files.
  ...hallBoards, ...negaraBoards, ...stadiumBoards, ...walkBoards,
};

const EXITS = SITES.find((s) => s.id === 'merdeka').exits.KG17;
// A place by an exit: x down the stairs (behind them is negative), z to the right of the mouth.
const byExit = (name, x, z) => {
  const e = EXITS.find((q) => q.name === name), c = Math.cos(e.a), s = Math.sin(e.a);
  return [e.x + c * x - s * z, e.z + s * x + c * z];
};

export const PAVING = [[byExit('A', -4, 0), byExit('A', -14, 0)], [byExit('B', -4, 0), byExit('B', -14, 0)]];

// Everything that stands in the way of somebody: [what, x, z, how much room it needs around it].
export const THINGS = [
  ['pylon', ...byExit('A', -7, -3.4), 0.45], ['pylon', -967.5, 1791.9, 0.45], ['pylon', ...byExit('D', -7, 3.4), 0.45],
  ['signpost', ...byExit('A', -10, -6.5), 0.2], ['signpost', ...byExit('B', -10, -4.5), 0.2],
];

function* far(t) {
  const g = (x, z) => t.ground(x, z);
  // 118 Mall, on the side of Jalan Hang Jebat where people come out of D and A.
  nameOn(t, 'mall', [-1117.2, 1731.1], [-1069.6, 1753.2], [-1100, 1800], g(-1093, 1742) + 8.5, 16, 2.3, { s: 0.5, off: 0.9, color: 0x2a2e33 });
  yield;
  // The door of the mall on Jalan Hang Jebat: a pale portal with a flat roof, where exit D comes up.
  standing(t, -1069.6, g(-1069.6, 1753.2), 1753.2, -1.14, (o) => {
    const { b } = o;
    b.use(0xd9d6cf, KIND.paint, { night: 0.5, lit: 0.04 });
    for (const k of [-1, 1]) {
      b.box(-0.4, 0.4, -0.4, 5.6, k * 4.6 - 0.45, k * 4.6 + 0.45, 'xXyYzZ');
      o.wall(-0.4, k * 4.6 - 0.45, 0.4, k * 4.6 - 0.45, -0.5, 5.6);
    }
    b.box(-0.4, 6, 5.6, 6.2, -5.2, 5.2, 'xXyYzZ');
    b.use(0x1b1e22, 0, { night: 0.2 }).box(-0.2, 0.2, -0.4, 0.05, -4.2, 4.2);
    boardAcross(o, 'door', 6.03, 5.62, 0, 3.7, 0.57, 1);
    // Mullions between the glass doors, and lamps under the roof, which weak devices go without.
    if (!o.plain) {
      b.use(0x8d959a, KIND.steel, { night: 0.5 });
      for (let i = -3; i <= 3; i++) b.box(-0.1, 0.1, -0.4, 4.2, i * 1.2 - 0.04, i * 1.2 + 0.04);
      b.use(0xfff4dc, 0, { glow: 0.9 });
      for (const k of [-3, -1, 1, 3]) b.box(k * 1.4 - 0.2, k * 1.4 + 0.2, 5.55, 5.6, -0.2, 0.2).box(2.6, 3, 5.55, 5.6, k - 0.2, k + 0.2);
    }
  });
  yield;
  nameOn(t, 'pudu', [-1113.5, 1399], [-1190.9, 1381.7], [-1190, 1350], g(-1150, 1390) + 9.5, 18, 2.2, { s: 0.5, off: 0.9, color: 0x14325a });
  yield;
  nameOn(t, 'negara', [-982.1, 1843.6], [-958.3, 1844.3], [-972, 1895], g(-970, 1844) + 6.5, 16, 1.9, { s: 0.5, off: 0.9, color: 0x14325a });
  yield;
}

function* near(t) {
  for (const line of t.plain ? [] : PAVING) {
    tactile(t, line);
    yield;
  }
  const [a, b, d, sa, sb] = THINGS;
  pylon(t, a[1], a[2], EXITS[0].a, 'postA', GREEN);
  pylon(t, b[1], b[2], EXITS[1].a, 'postB', GREEN);
  pylon(t, d[1], d[2], EXITS[2].a, 'postD', GREEN);
  yield;
  const way = (x, z) => (px, pz) => Math.atan2(pz - z, px - x);
  for (const [[, x, z], arms] of [
    [sa, [['armMall', -1190, 1830], ['armSchool', -1010, 1700], ['armPudu', -1190, 1370]]],
    ...(t.plain ? [] : [[sb, [['armNegara', -972, 1895], ['armMerdeka', -1199, 2060], ['armMall', -1190, 1830]]]]),
  ]) {
    const to = way(x, z);
    signpost(t, x, z, arms.slice(0, t.plain ? 2 : 3).map(([name, px, pz]) => [name, to(px, pz)]));
  }
}

export default {
  id: 'merdeka', x: -1090, z: 1640, r: 190,
  bare: [],
  boards, entrances, doors: [], hall, room,
  *far(t) { yield* far(t); yield* negara(t); yield* stadium(t); yield* walkway(t); },
  *near(t) { yield* near(t); },
};
