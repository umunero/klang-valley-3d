// The look of the Putrajaya Line (PY, Kwasa Damansara to Putrajaya Sentral), from photos: see docs/handover/lines-mrt.md. Warm and
// yellow, where the Kajang Line is cool and grey. Raised: a hall with mustard and sand walls, a light metal ceiling with big black fans,
// gates with glowing blue flaps; platforms with dark tiles and red bench blocks under an open steel roof; a dark navy box with a
// one-sided roof, tall timber slats and a band of green diamonds.

import { KIND } from '../../world/build.js';
import { STAIR } from '../../../shared/station.js';
import { board } from '../parts.js';
import { columns, ends, fan, gates, guide, stands, tickets, together } from './parts.js';
import { facing, longWalls, roofOver } from './mrt/body.js';

const STEEL = 0xb9c0c4, DARK = 0x23272b, LAMP = 0xfff1d6, MUSTARD = 0xdca72a, SAND = 0xd9c9a4, GREY = 0x4d5258, BLUE = 0x2f7be8, RED = 0xc8302f;
const NAVY = 0x232d3d, TIMBER = 0xc79a4e, ORANGE = 0xc47a35, GREEN = 0x2faa5a, BLACK = 0x1c1f22, YELLOW = 0xf2c200;
const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };

// A black chevron on the floor in front of a door, pointing at it: two bars that meet at (d, v). k is 1 or -1, the way away from the
// edge of the platform. y: its height.
function chevron(b, y, d, v, k) {
  for (const side of [-1, 1]) {
    const [ua, va, ub, vb] = [d + side * 0.45, v + k * 0.55, d, v], len = Math.hypot(ub - ua, vb - va), nu = (-(vb - va) / len) * 0.07, nv = ((ub - ua) / len) * 0.07;
    facing(b, [[ua + nu, y, va + nv], [ua - nu, y, va - nv], [ub - nu, y, vb - nv], [ub + nu, y, vb + nv]], [0, 1, 0]);
  }
}

// A few big black fans in the middle of the hall, where there is room.
export function* fans(t, { x0, x1, z0, z1, high, clear }) {
  const zc = (z0 + z1) / 2, count = Math.max(2, Math.floor((x1 - x0) / 10));
  for (let i = 0; i < count; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / count;
    if (clear(zc - 1.4, zc + 1.4).some(([a, c]) => x - 1.4 > a && x + 1.4 < c)) fan(t, x, zc, { high });
  }
}

// At a station on the ground the street can be level with the hall (PY15: 0.22 m lower). Then the shared code hangs the name board of an
// exit (3.6 m wide, 2.3 m over the floor of the hall, 0.36 m past the end of the way) with no stairs and no roof round it. Here it gets
// a bar behind it and a post at each end, in dark steel, outside the 3.2 m of the way.
function* nameFrames({ b, L, exits, wall }) {
  for (const e of exits) {
    const { shape: sh, drop } = e;
    if (!sh || drop > 0.4) continue;
    const [sx, sz] = sh.step, a = sh.run + 0.36, y0 = L.hall.y + 2.3, y1 = y0 + 0.5, foot = L.hall.y - 0.3;
    const at = (d, c) => [sh.top[0] + sx * d - sz * c, sh.top[1] + sz * d + sx * c];
    const box = (c0, c1, lo, hi, faces) => {
      const [p, q] = [at(a - 0.14, c0), at(a - 0.02, c1)];
      b.box(Math.min(p[0], q[0]), Math.max(p[0], q[0]), lo, hi, Math.min(p[1], q[1]), Math.max(p[1], q[1]), faces);
    };
    b.use(0x2b2f33, KIND.steel, { night: 0.5 });
    box(-2.01, 2.01, y0 - 0.03, y1, 'xXyYzZ');
    for (const k of [-1, 1]) {
      box(k * 1.89, k * 2.01, foot, y0 - 0.03, 'xXzZ');
      const [p, q] = [at(a - 0.14, k * 1.89), at(a - 0.02, k * 2.01)];
      wall(Math.min(p[0], q[0]), (p[1] + q[1]) / 2, Math.max(p[0], q[0]), (p[1] + q[1]) / 2, foot, y0);
    }
    yield;
  }
}

