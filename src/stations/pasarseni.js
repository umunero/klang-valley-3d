// Pasar Seni: the MRT station below Jalan Sultan (KG16) and the raised LRT station on Jalan Sultan Mohamed (KJ14), with Petaling
// Street, the Sri Maha Mariamman Temple, Central Market and the bus hub around them. Looked up on 25 December 2026, see
// docs/places/pasarseni.md for every source. The entrances stand where OpenStreetMap has them. Simplified: the lifts are
// missing, the shop houses of Petaling Street are the made-up ones of the map, and the signs of the bus hub carry only the lines
// that klia2.info listed on 15 November 2026.

import { SITES } from '../../shared/stations.js';
import { KIND } from '../world/build.js';
import { UP, flat, front as lineOf, mix } from '../world/fronts.js';
import { boardAcross, clad, covered, crystal, nameOn, pylon, signpost, standing, tactile } from './parts.js';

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
  // The roofed gates of Petaling Street, in red and gold.
  // Blue board with white letters and gold edge, as in Street View (Jul 2022). The Chinese name reads 茨廠街.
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
  // Buildings.
  market: { text: 'CENTRAL MARKET', ink: '#12303f', back: '#f4f8f9', w: 1024, h: 110, weight: 700 },
  seni: { text: 'PASAR SENI', ink: '#12303f', back: '#f4f8f9', w: 640, h: 84, weight: 700 },
  temple: { text: 'SRI MAHA MARIAMMAN TEMPLE', ink: '#7a1d12', back: '#f3e6c4', w: 760, h: 70, weight: 700 },
  kasturi: { text: 'KASTURI WALK', ink: '#ffffff', back: '#7a2e1d', w: 460, h: 60, weight: 700 },
  // Bus hub: one board for each bay, with the lines that stop there.
  bayB1: { lines: [['B', 'B1-B2: 750', null], ['B', 'B3-B4: 751', null]], w: 420, h: 150, back: '#1d4f91' },
  bayC: { lines: [['C', 'C1-C3: 640, 650', null]], w: 420, h: 90, back: '#1d4f91' },
  bayD: { lines: [['D', 'D1-D6: 772, 780', null]], w: 420, h: 90, back: '#1d4f91' },
  bayE: { lines: [['E', 'E1-E3: 600', null]], w: 420, h: 90, back: '#1d4f91' },
  bayF: { lines: [['F', 'Bay F', null]], w: 420, h: 90, back: '#1d4f91' },
  buses: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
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

// Yellow paving for blind people from the entrances to the crossing. Not known: the real lines, so these are short and straight.
export const PAVING = [
  [byExit('A', -4, 0), byExit('A', -15, 0)],
  [byExit('B', -4, 0), byExit('B', -15, 0)],
];

// The bays of the bus hub, from OpenStreetMap: [board, x, z, turn].
const BAYS = [['bayB1', -1816.4, 1689.5, 0], ['bayC', -1785, 1718, Math.PI], ['bayD', -1814, 1777, 0], ['bayE', -1799, 1830, Math.PI], ['bayF', -1874, 1663, 0]];

// Everything that stands in the way of somebody: [what, x, z, how much room it needs around it].
export const THINGS = [
  ['pylon', ...byExit('A', -7, -3.4), 0.45], ['pylon', ...byExit('B', -7, 3.4), 0.45],
  ['signpost', ...byExit('A', -11, -5.2), 0.2], ['signpost', -1778.9, 1752.9, 0.2],
  ...BAYS.map(([, x, z]) => ['bay', x, z, 0.4]),
];

// The gates of Petaling Street: where it meets Jalan Sultan, and at Jalan Tun Tan Cheng Lock. [x, z, turn, half width of the street].
export const GATES = [[-1524.4, 1690, -Math.PI / 2 - 0.06, 7], [-1568, 1424, -1.81, 6]];
// The roof over the street between the gates: the middle of the street.
export const STREET = [[-1531, 1646], [-1538, 1605], [-1541, 1588], [-1544, 1563], [-1546, 1544], [-1553, 1490], [-1560, 1445]];

// A Chinese gate across a street, looking along `turn`: two red pillars, a name board and a roof of green tiles.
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

// The roof over Petaling Street, as people know it: green, with columns at the sides.
function* canopy(t) {
  const line = STREET.map(([x, z]) => [x, z, t.ground(x, z)]);
  const plain = t.plain;
  yield;
  covered(t, line, { half: 4.2, color: 0x2e7d4f, roof: 0x2f9a5f, high: 4.4, step: plain ? 12 : 7 });
}

