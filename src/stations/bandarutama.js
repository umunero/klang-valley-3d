// Bandar Utama (KG09, MRT Kajang Line): a raised station beside the Lebuhraya Damansara-Puchong, with two covered links from its ticket
// hall: one to 1 Utama (Entrance B) and one to 1 Powerhouse, the feeder bus terminal and the park & ride (Entrance A). Looked up on
// 25 December 2026 in Google Street View (Jul 2024), in two walking videos (Aug 2026, 2023) and in OpenStreetMap; see
// docs/places/bandarutama.md. The building is a long dark vault over the platforms, on a blue steel girder with grey louvre screens;
// the hall under it has blue columns and a floor of grey and white stripes.
// Places in this file: `shell` in station coordinates (u along the platforms to the north-north-west, v across them to the east-north-east,
// y up from the rails), `far` and `near` in metres of the world.

import { FLOOR } from '../../shared/station.js';
import { KIND } from '../world/build.js';
import { UP, flat, front, mix } from '../world/fronts.js';
import { busStop } from './parts.js';

const BLUE = 0x7195be, CHAR = 0x5c666d, INNER = 0xe3e6e7, LOUVRE = 0x8d949a, SLAT = 0x9aa1a6, GREY = 0xb9bec2, CONCRETE = 0xb9b6ae, STEEL = 0x4a535a;
const DARK = 0x3a4047, GLASS = 0xa9c8d0, WHITE = 0xe9ebea, SILVER = 0xaab1b6, LAMP = 0xfff4dc;

const boards = {
  station: { text: 'Bandar Utama', ink: '#ffffff', back: '#2b3640', code: ['KG09', '#00844a'], w: 700, h: 96 },
  toUtama: { text: '1 Utama', sub: 'Link bridge · One World Hotel', ink: '#ffffff', back: '#2b3640', w: 440, h: 112 },
  toPowerhouse: { text: '1 Powerhouse', sub: 'Feeder buses · Park & ride', ink: '#ffffff', back: '#2b3640', w: 440, h: 112 },
  endUtama: { text: '1 Utama', sub: 'Shopping centre: on through the building', ink: '#ffffff', back: '#2f343b', w: 520, h: 120 },
  endPowerhouse: { text: '1 Powerhouse', sub: 'Feeder bus terminal · Park & ride', ink: '#ffffff', back: '#2f343b', w: 520, h: 120 },
  bus: { text: 'MRT Bandar Utama', back: '#1d4f91', w: 508, h: 54 },
  busPost: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  feeder: { text: '1Powerhouse', back: '#1d4f91', w: 508, h: 54 },
};

const range = (from, to, step) => {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};

// ---------- the building: roof, front and board ----------