// The walls of a hall: low panels in one colour, clear panes above them, a band in another colour at the top (mustard and sand in most
// halls). The doors have a dark frame.
export const wallsOf = (low, top) => function* ({ b, g }, { wide, high, door, end }) {
  const x = wide / 2;
  if (door) {
    b.use(top, KIND.panel, HALL).box(-x, x, door, high, 0, 0.12, 'zZ'); // no underside: the frame below covers it
    b.use(GREY, KIND.paint, HALL).box(-x, x, door, door + 0.16, -0.02, 0.15, 'yYzZ');
    for (const k of [-1, 1]) b.box(k * x - 0.08, k * x + 0.08, 0, door + 0.16, -0.02, 0.15, 'xXzZ');
    return;
  }
  if (end) {
    b.use(top, KIND.panel, HALL).box(-x, x, 0, high, 0, 0.12, 'xXzZ');
    b.use(low, KIND.panel, HALL).box(-x, x, 0.7, 1.35, -0.01, 0.13, 'zZ');
    return;
  }
  b.use(low, KIND.panel, HALL).box(-x, x, 0, 1.1, 0, 0.12, 'YzZ');
  b.use(GREY, KIND.paint, HALL).box(-x, x, 1.1, 1.2, -0.01, 0.13, 'zZ');
  b.use(top, KIND.panel, HALL).box(-x, x, high - 0.55, high, 0, 0.12, 'yzZ');
  g.use(0xa9c8d0, KIND.glass, { glow: 0.04 }).face([[-x, 1.2, 0.06], [x, 1.2, 0.06], [x, high - 0.55, 0.06], [-x, high - 0.55, 0.06]]);
  const n = Math.max(1, Math.round(wide / 2.4));
  b.use(STEEL, KIND.steel, HALL);
  for (let i = 0; i <= n; i++) b.box(-x + (wide * i) / n - 0.03, -x + (wide * i) / n + 0.03, 1.2, high - 0.55, 0.01, 0.11, 'xXzZ');
};

const advert = stands({ board: { frame: 0x23272b, pole: 0xbfc6ca } });

