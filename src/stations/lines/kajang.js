// The look of the Kajang Line (KG, Sungai Buloh to Kajang), from photos: see docs/handover/lines-mrt.md. Cool and grey, with steel blue.
// Raised: a hall with striped stone floor, a dark ceiling with white tubes, steel gates with clear flaps; platforms with a grey tile
// pattern; a long grey box with a low roof, a blue band at the foot and a dark window band.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { columns, ends, gates, guide, stands, tickets, together } from './parts.js';
import { facing, longWalls, roofOver } from './mrt/body.js';

const STEEL = 0xc3c8cc, DARK = 0x23272b, BLUE = 0x2f6fa8, LAMP = 0xf4f7ff, GLASS = 0x8fa9b3;
const WALL = 0x7b838a, TOP = 0x3e444a, FRAME = 0xa7aeb3;
const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };

// Long stripes of dark and light stone along the hall, not over the openings for the stairs.
export function* stripes({ b, plain }, { x0, x1, z0, z1, clear }) {
  const step = plain ? 4.8 : 2.4;
  for (let z = z0 + 0.4; z + 0.6 < z1; z += step) {
    for (const [a, c] of clear(z, z + 0.6)) {
      b.use(0x70727a, KIND.tile, HALL).face([[a, 0.01, z], [a, 0.01, z + 0.6], [c, 0.01, z + 0.6], [c, 0.01, z]]);
      if (!plain) b.use(0xe7e6e2, KIND.tile, HALL).face([[a, 0.01, z + 0.9], [a, 0.01, z + 1.2], [c, 0.01, z + 1.2], [c, 0.01, z + 0.9]]);
    }
  }
}

