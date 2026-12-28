// Merdeka: the MRT station below Jalan Hang Jebat (KG17) and the raised LRT station Plaza Rakyat (AG8, SP8) 275 m to the
// north-west, joined by a covered link. Around them 118 Mall with the Merdeka 118 tower, Stadium Negara and Stadium Merdeka.
// Looked up on 25 December 2026, see docs/places/merdeka.md for every source. The exits stand where OpenStreetMap has them.
// Simplified: D, which really leads up inside 118 Mall, is the door of the mall on Jalan Hang Jebat (see merdeka/entrances.js); the hall
// is one level (merdeka/hall.js, its shape in merdeka/plan.js). Built in their own files: the stadiums (merdeka/negara.js,
// merdeka/stadium.js) and the covered walkway from Plaza Rakyat to Pudu Sentral (merdeka/walkway.js). The way on foot between the two
// stations, all of it behind the gates: src/transit/walks/plazarakyat.js, its look in merdeka/link.js.

import { SITES } from '../../shared/stations.js';
import { KIND } from '../world/build.js';
import { clad, nameOn, pylon, signpost, tactile } from './parts.js';
import { entrances } from './merdeka/entrances.js';
import { boards as hallBoards, hall, room } from './merdeka/hall.js';
import { boards as linkBoards, walk } from './merdeka/link.js';
import { boards as negaraBoards, negara } from './merdeka/negara.js';
import { boards as stadiumBoards, stadium } from './merdeka/stadium.js';
import { WALKWAY, boards as walkBoards, walkway } from './merdeka/walkway.js';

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
  pudu: { text: 'PUDU SENTRAL', ink: '#ffffff', back: '#1d4f91', w: 640, h: 90, weight: 700 },
  door: { text: '118 MALL', ink: '#ffffff', back: '#3b4047', w: 520, h: 80, weight: 700 },
  // The ticket hall, the way to the LRT, the stadiums and the walkway to Pudu Sentral have boards of their own, in their files.
  ...hallBoards, ...linkBoards, ...negaraBoards, ...stadiumBoards, ...walkBoards,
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
  ['pylon', ...byExit('A', -7, -3.4), 0.45], ['pylon', -967.5, 1791.9, 0.45], ['pylon', ...byExit('D', -10.2, 4.3), 0.45],
  ['signpost', ...byExit('A', -10, -6.5), 0.2], ['signpost', ...byExit('B', -10, -4.5), 0.2],
];

// 118 Mall and Pudu Sentral: blocks of the map in the style "mall" (118 Mall) and a block of 27.7 m next to it (Pudu Sentral). The city paints made-up
// shops on the ground floor of such a wall, and made-up signs and posters up to 18.7 m above the floor (src/world/facade.js, style 10, 5.4 m a storey):
// names like a hardware shop or a nasi lemak stall that are not in the real building. No real front is known (the last picture of 118 Mall, Street
// View of June 2024, shows it still under building behind hoardings and scaffolding; Pudu Sentral was not looked up), so nothing of that is shown: a plain
// front of pale stone panels stands 0.5 m before every wall, from the ground to above the highest sign.
const MALL = [[-1117.2, 1731.1], [-1069.6, 1753.2], [-1013.9, 1777.1], [-1015.6, 1802.6], [-1068.1, 1931.6], [-1092.5, 1943.7], [-1174.3, 1915.3], [-1207.7, 1886.6], [-1152.4, 1746.7], [-1117.2, 1731.1]];
// The three blocks of Pudu Sentral, from the east: the main one (137.8 m x 46 m) and two narrow ones at its west end.
const PUDU = [
  [[[-1113.5, 1399], [-1248, 1368.9], [-1235.4, 1324.3], [-1104.5, 1353.3], [-1113.5, 1399]], [-1175.4, 1361.4]],
  [[[-1248, 1368.8], [-1257.4, 1366.2], [-1242.9, 1322.6], [-1235.4, 1324.3], [-1248, 1368.8]], [-1246, 1345]],
  [[[-1257.4, 1366.2], [-1266.6, 1363.2], [-1249.4, 1321.2], [-1242.9, 1322.6], [-1257.4, 1366.2]], [-1254.5, 1343.5]],
];
const FRONT_SIGNS = 19.2, FRONT_OFF = 0.5;

// The door of 118 Mall, where exit D comes up: from the one to the other end of it on the wall, and how high it is.
const DOOR = { ends: [[3.15, 5.3], [-3.15, 5.3]].map(([k, l]) => byExit('D', -l, k)), high: 6.1 };

// door: an opening in the wall between the first two corners of the ring, or none.
function plainFront(t, ring, inside, door) {
  // As the city does it: the floor is half way between the lowest and the highest ground at the corners.
  const ground = ring.slice(1).map(([x, z]) => t.ground(x, z)), low = Math.min(...ground), floor = (low + Math.max(...ground)) / 2;
  const base = { to: floor + 0.9, color: 0x77746d, kind: KIND.stone, night: 0.3 };
  const panels = (to) => ({ to, color: (n) => (n % 2 ? 0xd6d1c6 : 0xcfcabf), kind: KIND.panel, night: 0.3, lit: 0.02 }), top = floor + FRONT_SIGNS;
  if (!door) return clad(t, ring, inside, low - 0.6, [base, panels(top)], { panel: 4.8, off: FRONT_OFF });
  // Around the building from one end of the door to the other, and over the door. Both begin at the same end, so the panels fit.
  const [from, to] = door.ends, line = [to, ...ring.slice(1), from], lintel = t.ground(...byExit('D', 0, 0)) + door.high;
  clad(t, line, inside, low - 0.6, [base, panels(lintel)], { panel: 4.8, off: FRONT_OFF });
  clad(t, [...line, to], inside, lintel, [panels(top)], { panel: 4.8, off: FRONT_OFF });
}

function* far(t) {
  const g = (x, z) => t.ground(x, z);
  // 118 Mall, on the side of Jalan Hang Jebat where people come out of D and A.
  plainFront(t, MALL, [-1101, 1832], DOOR);
  yield;
  nameOn(t, 'mall', [-1117.2, 1731.1], [-1069.6, 1753.2], [-1100, 1800], g(-1093, 1742) + 8.5, 16, 2.3, { s: 0.5, off: 0.9, color: 0x2a2e33 });
  yield;
  // The door of the mall, where exit D comes up, is part of the entrance D, see merdeka/entrances.js.
  for (const [ring, inside] of PUDU) {
    plainFront(t, ring, inside);
    yield;
  }
  nameOn(t, 'pudu', [-1113.5, 1399], [-1190.9, 1381.7], [-1190, 1350], g(-1150, 1390) + 9.5, 18, 2.2, { s: 0.5, off: 0.9, color: 0x14325a });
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
  // The circle holds everything of the file: the stations, 118 Mall, both stadiums (to z = 2170) and the walkway to Pudu Sentral (to z = 1388).
  id: 'merdeka', x: -1097, z: 1778, r: 400,
  // No trees on the walkway to Pudu Sentral, in front of the stairs of Plaza Rakyat (one stood there and hid them) and inside Stadium Merdeka (the oval of the stands, 22.7 degrees east of north).
  bare: [...WALKWAY.slice(1).map(([x, z], i) => [...WALKWAY[i], x, z, 5]), [-1140.5, 1449.8, -1156, 1433.7, 9], [-1239.9, 2157.3, -1158.9, 1963.5, 140]],
  boards, entrances, doors: [], hall, room, walk,
  *far(t) { yield* far(t); yield* negara(t); yield* stadium(t); yield* walkway(t); },
  *near(t) { yield* near(t); },
};
