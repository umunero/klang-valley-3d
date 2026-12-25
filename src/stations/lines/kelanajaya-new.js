// The look of the newer stations of the Kelana Jaya Line, KJ25 Lembah Subang to KJ37 Putra Heights (opened in 2016). They are all raised.
// This file goes before kelanajaya.js, which has the older ones.
//
// What was looked at (photos on Wikimedia Commons, only looked at, nothing taken from them): the halls and platforms of SS15, SS18,
// Wawasan and Putra Heights, and the roofs of Lembah Subang, Ara Damansara, Glenmarie and Wawasan. More in docs/handover/lines.md.
//
// White halls with square white columns, a light ceiling of long strips, white and grey louvres at the top of the walls, slim steel
// flap gates with raspberry wings and a zebra crossing before them, a glass pavilion for customer service with a raspberry band, grey
// kiosks with a green screen. Platforms with a glass fence along the street, seats of steel, white round posts under a long white roof.

import { KIND } from '../../world/build.js';
import { columns, diamonds, gates, guide, ends, lamps, stands, roof, together } from './parts.js';

const RASP = 0xa50f3c, WHITE = 0xf2f4f4, GREY = 0xd9dcdd, STEEL = 0xc3c9cc, BLACK = 0x1b1e22;
const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };

export default {
  codes: ['KJ25', 'KJ27', 'KJ28', 'KJ29', 'KJ30', 'KJ31', 'KJ32', 'KJ34', 'KJ35', 'KJ36', 'KJ37'], // KJ26 and KJ33 have a look of their own (kelanajaya-wawasan.js)
  signs: { back: '#a50f3c', ink: '#fff', soft: '#f3c9d6' },
  seat: 0xb9bfc3,
  escalator: 0xe1e4e5,
  boards: {
    tickets: { text: 'Tickets  ·  Tiket', back: '#a50f3c', w: 512, h: 64 },
    office: { text: 'Customer Service', sub: 'Khidmat Pelanggan', back: '#f4f6f7', ink: '#a50f3c', w: 512, h: 96 },
    steps: { lines: [[null, '1  Choose where to go'], [null, '2  Pay'], [null, '3  Take the token']], ink: '#15181d', back: '#f4f6f7', w: 320, h: 144 },
  },

  inside: {
    floor: GREY,
    stairs: 0xe6e8e9,

    // A dark ceiling with round lamps in a grid.
    ceiling: lamps({ color: 0x7b8289, r: 0.14, every: [3, 3] }),

    // Square white columns in a row along the middle of the hall, and the yellow path for blind people from the gates to the stairs.
    more: together(columns({ kind: 'square', color: WHITE, foot: 0x8d959a, wide: 0.6, every: 10 }), guide()),

    // White walls with a band of grey louvres under the ceiling. Doors keep the usual frame in the colour of the line.
    *walls({ b, usual }, { wide, high, door }) {
      yield* usual(WHITE);
      if (door) return;
      const x = wide / 2;
      b.use(0xdde1e3, KIND.louver, HALL).box(-x, x, high - 0.62, high - 0.3, -0.03, 0.15, 'zZ');
    },

    gates: gates('flap', { body: 0xc4cacd, top: BLACK, wing: RASP, plate: 0xf2c417, fence: 'glass' }),

    ends: ends({
      counter: { kind: 'booth', base: 0xe8ecee, fascia: RASP, stripe: 0xf4f6f7, frame: STEEL },
      machines: { kind: 'kiosk', count: 3, sign: 'tickets', body: 0xb9bfc3, header: 0xc8242f, trim: 0xc8242f, led: 0x39d36b, reload: true, niche: { back: 0x3a3f45, frame: 0xe6e8e9 } },
      map: { kind: 'wall', band: RASP },
      steps: 'steps',
    }),
  },

  // White posts that fork like trees under a pale sheet that lets the light through (weak devices get an opaque one).
  shell: { roof: roof('shed', { post: WHITE, truss: WHITE, rod: STEEL, sheet: 0xe9eef0, under: 0xf4f6f7, edge: RASP, round: true, tree: true, glass: 0.5, bars: 0xdfe3e5, lit: 0.45 }) },

  platform: {
    floor: 0xd3d6d8, edge: 0xbfc3c5, line: 0xf0b90b,

    // A low white wall with a glass fence on it and a steel rail on top.
    *back({ b, g, plain }, { wide }) {
      const x = wide / 2;
      b.use(WHITE, KIND.concrete, { night: 0.5 }).box(-x, x, 0, 0.4, 0, 0.1, 'YzZ');
      b.use(STEEL, KIND.steel, PLATFORM).box(-x, x, 1.12, 1.17, 0.02, 0.08);
      g.use(0x9fc4cc, KIND.glass, { glow: 0.04 }).face([[-x, 0.4, 0.05], [x, 0.4, 0.05], [x, 1.12, 0.05], [-x, 1.12, 0.05]]);
      yield;
      for (let u = -x + 0.6; u < x; u += plain ? 4.8 : 2.4) b.box(u - 0.025, u + 0.025, 0.4, 1.12, 0.03, 0.07, 'xXzZ');
    },

    stands: stands({ bench: { kind: 'shell', seat: 0xb9bfc3, frame: 0x6c7378 }, board: { frame: 0x6c7378 }, bin: { body: 0xb9bfc3 } }),

    // Grey diamonds in the floor, each with a pale one inside.
    more: diamonds({ color: 0xaab0b5, inner: 0xeceeef, long: 1.5, wide: 0.95 }),
  },
};
