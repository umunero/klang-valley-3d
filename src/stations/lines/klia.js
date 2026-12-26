// The look of KLIA Transit (KT2 Bandar Tasik Selatan, KT3 Putrajaya & Cyberjaya, KT4 Salak Tinggi, KT5 KLIA T1, KT6 KLIA T2; KT1 KL Sentral
// has a file of its own). All five stand on the ground, with a ticket hall on a bridge over the tracks. The notes and the photos that were
// looked at (only looked at, nothing taken from them) are in docs/handover/lines-shah-alam-klia.md.
//
// The boards are magenta with white words, as on the whole rail link to the airport. A hall of grey polished stone with a ceiling of narrow
// slats and round lamps (dark bronze at the airport, with large dark triangles in the floor), white walls, steel gates with red flaps, a
// plain office window under a magenta band, kiosks with a magenta head. Platforms of light grey with a yellow-orange line, under a flat
// concrete deck with beams and a thin edge in the colour of the line, on white round columns.

import { KIND } from '../../world/build.js';
import { FLOOR, STAIR } from '../../../shared/station.js';
import { ends, stands, tickets } from './parts.js';
import { steelGates, towards } from './shahalam.js';

const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };
const MAGENTA = 0xa3147a, WHITE = 0xeceeee, STONE = 0xbcb8b3, GREY = 0xc4cacf, BRONZE = 0x8c806e, LAMP = 0xfff6e4;
export const AIRPORT = ['KT5', 'KT6'];
const airport = (s) => AIRPORT.includes(s.st.codes.KT);

const spread = (from, to, step) => {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};

