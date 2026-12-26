// The look of the Shah Alam Line (LRT 3, SA1 Bandar Utama to SA26 Johan Setia). All twenty stations are raised and built alike, so one
// file is enough. The notes and the photos that were looked at (only looked at, nothing taken from them) are in
// docs/handover/lines-shah-alam-klia.md.
//
// A ticket hall of large cream tiles with a dark dotted guide strip, a flat ceiling of white squares with round lamps, white walls with
// windows of grey louvres in dark frames, low steel gates with red three-cornered flaps, a booth with a red band, steel ticket
// machines with a blue front. Platforms with cream tiles, steel benches back to back, and under one tall dark roof (standing seams,
// steel trusses, a blue beam with long white lamps) between screens of white louvres.

import { KIND } from '../../world/build.js';
import { FLOOR, STAIR } from '../../../shared/station.js';
import { columnSpots, columns, ends, guide, stands, tickets } from './parts.js';

const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };
const CYAN = 0x25a8e0, RED = 0xb4232a, WHITE = 0xeceeee, CREAM = 0xf6e0c8, STEEL = 0xc3c9cd, DARK = 0x30353a, GREY = 0x8f969b, GUIDE = 0x3b4045;
const LAMP = 0xfff6e4, CHARCOAL = 0x3b4046, UNDER = 0x59616a;
export const EAVE = 3.7; // the roof over a platform, at its lowest: metres above the platform floor
// The white square columns of the hall, in two rows along it, with a grey foot (the foot colour is only used by the columns).
export const COLUMN = { kind: 'square', color: 0xeff0ee, foot: 0x8a9196, wide: 0.6, every: 10, rows: [0.25, 0.75] };

// ---------- small tools ----------

// A flat piece that looks to where n points. The corners are turned round if they look away.
export function towards(b, pts, [nx, ny, nz], uvs = null) {
  const [p, q, r] = pts, ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
  const flip = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0;
  return b.face(flip ? [...pts].reverse() : pts, null, uvs && (flip ? [...uvs].reverse() : uvs));
}

// A solid with a side like the profile [[z, y], ...] (a convex shape, counter-clockwise seen from -x), from x0 to x1.
export function prism(b, x0, x1, pts) {
  b.face(pts.map(([z, y]) => [x0, y, z]));
  b.face(pts.map(([z, y]) => [x1, y, z]).reverse());
  for (let i = 0; i < pts.length; i++) {
    const [za, ya] = pts[i], [zb, yb] = pts[(i + 1) % pts.length];
    b.face([[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]]);
  }
}

// Louvres from x0 to x1 and from y0 to y1 at z, seen from both sides, in dark frames.
function louvres(b, color, x0, x1, y0, y1, z, plain, night = PLATFORM) {
  b.use(color, KIND.louver, night).box(x0, x1, y0, y1, z - 0.05, z + 0.05, 'zZ');
  b.use(DARK, KIND.paint, night).box(x0, x1, y1 - 0.12, y1, z - 0.07, z + 0.07, 'yYzZ');
  if (plain) return;
  const n = Math.max(1, Math.round((x1 - x0) / 6));
  for (let i = 0; i <= n; i++) b.box(x0 + ((x1 - x0) * i) / n - 0.05, x0 + ((x1 - x0) * i) / n + 0.05, y0, y1 - 0.12, z - 0.07, z + 0.07, 'xXzZ');
}

// ---------- gates ----------
// Low steel cabinets with a sloping top and round ends, a red three-cornered flap on each side of a lane, a green arrow on top, a fence
// of steel and glass at the sides. They stay inside the walls the game puts there. Other lines with the same gate (KLIA Transit) use it too.
const GATE = { body: 0xc3c9cd, flap: 0xd2312b, plate: 0x1d2024, pass: 0x2fd06a, stop: 0xe2392f, glass: 0x9fc4cc, rail: 0xc3c9cd };

const cabinet = (z0, z1) => [
  [z0 + 0.08, 0.05], [z1 - 0.08, 0.05], [z1, 0.14], [z1, 0.82], [z1 - 0.1, 0.98], [z1 - 0.28, 1.05], [z0 + 0.3, 0.96], [z0 + 0.08, 0.9], [z0, 0.8], [z0, 0.14],
];

