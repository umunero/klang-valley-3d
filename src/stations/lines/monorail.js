// The look of the KL Monorail: every station of the line that has no file of its own (MR1 to MR3 and MR7 to MR11). Hang Tuah, Imbi and Bukit
// Bintang have files of their own and are its brothers: green name plates, cream steel, red and cream slanted posts, black steel under the hall.
// Made after photos of Titiwangsa, Chow Kit and Raja Chulan, see docs/handover/lines-monorail.md. How a look is written: README.md here.
//
// The ticket hall is a roofed deck, open to the sides. In the game it is a room under the platforms, so the walls are a railing of mesh, glass and cream
// steel, and the ceiling shows beams and the dark underside of the deck.

import { KIND } from '../../world/build.js';
import { counter, gates, lineMap, machines } from './parts.js';

const GREEN = 0x2e8b57, CREAM = 0xdcd3bd, BEAM = 0xf2ebd9, PLASTER = 0xd8ceb6, DECK = 0xc3c8ca, DARK = 0x2b2f33, STEEL = 0xbfc6ca, MESH = 0x4b5256;
const GLASS = 0xa9c8d0, LAMP = 0xfff4dc, RED = 0xa8202a;
const HALL = { night: 0.8 };

// What is built at the end walls: an office with glass on all sides, then two machines, a map on a red foot and the adverts. It is the
// flow of `ends()` in parts.js, but the office comes where 2.3 m are free, the red panel stands at its side.
const OFFICE = { kind: 'booth', sign: 'office', base: 0xa9bcc3, w: 3.6 }, MACHINES = { kind: 'cabinet', count: 2, body: 0xe9ecec, trim: 0xd4501f, dark: 0x1d2024, screen: 0x8fd0ff, sign: 'tickets' };
const MAP = { kind: 'stand', plinth: RED, frame: 0xe8ecee };

