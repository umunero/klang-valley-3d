// The look of the Kelana Jaya Line, the older stations (KJ1 to KJ24, opened in 1998 and 1999, also those below the ground). The newer
// ones, KJ25 to KJ37 (2016), have their own look: kelanajaya-new.js, it goes before this one.
//
// What was looked at (photos on Wikimedia Commons, only looked at, nothing taken from them): the ticket halls and platforms of
// Kelana Jaya, Taman Jaya, Universiti and Asia Jaya (raised), and the halls and platforms of Ampang Park, Kampung Baru and Dang Wangi
// (below ground). More in docs/handover/lines.md.
//
// A hall of cream and slate-blue tiles under a light ceiling, blue steel at the top of the walls, flap gates with red wings between
// silver railings, silver ticket machines in a row, a closed customer service cabin with a blue frame, and a white map board with a red
// head. Platforms with a green steel fence along the street, steel benches, blue posts under a corrugated roof.

import { KIND } from '../../world/build.js';
import { columns, diamonds, gates, ends, stands, roof, tickets } from './parts.js';

const BLUE = 0x1f4f9e, NAVY = 0x17305e, RED = 0xc8242f, CREAM = 0xdcd5c3, SLATE = 0x9aa5b1, TEAL = 0x2a8f86, STEEL = 0xbfc6ca;
const HALL = { night: 0.8 };

// The pieces of the hall, in the colours of the older stations.
const OLD = {
  gates: { body: 0x3a3f45, top: 0x15181c, wing: RED, plate: 0xf2c417, fence: 'bars', rail: 0xc9d0d4 },
  tickets: { kind: 'cabinet', sign: 'tickets', body: 0xb9bfc3, trim: RED, header: RED, back: CREAM, band: 0x7e1d22, reload: true },
  ends: {
    counter: { kind: 'desk', base: 0xe6e9ea, fascia: BLUE, frame: BLUE, sign: 'office' },
    map: { kind: 'stand', band: RED, plinth: 0x1b1e22 },
    steps: 'steps',
  },
};

export default {
  lines: ['KJ'],
  signs: { back: '#1b4f9c', ink: '#fff', soft: '#cfdcf2' },
  seat: 0x9ea6ab,
  escalator: 0xa9b0b4,
  boards: {
    tickets: { text: 'Tickets  ·  Tiket', back: '#1b4f9c', w: 512, h: 64 },
    office: { text: 'Customer Service', sub: 'Khidmat Pelanggan', back: '#17305e', w: 512, h: 96 },
    steps: { lines: [[null, '1  Choose where to go'], [null, '2  Pay'], [null, '3  Take the token']], ink: '#15181d', back: '#f4f6f7', w: 320, h: 144 },
  },

  inside: {
    stairs: 0xd6d2c6,

    // Thick square steel columns, painted blue (Abdullah Hukum, Taman Jaya, Bangsar), with a grey foot, where nothing is in the way.
    more: columns({ kind: 'square', color: BLUE, foot: 0x6b7278, wide: 0.6, every: 10 }),

    // Large squares of cream and slate, like a chess board. Weak devices get squares twice as large.
    *floor({ b, plain }, { x0, x1, z0, z1 }) {
      b.use(CREAM, KIND.tile, { night: 0.85 }).box(x0, x1, -0.02, 0, z0, z1, 'Y');
      b.use(SLATE, KIND.tile, { night: 0.85 });
      const y = 0.01, S = plain ? 2.4 : 1.2;
      for (let j = 0, z = z0; z < z1 - 0.05; j++, z += S) {
        for (let i = 0, x = x0; x < x1 - 0.05; i++, x += S) {
          if ((i + j) % 2) continue;
          b.box(x, Math.min(x + S, x1), y - 0.004, y, z, Math.min(z + S, z1), 'Y');
        }
        if (j % 3 === 2) yield;
      }
    },

    ceiling: 0xe2e4e4,

    // The usual wall, with a blue band of louvres over the glass.
    *walls({ b, usual }, { wide, high, door }) {
      const x = wide / 2;
      if (door) { // a doorway with a blue frame
        b.use(0xe4e0d4, KIND.panel, HALL).box(-x, x, door, high, 0, 0.12, 'zZ'); // no underside: the frame under it covers it
        b.use(BLUE, KIND.paint, HALL).box(-x, x, door, door + 0.14, -0.02, 0.15, 'yYzZ');
        for (const k of [-1, 1]) b.box(k * x - 0.07, k * x + 0.07, 0, door + 0.14, -0.02, 0.15, 'xXzZ');
        return;
      }
      yield* usual(0xe4e0d4);
      b.use(BLUE, KIND.louver, HALL).box(-x, x, high - 0.62, high - 0.3, -0.03, 0.15, 'zZ');
    },

    gates: gates('flap', OLD.gates),
    tickets: tickets(OLD.tickets),
    ends: ends(OLD.ends),
  },

  shell: { roof: roof('shed', { under: 0xa9b4bf }) },

  // Below the ground (Kampung Baru and Dang Wangi; KLCC and Masjid Jamek are meant to get files of their own, Ampang Park has one here): grey walls, a dark floor, a white ceiling,
  // square white columns, platform doors with black frames and a red line.
  room: {
    wall: 0xc9cdcf, floor: 0x777c81,
    column: { wide: 1, color: 0xecedee, foot: 0x555a5f },
    screens: { frame: 0x2b2f34, header: 0x2b2f34, strip: RED, ads: true },
  },

  platform: {
    floor: 0xcbc6ba, edge: 0xaaa69c, line: 0xf0b90b,

    // A parapet with a green steel fence on top, along the street.
    *back({ b, plain }, { wide }) {
      const x = wide / 2;
      b.use(0xb5b3ac, KIND.concrete, { night: 0.4 }).box(-x, x, 0, 0.45, 0, 0.1, 'YzZ');
      b.use(TEAL, KIND.steel, { night: 0.5 }).box(-x, x, 1.02, 1.08, 0.02, 0.08).box(-x, x, 0.72, 0.76, 0.03, 0.07);
      yield;
      for (let u = -x + 0.6; u < x; u += plain ? 4.8 : 2.4) b.box(u - 0.025, u + 0.025, 0.45, 1.08, 0.03, 0.07, 'xXzZ');
    },

    stands: stands({ bench: { kind: 'plank', seat: 0x9ea6ab, frame: BLUE }, board: { frame: NAVY }, bin: { body: 0x2a8f86 } }),

    // Yellow diamonds in the floor.
    more: diamonds({ color: 0xe3b50b, every: 3.6, long: 1.2, wide: 0.7 }),
  },
};