// The seats of a platform: low blocks, two back to back between two tracks (the colour of the first is for the side of the lower v, the
// colour of the second for the other; red in most stations, another colour or two in some). Every other place is a board with an advert.
export const seatBlocks = (front = RED, back = front) => function* (t, facts) {
  if (facts.n % 2) return yield* advert(t, facts);
  const { b } = t, { wide, island } = facts, w = Math.min(wide - 0.4, 2.2);
  for (const [z, color] of island ? [[-0.3, front], [0.3, back]] : [[0.3, front]]) {
    b.use(color, KIND.paint, PLATFORM).box(-w / 2, w / 2, 0, 0.45, z - 0.25, z + 0.25, 'xXYzZ');
    t.stand(-w / 2, w / 2, z - 0.25, z + 0.25, 0.45);
  }
};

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
    // Dark grey tiles in every hall of the photos (Kentonmen, UPM, Metro Prima). The walls around the stairs are clad in sand colour.
    floor: 0x4d5054,
    stairs: 0xcdb98a,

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

    // Thick columns in sand colour that open towards the ceiling, the path for blind people (cream on the dark floor) from the gates to the
    // stairs, and a few big black fans.
    more: together(
      columns({ kind: 'tulip', color: SAND, foot: 0x3d4146, wide: 0.8, flare: 2.1, every: 12, rows: [0.3, 0.7] }),
      guide({ color: 0xeee3b0, rib: 0xcabd84, dot: 0xb7a964 }),
      fans,
    ),

    // Mustard panels below, clear panes above, sand at the top.
    walls: wallsOf(MUSTARD, SAND),

    // Steel posts with blue flaps that glow.
    gates: gates('glass', { body: STEEL, top: 0x2a2f34, wing: BLUE, pass: 0x2fd06a, stop: 0xe2392f, glass: 0x3b82f0, rail: 0x9aa3a8, fence: 'glass', high: 1.05 }),

    // Before the gates: machines with a mustard head (those of this line were not seen, so these are a guess).
    tickets: tickets({ kind: 'kiosk', sign: 'tickets', body: 0xd8d2c2, trim: MUSTARD, dark: 0x1d2024, screen: 0x9fd8ff, header: MUSTARD, back: SAND, band: MUSTARD }),

    // A booth in mustard with a big window.
    ends: ends({
      counter: { kind: 'booth', sign: 'office', base: MUSTARD, frame: 0xbfc6ca, glass: 0xa9c8d0, fascia: 0xc98d12 },
      map: { kind: 'stand', line: 'PY' },
      adverts: true,
    }),
  },

  platform: {
    // Dark charcoal tiles, with a pale band beside the doors and black chevrons on it (Kentonmen).
    floor: 0x45484c, edge: 0xb4b2ab, line: 0xf0b90b,
    back: 0x585b60,

    // Low blocks in red, two back to back between two tracks; every other place is a board with an advert.
    stands: seatBlocks(),

    // A pale band along each edge, 2 m wide, and a black chevron on it in front of every door. Where the stairs come up the band is
    // narrower, so that it stays clear of their opening.
    *more({ b, s, plain }, { p, end }) {
      const at = s.L.platforms.indexOf(p), stairs = s.L.stairs.filter((q) => q.platform === at), sides = [[0, p.a, 1], [1, p.b, -1]].filter(([e]) => p.edges[e] >= 0);
      b.use(0xc9c7c0, KIND.tile, { night: 0.85 });
      for (const [, f, k] of sides) {
        for (let u = -end + 2; u < end - 2; u += 6) {
          const u1 = Math.min(u + 6, end - 2), start = (f(u) + f(u1)) / 2 + k * 0.85;
          let wide = 2;
          for (const q of stairs) {
            if (u1 > Math.min(q.u0, q.u1) - 0.3 && u < Math.max(q.u0, q.u1) + 0.3 && Math.sign(q.v - start) === k) wide = Math.min(wide, Math.abs(q.v - start) - STAIR / 2 - 0.05);
          }
          if (wide < 0.4) continue;
          facing(b, [[u, 0.01, f(u) + k * 0.85], [u, 0.01, f(u) + k * (0.85 + wide)], [u1, 0.01, f(u1) + k * (0.85 + wide)], [u1, 0.01, f(u1) + k * 0.85]], [0, 1, 0]);
        }
      }
      b.use(BLACK, KIND.paint, PLATFORM);
      for (const [e, f, k] of sides) {
        for (const d of s.edges.find((q) => q.platform === at && q.track === p.edges[e])?.doors ?? []) {
          if (Math.abs(d) < end - 3 && !stairs.some((q) => Math.abs(f(d) + k * 1.35 - q.v) < 1.6 && d > Math.min(q.u0, q.u1) - 0.8 && d < Math.max(q.u0, q.u1) + 0.8)) chevron(b, 0.02, d, f(d) + k * 1.35, k);
        }
      }
    },
  },

  // Below ground (Sentul Barat to Chan Sow Lin): a pale floor, a dark ceiling with long white lamps, tall black doors with a yellow strip on
  // top, orange timber on the ways up. In life the wall has another colour in each station: the stations that were looked at have a small
  // file of their own (putrajaya-*.js). Cream is for those that were not (Titiwangsa and Chan Sow Lin).
  room: {
    wall: 0xd8cfbd, floor: 0xd9d6ce, ceiling: 0x2a2d31, edge: 0x2a2d31,
    screens: { frame: 0x15171a, header: 0x1f2226, strip: YELLOW },
    *build(t, { p, F, R, end, level }) {
      const { b, s, st } = t, island = p.edges[0] >= 0 && p.edges[1] >= 0, m = (u) => (p.a(u) + p.b(u)) / 2, y = F + 0.012;
      // A grey band along each edge, from 0.8 to 2 m, under the chevrons (Hospital Kuala Lumpur, Chan Sow Lin). Not over the ways up.
      const stairs = s.L.stairs.filter((q) => q.platform === s.L.platforms.indexOf(p));
      b.use(0x9fa1a4, KIND.tile, { lit: t.lit });
      for (const [e, f, k] of [[0, p.a, 1], [1, p.b, -1]]) {
        if (p.edges[e] < 0) continue;
        for (let u = -end + 1; u < end - 1; u += 6) {
          const u1 = Math.min(u + 6, end - 1), [v0, v1, w0, w1] = [f(u) + k * 0.8, f(u1) + k * 0.8, f(u) + k * 2, f(u1) + k * 2];
          if (stairs.some((q) => Math.abs((v0 + w0) / 2 - q.v) < 1.9 && u1 > Math.min(q.u0, q.u1) - 0.3 && u < Math.max(q.u0, q.u1) + 0.3)) continue;
          facing(b, [[u, F + 0.007, v0], [u, F + 0.007, w0], [u1, F + 0.007, w1], [u1, F + 0.007, v1]], [0, 1, 0]);
        }
        yield;
      }
      // A black chevron on the floor at every door, pointing at it.
      b.use(BLACK, KIND.paint, { lit: t.lit });
      for (const [e, f] of [[0, p.a], [1, p.b]]) {
        if (p.edges[e] < 0) continue;
        const k = e ? -1 : 1, doors = s.edges.find((q) => q.platform === (st.stacked ? level : 0) && q.track === p.edges[e])?.doors ?? [];
        for (const d of doors) {
          if (Math.abs(d) <= end - 1) chevron(b, y, d, f(d) + k * 1.0, k);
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
      if (!t.L.raised) { // on the ground the hall stands between two roofs: the usual ones
        yield* t.usual();
        return yield* nameFrames(t);
      }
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