export default {
  lines: ['MR'],
  signs: { back: '#2e8b57', ink: '#ffffff', soft: '#d3e8da' }, // green plates with white words
  escalator: 0xb8bfc3,
  seat: 0xaeb6ba,
  boards: {
    office: { text: 'Customer Service', sub: 'Khidmat Pelanggan', back: '#2e8b57', ink: '#ffffff', w: 512, h: 96 },
    tickets: { text: 'Mesin Tiket', sub: 'Ticket Machine', back: '#f1f3f2', ink: '#1b1e22', w: 512, h: 64 },
  },

  inside: {
    floor: 0xc7c9ca, // big pale grey tiles

    // The dark underside of the deck, with cream beams across where no stairs open it, and tube lamps under them.
    *ceiling({ b, plain }, { x0, x1, z0, z1, high, holes, clear }) {
      const cuts = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((p, q) => p - q);
      b.use(DECK, KIND.panel, { night: 0.5 });
      for (let i = 1; i < cuts.length; i++) {
        const [u0, u1] = [cuts[i - 1], cuts[i]], mid = (u0 + u1) / 2;
        let z = z0;
        for (const h of holes.filter((q) => mid > q[0] && mid < q[1]).sort((p, q) => p[2] - q[2])) {
          if (h[2] > z + 0.02) b.face([[u0, high, z], [u1, high, z], [u1, high, h[2]], [u0, high, h[2]]]);
          z = h[3];
        }
        if (z < z1 - 0.02) b.face([[u0, high, z], [u1, high, z], [u1, high, z1], [u0, high, z1]]);
      }
      yield;
      const step = plain ? 5.4 : 2.7;
      let n = 0;
      for (const [a, c] of clear(z0, z1)) {
        for (let x = a + 0.9; x < c - 0.4; x += step, n++) {
          b.use(BEAM, KIND.paint, { night: 0.7 }).box(x - 0.1, x + 0.1, high - 0.4, high, z0, z1, 'xXy');
          if (n % 2 === 0) for (const z of [z0 + (z1 - z0) * 0.3, z0 + (z1 - z0) * 0.7]) b.use(LAMP, 0, { glow: 0.85 }).box(x - 0.6, x + 0.6, high - 0.44, high - 0.4, z - 0.06, z + 0.06, 'y');
        }
      }
    },

    // The long sides: a low panel of mesh with a rail, glass above it between cream posts, and braces in some of the bays. A doorway has two
    // posts and a dark lintel. The end walls are plain plaster.
    *walls({ b, g, color, plain }, { wide, high, door, end }) {
      const x = wide / 2;
      if (door) {
        b.use(BEAM, KIND.paint, HALL);
        for (const k of [-1, 1]) b.box(k * x - 0.07, k * x + 0.07, 0, high, -0.02, 0.14, 'xXzZ');
        b.use(DARK, KIND.paint, HALL).box(-x, x, door, high, 0, 0.12, 'yzZ');
        b.use(color, KIND.paint, HALL).box(-x, x, door, door + 0.07, -0.02, 0.14, 'yzZ');
        return;
      }
      if (end) {
        b.use(PLASTER, KIND.panel, HALL).box(-x, x, 0, high, 0, 0.12, 'xXzZ');
        b.use(DARK, KIND.paint, HALL).box(-x, x, 0, 0.14, -0.01, 0.13, 'zZ');
        return;
      }
      b.use(MESH, KIND.steel, HALL).box(-x, x, 0, 1.05, 0, 0.12, 'YzZ');
      b.use(STEEL, KIND.steel, HALL).box(-x, x, 1.05, 1.1, -0.01, 0.13, 'yYzZ');
      b.use(DARK, KIND.paint, HALL).box(-x, x, high - 0.3, high, 0, 0.12, 'yzZ');
      g.use(GLASS, KIND.glass, { glow: 0.04 }).face([[-x, 1.1, 0.06], [x, 1.1, 0.06], [x, high - 0.3, 0.06], [-x, high - 0.3, 0.06]]);
      const bays = Math.max(1, Math.round(wide / 2.4));
      b.use(BEAM, KIND.paint, HALL);
      for (let i = 1; i < bays; i++) {
        const p = -x + (wide * i) / bays;
        b.box(p - 0.05, p + 0.05, 0, high - 0.3, -0.01, 0.13, 'xXzZ');
      }
      if (plain) return;
      for (let i = 0; i < bays; i += 3) {
        const [p, q] = [-x + (wide * i) / bays, -x + (wide * (i + 1)) / bays];
        b.beam([p, 1.1, 0.06], [q, high - 0.3, 0.06], 0.05, 0.1).beam([p, high - 0.3, 0.06], [q, 1.1, 0.06], 0.05, 0.1);
      }
    },

    // Flaps in red, steel posts, railings of bars at the sides.
    gates: gates('flap', { body: 0xb9c0c3, top: 0x202427, wing: RED, plate: 0xf2c417, fence: 'bars', rail: 0xaab2b6 }),

    *ends(t, { n, wide, deep }) {
      const { sign, plain, b } = t, right = wide / 2 - 0.15;
      let x = -wide / 2 + 0.15;
      if (!n && wide > 8 && deep > 2.3) {
        const d = counter(t, OFFICE.kind, x, x + OFFICE.w, OFFICE);
        const [r0, r1] = [x + OFFICE.w + 0.04, x + OFFICE.w + 0.52]; // the red panel beside its front, from the floor to the band
        b.use(RED, KIND.paint, HALL).box(r0, r1, 0, 2.95, d - 0.2, d - 0.08, 'xXYzZ');
        t.stand(r0, r1, d - 0.2, d - 0.08, 2.95);
        x += OFFICE.w + 0.75;
        yield;
      }
      const w = 0.66, many = Math.min(MACHINES.count, Math.floor((right - x) / w));
      if (many > 0) {
        const x1 = machines(t, MACHINES.kind, x, many, MACHINES);
        if (x1 - x > 0.9) sign(MACHINES.sign, (x + x1) / 2, 2.05, 0.05, Math.min(2.4, x1 - x), Math.min(2.4, x1 - x) / 8);
        x = x1 + 0.3;
        yield;
      }
      if (right - x > 1.25 && (n % 2 === 0 || !many)) {
        lineMap(t, MAP.kind, x + 0.475, 0.3, MAP);
        x += 1.25;
      }
      for (let i = n; x + 1.1 < right; x += plain ? 2.4 : 1.2, i++) sign(i, x + 0.55, 0.65, 0.03, 0.95, 1.85);
    },
  },
};
