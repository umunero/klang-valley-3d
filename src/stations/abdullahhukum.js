// Abdullah Hukum (KJ17, LRT Kelana Jaya Line): a raised station beside Jalan Bangsar, and the covered link bridge from its ticket hall to
// KL Eco City, The Gardens and Mid Valley. Looked up on 25 December 2026 in Google Street View (Feb 2024, Aug 2025), in the walking guide
// of Jalan Jalan MRT (Oct 2026) and in OpenStreetMap; see docs/places/abdullahhukum.md. The building is blue steel under a silver roof,
// with cream walls, grey louvres and a few red panels, and the board of the station in white on blue. The ticket hall is as long as
// the real one (`halls` in shared/stations.js), with grey tiles, yellow strips, round red columns, kiosks and shutters, see `inside`.
// Places in this file: `shell` in station coordinates (u along the platforms to the north-north-east, v across them to the east-south-east,
// y up from the rails), `far` and `near` in metres of the world.

import { FLOOR } from '../../shared/station.js';
import { KIND } from '../world/build.js';
import { UP, flat, front, mix } from '../world/fronts.js';
import { kiosk } from './hall/fittings.js';
import { shutter } from './hall/wallside.js';
import { columns, guide, together } from './lines/parts.js';
import { busStop, standing } from './parts.js';

const BLUE = 0x2447a0, CREAM = 0xe4dfd1, WHITE = 0xf1f1ee, LOUVRE = 0x9ea2a6, SILVER = 0xc6ccd0, PALE = 0xdde1e3, RED = 0xb8282c, DARK = 0x3a4150, LAMP = 0xfff4dc;
const GLASS = 0xa9c8d0, COPPER = 0xa8693c, CONCRETE = 0xb9b6ae;

const boards = {
  station: { text: 'Abdullah Hukum', ink: '#ffffff', back: '#1f4aa0', code: ['KJ17', '#e0115f'], w: 700, h: 96 },
  toLink: { text: 'Link bridge', sub: 'KL Eco City · The Gardens · Mid Valley', ink: '#ffffff', back: '#1f4aa0', w: 440, h: 112 },
  ecoCity: { text: 'KL Eco City', sub: 'The Gardens and Mid Valley: through the building', ink: '#ffffff', back: '#2f343b', w: 520, h: 120 },
  bus: { text: 'LRT Abdullah Hukum', back: '#1d4f91', w: 508, h: 54 },
  busPost: { text: 'BAS', sub: ['Rapid', 'KL'], back: '#1d4f91', w: 224, h: 300 },
  // What is sold in the hall: names of our own, not those of real shops.
  coffee: { text: 'Kopi & Donut', back: '#8a3b1c', w: 512, h: 80 },
  motorbikes: { text: 'Motorbike Park', sub: 'Tempat Letak Motosikal', back: '#1d4f91', w: 440, h: 112 },
};

// ---------- the building: roof, front and columns ----------

// The roofs over the two platforms: one plane each, low at the outer edge and high over the track, silver on top. Their height at v.
const REACH = 40, HIGH = 4.9, LOW = 3.55;
const side = (p) => ({ k: p.edges[1] >= 0 ? -1 : 1, edge: p.edges[1] >= 0 ? p.b(0) : p.a(0), outer: p.edges[1] >= 0 ? p.a(0) : p.b(0) });
const roofAt = (S, v) => FLOOR + mix(HIGH, LOW, Math.max(0, Math.min(1, ((v - (S.edge - S.k * 0.9)) / (S.outer + S.k * 1.7 - (S.edge - S.k * 0.9))))));