// The Sri Maha Mariamman Temple: a gate tower of five storeys in many colours, facing the road.
function* temple(t) {
  const x = -1680.4, z = 1598.6, tiers = [[13, 9, 6.2, 0xe5a07c], [11, 7.6, 3.2, 0xe08f68], [9.2, 6.4, 3, 0xe5a07c], [7.4, 5.2, 2.8, 0xdc8a63], [5.6, 4, 2.6, 0xe5a07c], [3.8, 3, 2.4, 0xd98159]];
  standing(t, x, t.ground(x, z), z, 0, (o) => {
    const { b, plain } = o;
    let y = -0.4;
    for (const [i, [w, d, h, colour]] of tiers.entries()) {
      b.use(colour, KIND.paint, { night: 0.5, lit: 0.03 }).box(-d, 0, y, y + h + (i ? 0 : 0.4), -w / 2, w / 2, 'xXyYzZ');
      b.use(0xd9a82b, KIND.paint, { night: 0.7 }).box(-d - 0.1, 0.3, y + h + (i ? 0 : 0.4) - 0.1, y + h + (i ? 0 : 0.4) + 0.12, -w / 2 - 0.15, w / 2 + 0.15);
      // Small figures of the gods along the front of every storey.
      if (i && !plain) {
        const n = Math.round(w / 1.3);
        for (let k = 0; k < n; k++) {
          const v = mix(-w / 2 + 0.6, w / 2 - 0.6, (k + 0.5) / n);
          b.use([0xf2e6c8, 0x2f6fb5, 0xc23a3a, 0x3d9a6b][(k + i) % 4], KIND.paint, { night: 0.6 }).box(0.0, 0.35, y + 0.3, y + h - 0.5, v - 0.28, v + 0.28);
        }
      }
      y += h + (i ? 0 : 0.4);
    }
    // The gold crown with its three finials, and the dark doorway.
    b.use(0xd9a82b, KIND.gold ?? KIND.paint, { night: 0.8 });
    for (const v of [-1.1, 0, 1.1]) b.tube([-1.2, y, v], [-1.2, y + 1.6, v], 0.32, 0.05, plain ? 4 : 8);
    b.use(0x1b1512, KIND.paint, { night: 0.1 }).box(-0.1, 0.12, -0.4, 4.4, -1.7, 1.7);
    b.use(0xd9a82b, KIND.paint, { night: 0.7 }).box(-0.12, 0.15, 4.4, 4.8, -2.0, 2.0).box(-0.12, 0.15, -0.4, 4.4, -2.0, -1.7).box(-0.12, 0.15, -0.4, 4.4, 1.7, 2.0);
    o.wall(-9, -6.5, 0, -6.5, -0.5, 8);
    o.wall(0, -6.5, 0, -1.9, -0.5, 8);
    o.wall(0, 1.9, 0, 6.5, -0.5, 8);
    o.wall(-9, 6.5, 0, 6.5, -0.5, 8);
    boardAcross(o, 'temple', 0.18, 4.9, 0, 4.2, 0.4, 1);
  });
  yield;
  // The courtyard behind the gate, the prayer hall with its gold roof, and the white wall along the road.
  const y = t.ground(-1705, 1599), { b, plain } = t;
  b.use(0xd8d0bd, KIND.tile, { night: 0.5 });
  flat(b, [[-1730, y + 0.05, 1578], [-1680, y + 0.05, 1578], [-1680, y + 0.05, 1620], [-1730, y + 0.05, 1620]], UP);
  b.use(0xe5a07c, KIND.paint, { night: 0.5, lit: 0.04 }).box(-1722, -1700, y - 0.3, y + 6.5, 1590, 1608, 'xXyYzZ');
  b.use(0xe8a4b8, KIND.paint, { night: 0.5 }).box(-1722.2, -1699.8, y + 6.5, y + 7.2, 1589.8, 1608.2);
  b.use(0xd9a82b, KIND.gold ?? KIND.paint, { night: 0.8 });
  for (const [x, z] of plain ? [[-1711, 1599]] : [[-1716, 1595], [-1706, 1595], [-1716, 1603], [-1706, 1603], [-1711, 1599]]) b.tube([x, y + 7.2, z], [x, y + 9.4, z], 1.2, 0.1, plain ? 6 : 10);
  t.wall(-1722, 1590, -1700, 1590, y - 0.5, y + 7);
  t.wall(-1700, 1590, -1700, 1608, y - 0.5, y + 7);
  t.wall(-1700, 1608, -1722, 1608, y - 0.5, y + 7);
  t.wall(-1722, 1608, -1722, 1590, y - 0.5, y + 7);
  b.use(0xe5a07c, KIND.paint, { night: 0.5, lit: 0.04 });
  for (const [z0, z1] of [[1578, 1596.7], [1600.5, 1620]]) b.box(-1681.2, -1680.6, y - 0.3, y + 5.2, z0, z1, 'xXyYzZ');
  for (const [z0, z1] of [[1578, 1596.7], [1600.5, 1620]]) t.wall(-1681, z0, -1681, z1, y - 0.5, y + 3);
}

