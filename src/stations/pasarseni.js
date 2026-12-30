// Pasar Seni: the MRT station below Jalan Sultan (KG16) and the raised LRT station on Jalan Sultan Mohamed (KJ14), with Petaling
// Street, the Sri Maha Mariamman Temple, Central Market and the bus hub around them. Looked up on 25 December 2026, see
// docs/places/pasarseni.md for every source. The entrances stand where OpenStreetMap has them. Simplified: the lifts are
// missing, and the shop houses of Petaling Street are the made-up ones of the map.

import { SITES } from '../../shared/stations.js';
import { KIND } from '../world/build.js';
import { flat } from '../world/fronts.js';
import { boardAcross, crystal, pylon, signpost, standing, tactile } from './parts.js';
import { SOUTH, boards as gateBoards, south, vault } from './pasarseni/gate.js';
import { boards as hallBoards, hall } from './pasarseni/hall.js';
import { BAYS, BUSES, RAIL_THINGS, boards as hubBoards, hub } from './pasarseni/hub.js';
import { bridge, house } from './pasarseni/link.js';
import { boards as marketBoards, market } from './pasarseni/market.js';
import { boards as templeBoards, temple } from './pasarseni/temple.js';

const MRT = '#0b8a43', LRT = '#e0115f', GREEN = 0x0b8a43, NIGHT = '#15181d', WHITE = '#f4f5f3', DARK = '#22262b';
const entrance = (letter) => ({ text: letter, sub: ['Pintu', 'Entrance'], ink: NIGHT, back: WHITE, w: 120, h: 300, tall: true });
const arm = (text, back = '#5b4636') => ({ text, back, w: 336, h: 56 });

const boards = {
  station: { text: 'Pasar Seni', ink: NIGHT, back: WHITE, code: ['KG16', MRT], w: 700, h: 96 },
  trains: { text: '↓  Tren MRT', sub: 'Escalator and stairs to the trains', back: MRT, w: 440, h: 120 },
  lrt: { text: 'Pasar Seni', ink: '#ffffff', back: LRT, code: ['KJ14', '#a50c44'], w: 700, h: 96 },
  postA: entrance('A'), postB: entrance('B'),
  // On the hanging boards of the raised station.
  exitD: { lines: [['D', 'Pintu D: Jalan Tun Tan Cheng Lock, Central Market', 'down']], w: 600, h: 100, back: '#22262b' },
  exitE: { lines: [['E', 'Pintu E: walkway over the river to Kuala Lumpur station', 'down']], w: 600, h: 100, back: '#22262b' },
  armPetaling: arm('Petaling Street'), armTemple: arm('Sri Maha Mariamman Temple'), armMarket: arm('Central Market'),
  armBus: arm('Bus hub, Hab Pasar Seni', '#1d4f91'), armLrt: arm('LRT Pasar Seni', LRT), armMrt: arm('MRT Pasar Seni', MRT),
  // The north gate of Petaling Street: a blue board with white letters and a gold edge, as the south gate had it in Jul 2022 (Street View). The Chinese name reads 茨廠街.
  gate: {
    w: 880, h: 150, text: 'PETALING STREET',
    paint(g, w, h) {
      g.fillStyle = '#d9a82b'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1b3f93'; g.fillRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#ffffff'; g.textAlign = 'center';
      g.font = '700 46px "Segoe UI", Arial, sans-serif'; g.fillText('JALAN PETALING', w / 2, 56);
      g.font = '700 44px "PingFang TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif'; g.fillText('茨廠街', w / 2, 100);
      g.font = '700 38px "Segoe UI", Arial, sans-serif'; g.fillText('PETALING STREET', w / 2, 138);
    },
  },
  kasturi: { text: 'KASTURI WALK', ink: '#ffffff', back: '#7a2e1d', w: 460, h: 60, weight: 700 },
  // On the walls of the bridge of Exit C, where it meets the head of the long escalator.
  bridgeC: { text: 'Pintu C  |  LRT Pasar Seni', ink: NIGHT, back: '#c8cbca', bar: LRT, w: 640, h: 88 },
  bridgeMrt: { text: 'MRT Pasar Seni', code: ['16', MRT], ink: NIGHT, back: '#c8cbca', w: 560, h: 88 },
  // The ticket hall, the temple, the market and the bus hub have boards of their own, in their files.
  ...gateBoards, ...hallBoards, ...templeBoards, ...marketBoards, ...hubBoards,
};