export const shell = {
  high(u, v) {
    // L is not known here: the numbers are those of this station, see stationLayout().
    const west = v < 0, edge = west ? -3.255 : 3.255, k = west ? -1 : 1, d = (v - edge) * k;
    if (d < -1.1 || d > 6.2) return 9;
    return mix(HIGH, LOW, Math.max(0, Math.min(1, (d + 0.9) / (5 + 1.7 + 0.9)))) - 0.3;
  },

  *roof(t) {
    const { b, L, plain, wall } = t;
    for (const [i, p] of L.platforms.entries()) {
      yield;
      const S = side(p), v0 = S.edge - S.k * 0.9, v1 = S.outer + S.k * 1.7, thick = 0.16;
      const top = [[-REACH, roofAt(S, v0), v0], [REACH, roofAt(S, v0), v0], [REACH, roofAt(S, v1), v1], [-REACH, roofAt(S, v1), v1]];
      b.use(SILVER, KIND.ribs, { night: 0.08 });
      flat(b, top, UP, [[0, -REACH], [0, REACH], [Math.abs(v1 - v0), REACH], [Math.abs(v1 - v0), -REACH]]);
      b.use(PALE, KIND.ribs, { night: 0.5, lit: 0.24 });
      flat(b, top.map(([u, y, v]) => [u, y - thick, v]), [0, -1, 0]);
      // The edges: a dark fascia along both sides, and a cap at each end.
      b.use(DARK, KIND.paint, { night: 0.25 });
      for (const [v, to] of [[v0, -S.k], [v1, S.k]]) flat(b, [[-REACH, roofAt(S, v) - thick, v], [REACH, roofAt(S, v) - thick, v], [REACH, roofAt(S, v), v], [-REACH, roofAt(S, v), v]], [0, 0, to]);
      for (const [u, to] of [[-REACH, -1], [REACH, 1]]) flat(b, [[u, roofAt(S, v0) - thick, v0], [u, roofAt(S, v1) - thick, v1], [u, roofAt(S, v1), v1], [u, roofAt(S, v0), v0]], [to, 0, 0]);
      // Blue frames every 6 m: an outer post, an inner post and a beam across, with a bracket out to the eave.
      const busy = L.stairs.filter((q) => q.platform === i).map((q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)]);
      const outerV = S.outer - S.k * 0.3, innerV = S.edge + S.k * 1.7;
      // A poster hangs on the back wall in the middle (the shared code puts it there, every 8.5 m from 5 m inside the end), so the frame that would
      // stand there stands twice, 2 m to each side of it, between the two stairs.
      const frames = [];
      for (let u = -36; u <= 36; u += plain ? 12 : 6) frames.push(...(u === 0 ? [-2, 2] : [u]));
      for (const u of frames) {
        if (busy.some(([a, c]) => u > a - 0.7 && u < c + 0.7)) continue;
        b.use(BLUE, KIND.paint, { night: 0.4 });
        for (const v of [outerV, innerV]) {
          b.box(u - 0.14, u + 0.14, FLOOR, roofAt(S, v) - thick, v - 0.14, v + 0.14, 'xXzZ');
          wall(u - 0.14, v - 0.14, u + 0.14, v - 0.14, FLOOR - 0.2, roofAt(S, v));
          wall(u - 0.14, v + 0.14, u + 0.14, v + 0.14, FLOOR - 0.2, roofAt(S, v));
          wall(u - 0.14, v - 0.14, u - 0.14, v + 0.14, FLOOR - 0.2, roofAt(S, v));
          wall(u + 0.14, v - 0.14, u + 0.14, v + 0.14, FLOOR - 0.2, roofAt(S, v));
        }
        b.beam([u, roofAt(S, outerV) - thick - 0.1, outerV], [u, roofAt(S, v0) - thick - 0.1, v0], 0.14, 0.22);
        if (!plain) b.beam([u, FLOOR + 2.55, outerV - S.k * 0.05], [u, roofAt(S, v1) - thick - 0.05, v1 - S.k * 0.1], 0.1, 0.14);
      }
      // The wall of louvres along the outer edge, 2.4 m high, with the sky above it.
      const wallV = S.outer - S.k * 0.04, q = [[-L.long, FLOOR, wallV], [L.long, FLOOR, wallV], [L.long, FLOOR + 2.4, wallV], [-L.long, FLOOR + 2.4, wallV]];
      b.use(LOUVRE, KIND.louver, { night: 0.3 });
      flat(b, q, [0, 0, -S.k]);
      flat(b, q, [0, 0, S.k]);
      // Lamps under the roof, in two rows.
      b.use(LAMP, 0, { glow: 0.9 });
      for (let u = -34; u < 34; u += plain ? 9 : 4.5) {
        for (const v of [S.edge + S.k * 1.3, S.edge + S.k * 3.8]) b.box(u, u + 1.6, roofAt(S, v) - thick - 0.07, roofAt(S, v) - thick - 0.03, v - 0.07, v + 0.07, 'y');
      }
    }
  },

  // The ticket hall as people see it from the street, and the front of the building above it.
  *deck(t) {
    const { b, L, plain, signs, part } = t, y = L.hall.y, { u0: U0, u1: U1 } = L.hall;
    b.use(CREAM, KIND.concrete, { night: 0.3 });
    b.box(U0, U1, y - 0.45, y - 0.02, L.v0, L.v1, 'xXyzZ');
    b.use(BLUE, KIND.paint, { night: 0.35 });
    b.box(U0 - 0.03, U1 + 0.03, y - 0.3, y - 0.1, L.v0 - 0.03, L.v1 + 0.03, 'xXzZ');
    b.use(CONCRETE, KIND.concrete, { night: 0.2 }).box(U0, U1, -2.0, -1.6, L.v0, L.v1, 'xXzZ');
    yield;
    // The front of the platform slabs, along the whole building, about 6 m to a bay: louvres between cream bands, a blue post between the
    // bays, and red panels at some. Beyond the ends of the platforms one sees its back too, and it closes over the platforms' width.
    const bays = Math.round((U1 - U0) / 6), wide = (U1 - U0) / bays, mid = bays / 2;
    for (const [i, p] of L.platforms.entries()) {
      const S = side(p), at = S.outer + S.k * 0.05, to = [0, 0, S.k], low = -1.85, high = FLOOR - 0.04;
      for (let n = 0; n < bays; n++) {
        const u = U0 + n * wide, [a, c] = [u + 0.2, u + wide - 0.2], white = i === 0 && Math.abs(n + 0.5 - mid) < 1;
        const beyond = a < -L.long || c > L.long;
        b.use(CREAM, KIND.paint, { night: 0.4, lit: 0.04 });
        const face = (y0, y1) => {
          const q = [[a, y0, at], [c, y0, at], [c, y1, at], [a, y1, at]];
          flat(b, q, to);
          if (beyond) flat(b, q.map(([x, y, z]) => [x, y, z - S.k * 0.012]), [0, 0, -S.k]); // behind the face of the blue posts, or they flicker
        };
        if (white) face(low, high);
        else if (n % 4 === 1) {
          face(low, low + 0.45);
          face(high - 0.45, high);
          b.use(RED, KIND.paint, { night: 0.45, lit: 0.05 });
          face(low + 0.45, high - 0.45);
        } else {
          face(low, low + 0.45);
          face(high - 0.45, high);
          b.use(LOUVRE, KIND.louver, { night: 0.35 });
          face(low + 0.45, high - 0.45);
        }
        b.use(BLUE, KIND.paint, { night: 0.4 });
        if (!plain || n % 2 === 0) b.box(u - 0.14, u + 0.14, low, high, at - (S.k > 0 ? 0 : 0.22), at + (S.k > 0 ? 0.22 : 0), 'xXyYzZ');
        if (n % 3 === 0) yield;
      }
      b.use(BLUE, KIND.paint, { night: 0.4 }).box(U0 - 0.14, U1 + 0.14, high - 0.06, high + 0.04, at - (S.k > 0 ? 0 : 0.22), at + (S.k > 0 ? 0.22 : 0), 'xXyYzZ');
      // The two ends of the building, from the outer edge to the edge of the platform: the tracks between stay open.
      for (const [end, out] of [[U0, -1], [U1, 1]]) {
        if (Math.abs(end) <= L.long) continue;
        const e = end + out * 0.012; // just outside the end of the hall and its roof
        const q = [[e, low, at], [e, low, S.edge], [e, high, S.edge], [e, high, at]];
        b.use(CREAM, KIND.paint, { night: 0.4, lit: 0.04 });
        flat(b, q, [out, 0, 0]);
        flat(b, q, [-out, 0, 0]);
        b.use(BLUE, KIND.paint, { night: 0.4 }).box(e - 0.14, e + 0.14, low, high, at - (S.k > 0 ? 0 : 0.22), at + (S.k > 0 ? 0.22 : 0), 'xXyYzZ');
      }
      if (i === 0) {
        // The board of the station, on the white bay on the side of the street.
        const x = 0, w = 7.3, h = 1, y0 = -1.45, z = at + S.k * 0.06;
        signs.add([[x + w / 2, y0, z], [x - w / 2, y0, z], [x - w / 2, y0 + h, z], [x + w / 2, y0 + h, z]].map((q) => t.move(...q)), part('station'));
      }
    }
  },

  // Columns of blue steel, as at the real station, with a cream beam over each pair.
  *legs({ b, wall, ground, L, columns, plain }) {
    const rows = new Map();
    for (const [u, v] of columns) {
      const k = u.toFixed(1);
      if (!rows.has(k)) rows.set(k, []);
      rows.get(k).push([u, v]);
    }
    for (const row of rows.values()) {
      yield;
      const u = row[0][0], top = u > L.hall.u0 - 0.8 && u < L.hall.u1 + 0.8 ? L.hall.y - 0.44 : -1.9;
      for (const [, v] of row) {
        const g = ground(u, v) - 0.4;
        if (g > top - 0.8) continue;
        b.use(BLUE, KIND.paint, { night: 0.3 }).box(u - 0.3, u + 0.3, g, top - 0.9, v - 0.3, v + 0.3, 'xXzZ');
        b.use(CREAM, KIND.paint, { night: 0.3 }).box(u - 0.36, u + 0.36, g, g + 0.25, v - 0.36, v + 0.36, 'xXYzZ');
        for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(u + p * 0.34, v + q * 0.34, u + q * 0.34, v - p * 0.34, g, top - 0.9);
      }
      const vs = row.map((q) => q[1]);
      b.use(CREAM, KIND.concrete, { night: 0.25 }).box(u - 0.75, u + 0.75, top - 1.0, top, Math.min(...vs, L.v0 + 1.5) - 0.9, Math.max(...vs, L.v1 - 1.5) + 0.9, 'xXyzZ');
    }
  },
};

