// KLCC (KJ10, Kelana Jaya Line): the station below Jalan Ampang, and what lies on its ways. Made from photos and the map of
// OpenStreetMap, looked up on 25 December 2026; the list of sources and of what still differs is docs/places/klcc.md.
//   Street: two open stairs of grey granite in front of Suria KLCC, facing each other, down to the tunnel.
//   Tunnel: from the stairs to the south to Suria KLCC (and on to the Convention Centre), to the north-east to the station.
//   Station: ticket hall with gates, the way to Avenue K, one island platform below.

import { KIND } from '../world/build.js';
import { UP, flat } from '../world/fronts.js';
import { boardAcross, clad, nameOn } from './parts.js';
import { boards } from './klcc/boards.js';
import { STOPS, POSTS, stairs, street } from './klcc/street.js';

const entrance = { w: 2.5, build: stairs };
const entrances = { stone: 0x93938f, A: entrance, B: entrance };

// The platform: grey walls, pale stone floor, white ceiling, as on the photos of 2021.
const room = {
  wall: 0xb9bdc0, floor: 0xcdcbc6, ceiling: 0xe3e4e2, thick: 0.05,
  *build(t, { p, F, R, end }) {
    const { b, plain } = t;
    yield;
    // Grey columns in the middle of the platform, with the sign of the two directions between them.
    for (const u of plain ? [-30, 30] : [-36, -24, 24, 36]) {
      if (Math.abs(u) > end - 1) continue;
      const v = (p.a(u) + p.b(u)) / 2;
      b.use(0xa9aeb2, KIND.panel, { lit: 0.8 }).box(u - 0.55, u + 0.55, F, R, v - 0.55, v + 0.55, 'xXzZ');
      b.use(0x7d8387, KIND.paint, { lit: 0.8 }).box(u - 0.56, u + 0.56, F, F + 0.25, v - 0.56, v + 0.56, 'xXzZ');
      t.wall(u - 0.55, v - 0.55, u + 0.55, v - 0.55, F - 0.2, R);
      t.wall(u + 0.55, v - 0.55, u + 0.55, v + 0.55, F - 0.2, R);
      t.wall(u + 0.55, v + 0.55, u - 0.55, v + 0.55, F - 0.2, R);
      t.wall(u - 0.55, v + 0.55, u - 0.55, v - 0.55, F - 0.2, R);
    }
    for (const u of [-30, 30]) {
      const v = (p.a(u) + p.b(u)) / 2;
      for (const to of [-1, 1]) boardAcross(t, 'platformSign', u + to * 0.6, F + 2.2, v, 2.4, 0.45, to);
    }
  },
};

// ---------- the hall between the platform and the street ----------