export const shell = {
  // One long vault over tracks and platforms, as on the other stations of the line, but with a dark skin and a pale ceiling.
  *roof(t) {
    const { b, L, plain } = t;
    const from = -L.long, to = L.long;
    const w0 = L.v0 - 1.1, w1 = L.v1 + 1.1, m = (w0 + w1) / 2, half = (w1 - w0) / 2;
    const base = FLOOR + 3.3, rise = Math.min(5.2, half * 0.42);
    const N = 14;
    const arch = (u, lift = 0) => Array.from({ length: N + 1 }, (_, k) => {
      const a = Math.PI * (k / N);
      return [u, base + Math.sin(a) ** 0.8 * rise + lift, m - Math.cos(a) * (half + lift * 0.6)];
    });
    yield;
    const us = range(from, to, 12);
    const inner = us.map((u) => arch(u)), outer = us.map((u) => arch(u, 0.22));
    const len = [0];
    for (let k = 1; k <= N; k++) len.push(len[k - 1] + Math.hypot(inner[0][k][1] - inner[0][k - 1][1], inner[0][k][2] - inner[0][k - 1][2]));
    const uvs = (r, k) => [[us[r - 1], len[k]], [us[r - 1], len[k + 1]], [us[r], len[k + 1]], [us[r], len[k]]];
    b.use(CHAR, KIND.ribs, { night: 0.05 }).skin(outer, { closed: false, uvs });
    b.use(INNER, KIND.ribs, { night: 0.55 }).skin([...inner].reverse(), { closed: false, uvs: (r, k) => uvs(us.length - r, k) });
    b.use(STEEL, 0, { night: 0.3 });
    for (const [r, flip] of [[0, false], [us.length - 1, true]]) {
      for (let k = 0; k < N; k++) {
        const q = [inner[r][k], inner[r][k + 1], outer[r][k + 1], outer[r][k]];
        b.face(flip ? q.reverse() : q);
      }
    }
    // Ribs, leaning posts, and slats that keep the rain out.
    for (const u of range(from + 0.5, to - 0.5, 8)) {
      yield;
      const r = arch(u, -0.12);
      b.use(STEEL, 0, { night: 0.35 });
      for (let k = 0; k < N; k++) b.beam(r[k], r[k + 1], 0.16, 0.26);
      for (const k of [-1, 1]) {
        const z = k < 0 ? L.v0 : L.v1;
        b.beam([u, -0.9, z - k * 0.1], [u, base + 0.1, m + k * half], 0.24, 0.34);
      }
    }
    b.use(SLAT, KIND.louver, { night: 0.3 });
    for (const k of [-1, 1]) {
      const z0 = (k < 0 ? L.v0 : L.v1) + k * 0.62, z1 = m + k * half;
      const q = [[from, base - 1.0, z0], [to, base - 1.0, z0], [to, base + 0.15, z1], [from, base + 0.15, z1]];
      b.face(k > 0 ? q : q.slice().reverse()).face(k > 0 ? q.slice().reverse() : q);
    }
    b.use(LAMP, 0, { glow: 0.95 });
    for (const p of L.platforms) {
      yield;
      for (let u = from + 2; u < to - 3; u += plain ? 9 : 4.5) {
        const v = (p.a(u) + p.b(u)) / 2;
        const lamps = p.edges[0] >= 0 && p.edges[1] >= 0 ? [p.a(u) + 1.6, p.b(u) - 1.6] : [v];
        for (const z of lamps) b.box(u, u + 2.4, FLOOR + 3.3, FLOOR + 3.36, z - 0.08, z + 0.08);
      }
    }
    b.use(STEEL, 0, { night: 0.4 });
    for (const p of L.platforms) {
      yield;
      for (const u of range(from + 4, to - 4, 16)) {
        const lamps = p.edges[0] >= 0 && p.edges[1] >= 0 ? [p.a(u) + 1.6, p.b(u) - 1.6] : [(p.a(u) + p.b(u)) / 2];
        for (const z of lamps) {
          const a = Math.acos(Math.max(-1, Math.min(1, (m - z) / half)));
          b.box(u - 0.02, u + 0.02, FLOOR + 3.36, base + Math.sin(a) ** 0.8 * rise, z - 0.02, z + 0.02, 'xXzZ');
        }
      }
    }
  },

  // The ticket hall as people see it from the lane, and the girder along both platforms: blue steel, with the louvre screens above it.
  *deck(t) {
    const { b, L, signs, part } = t, y = L.hall.y, U = L.hall.u;
    b.use(CONCRETE, KIND.concrete, { night: 0.2 });
    b.box(-U, U, y - 0.45, y - 0.02, L.v0, L.v1, 'xXyzZ');
    b.use(BLUE, KIND.paint, { night: 0.35 });
    b.box(-U - 0.03, U + 0.03, y - 0.6, y - 0.1, L.v0 - 0.03, L.v1 + 0.03, 'xXzZ');
    b.use(CONCRETE, KIND.concrete, { night: 0.2 }).box(-U, U, -2.0, -1.6, L.v0, L.v1, 'xXzZ');
    yield;
    // Along each platform: the girder in front of its slab (the board of the station is on the street side), a pale edge above it, and the
    // wall of louvres, 2.3 m high, with the slats of the vault above it.
    for (const [i, p] of L.platforms.entries()) {
      const k = p.edges[1] >= 0 ? -1 : 1, outer = k < 0 ? p.a(0) : p.b(0), at = outer + k * 0.05, to = [0, 0, k], low = -1.9, mid = 0.35;
      const face = (a, c, y0, y1, d) => flat(b, [[a, y0, d], [c, y0, d], [c, y1, d], [a, y1, d]], to);
      b.use(BLUE, KIND.paint, { night: 0.4, lit: 0.04 });
      face(-L.long, L.long, low, mid, at);
      b.use(GREY, KIND.concrete, { night: 0.3 });
      face(-L.long, L.long, mid, FLOOR - 0.02, at);
      b.use(BLUE, KIND.paint, { night: 0.4 });
      for (let u = -L.long + 3; u < L.long - 1; u += 12) b.box(u - 0.12, u + 0.12, low, FLOOR - 0.02, at - (k > 0 ? 0 : 0.2), at + (k > 0 ? 0.2 : 0), 'xXyYzZ');
      const wallV = outer - k * 0.04, q = [[-L.long, FLOOR, wallV], [L.long, FLOOR, wallV], [L.long, FLOOR + 2.3, wallV], [-L.long, FLOOR + 2.3, wallV]];
      b.use(LOUVRE, KIND.louver, { night: 0.3 });
      flat(b, q, [0, 0, -k]);
      flat(b, q, [0, 0, k]);
      yield;
      if (i === 0) {
        // The board of the station on the girder, at the middle of the hall.
        const w = 7.3, h = 1, y0 = -1.45, z = at + k * 0.06;
        signs.add([[w / 2, y0, z], [-w / 2, y0, z], [-w / 2, y0 + h, z], [w / 2, y0 + h, z]].map((q2) => t.move(...q2)), part('station'));
      }
    }
  },
};