export const steelGates = (look = {}) => function* (t, { wide, lanes, from, to }) {
  const { b, g, plain } = t, o = { ...GATE, ...look }, z0 = from + 0.03, z1 = to - 0.03, zc = (z0 + z1) / 2;
  for (const k of [-1, 1]) {
    const x = (k * wide) / 2;
    g.use(o.glass, KIND.glass, { glow: 0.04 }).face([[x, 0.1, 0.12], [x, 0.1, to], [x, 1.1, to], [x, 1.1, 0.12]]);
    b.use(o.rail, KIND.steel, HALL).box(x - 0.03, x + 0.03, 1.08, 1.14, 0.12, to).box(x - 0.03, x + 0.03, 0, 0.1, 0.12, to, 'xXYZ');
  }
  yield;
  for (const x of [lanes[0] * 2, 0, lanes[1] * 2]) {
    b.use(o.body, KIND.steel, HALL);
    if (plain) b.box(x - 0.12, x + 0.12, 0.05, 1, z0, z1, 'xXYzZ');
    else prism(b, x - 0.12, x + 0.12, cabinet(z0, z1));
    // The flaps are open, so they lie against the side of the cabinet that looks at a lane. One piece each: also on weak devices.
    b.use(o.flap, KIND.paint, { night: 0.7 });
    for (const k of x < 0 ? [1] : x > 0 ? [-1] : [-1, 1]) towards(b, [[x + k * 0.132, 0.42, zc - 0.26], [x + k * 0.132, 0.42, zc + 0.28], [x + k * 0.132, 0.86, zc + 0.28]], [k, 0, 0]);
    if (plain) continue;
    // The reader on the high end, with the arrow for whoever comes from the door, and a red mark on the other end.
    b.use(o.plate, KIND.paint, HALL);
    towards(b, [[x - 0.08, 1.026, z1 - 0.56], [x + 0.08, 1.026, z1 - 0.56], [x + 0.08, 1.05, z1 - 0.3], [x - 0.08, 1.05, z1 - 0.3]], [0, 1, 0]);
    b.use(o.pass, KIND.screen, { glow: 0.8 });
    towards(b, [[x - 0.05, 1.029, z1 - 0.5], [x + 0.05, 1.029, z1 - 0.5], [x, 1.037, z1 - 0.36]], [0, 1, 0]);
    b.use(o.stop, KIND.screen, { glow: 0.8 }).box(x - 0.05, x + 0.05, 0.56, 0.7, z0 - 0.004, z0, 'z');
  }
};

// ---------- the look ----------