const west = [-1, 0], east = [1, 0], south = [0, 1];
export const hall = {
  y: 16.2, high: 4,
  look: { floor: 0xcbc8c0, wall: 0xcfd0cd, ceiling: 0xdadad8 },
  gateColor: 0x2fa38a,
  // [from, to along the platform, from, to across it]. The way to Suria KLCC is a long tunnel: from the gates west, then south.
  rooms: [
    [-12, 24, -8, 8], // behind the gates: the stairs to the platform
    [24, 34, -8, 8], // in front of the shops of Avenue K
    [-40, -12, -8, 8], // ticket machines
    [-86, -40, -3.5, 3.5], // the tunnel
    [-86, -80, -3.5, 123], // south, to the door of Suria KLCC
    [-100, -66, 44, 56], // under the two stairs
  ],
  wells: [{ level: 0, at: [8, 0], dir: east, board: 'platformDown', way: [[0, 0]] }],
  exits: [
    // The foot of each escalator lies between the two street stairs, not under them: their walls reach down to the hall.
    { name: 'A', at: [-79, 50], dir: east, board: 'pintuA', way: [[-20, 0], [-83, 0], [-83, 50]] },
    { name: 'B', at: [-88.5, 53], dir: west, board: 'pintuB', way: [[-20, 0], [-83, 0], [-83, 53]] },
  ],
  corners: [[-20, 0], [-83, 0], [-83, 50]],
  gates: [{ u: -12, v0: -8, v1: 8 }, { u: 24, v0: -8, v1: 8 }],
  boards: [
    { at: [-9, 0], dir: west, board: 'exitSign', w: 3.4, h: 0.96, rear: 'ticketBack' },
    { at: [-30, 0], dir: east, board: 'ticketGo', w: 3.3, h: 1.2 },
    { at: [-46, 0], dir: west, board: 'exitSign', w: 3.4, h: 0.96 },
    { at: [-83, 36], dir: south, board: 'junction', w: 3.6, h: 1.3, rear: 'junctionBack' },
    { at: [-83, 122.93], dir: south, board: 'toSuria', w: 4, h: 0.9, low: 2.2 },
    { at: [31, 0], dir: west, board: 'stesen', w: 3.4, h: 0.78 },
  ],
  marks: [
    { at: [-60, 0], dir: west, letters: ['floorA', 'floorB'] },
    { at: [-83, 30], dir: south, letters: ['floorA', 'floorB'] },
  ],
  *more(t, { F, R, lit, plain }) {
    const { b, wall } = t;
    // Square columns with bands of tan and grey tiles.
    yield;
    for (const [u, v] of [[4, -5.5], [4, 5.5], [18, -5.5], [18, 5.5], [-26, -5.5], [-26, 5.5]]) {
      b.use(0xd2c3a4, KIND.panel, { lit }).box(u - 0.45, u + 0.45, F, R, v - 0.45, v + 0.45, 'xXzZ');
      b.use(0x8a9094, KIND.panel, { lit }).box(u - 0.46, u + 0.46, F + 1.1, F + 2.2, v - 0.46, v + 0.46, 'xXzZ');
      for (const k of [-0.45, 0.45]) { wall(u - 0.45, v + k, u + 0.45, v + k, F - 0.2, R); wall(u + k, v - 0.45, u + k, v + 0.45, F - 0.2, R); }
    }
    // Black strips let into the floor.
    yield;
    b.use(0x1d1f22, KIND.tile, { lit });
    for (const [u0, u1, v0, v1] of [[-12, 34, -8, 8], [-40, -12, -8, 8]]) {
      for (let u = u0 + 2; u < u1 - 1; u += plain ? 6.4 : 3.2) for (let v = v0 + 1.6; v < v1 - 1; v += plain ? 6.4 : 3.2) {
        flat(b, [[u, F + 0.004, v], [u + 1.0, F + 0.004, v], [u + 1.0, F + 0.004, v + 0.24], [u, F + 0.004, v + 0.24]], UP);
      }
    }
    // Ticket machines along the north wall.
    yield;
    for (const u of [-34, -31.6, -29.2, -26.8]) {
      b.use(0xb3262b, KIND.paint, { lit }).box(u - 0.3, u + 0.3, F, F + 1.7, -8, -7.5, 'xXYzZ');
      b.use(0x9fd4ff, 0, { glow: 0.7 }).box(u - 0.2, u + 0.2, F + 1.1, F + 1.45, -7.52, -7.5, 'Z');
      wall(u - 0.3, -7.5, u + 0.3, -7.5, F - 0.2, F + 1.8);
    }
    // The front of Avenue K opposite the gates: a magenta band above the shops, with the name.
    yield;
    const U = 34;
    b.use(0xece9e3, KIND.panel, { lit }).box(U - 0.05, U + 1, F, R, -8, 8, 'x');
    b.use(0xfff0d6, 0, { glow: 0.55 }).box(U - 0.04, U, F + 0.2, F + 2.7, -7, 7, 'x');
    b.use(0x3a3f44, KIND.paint, { lit });
    for (const v of [-7.2, -3.6, 0, 3.6, 7.2]) b.box(U - 0.08, U, F, F + 2.8, v - 0.12, v + 0.12, 'xXzZ');
    boardAcross(t, 'avenueK', U - 0.06, F + 2.8, 0, 8, 1.2, -1);
    wall(U, -8, U, 8, F - 0.2, R);
    // At the end of the tunnel: glass doors of Suria KLCC, with warm light behind them.
    yield;
    const V = 123;
    b.use(0xffe9c6, 0, { glow: 0.65 }).box(-86, -80, F + 0.1, F + 2.9, V - 0.04, V, 'z');
    b.use(0x6d7377, KIND.steel, { lit });
    for (const u of [-86, -83, -80]) b.box(u - 0.05, u + 0.05, F, F + 3, V - 0.1, V, 'xXzZ');
    b.box(-86, -80, F + 2.9, F + 3.05, V - 0.1, V, 'xXyYzZ');
    wall(-86, V, -80, V, F - 0.2, R);
  },
};

// ---------- fronts and streets ----------

// Avenue K: the curved front along Jalan Ampang, silver panels on a dark podium, with the name on the canopy.
// The corners are those of the map (OpenStreetMap), the shapes from the photo on Wikimedia Commons "Avenue K (entrance), Kuala Lumpur".
const AVENUE = [[165.7, -133.5], [191.1, -130.8], [203.6, -130.9], [215.1, -131.4], [225.6, -132.2], [235.8, -133.7], [245.8, -135.6], [255.3, -138.4], [263.6, -140.9], [272.6, -144.3], [281.3, -149.2], [288.2, -154.7], [292.8, -161], [296, -167.2]];
function* avenueK(t) {
  const y = t.ground(225, -133), inside = [222, -173];
  clad(t, AVENUE, inside, y, [
    { to: y + 0.5, color: 0x2a2d31, kind: KIND.paint, night: 0.5, lit: 0.04 },
    { to: y + 4.6, color: 0xe6d6b6, kind: KIND.paint, night: 0.8, lit: 0.12, glow: 0.35 },
    { to: y + 6.2, color: 0x2a2d31, kind: KIND.paint, night: 0.5, lit: 0.04 },
    { to: y + 7.4, color: 0x1c1e21, kind: KIND.paint, night: 0.4, out: 0.9 },
    { to: y + 30.5, color: (n) => (n % 2 ? 0xd9dee1 : 0xcdd3d6), kind: KIND.panel, night: 0.3, lit: 0.02 },
  ], { panel: 5.5, off: 0.5 });
  yield;
  nameOn(t, 'avenueK2', [215.1, -131.4], [235.8, -133.7], inside, y + 4.7, 16, 1.9, { s: 0.5, off: 1.5, color: 0x1c1e21 });
}

export const THINGS = { stops: STOPS, posts: POSTS };

export default {
  id: 'klcc', x: 180, z: -125, r: 175,
  // No trees on the stairs, the posts and the bus stops.
  bare: [[96, -97, 128, -99, 9], [70, -116, 82, -116, 7], [74, -155, 80, -155, 7]],
  boards, entrances, room, hall, seat: 0x7d8387,
  *far(t) { yield* avenueK(t); },
  *near(t) { yield* street(t); },
};