// ---------- the ticket hall ----------

// What stands in the hall, in places of the hall: x = u along the platforms, z = v across them, y up from its floor. Where the real
// kiosks and shops stand is not known: they are in the long free part at the south end, where they stop no way.
function* shops(t, { high }) {
  const { b, plain, L } = t, east = L.v1 - 0.13, west = L.v0 + 0.13;
  // Coffee and doughnuts, its back to the windows in the east, with its name over the screens.
  const at = { u: -26, turn: -Math.PI / 2, w: 3.6, deep: 2 };
  yield* kiosk(t, 0, high, { ...at, v: east });
  standing(t, at.u, 0, east, at.turn, (o) => {
    const x = at.deep - 0.2, c = 1.4;
    o.signs.add([[x, 2.84, c], [x, 2.84, -c], [x, 3.28, -c], [x, 3.28, c]].map((p) => o.move(...p)), o.part('coffee'));
  });
  t.stand(at.u - at.w / 2, at.u + at.w / 2, east - at.deep, east, high);
  yield;
  // The counter of the motorbike park: a desk, a panel behind it and its board.
  standing(t, -34, 0, east, -Math.PI / 2, (o) => {
    const { b } = o;
    b.use(0xd9dcdc, KIND.panel, { night: 0.8 }).box(0.02, 0.14, 0, 2.3, -1.2, 1.2, 'XyYzZ');
    b.use(BLUE, KIND.paint, { night: 0.8 }).box(0.75, 1.25, 0, 1, -1.1, 1.1, 'xXzZ');
    b.use(PALE, KIND.paint, { night: 0.8 }).box(0.7, 1.3, 1, 1.05, -1.14, 1.14);
    if (!plain) b.use(DARK, KIND.paint, { night: 0.8 }).box(0.85, 1.1, 1.05, 1.3, 0.3, 0.7, 'xXYzZ');
    o.signs.add([[0.15, 1.5, 1.1], [0.15, 1.5, -1.1], [0.15, 2.06, -1.1], [0.15, 2.06, 1.1]].map((p) => o.move(...p)), o.part('motorbikes'));
  });
  t.stand(-35.2, -32.8, east - 1.3, east, 1.1);
  yield;
  // Two shops that are shut, in a white block at the west wall.
  b.use(0xe6e3da, KIND.panel, { night: 0.8 }).box(-33.6, -26.4, 0, 2.75, west, west + 0.8, 'xXYZ');
  b.use(RED, KIND.paint, { night: 0.8 }).box(-33.6, -26.4, 2.75, 2.9, west, west + 0.83, 'xXYyZ');
  for (const u of [-31.8, -28.2]) shutter(t, 0, high, { u, v: west + 0.8, turn: Math.PI / 2, w: 3 });
  t.stand(-33.6, -26.4, west, west + 0.83, 2.75);
  yield;
}