// ---------- the two covered links ----------

// Lines of the links: [x, z, metres above the ground] as in `links` in shared/stations.js (a test compares them). The first goes to 1 Utama E,
// level with the hall; the second goes down 3.5 m to 1 Powerhouse. The heights are estimates: only the hall and the floor of the map's bridge at
// 1 Powerhouse are known.
export const LINK = [
  [[-10337.22, 1225.59, 9.9], [-10342, 1228.4, 9.92], [-10352.7, 1225.8, 10.09], [-10362.2, 1209.3, 10.43], [-10370.7, 1194.6, 10.72], [-10379.7, 1179.2, 10.36]],
  [[-10318.75, 1257.41, 9.02], [-10323.5, 1260.2, 8.71], [-10327, 1272.2, 8.01], [-10326.1, 1286.7, 7.36], [-10320.6, 1300, 6.85], [-10322.4, 1303.8, 6.61], [-10322.3, 1308.2, 6.42], [-10321.2, 1313.3, 6.2], [-10318.6, 1318, 6.01], [-10304.5, 1348.8, 5.8]],
];
// The board at the end of each line.
const ENDS = ['endUtama', 'endPowerhouse'];

// Places of the piers: [x, z], clear of roads, houses and water (a test checks it).
export const PIERS = [[-10367.2, 1200.6], [-10378.3, 1181.7], [-10321.1, 1298.7], [-10311.1, 1334.4]];

const HALF = 1.75; // the glass walls stand this far from the middle

// Height of the floor of a link at a place on it, and the way it runs there.
function deckAt(t, x, z) {
  let best = null;
  for (const line of LINK) for (let i = 1; i < line.length; i++) {
    const [a, c] = [line[i - 1], line[i]], dx = c[0] - a[0], dz = c[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z);
    if (!best || d < best.d) best = { d, y: mix(t.ground(a[0], a[1]) + a[2], t.ground(c[0], c[1]) + c[2], k), dir: [dx, dz] };
  }
  return best;
}

