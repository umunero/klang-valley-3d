// An example for the look of a line, with every key that is new in src/stations/lines/ (see the README there): to copy from, and for
// lines.test.js. It is not in the game.

import { KIND } from '../src/world/build.js';
import { board } from '../src/stations/parts.js';

const WHITE = 0xe8ecee, STEEL = 0xbfc6ca, DARK = 0x23272b, BLUE = 0x1d4f9e, GLASS = 0x9fc4cc, LAMP = 0xfff6e4, SEAT = 0x2f6fb5;
const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 }; // how much light they get from the lamps there after dark

export default {
  lines: ['KJ'],
  signs: { back: '#17305e', soft: '#c3d0e6' },
  escalator: STEEL,
  boards: {
    tickets: { text: 'Tickets  ·  Tiket', back: '#1d4f9e', w: 512, h: 64 },
    office: { text: 'Customer Service', sub: 'Khidmat Pelanggan', back: '#17305e', w: 512, h: 96 },
    steps: { lines: [[null, '1  Choose where to go'], [null, '2  Pay'], [null, '3  Take the token']], ink: '#15181d', back: '#f4f6f7', w: 320, h: 144 },
    behind: { text: 'Mind the gap', sub: 'Awas ruang di antara platform', back: '#f2c417', ink: '#15181d', w: 512, h: 96 },
  },

  inside: {
    floor: 0xbfc4c6,

    // Long panels with lamps between them. clear(z0, z1): from where to where there is no opening for stairs.
    *ceiling({ b }, { z0, z1, high, clear }) {
      const n = Math.round((z1 - z0) / 1.5), wide = (z1 - z0) / n;
      for (let i = 0; i < n; i++) {
        const [a, c] = [z0 + i * wide, z0 + (i + 1) * wide];
        for (const [x0, x1] of clear(a, c)) {
          b.use(i % 2 ? 0xdfe3e4 : 0xeef1f1, KIND.panel, { night: 0.62 }).face([[x0, high, a], [x1, high, a], [x1, high, c], [x0, high, c]]);
          if (i % 2) b.use(LAMP, 0, { glow: 0.85 }).box(x0 + 0.4, x1 - 0.4, high - 0.04, high, (a + c) / 2 - 0.07, (a + c) / 2 + 0.07, 'yzZ');
        }
        if (i % 4 === 3) yield;
      }
    },

    // One piece of wall, or one with a door in it. People see it from the hall and from the street.
    *walls({ b, g, color }, { wide, high, door, end }) {
      const x = wide / 2;
      if (door) {
        b.use(WHITE, KIND.panel, HALL).box(-x, x, door, high, 0, 0.12, 'yzZ');
        b.use(color, KIND.paint, HALL).box(-x, x, door, door + 0.14, -0.02, 0.15, 'yYzZ');
        for (const k of [-1, 1]) b.box(k * x - 0.07, k * x + 0.07, 0, door + 0.14, -0.02, 0.15, 'xXzZ');
        return;
      }
      b.use(WHITE, KIND.panel, HALL).box(-x, x, 0, end ? high : 1.05, 0, 0.12, end ? 'xXzZ' : 'YzZ');
      b.use(color, KIND.paint, HALL).box(-x, x, 0.86, 0.96, -0.01, 0.13, 'zZ');
      if (end) return;
      b.use(WHITE, KIND.panel, HALL).box(-x, x, high - 0.45, high, 0, 0.12, 'yzZ');
      g.use(GLASS, KIND.glass, { glow: 0.04 }).face([[-x, 1.05, 0.06], [x, 1.05, 0.06], [x, high - 0.45, 0.06], [-x, high - 0.45, 0.06]]);
      const n = Math.max(1, Math.round(wide / 1.8));
      b.use(STEEL, KIND.steel, HALL);
      for (let i = 0; i <= n; i++) b.box(-x + (wide * i) / n - 0.03, -x + (wide * i) / n + 0.03, 1.05, high - 0.45, 0.01, 0.11, 'xXzZ');
    },

    // Behind a door: glass up to the gates, and a machine on each side of both lanes. People walk through the lanes only, that is there already.
    *gates({ b, g }, { wide, lanes, from, to }) {
      for (const k of [-1, 1]) {
        const x = (k * wide) / 2;
        g.use(GLASS, KIND.glass, { glow: 0.04 }).face([[x, 0.1, 0.12], [x, 0.1, to], [x, 1.1, to], [x, 1.1, 0.12]]);
        b.use(STEEL, KIND.steel, HALL).box(x - 0.03, x + 0.03, 1.08, 1.14, 0.12, to).box(x - 0.03, x + 0.03, 0, 0.1, 0.12, to, 'xXYZ');
      }
      yield;
      for (const x of [lanes[0] * 2, 0, lanes[1] * 2]) {
        b.use(WHITE, KIND.steel, HALL).box(x - 0.11, x + 0.11, 0.08, 0.94, from, to, 'xXzZ');
        b.use(DARK, KIND.paint, HALL).box(x - 0.13, x + 0.13, 0.94, 1, from, to).box(x - 0.09, x + 0.09, 0, 0.08, from + 0.05, to - 0.05, 'xXzZ');
        // Where people hold their card, and the arrow: green for who comes from the hall, red for who comes from the door.
        b.use(BLUE, KIND.screen, { glow: 0.5 }).box(x - 0.08, x + 0.08, 1, 1.02, to - 0.42, to - 0.2, 'xXYzZ');
        b.use(0x2fd06a, KIND.screen, { glow: 0.8 }).face([[x - 0.06, 0.66, to + 0.004], [x + 0.06, 0.66, to + 0.004], [x + 0.06, 0.8, to + 0.004], [x - 0.06, 0.8, to + 0.004]]);
        b.use(0xe2392f, KIND.screen, { glow: 0.8 }).face([[x + 0.06, 0.66, from - 0.004], [x - 0.06, 0.66, from - 0.004], [x - 0.06, 0.8, from - 0.004], [x + 0.06, 0.8, from - 0.004]]);
      }
    },

    // Before the gates of every door, beside the lanes: two ticket machines, with a board over them. People see their backs from the hall.
    *tickets({ b, sign }, { wide, deep }) {
      const x = wide / 2, front = deep - 0.01;
      b.use(WHITE, KIND.panel, HALL).box(-x, x, 0, 2.3, 0, 0.12, 'xXYzZ').box(-x, x, 1.98, 2.3, 0.12, deep, 'xXyYZ');
      yield;
      for (const k of [-1, 1]) {
        const [p, q] = [k * x * 0.5 - 0.31, k * x * 0.5 + 0.31], m = (p + q) / 2;
        b.use(BLUE, KIND.paint, HALL).box(p, q, 0, 1.95, 0.12, front, 'xXZ');
        b.use(DARK, KIND.paint, HALL).box(p + 0.05, q - 0.05, 0.95, 1.8, front, front + 0.005, 'Z').box(m - 0.18, m + 0.18, 0.4, 0.6, front, front + 0.005, 'Z');
        b.use(0x9fd8ff, KIND.screen, { glow: 0.6 }).box(m - 0.22, m + 0.1, 1.2, 1.66, front + 0.005, front + 0.01, 'Z');
        b.use(0xf2c417, KIND.paint, HALL).box(m + 0.15, m + 0.23, 1.2, 1.3, front + 0.005, front + 0.02, 'xXyYZ');
      }
      sign('tickets', 0, 2.06, deep + 0.01, wide - 0.08, (wide - 0.08) / 8);
    },

    // The free places at the end walls, the widest one first: an office there, and adverts where room is left.
    *ends({ b, g, sign, stand, plain }, { n, wide, deep }) {
      let x = -wide / 2 + 0.15; // from the left
      if (!n && wide > 8 && deep > 2) {
        const [x0, x1, z] = [x, x + 3.6, 2.1];
        b.use(WHITE, KIND.panel, HALL).box(x0, x1, 0, 1, 0, z, 'xXZ').box(x0, x1, 2.35, 2.95, 0, z, 'xXyYZ');
        b.use(DARK, KIND.stone, HALL).box(x0 - 0.05, x1 + 0.05, 1, 1.05, z - 0.35, z + 0.2);
        b.use(STEEL, KIND.steel, HALL);
        for (const [p, q] of [[x0, z], [x1, z], [x0, 0.06], [x1, 0.06], [(x0 + x1) / 2, z]]) b.box(p - 0.04, p + 0.04, 1, 2.35, q - 0.04, q + 0.04, 'xXzZ');
        g.use(GLASS, KIND.glass, { glow: 0.12 }).face([[x0, 1.22, z], [x1, 1.22, z], [x1, 2.35, z], [x0, 2.35, z]]);
        for (const p of [x0, x1]) g.face([[p, 1, 0], [p, 1, z], [p, 2.35, z], [p, 2.35, 0]]);
        b.use(LAMP, 0, { glow: 0.8 }).box(x0 + 0.5, x1 - 0.5, 2.31, 2.35, 0.9, 1.1, 'yxXzZ');
        // Behind the glass a cupboard and two screens.
        if (!plain) {
          b.use(0xa9b4bb, KIND.panel, { night: 0.8, lit: 0.15 }).box(x0 + 0.3, x1 - 0.3, 0, 1.9, 0.02, 0.4, 'xXYZ');
          b.use(DARK, KIND.paint, HALL);
          for (const p of [x0 + 0.9, x1 - 0.9]) b.box(p - 0.25, p + 0.25, 1.12, 1.46, 1.5, 1.54, 'xXYyzZ');
        }
        sign('office', (x0 + x1) / 2, 2.4, z + 0.01, 2.6, 0.49);
        stand(x0 - 0.05, x1 + 0.05, 0, z + 0.2, 2.95);
        x = x1 + 0.6;
        yield;
      }
      if (x + 1.6 < wide / 2) {
        sign('steps', x + 0.8, 1.15, 0.03, 1.6, 0.72);
        x += 1.9;
      }
      for (let i = n; x + 1.1 < wide / 2; x += plain ? 2.4 : 1.2, i++) sign(i, x + 0.55, 0.65, 0.03, 0.95, 1.85);
    },
  },

  platform: {
    floor: 0xc4c8c8, edge: 0xdadcdb, line: 0xf0b90b,

    // The wall behind the train's side: panels with a rail, white from the street too.
    *back({ b, color }, { wide }) {
      const x = wide / 2;
      b.use(WHITE, KIND.panel, PLATFORM).box(-x, x, 0, 1.1, 0, 0.1, 'YzZ');
      b.use(color, KIND.paint, PLATFORM).box(-x, x, 0.8, 0.95, -0.01, 0.11, 'zZ');
      b.use(STEEL, KIND.steel, PLATFORM).box(-x, x, 1.22, 1.27, 0.02, 0.07);
      yield;
      for (let u = -x + 0.6; u < x; u += 2.4) b.box(u - 0.02, u + 0.02, 1.1, 1.22, 0.03, 0.06, 'xXzZ');
    },

    // In turns three seats and a board with adverts. On a platform between two tracks they stand in the middle and look to both sides.
    *stands({ b, sign, stand, plain }, { n, wide, deep, island }) {
      if (n % 2) {
        b.use(STEEL, KIND.steel, PLATFORM);
        const z = island ? 0 : 0.2;
        for (const x of [-0.62, 0.62]) b.box(x - 0.04, x + 0.04, 0, 2.2, z - 0.05, z + 0.05, 'xXYzZ');
        b.use(DARK, KIND.paint, PLATFORM).box(-0.58, 0.58, 0.45, 2.15, z - 0.04, z + 0.04, 'yYzZ');
        sign(n, 0, 0.5, z + 0.05, 0.84, 1.6);
        stand(-0.66, 0.66, z - 0.05, z + 0.05, 2.2);
        return;
      }
      const seats = Math.floor((wide - 0.4) / 0.6), rows = island ? [[0.32, 1], [-0.32, -1]] : [[0.45, 1]];
      for (const [z, k] of rows) {
        b.use(SEAT, KIND.paint, PLATFORM);
        for (let i = 0; i < seats; i++) {
          const x = (i - (seats - 1) / 2) * 0.6;
          b.box(x - 0.25, x + 0.25, 0.41, 0.46, z - 0.22, z + 0.22);
          b.box(x - 0.25, x + 0.25, 0.5, 0.86, z - k * 0.24, z - k * 0.2, plain ? 'zZ' : 'xXYyzZ');
        }
      }
      b.use(DARK, KIND.steel, PLATFORM);
      for (const x of [-1, 1]) b.box((x * seats * 0.6) / 2.6 - 0.04, (x * seats * 0.6) / 2.6 + 0.04, 0, 0.41, island ? -0.35 : 0.3, island ? 0.35 : 0.5, 'xXzZ');
      stand(-seats * 0.3, seats * 0.3, island ? -deep / 2 : 0.2, island ? deep / 2 : 0.7, 0.86);
    },
  },

  // The way down into every station below ground: a flat roof on glass, with the name of the station and the letter of the exit.
  entrances: {
    stone: 0x8d9499,
    all: {
      w: 2.2,
      build(t) {
        // t.station: the boards of the station itself, 'front' with its name and 'exit' with the letter of this exit.
        const { b, g, color, high } = t, own = { ...t, ...t.station }, w = 2.2, [x0, x1] = [-5.2, 4.5], low = high(x0, 0);
        b.use(STEEL, KIND.steel, { night: 0.55 });
        for (const x of [x0 + 0.1, -0.4, x1 - 0.1]) for (const k of [-1, 1]) b.box(x - 0.07, x + 0.07, Math.min(high(x, k * w), 0) - 0.3, 3.1, k * w - 0.07, k * w + 0.07, 'xXzZ');
        g.use(GLASS, KIND.glass, { glow: 0.07 });
        for (const k of [-1, 1]) g.face([[-3.3, 0.95, k * w], [x1, 0.95, k * w], [x1, 3.1, k * w], [-3.3, 3.1, k * w]]);
        g.face([[x1, 0.95, w], [x1, 0.95, -w], [x1, 3.1, -w], [x1, 3.1, w]]);
        b.use(WHITE, KIND.panel, { night: 0.5, lit: 0.05 }).box(x0 - 0.3, x1 + 0.3, 3.1, 3.5, -w - 0.4, w + 0.4);
        b.use(color, KIND.paint, { night: 0.6, lit: 0.08 }).box(x0 - 0.32, x1 + 0.32, 3.5, 3.62, -w - 0.42, w + 0.42);
        b.use(LAMP, 0, { glow: 0.9 }).box(x0 + 0.6, x1 - 0.4, 3.06, 3.1, -0.1, 0.1, 'yxXzZ');
        // Both face the street, against x.
        board(own, 'front', [[x0 - 0.31, 3.12, -1.44], [x0 - 0.31, 3.12, 1.44], [x0 - 0.31, 3.48, 1.44], [x0 - 0.31, 3.48, -1.44]]);
        b.use(DARK, KIND.paint, { night: 0.5 }).box(x0 - 0.1, x0, low, 2.9, w + 0.5, w + 1.3);
        board(own, 'exit', [[x0 - 0.11, 2.4, w + 0.5], [x0 - 0.11, 2.4, w + 1.3], [x0 - 0.11, 2.8, w + 1.3], [x0 - 0.11, 2.8, w + 0.5]]);
        t.wall(x0 - 0.05, w + 0.5, x0 - 0.05, w + 1.3, -0.5, 3);
      },
    },
  },

  room: { wall: 0x2a5aa0, floor: 0xb9bdbf, ceiling: 0x2a2d31, column: { wide: 0.9, color: WHITE, foot: STEEL }, screens: { frame: STEEL, strip: BLUE, ads: true } },
};