const inside = {
  floor: 0xa4a7a8,
  // The order matters: the columns keep clear of the kiosks, and the strips go around both.
  more: together(shops, columns({ color: RED, foot: 0x6b7278, wide: 0.55, every: 12, rows: [0.33, 0.67] }), guide({ color: 0xf2c200 })),
};

// ---------- the link bridge ----------

// Lines of the link bridge: [x, z, metres above the ground] as in `links` in shared/stations.js (a test compares them). Heights as the map
// has them where it has steps up to the bridge, and the hall at the door; everywhere else estimated.
export const LINK = [
  [[-4284.8, 4315.8, 6.47], [-4280.5, 4318.3, 6.83], [-4277.2, 4320.7, 7.13]],
  [[-4277.2, 4320.7, 7.13], [-4272.6, 4324.2, 4.1]],
  [[-4272.6, 4324.2, 4.1], [-4264, 4334.4, 4.91], [-4266.2, 4346.3, 5.08], [-4256, 4353.2, 5.8], [-4244.7, 4357.3, 6.38], [-4235.3, 4360.7, 6.73], [-4225.9, 4364.1, 6.91], [-4216.5, 4367.5, 7.1], [-4202.8, 4368.9, 7.34], [-4189.1, 4370.3, 7.57], [-4175.5, 4371.7, 7.39], [-4158.1, 4373.8, 7.04], [-4149.7, 4376.8, 6.9], [-4138.5, 4377.5, 6.68], [-4127.4, 4378.1, 6.46], [-4116.3, 4378.8, 6.05], [-4105.2, 4379.4, 5.61], [-4094.1, 4380.1, 5.17], [-4083, 4380.8, 4.73], [-4073.5, 4383.8, 4.39], [-4064, 4386.9, 4.01], [-4054.5, 4390, 3.8], [-4039.7, 4393.3, 3.52]],
];