// ---------- the MRT entrances ----------

const names = { name: 'station', down: 'trains' };
const entrances = {
  stone: 0x2d2e31,
  A: { w: 2.2, build: (t) => crystal(t, { x0: -5.5, x1: 13, w: 2.2, h0: 4.4, h1: 3.5, slant: 0.3, frame: 0x2d63c4, ...names, high: t.high }) },
  B: { w: 2.2, build: (t) => crystal(t, { x0: -5.5, x1: 13, w: 2.2, h0: 4.4, h1: 3.5, slant: -0.3, frame: 0x2d63c4, ...names, high: t.high }) },
};

// ---------- the street ----------

const EXITS = SITES.find((s) => s.id === 'pasarseni').exits.KG16;
// A place by an exit: x down the stairs (behind them is negative), z to the right of the mouth.
const byExit = (name, x, z) => {
  const e = EXITS.find((q) => q.name === name), c = Math.cos(e.a), s = Math.sin(e.a);
  return [e.x + c * x - s * z, e.z + s * x + c * z];
};

// Yellow paving for blind people from the entrances to the crossing. Not known: the real lines, so these are short and straight. From Entrance A it goes on below the covered walkway.
export const PAVING = [
  [byExit('A', -4, 0), [-1633.2, 1701.45], [-1618.3, 1703.45]],
  [byExit('B', -4, 0), byExit('B', -15, 0)],
];

// Everything that stands in the way of somebody: [what, x, z, how much room it needs around it].
export const THINGS = [
  ['pylon', ...byExit('A', -7, -3.4), 0.45], ['pylon', ...byExit('B', -7, 3.4), 0.45],
  ['signpost', ...byExit('A', -11, -5.8), 0.2], ['signpost', -1778.9, 1752.9, 0.2],
  ...BAYS.map(([, x, z]) => ['bay', x, z, 0.4]), ...RAIL_THINGS,
];

// The gates of Petaling Street: where it meets Jalan Sultan, and at Jalan Tun Tan Cheng Lock. [x, z, turn, half its width]. The first one is built in pasarseni/gate.js.
export const GATES = [[(SOUTH[0][0] + SOUTH[1][0]) / 2, (SOUTH[0][1] + SOUTH[1][1]) / 2, -Math.PI / 2 - 0.117, 3.55], [-1568, 1424, -1.81, 6]];
// The roof over the street between the gates: the middle of the street, from over the south gate to 4.5 m before the north gate.
export const STREET = [[-1526.8, 1695.5], [-1531.6, 1646], [-1538, 1605], [-1541, 1588], [-1544, 1563], [-1546, 1544], [-1553, 1490], [-1560, 1445], [-1566.4, 1428.6]];

const HANG_LEKIR = [-1553.2, 1490.3, 5]; // Jalan Hang Lekir goes across: no columns of the roof there

