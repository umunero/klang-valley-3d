// The look of the Putrajaya Line (PY, Kwasa Damansara to Putrajaya Sentral), from photos: see docs/handover/lines-mrt.md. Warm and
// yellow, where the Kajang Line is cool and grey. Raised: a hall with mustard and sand walls, a light metal ceiling with big black fans,
// gates with glowing blue flaps; platforms with dark tiles and red bench blocks under an open steel roof; a dark navy box with a
// one-sided roof, tall timber slats and a band of green diamonds.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { ends, gates, stands } from './parts.js';
import { facing, longWalls, roofOver } from './mrt/body.js';

const STEEL = 0xb9c0c4, DARK = 0x23272b, LAMP = 0xfff1d6, MUSTARD = 0xdca72a, SAND = 0xd9c9a4, GREY = 0x4d5258, BLUE = 0x2f7be8, RED = 0xc8302f;
const NAVY = 0x232d3d, TIMBER = 0xc79a4e, ORANGE = 0xc47a35, GREEN = 0x2faa5a, BLACK = 0x1c1f22, YELLOW = 0xf2c200;
const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };

const advert = stands({ board: { frame: 0x23272b, pole: 0xbfc6ca } });

export default {
  lines: ['PY'],
  signs: { back: '#fbf6e6', ink: '#17181a', soft: '#6a6555' },
  seat: 0xcaa56b, // pale timber, on the platforms below ground; above, the blocks of `platform.stands` are red
  escalator: 0x4b5057,
  boards: {
    tickets: { text: 'Tickets  ·  Tiket', back: '#c98d12', ink: '#15181d', w: 512, h: 64 },
    office: { text: 'Customer Service', sub: 'Khidmat Pelanggan', back: '#c98d12', ink: '#15181d', w: 512, h: 96 },
  },

  inside: {
    floor: 0x8a8d90,

    // Strips of light metal with lines of warm lamps, and a few big black fans.
    *ceiling({ b }, { z0, z1, high, clear }) {
      const n = Math.round((z1 - z0) / 1.2), wide = (z1 - z0) / n;
      for (let i = 0; i < n; i++) {
        const [a, c] = [z0 + i * wide, z0 + (i + 1) * wide];
        for (const [x0, x1] of clear(a, c)) {
          b.use(i % 2 ? 0xc6c9cb : 0xb4b8bb, KIND.panel, { night: 0.62 }).face([[x0, high, a], [x1, high, a], [x1, high, c], [x0, high, c]]);
          if (i % 4 === 2) b.use(LAMP, 0, { glow: 0.9 }).box(x0 + 0.5, x1 - 0.5, high - 0.04, high, (a + c) / 2 - 0.06, (a + c) / 2 + 0.06, 'yxXzZ');
        }
        if (i % 5 === 4) yield;
      }
    },

    *more({ b, plain }, { x0, x1, z0, z1, high, clear }) {
      const zc = (z0 + z1) / 2, count = Math.max(2, Math.floor((x1 - x0) / 10));
      b.use(0x2b2f33, KIND.paint, HALL);
      for (let i = 0; i < count; i++) {
        const x = x0 + ((i + 0.5) * (x1 - x0)) / count, y = high - 0.5;
        if (!clear(zc - 1.4, zc + 1.4).some(([a, c]) => x - 1.4 > a && x + 1.4 < c)) continue;
        b.box(x - 0.03, x + 0.03, y + 0.1, high, zc - 0.03, zc + 0.03, 'xXzZ').box(x - 0.16, x + 0.16, y, y + 0.1, zc - 0.16, zc + 0.16);
        const blades = plain ? 3 : 4;
        for (let k = 0; k < blades; k++) {
          const a = (k * Math.PI * 2) / blades + 0.4;
          b.beam([x, y + 0.05, zc], [x + Math.cos(a) * 1.25, y + 0.05, zc + Math.sin(a) * 1.25], 0.2, 0.025);
        }
      }
    },

    // Mustard panels below, clear panes above, sand at the top. The doors have a dark frame.
    *walls({ b, g }, { wide, high, door, end }) {
      const x = wide / 2;
      if (door) {
        b.use(SAND, KIND.panel, HALL).box(-x, x, door, high, 0, 0.12, 'yzZ');
        b.use(GREY, KIND.paint, HALL).box(-x, x, door, door + 0.16, -0.02, 0.15, 'yYzZ');
        for (const k of [-1, 1]) b.box(k * x - 0.08, k * x + 0.08, 0, door + 0.16, -0.02, 0.15, 'xXzZ');
        return;
      }
      if (end) {
        b.use(SAND, KIND.panel, HALL).box(-x, x, 0, high, 0, 0.12, 'xXzZ');
        b.use(MUSTARD, KIND.panel, HALL).box(-x, x, 0.7, 1.35, -0.01, 0.13, 'zZ');
        return;
      }
      b.use(MUSTARD, KIND.panel, HALL).box(-x, x, 0, 1.1, 0, 0.12, 'YzZ');
      b.use(GREY, KIND.paint, HALL).box(-x, x, 1.1, 1.2, -0.01, 0.13, 'zZ');
      b.use(SAND, KIND.panel, HALL).box(-x, x, high - 0.55, high, 0, 0.12, 'yzZ');
      g.use(0xa9c8d0, KIND.glass, { glow: 0.04 }).face([[-x, 1.2, 0.06], [x, 1.2, 0.06], [x, high - 0.55, 0.06], [-x, high - 0.55, 0.06]]);
      const n = Math.max(1, Math.round(wide / 2.4));
      b.use(STEEL, KIND.steel, HALL);
      for (let i = 0; i <= n; i++) b.box(-x + (wide * i) / n - 0.03, -x + (wide * i) / n + 0.03, 1.2, high - 0.55, 0.01, 0.11, 'xXzZ');
    },

    // Steel posts with blue flaps that glow.
    gates: gates('glass', { body: STEEL, top: 0x2a2f34, wing: BLUE, pass: 0x2fd06a, stop: 0xe2392f, glass: 0x3b82f0, rail: 0x9aa3a8, fence: 'glass', high: 1.05 }),

    // A booth in mustard with a big window, and cabinets (the machines of this line were not seen, so these are a guess).
    ends: ends({
      counter: { kind: 'booth', sign: 'office', base: MUSTARD, frame: 0xbfc6ca, glass: 0xa9c8d0, fascia: 0xc98d12 },
      machines: { kind: 'kiosk', sign: 'tickets', body: 0xd8d2c2, trim: MUSTARD, dark: 0x1d2024, screen: 0x9fd8ff, header: MUSTARD },
      map: { kind: 'stand', line: 'PY' },
      adverts: true,
    }),
  },

  platform: {
    floor: 0x5c6268, edge: 0x83898e, line: 0xf0b90b,
    back: 0x5b6167,

    // Low blocks in red, two back to back between two tracks; every other place is a board with an advert.
    *stands(t, facts) {
      if (facts.n % 2) return yield* advert(t, facts);
      const { b } = t, { wide, island } = facts, w = Math.min(wide - 0.4, 2.2);
      b.use(RED, KIND.paint, PLATFORM);
      for (const z of island ? [-0.3, 0.3] : [0.3]) {
        b.box(-w / 2, w / 2, 0, 0.45, z - 0.25, z + 0.25, 'xXYzZ');
        t.stand(-w / 2, w / 2, z - 0.25, z + 0.25, 0.45);
      }
    },

    // Lighter bands along the platform, not over the stairs.
    *more({ b, s, plain }, { p, end }) {
      const stairs = s.L.stairs.filter((q) => q.platform === s.L.platforms.indexOf(p));
      const A = p.edges[0] >= 0 ? 0.85 : 0, B = p.edges[1] >= 0 ? 0.85 : 0;
      b.use(0x8f959a, KIND.tile, PLATFORM);
      for (const f of plain ? [0.5] : [0.28, 0.72]) {
        for (let u = -end + 2; u < end - 2; u += 6) {
          const u1 = Math.min(u + 6, end - 2), v = (p.a(u) + A) * (1 - f) + (p.b(u) - B) * f, v1 = (p.a(u1) + A) * (1 - f) + (p.b(u1) - B) * f;
          if (stairs.some((q) => Math.abs(v - q.v) < 1.9 && u1 > Math.min(q.u0, q.u1) - 0.3 && u < Math.max(q.u0, q.u1) + 0.3)) continue;
          b.face([[u, 0.01, v - 0.3], [u, 0.01, v + 0.3], [u1, 0.01, v1 + 0.3], [u1, 0.01, v1 - 0.3]]);
        }
      }
    },
  },

  // Below ground (Sentul Barat to Chan Sow Lin): a pale floor, a dark ceiling with long white lamps, tall black doors with a yellow strip on
  // top, orange timber on the ways up. In life the wall has another colour in each station; here it is one (room.wall takes one colour).
  room: {
    wall: 0xd8cfbd, floor: 0xd9d6ce, ceiling: 0x2a2d31, edge: 0x2a2d31,
    screens: { frame: 0x15171a, header: 0x1f2226, strip: YELLOW },
    *build(t, { p, F, R, end, level }) {
      const { b, s, st } = t, island = p.edges[0] >= 0 && p.edges[1] >= 0, m = (u) => (p.a(u) + p.b(u)) / 2, y = F + 0.012;
      // A black chevron on the floor at every door, pointing at it.
      b.use(BLACK, KIND.paint, { lit: t.lit });
      const bar = (ua, va, ub, vb, w = 0.14) => {
        const len = Math.hypot(ub - ua, vb - va), nu = (-(vb - va) / len) * (w / 2), nv = ((ub - ua) / len) * (w / 2);
        facing(b, [[ua + nu, y, va + nv], [ua - nu, y, va - nv], [ub - nu, y, vb - nv], [ub + nu, y, vb + nv]], [0, 1, 0]);
      };
      for (const [e, f] of [[0, p.a], [1, p.b]]) {
        if (p.edges[e] < 0) continue;
        const k = e ? -1 : 1, doors = s.edges.find((q) => q.platform === (st.stacked ? level : 0) && q.track === p.edges[e])?.doors ?? [];
        for (const d of doors) {
          if (Math.abs(d) > end - 1) continue;
          const v = f(d) + k * 1.0;
          bar(d - 0.45, v + k * 0.55, d, v);
          bar(d + 0.45, v + k * 0.55, d, v);
        }
        yield;
      }
      // Orange timber on both sides of the ways up, with slats that stand upright.
      b.use(ORANGE, KIND.louver, { lit: 0.8 });
      const top = (x) => F + 0.9 + ((R + 0.02 - F - 0.9) * (17.5 - Math.abs(x))) / 9.1;
      for (const k of [-1, 1]) {
        const z = island ? m(k * 13) : p.edges[0] < 0 ? p.a(0) + 1.15 : p.b(0) - 1.15, [xa, xb] = [k * 8.4, k * 17.5].sort((a, c) => a - c);
        for (const side of [-1, 1]) for (const [off, face] of [[0.012, 1], [-0.012, -1]]) {
          const zz = z + side * (1.09 + off), pts = [[xa, F, zz], [xb, F, zz], [xb, top(xb), zz], [xa, top(xa), zz]];
          facing(b, pts, [0, 0, side * face], pts.map(([x, h]) => [h, x]));
        }
      }
    },
  },

  // The way down from the street: a low roof of black steel with a yellow edge, timber underneath, white stairs, the name on top and
  // the exit sign under the front edge. Seen at Conlay; the other stations were not looked at.
  entrances: {
    stone: 0xe8e5de,
    all: {
      w: 2.2,
      build(t) {
        const { b, high } = t, own = { ...t, ...t.station }, w = 2.2, [x0, x1] = [-5.2, 4.5], [y0, y1] = [3.0, 3.16], X = [x0 - 0.3, x1 + 0.3], Z = w + 0.4;
        // The slab: a yellow edge, black on top, timber underneath. Four slim posts, outside the walls of the stairs.
        b.use(YELLOW, KIND.paint, { night: 0.6, lit: 0.06 }).box(X[0], X[1], y0, y1, -Z, Z, 'xXzZ');
        b.use(0x25282c, KIND.steel, { night: 0.5 }).box(X[0], X[1], y1, y1 + 0.005, -Z, Z, 'Y');
        b.use(ORANGE, KIND.louver, { night: 0.5, lit: 0.1 }).box(X[0] + 0.02, X[1] - 0.02, y0 - 0.005, y0, -Z + 0.02, Z - 0.02, 'y');
        b.use(0x25282c, KIND.steel, { night: 0.55 });
        for (const x of [x0 + 0.1, -0.4, x1 - 0.1]) for (const k of [-1, 1]) {
          const z = k * (w + 0.25);
          b.box(x - 0.07, x + 0.07, Math.min(high(x, z), 0) - 0.3, y0, z - 0.07, z + 0.07, 'xXzZ');
          t.wall(x - 0.12, z, x + 0.12, z, -0.5, 3);
        }
        b.use(LAMP, 0, { glow: 0.9 }).box(x0 + 0.6, x1 - 0.4, y0 - 0.04, y0 - 0.005, -0.1, 0.1, 'yxXzZ');
        // The name above the front edge, the exit sign under it. Both face the street, against x.
        b.use(BLACK, KIND.paint, { night: 0.5 }).box(X[0] - 0.14, X[0] - 0.02, y1, y1 + 0.5, -1.5, 1.5, 'xXYzZ');
        board(own, 'front', [[X[0] - 0.15, y1 + 0.04, -1.44], [X[0] - 0.15, y1 + 0.04, 1.44], [X[0] - 0.15, y1 + 0.46, 1.44], [X[0] - 0.15, y1 + 0.46, -1.44]]);
        b.use(BLACK, KIND.paint, { night: 0.5 }).box(X[0] + 0.02, X[0] + 0.1, 2.3, y0, -0.6, 0.6, 'xXYzZ');
        board(own, 'exit', [[X[0] + 0.01, 2.36, -0.53], [X[0] + 0.01, 2.36, 0.53], [X[0] + 0.01, 2.89, 0.53], [X[0] + 0.01, 2.89, -0.53]]);
      },
    },
  },

  shell: {
    // A dark navy box on the deck with a one-sided roof over open steel: exposed beams, long tubes. Timber slats on the upper wall, a
    // band of green diamonds at the foot.
    *roof(t) {
      if (!t.L.raised) return yield* t.usual(); // on the ground the hall stands between two roofs: the usual ones
      const { b, L, plain } = t, m = (L.v0 + L.v1) / 2;
      const pts = yield* roofOver(t, { shape: 'lean', eave: 4.3, ridge: 6.4, over: 0.55, top: 0x3f454c, under: 0x858c93, edge: 0x2b3036, lamps: [m - 3.4, m + 3.4] });
      // Beams across, under the roof.
      b.use(0x2e3338, KIND.steel, { night: 0.3 });
      const y = (v) => pts[0][1] + ((pts[1][1] - pts[0][1]) * (v - pts[0][0])) / (pts[1][0] - pts[0][0]) - 0.32;
      let n = 0;
      for (let u = -L.long + 1; u < L.long; u += plain ? 12 : 6) {
        b.beam([u, y(pts[0][0] + 0.2) - 0.1, pts[0][0] + 0.2], [u, y(pts[1][0] - 0.2) - 0.1, pts[1][0] - 0.2], 0.22, 0.4);
        if (++n % 6 === 0) yield;
      }
      yield* longWalls(t, {
        pts,
        bands: [
          { y0: -0.35, y1: 0.85, color: 0xeef2ee, kind: KIND.panel, out: 0.1 },
          { y0: 0.85, y1: 3.1, color: 0x2a3b4e, glass: true },
          { y0: 3.1, y1: 9, color: TIMBER, upright: true, night: 0.3 },
        ],
        posts: { color: NAVY, every: 2.4, y0: 0.85, y1: 3.1 },
      });
      // The green diamonds on the white foot of the wall.
      for (const k of [-1, 1]) {
        const v = k < 0 ? L.v0 - 0.27 : L.v1 + 0.27, step = plain ? 2.2 : 1.1;
        b.use(GREEN, KIND.paint, { night: 0.3 });
        for (let u = -L.long + 1; u < L.long; u += step) facing(b, [[u - step / 2, 0.25, v], [u, -0.25, v], [u + step / 2, 0.25, v], [u, 0.75, v]], [0, 0, k]);
        yield;
      }
    },
  },
};
