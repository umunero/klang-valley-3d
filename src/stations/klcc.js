// KLCC (KJ10, Kelana Jaya Line): the station below Jalan Ampang, and what lies on its ways. Made from photos, walking videos and
// the map of OpenStreetMap, looked up on 25 December 2026; the list of sources and of what still differs is docs/places/klcc.md.
//   Street: two open stairs of grey granite in front of Suria KLCC, facing each other, down to the tunnel.
//   Tunnel: from the stairs to the south to Suria KLCC (and on to the Convention Centre), to the north-east to the station.
//   Station: from the platform up into a hall with two rows of gates side by side (Suria KLCC left, Avenue K right), behind
//   them one free hall with the ticket machines, the entrance of Avenue K and the mouth of the tunnel; one island platform below.

import { KIND } from '../world/build.js';
import { UP, DOWN, flat } from '../world/fronts.js';
import { YELLOW, boardAcross, clad, nameOn } from './parts.js';
import { boards } from './klcc/boards.js';
import { STOPS, POSTS, stairs, street } from './klcc/street.js';
import { entrance as suria } from './klcc/entrance.js';

const entrance = { w: 2.5, build: stairs };
const entrances = { stone: 0x93938f, A: entrance, B: entrance };

// The platform, as on the photo of 31 October 2021 and in the video of 2022 (docs/places/klcc.md): pale granite with black bars let
// into it, a flat pale ceiling, silver platform doors with printed panels in teal and purple below and above them, and square
// columns wrapped in teal, with the no-smoking sign on them. The columns, the doors and the colour of the escalators are keys of
// the shared code (src/stations/README.md). Here: the bars in the floor, and the sign of the two directions between the columns.
// Where the shared code puts its columns: along the platform in nine equal steps, none beside the escalators (about 13 m out).
export const columns = (long) => {
  const n = Math.max(1, Math.round((2 * long) / 9));
  return Array.from({ length: n + 1 }, (_, i) => -long + (2 * long * i) / n).filter((u) => Math.abs(Math.abs(u) - 13) >= 7.5);
};
// Where the sign of the two directions hangs: between the columns at 21.7 and 30.3 on each side.
export const SIGNS = [-26, 26];
const room = {
  wall: 0xb9bdc0, floor: 0xbcb9b3, thick: 0.05,
  column: { wide: 1.1, deep: 0.9, color: 0x1f9a99, foot: 0x6c7378 },
  screens: { frame: 0xb4b9bc, header: 0x3f8f91, strip: 0xb4b9bc, ads: ['adTeal', 'adPurple', 'adTeal', 'adGreen'] },
  *build(t, { p, F, R, end }) {
    const { b, plain } = t;
    yield;
    // The shared code draws the ceiling over the doors as dark slats: here it is as pale as the rest (photo and video), so pale
    // strips go just below them, in the same pieces of about 6 m (the platform bends). Needed from the shared code: a key for this.
    b.use(0xe4e4df, KIND.panel, { lit: 0.78 });
    const pieces = Math.max(1, Math.round((2 * end) / 6)), cuts = Array.from({ length: pieces + 1 }, (_, i) => -end + (2 * end * i) / pieces);
    const step = (u) => (p.b(u) - p.a(u)) * 0.16 + 0.06;
    for (const [out, inn, k] of [[(u) => p.a(u) - 0.1, (u) => p.a(u) + step(u), 1], [(u) => p.b(u) + 0.1, (u) => p.b(u) - step(u), -1]]) {
      for (let i = 1; i < cuts.length; i++) {
        const [u0, u1] = [cuts[i - 1], cuts[i]], y = R - 0.4;
        flat(b, [[u0, y, out(u0)], [u0, y, inn(u0)], [u1, y, inn(u1)], [u1, y, out(u1)]], DOWN);
        // The step up to the middle of the ceiling, closed, so that nobody looks into the dark above the slats.
        flat(b, [[u0, y, inn(u0)], [u1, y, inn(u1)], [u1, R, inn(u1)], [u0, R, inn(u0)]], [0, 0, k]);
        if (i % 5 === 0) yield;
      }
    }
    // Black bars in rows along the platform, as on the floor of the halls. Not where the escalators and the columns stand.
    b.use(0x1d1f22, KIND.tile, { lit: 0.8 });
    const rows = plain ? [-3, 3] : [-4.2, -2, 2, 4.2];
    rows.forEach((v, k) => {
      for (let u = -end + 4 + (k % 2) * 1.9; u < end - 5; u += plain ? 7.6 : 3.8) {
        const m = (p.a(u) + p.b(u)) / 2;
        if (Math.abs(Math.abs(u) - 13) < 7.5 && Math.abs(v) < 2.6) continue;
        flat(b, [[u, F + 0.004, m + v - 0.07], [u + 1.3, F + 0.004, m + v - 0.07], [u + 1.3, F + 0.004, m + v + 0.07], [u, F + 0.004, m + v + 0.07]], UP);
      }
    });
    // The tall white panel with the red circles is on the two faces of each column that look along the platform.
    for (const u of columns(end - 5)) {
      const v = (p.a(u) + p.b(u)) / 2;
      for (const to of [-1, 1]) boardAcross(t, 'safety', u + to * 0.563, F + 1.0, v, 0.28, 1.1, to);
    }
    // The sign of the two directions hangs between the columns (they stand at 4.3, 21.7, 30.3 and 39 on both sides).
    for (const u of SIGNS) {
      const v = (p.a(u) + p.b(u)) / 2;
      for (const to of [-1, 1]) boardAcross(t, 'platformSign', u + to * 0.6, F + 2.2, v, 2.4, 0.45, to);
    }
  },
};

