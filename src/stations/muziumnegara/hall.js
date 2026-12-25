// The ticket hall of Muzium Negara (KG15) above the island platform, as in the Jalan Jalan MRT walk (4:09, 25 December 2026) and the Google
// panorama of October 2024: white walls with a green stripe, a ceiling of tan slats, light strips, grey ticket machines with blue screens
// along one wall, a row of gates. Only the exits A and B lead to the street; the way to the walkway to KL Sentral starts inside the gates
// and is a board only here. Its length and the places of the rooms are ours: only the two stairs to the street are real (OpenStreetMap).
// Not built, because it is not known how it looks: the colourful mural on the left wall, the customer desk, the real length of the hall.
//
// Places are [along the platform, across it]. Facing +u, +v is to the right. On the map of the station +u is west (9 degrees south of it)
// and +v is north. The platform is below: its two escalators come up at u = -8.4 and 8.4, so the two stairs down of the hall stand over them.
// The streets lie east: exit B at -44.8, 32.1 (north-east) and exit A at -65.7, -30.2 (south-east).

import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';

const MRT = '#0b8a43', GREEN = 0x0b8a43, DARK = '#22262b', NIGHT = '#15181d';
const west = [1, 0], east = [-1, 0], north = [0, 1], south = [0, -1];

const sign = (lines, w, h, back = DARK) => ({ lines, w, h, back });
export const boards = {
  platform: sign([[null, 'Platform: Kajang, Kwasa Damansara', 'down']], 381, 82, MRT),
  // The backs of the hanging boards, for those who come in from the streets: the way to the trains.
  trainsUp: sign([[null, 'Tren MRT / MRT trains', 'up']], 381, 118, MRT),
  trainsLeft: sign([[null, 'Tren MRT / MRT trains', 'left']], 381, 118, MRT), trainsRight: sign([[null, 'Tren MRT / MRT trains', 'right']], 381, 118, MRT),
  // Walking east from the gates, with the exits ahead; B is on the left, A on the right.
  exitsAhead: sign([['A', 'Q Sentral, Menara CIMB, St. Regis', 'up'], ['B', 'National Museum', 'up']], 510, 139),
  turnB: sign([['B', 'National Museum', 'left'], ['A', 'Q Sentral, Menara CIMB, St. Regis', 'up']], 510, 139),
  turnA: sign([['A', 'Q Sentral, Menara CIMB, St. Regis', 'right']], 510, 89),
  pintuA: sign([['A', 'Pintu A: Q Sentral, Menara CIMB', 'up']], 510, 89), pintuB: sign([['B', 'Pintu B: National Museum', 'up']], 510, 89),
  floorA: { text: 'A', ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 }, floorB: { text: 'B', ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 },
  // The real way to the walkway leaves the hall beyond the gates (Jalan Jalan MRT, 5:33, from 0:35); it is not built, only this board.
  toSentral: sign([[null, 'KL Sentral: walkway', 'right']], 510, 89),
};

// A band of paint along a wall, from [u0, v0] to [u1, v1], with the room on the side of the normal.
const stripe = (b, F, [u0, v0, u1, v1], [nu, nv]) => {
  const o = [nu * 0.02, nv * 0.02];
  flat(b, [[u0 + o[0], F + 1.0, v0 + o[1]], [u1 + o[0], F + 1.0, v1 + o[1]], [u1 + o[0], F + 1.3, v1 + o[1]], [u0 + o[0], F + 1.3, v0 + o[1]]], [nu, 0, nv]);
};