export default {
  lines: ['SA'],
  signs: { back: '#1a8fc9', ink: '#fff', soft: '#d5ecf8' },
  seat: 0xc6ccd0,
  escalator: 0xcfd5d8,
  boards: {
    tickets: { text: 'Tickets  ·  Tiket', back: '#1a8fc9', w: 512, h: 64 },
    office: { text: 'Customer Service', sub: 'Khidmat Pelanggan', back: '#b4232a', w: 512, h: 96 },
    exit: { text: 'Keluar', sub: 'Exit', back: '#1d9a4c', w: 256, h: 136 },
  },

  inside: {
    // Large cream tiles.
    floor: CREAM,

    // A flat ceiling of white squares, with round lamps. It stays open where the stairs come up.
    *ceiling({ b, plain }, { x0, x1, z0, z1, high, holes }) {
      const cuts = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((p, q) => p - q);
      b.use(0xf4f4f2, KIND.tile, { night: 0.62, lit: 0.3 });
      for (let i = 1; i < cuts.length; i++) {
        const [p, q] = [cuts[i - 1], cuts[i]], mid = (p + q) / 2;
        let z = z0;
        for (const h of holes.filter((h) => mid > h[0] && mid < h[1]).sort((m, n) => m[2] - n[2])) {
          if (h[2] > z + 0.02) b.face([[p, high, z], [q, high, z], [q, high, h[2]], [p, high, h[2]]]);
          z = h[3];
        }
        if (z < z1 - 0.02) b.face([[p, high, z], [q, high, z], [q, high, z1], [p, high, z1]]);
      }
      yield;
      b.use(LAMP, 0, { glow: 0.85 });
      const r = 0.17, y = high - 0.01;
      for (let z = z0 + 2.2; z < z1 - 1.5; z += 3.2) {
        for (let u = x0 + 1.6; u < x1 - 1; u += 3.1) {
          if (holes.some((h) => u > h[0] - 0.4 && u < h[1] + 0.4 && z > h[2] - 0.4 && z < h[3] + 0.4)) continue;
          if (plain) b.box(u - r, u + r, y, high, z - r, z + r, 'y');
          else b.face(Array.from({ length: 8 }, (_, k) => [u + Math.cos((k / 8) * Math.PI * 2) * r, y, z + Math.sin((k / 8) * Math.PI * 2) * r]));
        }
      }
    },

    // The long walls: grey metal from the street and white from the hall, up to the sill. Over it windows of grey louvres in dark frames.
    // Doors and the end walls keep the usual ones.
    *walls(t, { wide, high, door, end }) {
      if (door || end) { yield* t.usual(door ? undefined : WHITE); return; }
      const { b, plain } = t, x = wide / 2, top = high - 0.28;
      b.use(GREY, KIND.panel, HALL).box(-x, x, 0, 1.1, 0, 0.12, 'z');
      b.use(WHITE, KIND.panel, HALL).box(-x, x, 0, 1.1, 0, 0.12, 'YZ').box(-x, x, top, high, 0, 0.12, 'yzZ');
      b.use(0x7a8085, KIND.paint, HALL).box(-x, x, 0, 0.1, -0.01, 0.13, 'zZ');
      b.use(0xa3aaaf, KIND.louver, HALL).box(-x, x, 1.1, top, 0.04, 0.08, 'zZ');
      b.use(DARK, KIND.paint, HALL).box(-x, x, 1.1, 1.16, -0.015, 0.135, 'zZ').box(-x, x, top - 0.06, top, -0.015, 0.135, 'zZ');
      const n = Math.max(1, Math.round(wide / 1.8));
      for (let i = 0; i <= n; i++) b.box(-x + (wide * i) / n - 0.045, -x + (wide * i) / n + 0.045, 1.1, top, -0.015, 0.135, plain ? 'zZ' : 'xXzZ');
      if (!plain) b.box(-x, x, 2.17, 2.23, -0.015, 0.135, 'zZ');
    },

    // The walls around the stairs: white, like the walls of the hall (a hair darker, so that the tests can tell them from the louvres).
    stairs: 0xe8e9e7,

    // White square columns, each with a green exit sign on the two faces that look along the hall; then the dark path with dots for blind people
    // from every gate to the foot of every stair, which leads around the columns.
    *more(t, room) {
      const spots = columnSpots(t.s, room, COLUMN); // before the columns stand there: they keep clear of each other
      yield* columns(COLUMN)(t, room);
      const half = COLUMN.wide / 2, w = 0.46, h = 2.05, high = 0.26;
      for (const [u, v] of spots) {
        for (const k of [-1, 1]) {
          const x = u + k * (half + 0.012);
          t.boards.add([[x, h, v + (k * w) / 2], [x, h, v - (k * w) / 2], [x, h + high, v - (k * w) / 2], [x, h + high, v + (k * w) / 2]].map((p) => t.move(...p)), t.part('exit'));
        }
      }
      yield* guide({ color: GUIDE, dot: 0x5d646a, pattern: 'dots', width: 0.4 })(t, room);
    },

    gates: steelGates(),

    // Before the gates: steel machines with a blue front, under a blue band.
    tickets: tickets({ kind: 'cabinet', sign: 'tickets', body: 0xb9bfc3, trim: 0x1a8fc9, header: 0x1a8fc9, led: 0x39d36b, back: WHITE, band: 0x1a8fc9 }),

    // A booth with a red base and band and a blue frame; a map; adverts.
    ends: ends({
      counter: { kind: 'booth', w: 3.6, base: RED, fascia: RED, stripe: CYAN, frame: CYAN, top: WHITE, roof: WHITE, sign: 'office' },
      map: { kind: 'wall' },
    }),
  },

  platform: {
    floor: CREAM, edge: 0xb8b4a8, line: 0xf0b90b,

    // Along the street (platforms beside the track): white panels on a grey foot, a blue band and a steel rail, and over them louvres up to
    // the roof.
    *back({ b, color, plain }, { wide }) {
      const x = wide / 2, r = Math.min(x, 37.5);
      b.use(WHITE, KIND.panel, PLATFORM).box(-x, x, 0.1, 0.98, 0, 0.1, 'YzZ');
      b.use(GREY, KIND.panel, PLATFORM).box(-x, x, 0, 0.1, -0.01, 0.11, 'zZ');
      b.use(color, KIND.paint, PLATFORM).box(-x, x, 0.98, 1.12, -0.01, 0.11, 'zZ');
      b.use(STEEL, KIND.steel, PLATFORM).box(-x, x, 1.16, 1.21, 0.02, 0.08);
      yield;
      louvres(b, WHITE, -r, r, 1.21, EAVE, 0.05, plain);
    },

    // Steel benches of three seats, back to back on a platform between two tracks.
    stands: stands({ bench: { kind: 'plank', seat: 0xcdd2d6, frame: 0x9aa1a6 }, board: { frame: DARK, pole: STEEL }, bin: { body: 0xb9bfc3, lid: DARK } }),

    // A dark strip with dots along each track, just inside the yellow dots (as in the photos). It stops before the stairs.
    *more({ b, L }, { p, end, level }) {
      b.use(GUIDE, KIND.bumps, PLATFORM);
      const busy = L.stairs.filter((q) => q.platform === level);
      for (const [e, f, k] of [[0, p.a, 1], [1, p.b, -1]]) {
        if (p.edges[e] < 0) continue;
        for (let u = -end + 2; u < end - 3; u += 6) {
          const [v0, v1] = [f(u) + k * 1.2, f(u + 6) + k * 1.2];
          if (busy.some((q) => u + 6 > Math.min(q.u0, q.u1) - 0.1 && u < Math.max(q.u0, q.u1) + 0.1 && Math.abs(q.v - (v0 + v1) / 2) < STAIR / 2 + 0.3)) continue;
          towards(b, [[u, 0.012, v0 - 0.2], [u, 0.012, v0 + 0.2], [u + 6, 0.012, v1 + 0.2], [u + 6, 0.012, v1 - 0.2]], [0, 1, 0]);
        }
      }
    },
  },

  // One tall roof of dark standing seams over the platforms and the tracks, with an eave all around, dark steel trusses, and a blue beam with
  // long white lamps over each platform. The two ends are not alike, as in the photos of Johan Setia: the low end (-u) has a slope with a band
  // of louvres, the high end (+u) is a straight end wall under a prow: the roof reaches 2.4 m beyond it and ends in a point.
  shell: {
    *roof(t) {
      const { b, L, color, plain } = t;
      const [u0, u1] = [-L.long + 1.5, L.long - 1.5], over = 1, v0 = L.v0 - over, v1 = L.v1 + over, m = (v0 + v1) / 2, half = (v1 - v0) / 2;
      const e = FLOOR + EAVE, rise = Math.min(2.2, Math.max(1.4, half * 0.16)), R = e + rise, k = 3.2, T = 0.18;
      const P = 2.4; // how far the roof reaches beyond the end wall at the high end
      const h = (u, v) => e + Math.min(rise * (1 - Math.abs(v - m) / half), (rise * (u - u0)) / k); // under the sheet
      const A = [u0, e, v0], B = [u1, e, v0], C = [u1, R, m], D = [u0 + k, R, m], E = [u0, e, v1], F = [u1, e, v1], G = [u1 + P, R, m];
      const up = ([x, y, z]) => [x, y + T, z];
      const sheet = (pts, out, uv = null) => {
        b.use(CHARCOAL, KIND.ribs, { night: 0.06 });
        towards(b, pts.map(up), out, uv);
        b.use(UNDER, 0, { night: 0.5, lit: 0.34 });
        towards(b, pts, [-out[0], -out[1], -out[2]]);
      };
      sheet([A, B, G, D], [0, 1, -0.3]);
      sheet([D, G, F, E], [0, 1, 0.3]);
      sheet([A, D, E], [-0.6, 1, 0], [[v0, 0], [m, k], [v1, 0]]);
      sheet([B, F, C], [1, 0, 0], [[v0, 0], [v1, 0], [m, rise]]); // the end wall under the prow
      // The eave: a dark board all around.
      b.use(0x4b5157, KIND.paint, { night: 0.3 });
      b.box(u0, u1, e - 0.16, e + T, v0 - 0.02, v0, 'z').box(u0, u1, e - 0.16, e + T, v1, v1 + 0.02, 'Z').box(u0 - 0.02, u0, e - 0.16, e + T, v0, v1, 'x').box(u1, u1 + 0.02, e - 0.16, e + T, v0, v1, 'X');
      // A band of louvres in the slope at the low end, and a panel of them in the end wall under the prow.
      b.use(0x62686e, KIND.louver, { night: 0.1 });
      const at = (f, w) => [u0 + k * f, e + rise * f + T + 0.012, m + w * half * (1 - f)];
      towards(b, [at(0.16, -0.8), at(0.16, 0.8), at(0.5, 0.6), at(0.5, -0.6)], [-0.6, 1, 0]);
      const wall = (f, w) => [u1 + 0.012, e + T + rise * f, m + w * half * (1 - f)];
      towards(b, [wall(0.2, -0.8), wall(0.2, 0.8), wall(0.72, 0.8), wall(0.72, -0.8)], [1, 0, 0]);
      yield;
      // Screens of white louvres where no platform has a wall of its own: along the outside of the tracks.
      const walled = (v) => L.platforms.some((p) => (p.edges[0] < 0 && Math.abs(p.a(0) - v) < 0.5) || (p.edges[1] < 0 && Math.abs(p.b(0) - v) < 0.5));
      for (const v of [L.v0, L.v1]) {
        if (walled(v)) continue;
        b.use(GREY, KIND.panel, { night: 0.3 }).box(u0, u1, -0.35, 1.0, v - 0.05, v + 0.05, 'zZ');
        b.use(RED, KIND.paint, { night: 0.3 }).box(u0, u1, 0.78, 0.84, v - 0.052, v + 0.052, 'zZ');
        louvres(b, WHITE, u0, u1, 1.0, e, v, plain, { night: 0.3 });
      }
      yield;
      // Trusses of dark steel under the sheet, one about every 9 m, from screen to screen. No posts stand on the platform: the screens carry
      // the roof (as the photos of the island platforms show), and the usual posts of the game are not asked for, since the usual roof of
      // this line is a vault and has none.
      const n = Math.round((u1 - u0 - 4) / 9), lowest = (u, v) => h(u, v) - 0.2, tie = e - 0.25;
      b.use(0x2a2f34, KIND.steel, { night: 0.4, lit: 0.1 });
      for (let i = 0; i <= n; i++) {
        yield;
        const u = u0 + 2 + ((u1 - u0 - 4) * i) / n, [a, c] = [v0 + 0.3, v1 - 0.3];
        b.beam([u, lowest(u, a), a], [u, lowest(u, m), m], 0.14, 0.3);
        b.beam([u, lowest(u, m), m], [u, lowest(u, c), c], 0.14, 0.3);
        b.beam([u, tie, a], [u, tie, c], 0.12, 0.2);
        if (!plain) b.beam([u, tie, m], [u, lowest(u, m), m], 0.1, 0.1);
      }
      for (const p of L.platforms) {
        yield;
        const c = (p.a(0) + p.b(0)) / 2, f = 1 - Math.abs(c - m) / half, y = e + rise * f, [a, z] = [u0 + k * f, u1 + P * f - 0.3];
        b.use(color, KIND.paint, { night: 0.5, lit: 0.08 }).box(a, z, y - 0.42, y + 0.04, c - 0.3, c + 0.3, 'xXyzZ');
        b.use(LAMP, 0, { glow: 0.95 });
        for (let u = a + 1.5; u < z - 2; u += plain ? 6 : 3) b.box(u, u + 1.6, y - 0.46, y - 0.43, c - 0.08, c + 0.08, 'y');
      }
    },
  },
};