function piers(t) {
  const { b, plain, wall } = t;
  for (const [x, z] of PIERS) {
    const { y, dir } = deckAt(t, x, z), g = t.ground(x, z), l = Math.hypot(...dir), ax = dir[0] / l, az = dir[1] / l;
    b.use(CONCRETE, KIND.concrete, { night: 0.25 }).tube([x, g - 0.4, z], [x, y - 0.75, z], 0.55, 0.55, plain ? 6 : 12, false);
    // A cap across the link, with the flared head of the real piers.
    b.beam([x - az * 2.0, y - 0.5, z + ax * 2.0], [x + az * 2.0, y - 0.5, z - ax * 2.0], 0.9, 0.5);
    for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(x + p * 0.46, z + q * 0.46, x + q * 0.46, z - p * 0.46, g - 0.4, y - 0.7);
  }
}

// The end of a link. Both go on inside a building (the mall; the car park), which has no rooms in the game: a wall of dark panels with two
// glass doors shuts the link, and a board says where it leads. People walking along it see the wall from the front.
function end({ b, g, signs, part, move, wall }, w, p, floor, name) {
  const E = w.long - 0.05, back = [-w.along[0], 0, -w.along[2]];
  b.use(DARK, KIND.panel, { night: 0.35 });
  flat(b, [p(E, -HALF, -0.45), p(E, HALF, -0.45), p(E, HALF, 2.85), p(E, -HALF, 2.85)], back);
  b.use(DARK, KIND.steel, { night: 0.3 });
  for (const o of [-1.3, 0, 1.3]) b.beam(p(E - 0.03, o, 0), p(E - 0.03, o, 2.4), 0.1, 0.1);
  b.beam(p(E - 0.03, -1.3, 2.4), p(E - 0.03, 1.3, 2.4), 0.1, 0.1);
  g.use(GLASS, KIND.glass, { glow: 0.03 });
  for (const [o0, o1] of [[-1.25, -0.05], [0.05, 1.25]]) flat(g, [p(E - 0.02, o0, 0), p(E - 0.02, o1, 0), p(E - 0.02, o1, 2.35), p(E - 0.02, o0, 2.35)], back);
  const q = (o, h) => move(...p(E - 0.06, o, h));
  signs.add([q(1.25, 2.45), q(-1.25, 2.45), q(-1.25, 2.83), q(1.25, 2.83)], part(name));
  const [a, c] = [w.at(E, 0, HALF + 0.1), w.at(E, 0, -HALF - 0.1)];
  wall(a[0], a[2], c[0], c[2], floor - 0.6, floor + 3.4);
}