export const hall = {
  y: 6.9, high: 4,
  look: { floor: 0xd4d5d1, wall: 0xf1f0eb, ceiling: 0xc6a97c },
  // The paid hall around the stairs down, the gates, then the long hall to the streets, an arm to each exit.
  rooms: [[-20, 20, -7, 7], [-69, -20, -7, 7], [-69, -62, -24, -7], [-48, -41, 7, 25]],
  // One stair down over each escalator of the platform. It is one platform, so both lead to level 0.
  wells: [
    { level: 0, at: [-8.4, 0], dir: east, board: 'platform', way: [[-18, 3.6], [-5, 3.6]] },
    { level: 0, at: [8.4, 0], dir: west, board: 'platform', way: [[-18, 3.6], [0, 3.6]] },
  ],
  exits: [
    // From the stairs down one walks around the other stair, along the north side, and through the gates.
    { name: 'A', at: [-65.5, -24], dir: south, board: 'pintuA', way: [[-18, 3.6], [-20, 0], [-65.5, 0]] },
    { name: 'B', at: [-44.5, 25], dir: north, board: 'pintuB', way: [[-18, 3.6], [-20, 0], [-44.5, 0]] },
  ],
  corners: [[-65.5, 0], [-44.5, 0], [-20, 0], [-18, 3.6], [0, 3.6], [0, 0]],
  gates: [{ u: -20, v0: -6.6, v1: 6.6 }],
  boards: [
    { at: [-24, 0], dir: east, board: 'exitsAhead', w: 3.6, h: 0.98, rear: 'trainsUp' },
    { at: [-38, 0], dir: east, board: 'turnB', w: 3.6, h: 0.98, rear: 'trainsUp' },
    { at: [-58, 0], dir: east, board: 'turnA', w: 3.6, h: 0.63, rear: 'trainsUp' },
    // Coming in from exit A one walks north and the hall is on the left (west); from exit B one walks south and it is on the right.
    { at: [-65.5, -9], dir: south, board: 'pintuA', w: 3.6, h: 0.63, rear: 'trainsLeft' },
    { at: [-44.5, 9], dir: north, board: 'pintuB', w: 3.6, h: 0.63, rear: 'trainsRight' },
    { at: [-30, 0], dir: east, board: 'toSentral', w: 3.6, h: 0.63, rear: 'trainsUp' },
    { at: [19.93, 0], dir: west, board: 'station', w: 4.4, h: 0.6, low: 2.5 },
  ],
  marks: [
    { at: [-24.5, 0], dir: east, letters: ['floorB', 'floorA'] }, { at: [-33, 0], dir: east, letters: ['floorB', 'floorA'] },
    { at: [-65.5, -12], dir: south, letters: ['floorA'] }, { at: [-44.5, 12], dir: north, letters: ['floorB'] },
  ],
  // The green stripe on the white walls, a barrier at each end of the gates, and the grey ticket machines with blue screens on the south wall.
  *more(t, { F, R, lit, plain }) {
    const { b, wall } = t;
    b.use(GREEN, KIND.paint, { lit });
    const walls = [
      [[-20, -7, 20, -7], [0, 1]], [[-20, 7, 20, 7], [0, -1]], [[20, -7, 20, 7], [-1, 0]],
      [[-62, -7, -20, -7], [0, 1]], [[-69, 7, -48, 7], [0, -1]], [[-41, 7, -20, 7], [0, -1]], [[-69, -24, -69, 7], [1, 0]],
      [[-62, -24, -62, -7], [-1, 0]], [[-69, -24, -66.95, -24], [0, 1]], [[-64.05, -24, -62, -24], [0, 1]],
      [[-48, 7, -48, 25], [1, 0]], [[-41, 7, -41, 25], [-1, 0]], [[-48, 25, -45.95, 25], [0, -1]], [[-43.05, 25, -41, 25], [0, -1]],
    ];
    for (const [line, normal] of walls) stripe(b, F, line, normal);
    yield;
    // The gates stand 1.65 m apart, the outer ones 5.9 m from the middle; a steel barrier closes the rest, to the wall.
    for (const [v0, v1] of [[-7, -5.9], [5.9, 7]]) {
      b.use(0xb9c1c6, KIND.steel, { lit }).box(-20.75, -19.25, F, F + 1.02, v0, v1, 'xXYzZ');
      for (const u of [-20.75, -19.25]) wall(u, v0, u, v1, F - 0.2, F + 1.2);
      for (const v of [v0, v1]) wall(-20.75, v, -19.25, v, F - 0.2, F + 1.2);
    }
    // Six machines in a row, with a screen on the front, a slot and a reader of cards; people cannot walk through them.
    const n = plain ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const u = -58 + i * 4.5 * (plain ? 2 : 1);
      b.use(0x8d9399, KIND.paint, { lit }).box(u - 0.42, u + 0.42, F, F + 1.75, -7, -6.4, 'xXYZ');
      b.use(0x4aa3ff, 0, { glow: 0.8 }).box(u - 0.28, u + 0.28, F + 1.15, F + 1.6, -6.4, -6.38, 'Z');
      if (!plain) {
        b.use(0x2b3036, KIND.paint, { lit }).box(u - 0.2, u + 0.2, F + 0.85, F + 0.97, -6.4, -6.37, 'Z');
        b.use(GREEN, 0, { glow: 0.5 }).box(u + 0.1, u + 0.3, F + 1.02, F + 1.08, -6.4, -6.38, 'Z');
      }
      wall(u - 0.42, -6.4, u + 0.42, -6.4, F - 0.2, R);
      for (const k of [-0.42, 0.42]) wall(u + k, -7, u + k, -6.4, F - 0.2, R);
    }
  },
};