// Central Market: low, pale blue and white, with white pilasters, dark windows and a stepped bay in the middle. Its front is on
// Jalan Hang Kasturi. Colours and shapes from photos, simplified; the real windows and the flag are not copied.
function* market(t) {
  const from = [-1756.3, 1287.5], to = [-1766.4, 1383.5], end = [-1767.4, 1407.5], inside = [-1795, 1340];
  const g = t.ground(-1762, 1380), w = lineOf(from, to);
  clad(t, [from, to, end], inside, g - 0.2, [
    { to: g + 1.1, color: 0x9db6c2, kind: KIND.tile },
    { to: g + 2.2, color: 0xb9d6e6, kind: KIND.paint, lit: 0.04 },
    { to: g + 6.6, color: (i) => (i % 2 ? 0x1d252b : 0xb9d6e6), kind: KIND.paint, lit: 0.04 },
    { to: g + 9.6, color: 0xe8f1f5, kind: KIND.paint, lit: 0.04, out: 0.12 },
  ], { panel: 6 });
  yield;
  const { b } = t;
  // White pilasters between the windows.
  b.use(0xf2f6f7, KIND.paint, { night: 0.6, lit: 0.05 });
  const n = t.plain ? 8 : 16;
  for (let i = 1; i < n; i++) {
    const s = (w.long * i) / n, [x, , z] = w.at(s, 0, 0.75);
    b.beam([x, g, z], [x, g + 9.9, z], 0.7, 0.5);
  }
  // The stepped bay of the main door.
  const mid = w.long * 0.55;
  b.use(0xe9f1f4, KIND.paint, { night: 0.6, lit: 0.05 });
  for (const [half, y0, y1, out] of [[8, 9.6, 11.2, 0.9], [5.6, 11.2, 12.6, 0.9], [3.2, 12.6, 13.6, 0.9]]) {
    const p = (o, k, y) => w.at(mid + k * half, y, o);
    flat(b, [p(out, -1, g + y0), p(out, 1, g + y0), p(out, 1, g + y1), p(out, -1, g + y1)], w.out);
    for (const k of [-1, 1]) flat(b, [p(0, k, g + y0), p(out, k, g + y0), p(out, k, g + y1), p(0, k, g + y1)], w.along.map((v) => v * k));
    flat(b, [p(0, -1, g + y1), p(out, -1, g + y1), p(out, 1, g + y1), p(0, 1, g + y1)], UP);
  }
  const [fx, , fz] = w.at(mid, 0, 0.5);
  b.use(0x8b8f93, KIND.steel, { night: 0.4 }).tube([fx, g + 13.6, fz], [fx, g + 18, fz], 0.06, 0.04, 6);
  b.use(0xc8372d, KIND.cloth, { night: 0.5 });
  flat(b, [[fx, g + 17.9, fz], [fx + w.out[0] * 0.01 + w.along[0] * 1.8, g + 17.9, fz + w.along[2] * 1.8], [fx + w.along[0] * 1.8, g + 16.9, fz + w.along[2] * 1.8], [fx, g + 16.9, fz]], w.out);
  yield;
  // The name over the middle of the front, and the other one on the corner of Jalan Tun Tan Cheng Lock.
  nameOn(t, 'market', from, to, inside, g + 5.6, 12, 1.5, { s: 0.55, off: 0.8, color: 0x1f2a31 });
  nameOn(t, 'seni', to, end, inside, g + 6.0, 8, 1.1, { s: 0.5, off: 0.8, color: 0x1f2a31 });
  yield;
}

function* far(t) {
  yield* market(t);
  yield* temple(t);
  for (const [x, z, turn, half] of GATES) {
    gate(t, x, z, turn, half);
    yield;
  }
  yield* canopy(t);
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
    [sa, [['armPetaling', -1524, 1695], ['armTemple', -1705, 1597], ['armLrt', -1811, 1710], ['armMarket', -1762, 1350]]],
    ...(t.plain ? [] : [[sb, [['armBus', -1799, 1780], ['armLrt', -1811, 1710], ['armMrt', -1640, 1698], ['armMarket', -1762, 1350]]]]),
  ]) {
    const to = way(x, z);
    signpost(t, x, z, arms.map(([name, px, pz]) => [name, to(px, pz)]));
  }
  yield;
  for (const [name, x, z, turn] of t.plain ? BAYS.slice(0, 2) : BAYS) {
    standing(t, x, t.ground(x, z), z, turn, (o) => {
      o.b.use(0x4b545c, KIND.steel, { night: 0.5 }).tube([0, -0.3, 0], [0, 3.1, 0], 0.05, 0.05, 8);
      o.b.use(0x1b1e22, 0, { night: 0.3 }).box(-0.03, 0.03, 2.1, 3.2, -0.62, 0.62);
      const h = name === 'bayB1' ? 1.1 : 0.62;
      for (const k of [-1, 1]) boardAcross(o, name, k * 0.04, 3.1 - h, 0, 1.2, h, k);
      o.wall(-0.06, 0, 0.06, 0, -0.5, 3);
    });
  }
}

export default {
  id: 'pasarseni', x: -1700, z: 1530, r: 330,
  // Strips without trees: [x, z, x, z, width].
  bare: [[-1665, 1705, -1624, 1708, 10], [-1796, 1735, -1778, 1742, 9]],
  boards, entrances, doors: [],
  *far(t) { yield* far(t); },
  *near(t) { yield* near(t); },
};