// A covered link made of straight pieces: dark louvred panels below, glass above, a pale ceiling under a dark silver roof, and cross bracing under
// the floor as on the real walkways.
function* link(t) {
  const { b, g, plain } = t;
  for (const [n, line] of LINK.entries()) {
    yield;
    for (let i = 1; i < line.length; i++) {
      const [from, to] = [line[i - 1], line[i]], w = front([from[0], from[1]], [to[0], to[1]]);
      const y0 = t.ground(from[0], from[1]) + from[2], y1 = t.ground(to[0], to[1]) + to[2];
      const first = i === 1, last = i === line.length - 1;
      const p = (s, o, h) => { const q = w.at(s, 0, o); return [q[0], mix(y0, y1, s / w.long) + h, q[2]]; };
      const a = first ? 0.3 : -0.25, e = last ? w.long : w.long + 0.25;
      // Dark panels below the glass, and glass above, on both sides.
      for (const k of [-1, 1]) {
        b.use(DARK, KIND.louver, { night: 0.35 });
        const low = [p(a, k * HALF, -0.45), p(e, k * HALF, -0.45), p(e, k * HALF, 0.95), p(a, k * HALF, 0.95)];
        flat(b, low, [w.out[0] * k, 0, w.out[2] * k]);
        flat(b, low, [-w.out[0] * k, 0, -w.out[2] * k]);
        g.use(GLASS, KIND.glass, { glow: 0.03 });
        g.face(k > 0 ? [p(a, k * HALF, 0.95), p(e, k * HALF, 0.95), p(e, k * HALF, 2.75), p(a, k * HALF, 2.75)] : [p(e, k * HALF, 0.95), p(a, k * HALF, 0.95), p(a, k * HALF, 2.75), p(e, k * HALF, 2.75)]);
      }
      // Posts of dark steel every 2.6 m (5.2 m on weak devices), with a rail on top of the panels.
      b.use(DARK, KIND.steel, { night: 0.3 });
      const step = plain ? 5.2 : 2.6, count = Math.max(1, Math.round(w.long / step));
      for (let q = 0; q <= count; q++) {
        const s = (w.long * q) / count;
        for (const k of [-1, 1]) b.beam(p(s, k * HALF, -0.45), p(s, k * HALF, 2.85), 0.1, 0.14);
        if (!plain) b.beam(p(s, -HALF, 2.85), p(s, HALF, 2.85), 0.09, 0.12);
      }
      // Cross bracing under the floor: two diagonals in every bay of 3 m.
      if (!plain) {
        b.use(STEEL, KIND.steel, { night: 0.2 });
        const bays = Math.max(1, Math.round(w.long / 3));
        for (let q = 0; q < bays; q++) {
          const s0 = (w.long * q) / bays, s1 = (w.long * (q + 1)) / bays;
          b.beam(p(s0, -HALF, -0.5), p(s1, HALF, -0.5), 0.07, 0.12);
          b.beam(p(s0, HALF, -0.5), p(s1, -HALF, -0.5), 0.07, 0.12);
        }
      }
      // The floor frame below, the ceiling and the roof.
      b.use(DARK, KIND.paint, { night: 0.2 });
      flat(b, [p(a, -HALF - 0.12, -0.5), p(e, -HALF - 0.12, -0.5), p(e, HALF + 0.12, -0.5), p(a, HALF + 0.12, -0.5)], [0, -1, 0]);
      b.use(WHITE, KIND.paint, { night: 0.5, lit: 0.14 });
      flat(b, [p(a, -HALF, 2.8), p(e, -HALF, 2.8), p(e, HALF, 2.8), p(a, HALF, 2.8)], [0, -1, 0]);
      b.use(SILVER, KIND.ribs, { night: 0.08 });
      const ridge = [p(a, -HALF - 0.2, 2.92), p(e, -HALF - 0.2, 2.92), p(e, 0, 3.25), p(a, 0, 3.25)], ridge2 = [p(a, 0, 3.25), p(e, 0, 3.25), p(e, HALF + 0.2, 2.92), p(a, HALF + 0.2, 2.92)];
      flat(b, ridge, UP);
      flat(b, ridge2, UP);
      b.use(DARK, KIND.paint, { night: 0.2 });
      for (const k of [-1, 1]) flat(b, [p(a, k * (HALF + 0.2), 2.8), p(e, k * (HALF + 0.2), 2.8), p(e, k * (HALF + 0.2), 2.92), p(a, k * (HALF + 0.2), 2.92)], [w.out[0] * k, 0, w.out[2] * k]);
      b.use(LAMP, 0, { glow: 0.9 });
      for (let s = 1.2; s < w.long - 1.6; s += plain ? 8 : 4) flat(b, [p(s, -0.12, 2.78), p(s + 1.4, -0.12, 2.78), p(s + 1.4, 0.12, 2.78), p(s, 0.12, 2.78)], [0, -1, 0]);
      if (last) end(t, w, p, y1, ENDS[n]);
    }
  }
}

// ---------- the street ----------

function* far(t) {
  yield* link(t);
  piers(t);
}

function* near(t) {
  // The bus stops as OpenStreetMap has them (25 December 2026): the feeder buses stop at 1 Powerhouse, the others on the main road.
  busStop(t, -10413.2, 1415.6, 1.02, 'feeder', { buses: 'busPost' });
  yield;
  if (t.plain) return;
  busStop(t, -10502.8, 1428.2, 1.01, 'bus', { buses: 'busPost' });
}

export default {
  id: 'bandarutama', x: -10350, z: 1290, r: 260,
  boards, shell, doors: [{ u: 18.4, side: -1, board: 'toUtama' }, { u: -18.4, side: -1, board: 'toPowerhouse' }],
  far, near,
};