// The north gate, looking along `turn`: two red pillars, a name board and a roof of green tiles. Whether it has golden tiles by now, like the south gate, is not known.
function gate(t, x, z, turn, half) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b } = o, H = 7.2, T = 0.55;
    for (const k of [-1, 1]) {
      b.use(0xa3151b, KIND.paint, { night: 0.6, lit: 0.04 }).box(-T, T, -0.4, H, k * half - T, k * half + T, 'xXyYzZ');
      b.use(0xd9a82b, KIND.paint, { night: 0.7 }).box(-T - 0.05, T + 0.05, 0.0, 0.5, k * half - T - 0.05, k * half + T + 0.05).box(-T - 0.05, T + 0.05, H - 0.5, H, k * half - T - 0.05, k * half + T + 0.05);
      o.wall(-T, k * half, T, k * half, -0.5, H);
      o.wall(0, k * half - T, 0, k * half + T, -0.5, H);
    }
    b.use(0xa3151b, KIND.paint, { night: 0.6, lit: 0.04 }).box(-T, T, H - 2.2, H, -half - T, half + T, 'xXyYzZ');
    b.use(0xd9a82b, KIND.paint, { night: 0.7 }).box(-T - 0.04, T + 0.04, H - 2.2, H - 2.0, -half, half);
    for (const k of [-1, 1]) boardAcross(o, 'gate', k * (T + 0.03), H - 2.2, 0, Math.min(2 * half - 1.2, 7), Math.min(2 * half - 1.2, 7) * 150 / 880, k);
    // Red lanterns under the board.
    if (!o.plain) for (let i = -3; i <= 3; i++) for (const k of [-1, 1]) b.use(0xd22a1f, KIND.paint, { night: 0.9, glow: 0.3 }).tube([k * 0.9, H - 3.3, i * (half - 1) / 3], [k * 0.9, H - 2.6, i * (half - 1) / 3], 0.3, 0.3, 6);
    // The roof: two slopes of green tiles that curl up at the ends, with a yellow ridge.
    const y0 = H, y1 = H + 1.7, ov = 1.9, r = half + T + 0.9;
    b.use(0x1e7d4c, KIND.tile, { night: 0.4, lit: 0.03 });
    for (const k of [-1, 1]) flat(b, [[-T - ov, y0, -r], [-T - ov, y0, r], [0, y1, r - 0.6], [0, y1, -r + 0.6]].map(([a, y, c]) => [k * a, y, c]).reverse(), [k, 1, 0]);
    for (const k of [-1, 1]) flat(b, [[k * (T + ov), y0, -r], [k * (T + ov), y0, r], [0, y1, r - 0.6], [0, y1, -r + 0.6]], [k, 1, 0]);
    b.use(0xd9a82b, KIND.paint, { night: 0.6 }).box(-0.2, 0.2, y1 - 0.05, y1 + 0.3, -r + 0.5, r - 0.5, 'xXyYzZ');
    for (const k of [-1, 1]) b.box(-0.2, 0.2, y1 - 0.05, y1 + 0.9, k * (r - 0.8), k * (r - 0.3));
    b.use(0x0f4f30, KIND.paint, { night: 0.3 });
    for (const k of [-1, 1]) flat(b, [[-T - ov, y0, k * r], [T + ov, y0, k * r], [0, y1, k * (r - 0.6)]], [0, 0, k]);
    b.use(0x2a2a2a, KIND.paint, { night: 0.3 });
    for (const k of [-1, 1]) flat(b, [[k * (T + ov), y0, -r], [k * (T + ov), y0 - 0.2, -r], [k * (T + ov), y0 - 0.2, r], [k * (T + ov), y0, r]], [k, -1, 0]);
  });
}

function* far(t) {
  yield* market(t);
  yield* temple(t);
  south(t);
  yield;
  gate(t, ...GATES[1]);
  yield;
  yield* vault(t, STREET, [HANG_LEKIR]);
}

function* near(t) {
  for (const line of t.plain ? [] : PAVING) {
    tactile(t, line);
    yield;
  }
  const [a, b, sa, sb] = THINGS;
  pylon(t, a[1], a[2], EXITS[0].a, 'postA', GREEN);
  pylon(t, b[1], b[2], EXITS[1].a, 'postB', GREEN);
  yield;
  // Where to go from each entrance. The arms point at the real places.
  const way = (x, z) => (px, pz) => Math.atan2(pz - z, px - x);
  for (const [[, x, z], arms] of [
    [sa, [['armPetaling', -1524, 1695], ['armLrt', -1811, 1710], ['armTemple', -1705, 1597], ['armMarket', -1762, 1350]]], // the two lower ones reach below the covered walkway
    ...(t.plain ? [] : [[sb, [['armBus', -1799, 1780], ['armLrt', -1811, 1710], ['armMrt', -1640, 1698], ['armMarket', -1762, 1350]]]]),
  ]) {
    const to = way(x, z);
    signpost(t, x, z, arms.map(([name, px, pz]) => [name, to(px, pz)]));
  }
  yield;
  yield* hub(t);
}

// The way on foot from the MRT to the LRT: the house over its long escalator, and the glazed bridge with its stalls.
const walk = {
  legs: {
    up: { shell: house },
    bridge: { floor: 0xbdbcb6, wall: 0xdfe1de, outside: 0x9aa1a6, windows: [1, 2.6], inside: bridge },
  },
};

export default {
  id: 'pasarseni', x: -1700, z: 1530, r: 330,
  // Strips without trees: [x, z, x, z, width].
  bare: [[-1665, 1705, -1624, 1708, 10], [-1796, 1735, -1778, 1742, 9]],
  boards, entrances, doors: [], hall, walk, buses: BUSES,
  *far(t) { yield* far(t); },
  *near(t) { yield* near(t); },
};