// Places of the piers: [x, z], clear of roads, houses and water (a test checks it). The bridge reaches over the rest on deep girders.
export const PIERS = [[-4277.2, 4320.7], [-4272.6, 4324.2], [-4264, 4334.4], [-4254.1, 4353.9], [-4240.9, 4358.7], [-4164.6, 4373], [-4136.5, 4377.6], [-4092.1, 4380.2], [-4049.6, 4391.1]];

const HALF = 1.75; // the glass walls stand this far from the middle

// Height of the floor of the bridge at a place on it, and the way it runs there.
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
    b.use(CONCRETE, KIND.concrete, { night: 0.25 }).tube([x, g - 0.4, z], [x, y - 0.75, z], 0.5, 0.5, plain ? 6 : 12, false);
    // A cap across the bridge.
    b.beam([x - az * 1.9, y - 0.5, z + ax * 1.9], [x + az * 1.9, y - 0.5, z - ax * 1.9], 0.9, 0.5);
    for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(x + p * 0.42, z + q * 0.42, x + q * 0.42, z - p * 0.42, g - 0.4, y - 0.7);
  }
}

// The end of the bridge. The real one goes on inside KL Eco City (a corridor and a second bridge to The Gardens and Mid Valley, not built): here a
// wall of dark panels with two glass doors shuts it, and a board says where it leads. People walking along the bridge see it from the front.
function end({ b, g, signs, part, move, wall }, w, p, floor) {
  const E = w.long - 0.05, back = [-w.along[0], 0, -w.along[2]];
  b.use(DARK, KIND.panel, { night: 0.35 });
  flat(b, [p(E, -HALF, -0.45), p(E, HALF, -0.45), p(E, HALF, 2.85), p(E, -HALF, 2.85)], back);
  b.use(DARK, KIND.steel, { night: 0.3 });
  for (const o of [-1.3, 0, 1.3]) b.beam(p(E - 0.03, o, 0), p(E - 0.03, o, 2.4), 0.1, 0.1);
  b.beam(p(E - 0.03, -1.3, 2.4), p(E - 0.03, 1.3, 2.4), 0.1, 0.1);
  g.use(GLASS, KIND.glass, { glow: 0.03 });
  for (const [o0, o1] of [[-1.25, -0.05], [0.05, 1.25]]) flat(g, [p(E - 0.02, o0, 0), p(E - 0.02, o1, 0), p(E - 0.02, o1, 2.35), p(E - 0.02, o0, 2.35)], back);
  const q = (o, h) => move(...p(E - 0.06, o, h));
  signs.add([q(1.25, 2.45), q(-1.25, 2.45), q(-1.25, 2.83), q(1.25, 2.83)], part('ecoCity'));
  const [a, c] = [w.at(E, 0, HALF + 0.1), w.at(E, 0, -HALF - 0.1)];
  wall(a[0], a[2], c[0], c[2], floor - 0.6, floor + 3.4);
}