export default {
  lines: ['KT'],
  signs: { back: '#a3147a', ink: '#fff', soft: '#f1d3e5' },
  seat: 0xaab1b5,
  escalator: 0xc3c9cc,
  boards: {
    tickets: { text: 'Tickets  ·  Tiket', back: '#a3147a', w: 512, h: 64 },
    office: { text: 'Customer Service', sub: 'Khidmat Pelanggan', back: '#a3147a', w: 512, h: 96 },
  },

  inside: {
    // Grey polished stone. At the airport big dark triangles lie in it, in two rows along the hall.
    *floor(t, { x0, x1, z0, z1 }) {
      yield* t.usual(STONE);
      if (!airport(t.s)) return;
      const { b } = t;
      b.use(0x474c50, KIND.paint, HALL);
      let n = 0;
      for (let z = z0 + 1.6; z < z1 - 1.2; z += 3, n++) {
        for (const u of [(x0 + x1) / 2 - 2.6, (x0 + x1) / 2 + 2.6]) {
          const k = n % 2 ? 1 : -1;
          towards(b, [[u - 0.95, 0.012, z - 0.8 * k], [u + 0.95, 0.012, z - 0.8 * k], [u, 0.012, z + 0.8 * k]], [0, 1, 0]);
        }
      }
    },

    // Narrow slats along the hall under the deck, with round lamps: grey aluminium, at the airport dark bronze. (On the ground the ceiling
    // belongs to the deck, so these are a second one a hand below it.)
    *ceiling(t, { x0, x1, z0, z1, high }) {
      const { b, s, plain } = t, y = high - 0.04;
      b.use(airport(s) ? BRONZE : GREY, KIND.louver, { night: 0.6, lit: 0.22 }).face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
      yield;
      b.use(LAMP, 0, { glow: 0.85 });
      const r = 0.17;
      for (let z = z0 + 2.2; z < z1 - 1.5; z += 3.2) {
        for (let u = x0 + 1.4; u < x1 - 0.8; u += 3.2) {
          if (plain) b.box(u - r, u + r, y - 0.01, y, z - r, z + r, 'y');
          else b.face(Array.from({ length: 8 }, (_, k) => [u + Math.cos((k / 8) * Math.PI * 2) * r, y - 0.01, z + Math.sin((k / 8) * Math.PI * 2) * r]));
        }
      }
    },

    walls: 0xe6e9ea,
    stairs: 0xe6e9ea, // the walls around the stairs: white like the walls of the hall

    // At the airport: white round columns with a steel ring at the foot, two rows along the hall (as in the hall of KLIA T1). They stand
    // beside the way from the gates to the stairs, never in front of the stairs, and people cannot walk through them.
    *more(t, { x0, x1, z0, z1, high }) {
      if (!airport(t.s)) return;
      const { b, s, plain } = t, m = (x0 + x1) / 2, zm = (z0 + z1) / 2, reach = Math.min(z1 - zm, zm - z0) - 2.6, r = 0.42, sides = plain ? 8 : 14;
      for (let d = 4.6; d <= reach; d += 5) {
        for (const k of [-1, 1]) {
          const z = zm + k * d;
          if (s.L.stairs.some((q) => Math.abs(q.v - z) < STAIR / 2 + 1.6)) continue;
          for (const x of [m - 2.9, m + 2.9]) {
            yield;
            b.use(WHITE, KIND.panel, HALL).tube([x, 0, z], [x, high, z], r, r, sides, false);
            b.use(0xaeb4b8, KIND.steel, HALL).tube([x, 0, z], [x, 0.16, z], r + 0.035, r + 0.035, sides, true);
            t.stand(x - r - 0.02, x + r + 0.02, z - r - 0.02, z + r + 0.02, high);
          }
        }
      }
    },
    gates: steelGates(),

    // Before the gates: kiosks with a magenta head, under a magenta band.
    tickets: tickets({ kind: 'kiosk', sign: 'tickets', body: 0xb7bdc1, trim: MAGENTA, header: MAGENTA, led: 0x39d36b, back: 0xe4e7e8, band: MAGENTA }),

    // A plain office window under a magenta band; a map of the line.
    ends: ends({
      counter: { kind: 'window', base: 0xe4e7e8, fascia: MAGENTA, frame: 0x8f979c, top: 0x2b2f33, sign: 'office' },
      map: { kind: 'wall' },
    }),
  },

  platform: {
    floor: 0xc9cdd0, edge: 0xa9adb0, line: 0xeaa40c,
    stands: stands({ bench: { kind: 'plank', seat: 0xa7adb1, frame: 0x72797e }, board: { frame: 0x2b2f33, pole: 0xbfc6ca }, bin: { body: 0xaab1b5, lid: 0x2b2f33 } }),
  },

  shell: {
    // A flat concrete deck with beams under it and a thin edge in the colour of the line, on white round columns. The columns stand where
    // the usual posts do (t.posts), so the seats keep clear of them. A platform at the side: the columns stand in front of its back wall
    // and the deck reaches over the track. Between two tracks: the columns stand in the middle, two beside the stairs.
    *roof(t) {
      const { b, L, posts, color, plain, wall } = t;
      const stretches = [];
      for (const u of posts) {
        const last = stretches.at(-1);
        if (last && u - last.at(-1) < 15) last.push(u);
        else stretches.push([u]);
      }
      const lo = FLOOR + 3.5, T = 0.3;
      for (const [i, p] of L.platforms.entries()) {
        const island = p.edges[0] >= 0 && p.edges[1] >= 0, track = p.edges[1] >= 0 ? 1 : -1;
        const busy = L.stairs.filter((q) => q.platform === i).map((q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)]);
        // From the outer edge of the deck to the other, at u.
        const edges = (u) => (island ? [p.a(u) - 0.3, p.b(u) + 0.3] : track > 0 ? [p.a(u) - 0.35, p.b(u) + 1.1] : [p.a(u) - 1.1, p.b(u) + 0.35]);
        for (const list of stretches) {
          yield;
          const from = list[0] - 2, to = list.at(-1) + 2, us = spread(from, to, 6);
          // The deck, piece by piece along the platform: top, soffit, and the edges.
          for (let k = 1; k < us.length; k++) {
            const [u0, u1] = [us[k - 1], us[k]], [a0, c0] = edges(u0), [a1, c1] = edges(u1);
            b.use(0xd3d5d4, KIND.concrete, { night: 0.15 });
            towards(b, [[u0, lo + T, a0], [u1, lo + T, a1], [u1, lo + T, c1], [u0, lo + T, c0]], [0, 1, 0]);
            b.use(0x565b60, 0, { night: 0.45, lit: 0.27 });
            towards(b, [[u0, lo, a0], [u1, lo, a1], [u1, lo, c1], [u0, lo, c0]], [0, -1, 0]);
            b.use(color, KIND.paint, { night: 0.3 });
            for (const [v0, v1, n] of island ? [[a0, a1, -1], [c0, c1, 1]] : track > 0 ? [[c0, c1, 1]] : [[a0, a1, -1]]) {
              towards(b, [[u0, lo, v0], [u1, lo, v1], [u1, lo + T, v1], [u0, lo + T, v0]], [0, 0, n]);
            }
            if (!island) {
              b.use(0xd3d5d4, KIND.concrete, { night: 0.15 });
              const [v0, v1] = track > 0 ? [a0, a1] : [c0, c1];
              towards(b, [[u0, lo, v0], [u1, lo, v1], [u1, lo + T, v1], [u0, lo + T, v0]], [0, 0, -track]);
            }
          }
          b.use(0xd3d5d4, KIND.concrete, { night: 0.15 });
          for (const [u, n] of [[from, -1], [to, 1]]) {
            const [a, c] = edges(u);
            towards(b, [[u, lo, a], [u, lo, c], [u, lo + T, c], [u, lo + T, a]], [n, 0, 0]);
          }
          // Beams across, under the deck: over every column and between.
          b.use(0xc9cbca, KIND.concrete, { night: 0.15 });
          for (const u of plain ? list : spread(list[0], list.at(-1), 4.5)) {
            const [a, c] = edges(u);
            b.beam([u, lo - 0.2, a + 0.2], [u, lo - 0.2, c - 0.2], 0.32, 0.4);
          }
          // Columns.
          for (const u of list) {
            yield;
            const [a, c] = [p.a(u), p.b(u)], m = (a + c) / 2, stairs = busy.some(([x, y]) => u > x - 0.6 && u < y + 0.6);
            const at = island ? (stairs ? [m - STAIR / 2 - 0.3, m + STAIR / 2 + 0.3] : [m]) : [track > 0 ? a + 0.3 : c - 0.3];
            b.use(WHITE, KIND.steel, { night: 0.4 });
            for (const v of at) {
              b.tube([u, FLOOR, v], [u, lo - 0.1, v], 0.19, 0.17, plain ? 6 : 12, false);
              wall(u - 0.19, v, u + 0.19, v, FLOOR, FLOOR + 2.5);
            }
          }
          // Long white lamps under the deck.
          b.use(LAMP, 0, { glow: 0.9 });
          for (let u = from + 1.5; u < to - 2; u += 3.6) {
            const [a, c] = [p.a(u), p.b(u)];
            for (const v of island ? [a + (c - a) * 0.25, a + (c - a) * 0.75] : [(a + c) / 2 + (track > 0 ? 0.4 : -0.4)]) b.box(u, u + 1.5, lo - 0.06, lo - 0.01, v - 0.07, v + 0.07, 'yxXzZ');
          }
        }
      }
    },
  },
};