// ---------- the hall between the platform and the street ----------

// Who comes up from the platform looks west. Both rows of gates lie straight ahead: Suria KLCC to the left (south), Avenue K to
// the right (north), as in the walking videos of 2022 and 2026 (docs/places/klcc.md). Behind the gates is one free hall; from
// its south end the tunnel leads to Suria KLCC and to the two street stairs, about 90 m from the gates to the foot of the stairs.
const west = [-1, 0], east = [1, 0], south = [0, 1];
const GATES = -30, LANE = -36.5, LINK = 30.5, ROAD = -83;

// Grey stone and grey ceiling in the halls; brown-beige stone and warm ceiling in the tunnels.
const halls = { floor: 0xc6c5c1, wall: 0xc2c7ca, ceiling: 0xb0b2b3 };
const tunnels = { floor: 0xb5a58c, wall: 0xb6bdc1, ceiling: 0xd9d1c0 };

// The corners of the way from the gates to the stairs, one after the other: the gate, the free hall, the two bends, the landing.
const GO = [[GATES, 10.07], [LANE, 10.07], [LANE, LINK], [ROAD, LINK], [ROAD, 46]];

export const hall = {
  y: 16.2, high: 4,
  look: { ...tunnels, ceilingKind: KIND.panel },
  gateColor: 0x1c9aa0,
  // [from, to along the platform, from, to across it]
  rooms: [
    [-30, 12, -15, 15, halls], // behind the stairs from the platform: the paid area, with both rows of gates at its west end
    [-40, -30, -24, 15, halls], // the free hall: the shops of Avenue K opposite the north gates, the ticket machines opposite the south gates
    [-40, -33, 15, 34], // the tunnel, first to the south
    [-86.5, -33, 27, 34], // then west
    [-86.5, -79.5, 27, 123], // then south again, to the door of Suria KLCC
    [-100, -66, 44, 56], // the landing, under the two stairs
  ],
  wells: [{ level: 0, at: [-8, 0], dir: east, board: 'platformDown', way: [...GO].reverse() }],
  exits: [
    // The foot of each escalator lies between the two street stairs, not under them: their walls reach down to the hall.
    { name: 'A', at: [-79, 50], dir: east, board: 'pintuA', way: GO },
    { name: 'B', at: [-88.5, 53], dir: west, board: 'pintuB', way: GO },
  ],
  corners: GO,
  gates: [{ u: GATES, v0: -15, v1: -3.5 }, { u: GATES, v0: 3.5, v1: 15 }],
  shops: [{ at: [-38.7, 9.6], way: [...GO].reverse().slice(0, -1) }],
  boards: [
    { at: [-19, 0], dir: west, board: 'exitSign', w: 3.4, h: 0.96, rear: 'ticketBack' },
    { at: [-39.95, 9.2], dir: west, board: 'ticketGo', w: 3.3, h: 1.2, low: 1.78 },
    { at: [LANE, 15.27], dir: south, board: 'exitSign', w: 3.4, h: 0.96, rear: 'toLrt', low: 2.3 }, // at the mouth of the tunnel (photo on the page of the operator), under the yellow beam (it starts 3.35 m over the floor) and 7 cm behind it, 2.26 m of room under it
    { at: [ROAD, 38], dir: south, board: 'junction', w: 3.6, h: 1.3, rear: 'junctionBack' },
    { at: [ROAD, 122.8], dir: south, board: 'toSuria', w: 4, h: 0.9, low: 2.2 }, // 13 cm in front of the bars of the lit wall, so that they do not run across the letters
  ],
  marks: [
    { at: [ROAD, 42], dir: south, letters: ['floorA', 'floorB'] },
  ],
  *more(t, { F, R, lit, plain }) {
    const { b, wall } = t;
    yield;
    // Square columns in the paid area, with panels of tan below and blue-grey above, and a kick rail of steel.
    for (const u of [-22, -10, 2]) {
      for (const v of [-12.5, 12.5]) {
        b.use(0xcdbf9f, KIND.panel, { lit }).box(u - 0.45, u + 0.45, F, F + 2.1, v - 0.45, v + 0.45, 'xXzZ');
        b.use(0x8f9ca8, KIND.panel, { lit }).box(u - 0.45, u + 0.45, F + 2.1, R, v - 0.45, v + 0.45, 'xXzZ');
        b.use(0xa5abae, KIND.steel, { lit }).box(u - 0.47, u + 0.47, F, F + 0.14, v - 0.47, v + 0.47, 'xXYzZ');
        for (const k of [-0.45, 0.45]) { wall(u - 0.45, v + k, u + 0.45, v + k, F - 0.2, R); wall(u + k, v - 0.45, u + k, v + 0.45, F - 0.2, R); }
      }
    }
    // Black squares let into the floor of both halls.
    yield;
    b.use(0x1d1f22, KIND.tile, { lit });
    for (const [u0, u1, v0, v1] of [[-30, 12, -15, 15], [-40, -30, -24, 15]]) {
      for (let u = u0 + 2; u < u1 - 1; u += plain ? 6.4 : 3.2) for (let v = v0 + 1.6; v < v1 - 1; v += plain ? 6.4 : 3.2) {
        flat(b, [[u, F + 0.004, v], [u + 1.0, F + 0.004, v], [u + 1.0, F + 0.004, v + 0.24], [u, F + 0.004, v + 0.24]], UP);
      }
    }
    // The south wall of the paid area: dark slate tiles, with lit panels in rows (no adverts: the shapes only).
    yield;
    b.use(0x2c3135, KIND.tile, { lit }).box(-30, 12, F + 0.18, R, 14.96, 15, 'z');
    for (let i = 0, u = -27; u < 11; u += 4.2, i++) {
      b.use([0xa9c0cf, 0xdccfa9, 0xbccdb5, 0xd9bfbd][i % 4], 0, { glow: 0.36 }).box(u - 0.8, u + 0.8, F + 0.55, F + 2.55, 14.93, 14.96, 'z');
      b.use(0x5d6469, KIND.steel, { lit }).box(u - 0.86, u + 0.86, F + 2.55, F + 2.61, 14.9, 14.96, 'xXYzZ');
    }
    // The glass cabin of customer service between the two rows of gates, with frosted glass.
    yield;
    {
      const x0 = -31.6, x1 = -28.4, z = 3.2;
      b.use(0x7d868b, KIND.paint, { lit }).box(x0, x1, F, F + 0.9, -z, z, 'xXzZ');
      b.use(0xdde5e6, KIND.paint, { lit, glow: 0.1 }).box(x0 + 0.02, x1 - 0.02, F + 0.9, F + 2.5, -z + 0.02, z - 0.02, 'xXzZ');
      b.use(0x2c3135, KIND.paint, { lit }).box(x0 - 0.04, x1 + 0.04, F + 2.5, F + 2.7, -z - 0.04, z + 0.04, 'xXyYzZ');
      for (const u of [x0, x1]) for (const v of [-z, -z / 3, z / 3, z]) b.box(u - 0.04, u + 0.04, F + 0.9, F + 2.5, v - 0.04, v + 0.04, 'xXzZ');
      for (const v of [-z, z]) for (const u of [(x0 + x1) / 2]) b.box(u - 0.04, u + 0.04, F + 0.9, F + 2.5, v - 0.04, v + 0.04, 'xXzZ');
      wall(x0, -z, x1, -z, F - 0.2, F + 2.7); wall(x1, -z, x1, z, F - 0.2, F + 2.7); wall(x1, z, x0, z, F - 0.2, F + 2.7); wall(x0, z, x0, -z, F - 0.2, F + 2.7);
      // A sign on the roof, one face to each side.
      b.use(0x2c3135, KIND.paint, { lit }).box(GATES - 0.1, GATES + 0.1, F + 2.7, F + 3.45, -1.3, 1.3, 'xXYzZ');
      boardAcross(t, 'customer', GATES + 0.11, F + 2.74, 0, 2.4, 0.67, 1);
      boardAcross(t, 'customer', GATES - 0.11, F + 2.74, 0, 2.4, 0.67, -1);
    }
    // The free hall, south part: eight ticket machines along the west wall, with flags above them.
    yield;
    {
      const U = -40;
      for (let i = 0; i < 8; i++) {
        const v = 4.4 + i * 1.3;
        b.use(0x2e343a, KIND.paint, { lit }).box(U, U + 0.5, F, F + 1.6, v - 0.3, v + 0.3, 'XYzZ');
        b.use(0x9fd4ff, 0, { glow: 0.7 }).box(U + 0.49, U + 0.5, F + 1.05, F + 1.4, v - 0.2, v + 0.2, 'X');
        b.use(0x8d959a, KIND.steel, { lit }).box(U + 0.49, U + 0.51, F + 0.8, F + 0.95, v - 0.1, v + 0.1, 'X');
      }
      wall(U + 0.5, 3.8, U + 0.5, 14.4, F - 0.2, F + 1.7);
      for (let v = 4.6; v < 14.5; v += 1.9) boardAcross(t, 'flag', U + 0.03, F + 3.1, v, 1.2, 0.6, 1);
    }
    // The free hall, north part: the entrance of Avenue K with glass doors, warm light and the name in neon, and a shop to the right of it.
    yield;
    {
      const U = -40;
      b.use(0xe7ddc6, KIND.panel, { lit }).box(U, U + 0.04, F, R, -24, -2, 'X');
      b.use(0xffe2b4, 0, { glow: 0.6 }).box(U, U + 0.06, F + 0.1, F + 2.6, -13, -5, 'X');
      b.use(0x3a3f44, KIND.paint, { lit });
      for (const v of [-13, -9, -5]) b.box(U, U + 0.1, F, F + 2.65, v - 0.07, v + 0.07, 'XYzZ');
      b.box(U, U + 0.1, F + 2.6, F + 2.72, -13.07, -4.93, 'XYzZ');
      wall(U, -13, U, -5, F - 0.2, R);
      boardAcross(t, 'avenueK', U + 0.05, F + 2.75, -9, 3.9, 1.16, 1);
      // the shop on the right: a lit window and its name
      b.use(0xf3e6c8, 0, { glow: 0.45 }).box(U, U + 0.06, F + 0.1, F + 2.4, -22, -15.5, 'X');
      b.use(0x3a3f44, KIND.paint, { lit });
      for (const v of [-22, -18.8, -15.5]) b.box(U, U + 0.1, F, F + 2.45, v - 0.06, v + 0.06, 'XYzZ');
      b.box(U, U + 0.1, F + 2.4, F + 2.5, -22.06, -15.44, 'XYzZ');
      boardAcross(t, 'shopCu', U + 0.05, F + 2.62, -18.8, 1.6, 0.56, 1);
    }
    // The mouth of the tunnel: a yellow frame, two jambs and a beam over them, with the exit sign hanging in it (see `boards`).
    yield;
    b.use(YELLOW, KIND.paint, { lit }).box(-40, -33, F + 3.35, R, 14.9, 15.2, 'xXyYzZ');
    for (const u of [-40, -33.3]) {
      b.box(u, u + 0.3, F, R, 14.9, 15.2, 'xXzZ');
      wall(u, 14.9, u + 0.3, 14.9, F - 0.2, R); wall(u + 0.3, 14.9, u + 0.3, 15.2, F - 0.2, R); wall(u + 0.3, 15.2, u, 15.2, F - 0.2, R); wall(u, 15.2, u, 14.9, F - 0.2, R);
    }
    // Two straps hold the exit sign under the beam: it hangs 7 cm behind the beam and under it, so that the beam does not hide it (see `boards`).
    b.use(0x3c4147, KIND.steel, { lit });
    for (const k of [-1, 1]) b.box(LANE + k * 1.36 - 0.02, LANE + k * 1.36 + 0.02, F + 3.28, F + 3.35, 15.1, 15.3, 'xXzZ');
    // At the end of the tunnel: glass doors of Suria KLCC, with warm light behind them.
    yield;
    const V = 123;
    b.use(0xf3dcb4, 0, { glow: 0.5 }).box(-86.5, -79.5, F + 0.1, F + 2.9, V - 0.04, V, 'z');
    b.use(0x6d7377, KIND.steel, { lit });
    for (const u of [-86.5, -84.75, -83, -81.25, -79.5]) b.box(u - 0.05, u + 0.05, F, F + 3, V - 0.1, V, 'xXzZ');
    b.box(-86.5, -79.5, F + 2.9, F + 3.05, V - 0.1, V, 'xXyYzZ');
    wall(-86.5, V, -79.5, V, F - 0.2, R);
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
  // No trees on the stairs, the posts and the bus stops, nor under the canopy of Suria KLCC.
  bare: [[96, -97, 128, -99, 9], [70, -116, 82, -116, 7], [74, -155, 80, -155, 7], [96, -69, 120, -69, 28]],
  boards, entrances, room, hall, seat: 0x1d1f22, escalator: 0x1c9aa0,
  *far(t) { yield* avenueK(t); yield* suria(t); },
  *near(t) { yield* street(t); },
};