// A covered bridge made of straight pieces: dark panels below, glass above, a copper-coloured ceiling under a silver roof.
function* link(t) {
  const { b, g, plain } = t;
  for (const [n, line] of LINK.entries()) {
    yield;
    for (let i = 1; i < line.length; i++) {
      const [from, to] = [line[i - 1], line[i]], w = front([from[0], from[1]], [to[0], to[1]]);
      const y0 = t.ground(from[0], from[1]) + from[2], y1 = t.ground(to[0], to[1]) + to[2];
      const first = i === 1, last = i === line.length - 1;
      const p = (s, o, h) => { const q = w.at(s, 0, o); return [q[0], mix(y0, y1, s / w.long) + h, q[2]]; };
      const a = first && n === 0 ? 0.3 : -0.25, e = last && n === LINK.length - 1 ? w.long : w.long + 0.25;
      // Dark panels below the glass, and glass above, on both sides.
      for (const k of [-1, 1]) {
        b.use(DARK, KIND.panel, { night: 0.35 });
        const low = [p(a, k * HALF, -0.45), p(e, k * HALF, -0.45), p(e, k * HALF, 0.95), p(a, k * HALF, 0.95)];
        flat(b, low, [w.out[0] * k, 0, w.out[2] * k]);
        flat(b, low, [-w.out[0] * k, 0, -w.out[2] * k]);
        g.use(GLASS, KIND.glass, { glow: 0.03 });
        g.face(k > 0 ? [p(a, k * HALF, 0.95), p(e, k * HALF, 0.95), p(e, k * HALF, 2.75), p(a, k * HALF, 2.75)] : [p(e, k * HALF, 0.95), p(a, k * HALF, 0.95), p(a, k * HALF, 2.75), p(e, k * HALF, 2.75)]);
      }
      // Posts of dark grey steel every 2.6 m (5.2 m on weak devices), with a rail on top of the panels.
      b.use(DARK, KIND.steel, { night: 0.3 });
      const step = plain ? 5.2 : 2.6, count = Math.max(1, Math.round(w.long / step));
      for (let q = first && n === 0 ? 0 : 0; q <= count; q++) {
        const s = (w.long * q) / count;
        for (const k of [-1, 1]) b.beam(p(s, k * HALF, -0.45), p(s, k * HALF, 2.85), 0.1, 0.14);
        if (!plain) b.beam(p(s, -HALF, 2.85), p(s, HALF, 2.85), 0.09, 0.12);
      }
      // The floor frame below, the ceiling and the roof.
      b.use(DARK, KIND.paint, { night: 0.2 });
      flat(b, [p(a, -HALF - 0.12, -0.5), p(e, -HALF - 0.12, -0.5), p(e, HALF + 0.12, -0.5), p(a, HALF + 0.12, -0.5)], [0, -1, 0]);
      b.use(COPPER, KIND.paint, { night: 0.5, lit: 0.12 });
      flat(b, [p(a, -HALF, 2.8), p(e, -HALF, 2.8), p(e, HALF, 2.8), p(a, HALF, 2.8)], [0, -1, 0]);
      b.use(SILVER, KIND.ribs, { night: 0.08 });
      const ridge = [p(a, -HALF - 0.2, 2.92), p(e, -HALF - 0.2, 2.92), p(e, 0, 3.25), p(a, 0, 3.25)], ridge2 = [p(a, 0, 3.25), p(e, 0, 3.25), p(e, HALF + 0.2, 2.92), p(a, HALF + 0.2, 2.92)];
      flat(b, ridge, UP);
      flat(b, ridge2, UP);
      b.use(DARK, KIND.paint, { night: 0.2 });
      for (const k of [-1, 1]) flat(b, [p(a, k * (HALF + 0.2), 2.8), p(e, k * (HALF + 0.2), 2.8), p(e, k * (HALF + 0.2), 2.92), p(a, k * (HALF + 0.2), 2.92)], [w.out[0] * k, 0, w.out[2] * k]);
      b.use(LAMP, 0, { glow: 0.9 });
      for (let s = 1.2; s < w.long - 1.6; s += plain ? 8 : 4) flat(b, [p(s, -0.12, 2.78), p(s + 1.4, -0.12, 2.78), p(s + 1.4, 0.12, 2.78), p(s, 0.12, 2.78)], [0, -1, 0]);
      if (last && n === LINK.length - 1) end(t, w, p, y1);
    }
  }
}

// ---------- the street ----------

function* far(t) {
  yield* link(t);
  piers(t);
}

function* near(t) {
  // The bus stops of Jalan Bangsar, as OpenStreetMap has them (25 December 2026).
  busStop(t, -4331.7, 4377.9, 2.2, 'bus', { buses: 'busPost' });
  yield;
  if (t.plain) return;
  busStop(t, -4376.2, 4373.5, 2.2, 'bus', { buses: 'busPost' });
}

export default {
  id: 'abdullahhukum', x: -4290, z: 4330, r: 230,
  boards, shell, inside, doors: [{ u: 18.4, side: 1, board: 'toLink' }],
  far, near,
};