export default {
  lines: ['KG'],
  signs: { back: '#eef1f0', ink: '#15191d', soft: '#59636b' },
  seat: 0xe3b51f, // the blocks on the platforms below ground are blue, yellow and green; one colour has to do
  escalator: STEEL,
  boards: {
    tickets: { text: 'Tickets  ·  Tiket', back: '#1f7a45', w: 512, h: 64 },
    office: { text: 'Customer Service', sub: 'Khidmat Pelanggan', back: '#1f7a45', w: 512, h: 96 },
  },

  inside: {
    // Polished stone in wide bands (photos of Bandar Tun Hussein Onn and Surian): light and bright, with dark grey bands between. The walls
    // around the stairs are slate grey.
    floor: 0xbab9b5,
    stairs: 0x5a6068,

    // Big grey columns that open towards the ceiling, and thin round ones in brass, in rows along the hall; the yellow path for blind people
    // from the gates to the stairs; long stripes of dark and light stone along the hall, not over the openings for the stairs.
    more: together(
      columns({ kind: 'tulip', color: 0xd3d6d8, foot: 0x3b3f43, wide: 0.7, flare: 2.2, every: 21, rows: [0.3] }),
      columns({ kind: 'round', color: 0xb0a07f, foot: 0x3b3f43, wide: 0.42, every: 8, rows: [0.14, 0.86] }),
      guide({ color: 0xe0c24a, rib: 0xb89c2e, dot: 0xa88a20 }),
      stripes,
    ),

    // Dark panels with long white tubes in lines.
    *ceiling({ b }, { z0, z1, high, clear }) {
      const n = Math.round((z1 - z0) / 1.5), wide = (z1 - z0) / n;
      for (let i = 0; i < n; i++) {
        const [a, c] = [z0 + i * wide, z0 + (i + 1) * wide];
        for (const [x0, x1] of clear(a, c)) {
          b.use(i % 2 ? 0x747b82 : 0x6a7077, KIND.panel, { night: 0.62 }).face([[x0, high, a], [x1, high, a], [x1, high, c], [x0, high, c]]);
          if (i % 3 === 1) b.use(LAMP, 0, { glow: 0.9 }).box(x0 + 0.5, x1 - 0.5, high - 0.04, high, (a + c) / 2 - 0.06, (a + c) / 2 + 0.06, 'yxXzZ');
        }
        if (i % 4 === 3) yield;
      }
    },

    // Grey panels, big panes in thin steel, and steel-blue frames round the doors.
    *walls({ b, g }, { wide, high, door, end }) {
      const x = wide / 2;
      if (door) {
        b.use(WALL, KIND.panel, HALL).box(-x, x, door, high, 0, 0.12, 'zZ'); // no underside: the frame below covers it
        b.use(BLUE, KIND.paint, HALL).box(-x, x, door, door + 0.16, -0.02, 0.15, 'yYzZ');
        for (const k of [-1, 1]) b.box(k * x - 0.08, k * x + 0.08, 0, door + 0.16, -0.02, 0.15, 'xXzZ');
        return;
      }
      b.use(WALL, KIND.panel, HALL).box(-x, x, 0, end ? high : 1.05, 0, 0.12, end ? 'xXzZ' : 'YzZ');
      if (end) return;
      b.use(TOP, KIND.panel, HALL).box(-x, x, high - 0.5, high, 0, 0.12, 'yzZ');
      g.use(GLASS, KIND.glass, { glow: 0.04 }).face([[-x, 1.05, 0.06], [x, 1.05, 0.06], [x, high - 0.5, 0.06], [-x, high - 0.5, 0.06]]);
      const n = Math.max(1, Math.round(wide / 2.4));
      b.use(FRAME, KIND.steel, HALL);
      for (let i = 0; i <= n; i++) b.box(-x + (wide * i) / n - 0.03, -x + (wide * i) / n + 0.03, 1.05, high - 0.5, 0.01, 0.11, 'xXzZ');
    },

    // Low steel gates with clear flaps and a small screen with an arrow.
    gates: gates('glass', { body: 0xd2d6d9, top: 0x1d2125, wing: 0x39c46a, pass: 0x2fd06a, stop: 0xe2392f, glass: 0xaed2da, rail: 0xbfc6ca, fence: 'glass', high: 1.0 }),

    // Before the gates: grey cabinets with a yellow running text and a blue screen.
    tickets: tickets({ kind: 'cabinet', sign: 'tickets', body: 0xc9cdd0, trim: 0x1b2631, dark: 0x1b1f24, screen: 0x4aa3ff, led: 0xf2c417, back: 0xc4c9cc }),

    // A glass office, the map of the line, and adverts.
    ends: ends({
      counter: { kind: 'booth', sign: 'office', base: 0xc4c9cc, frame: 0xaeb5ba, glass: 0x9fc4cc },
      map: { kind: 'stand', line: 'KG' },
      adverts: true,
    }),
  },

  platform: {
    // Light grey with white and black tiles in a slanting pattern (Mutiara Damansara, Taman Suntex).
    floor: 0xbab9b6, edge: 0xd4d3d0, line: 0xf0b90b,
    back: 0x6c7075,
    doors: { frame: 0x17191c, leaf: 0x17191c }, // the low screens have black frames
    stands: stands({ bench: { kind: 'plank', seat: 0x3a4046, frame: 0x8d959a }, board: { frame: 0x23272b, pole: 0xbfc6ca }, bin: true }),

    // A slanting pattern of dark tiles across the platform, cut where the stairs go down.
    *more({ b, s, plain }, { p, end }) {
      const stairs = s.L.stairs.filter((q) => q.platform === s.L.platforms.indexOf(p));
      const A = p.edges[0] >= 0 ? 0.85 : 0, B = p.edges[1] >= 0 ? 0.85 : 0, step = plain ? 7.2 : 3.6, w = plain ? 2.4 : 1.2;
      b.use(0x50545a, KIND.tile, PLATFORM);
      for (let u = -end + 2; u < end - 4; u += step) {
        const [a, c] = [p.a(u) + A, p.b(u) - B], d = (c - a) * 0.35, at = (v) => (u + (d * (v - a)) / (c - a));
        const cuts = [a, ...stairs.flatMap((q) => [q.v - 1.5, q.v + 1.5]).filter((v) => v > a && v < c).sort((x, y) => x - y), c];
        for (let k = 1; k < cuts.length; k++) {
          const [v0, v1] = [cuts[k - 1], cuts[k]], mid = (v0 + v1) / 2;
          if (stairs.some((q) => Math.abs(mid - q.v) < 1.5 && at(v1) + w > Math.min(q.u0, q.u1) - 0.3 && at(v0) < Math.max(q.u0, q.u1) + 0.3)) continue;
          b.face([[at(v0), 0.01, v0], [at(v1), 0.01, v1], [at(v1) + w, 0.01, v1], [at(v0) + w, 0.01, v0]]);
        }
      }
    },
  },

  // Below ground (only Maluri has no file of its own): a dark polished floor with pale stripes, a dark brown ceiling with long white
  // lamps, white piers between black doors with a green strip on top. Seen in photos of Maluri and Cochrane.
  room: {
    wall: 0xe2e5e5, floor: 0x474b4f, ceiling: 0x39322e,
    screens: { frame: 0xe6e9ea, header: 0xdde1e2, ads: true },
    column: { wide: 1.0, deep: 0.7, color: 0xeceeee, foot: 0x2a2d30 },
    *build(t, { p, F, end }) {
      if (!(p.edges[0] >= 0 && p.edges[1] >= 0)) return;
      const { b } = t, m = (u) => (p.a(u) + p.b(u)) / 2, y = F + 0.012;
      b.use(0xd5d9db, KIND.tile, { lit: t.lit });
      for (const k of [-1, 1]) {
        for (let u = -end + 1; u < end - 1; u += 6) {
          const u1 = Math.min(u + 6, end - 1), z = (q) => m(q) + k * 2.2;
          facing(b, [[u, y, z(u) - 0.25], [u, y, z(u) + 0.25], [u1, y, z(u1) + 0.25], [u1, y, z(u1) - 0.25]], [0, 1, 0]);
        }
        yield;
      }
    },
  },

  // The way down from the street: a portal of two thick grey columns and a deep beam with the name, a flat dark roof with white tubes
  // behind it, pale walls, steel rails. Seen at Maluri (entrance A); Cochrane has white boxes with a louvre roof instead.
  entrances: {
    stone: 0xcfd3d5,
    all: {
      w: 2.3,
      build(t) {
        const { b, high } = t, own = { ...t, ...t.station }, w = 2.3, [x0, x1] = [-5.2, 4.5], Z = w + 0.7;
        b.use(0xaab0b5, KIND.concrete, { night: 0.55, lit: 0.03 });
        for (const k of [-1, 1]) {
          const z = k * (w + 0.3);
          b.box(x0 - 0.1, x0 + 0.55, Math.min(high(x0, z), 0) - 0.3, 3.0, z - 0.3, z + 0.3, 'xXzZ');
          t.wall(x0 - 0.1, z - 0.3, x0 + 0.55, z - 0.3, -0.5, 3);
          t.wall(x0 - 0.1, z + 0.3, x0 + 0.55, z + 0.3, -0.5, 3);
          t.wall(x0 - 0.1, z - 0.3, x0 - 0.1, z + 0.3, -0.5, 3);
        }
        b.box(x0 - 0.1, x0 + 0.55, 3.0, 3.6, -Z, Z, 'xXYyzZ'); // the beam
        b.use(0x3d4348, KIND.panel, { night: 0.5, lit: 0.1 }).box(x0 + 0.55, x1 + 0.3, 3.2, 3.5, -Z, Z, 'xXYzZ');
        facing(b, [[x0 + 0.55, 3.2, -Z], [x1 + 0.3, 3.2, -Z], [x1 + 0.3, 3.2, Z], [x0 + 0.55, 3.2, Z]], [0, -1, 0]);
        b.use(LAMP, 0, { glow: 0.9 }).box(x0 + 0.9, x1 - 0.4, 3.16, 3.2, -0.9, -0.8, 'yxXzZ').box(x0 + 0.9, x1 - 0.4, 3.16, 3.2, 0.8, 0.9, 'yxXzZ');
        board(own, 'front', [[x0 - 0.11, 3.1, -1.5], [x0 - 0.11, 3.1, 1.5], [x0 - 0.11, 3.52, 1.5], [x0 - 0.11, 3.52, -1.5]]);
        b.use(DARK, KIND.paint, { night: 0.5 }).box(x0 + 0.58, x0 + 0.66, 2.35, 3.2, -0.6, 0.6, 'xXYzZ');
        board(own, 'exit', [[x0 + 0.57, 2.4, -0.53], [x0 + 0.57, 2.4, 0.53], [x0 + 0.57, 2.93, 0.53], [x0 + 0.57, 2.93, -0.53]]);
      },
    },
  },

  shell: {
    // A long grey box on the deck: a low roof with a skylight along the ridge, a blue band at the foot, dark panes, white louvres. The
    // underside of the roof is pale grey in the middle and dusty pink near the eaves (photos of Taman Connaught, Sungai Jernih and three more).
    *roof(t) {
      if (!t.L.raised) return yield* t.usual(); // on the ground the hall stands between two roofs: the usual ones
      const m = (t.L.v0 + t.L.v1) / 2;
      const pts = yield* roofOver(t, { shape: 'gable', eave: 3.9, ridge: 5.9, skylight: 1.0, over: 0.55, top: 0x4a5057, under: 0xb3bbc1, eaveUnder: 0xd2a8c4, edge: 0x7d858b, lamps: [m - 3.2, m + 3.2] });
      yield* longWalls(t, {
        pts,
        bands: [
          { y0: -0.35, y1: 0.55, color: BLUE, kind: KIND.paint, out: 0.14 },
          { y0: 0.55, y1: 3.3, color: 0x31424c, glass: true },
          { y0: 3.3, y1: 9, color: 0xe3e7e9, kind: KIND.louver, night: 0.4 },
        ],
        posts: { color: 0x8b9399, every: 2.4, y0: 0.55, y1: 3.3 },
      });
    },
  },
};
