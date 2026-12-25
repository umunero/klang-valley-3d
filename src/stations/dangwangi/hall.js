// The ticket hall of Dang Wangi (KJ12) above the island platform. Seen in the video walks of 25 December 2026 (see
// docs/places/dangwangi.md): beige walls, a pale floor, a dark slat ceiling with spot lights, grey flap gates with red marks and a
// customer service booth. Not known: the real size of the hall, the number of its gates and the place of its booth. Only the two
// exits to the street are real (OpenStreetMap); the hall and its arms are ours.
//
// Places are [along the platform, across it]. Facing +u, +v is to the right. On the map +u is north-north-east, and +v is
// east-south-east. The platform is below: its two escalators come up at u = -8.4 and 8.4. Exit A lies at the south-west end, exit B
// at the north-east end, and the way on foot to the monorail leaves from the south-east wall, 9 m from the middle.

import { KIND } from '../../world/build.js';
import { sides } from '../parts.js';
import { PLAN } from './plan.js';

const LRT = '#e0115f', DARK = '#22262b', NIGHT = '#15181d';
const west = [1, 0], east = [-1, 0], north = [0, 1], south = [0, -1];
const sign = (lines, w, h, back = DARK) => ({ lines, w, h, back });

export const boards = {
  // The backs of the hanging boards, for those who come in from the streets: the way to the trains.
  trainsUp: sign([[null, 'Tren LRT / LRT trains', 'up']], 381, 118, LRT),
  trainsLeft: sign([[null, 'Tren LRT / LRT trains', 'left']], 381, 118, LRT), trainsRight: sign([[null, 'Tren LRT / LRT trains', 'right']], 381, 118, LRT),
  // At the gates, for those who walk out of the hall: both exits, and the monorail.
  exitsWest: sign([['A', 'Jalan Ampang, KL Tower', 'up']], 510, 89),
  exitsEast: sign([['B', 'Jalan Raja Abdullah', 'up']], 510, 89),
  pintuA: sign([['A', 'Pintu A: Jalan Ampang, KL Tower', 'up']], 510, 89), pintuB: sign([['B', 'Pintu B: Jalan Raja Abdullah', 'up']], 510, 89),
  floorA: { text: 'A', ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 }, floorB: { text: 'B', ink: NIGHT, back: '#f2c417', w: 88, h: 88, weight: 800 },
  // Over the way to the monorail.
  toMonorail: sign([[null, 'Monorel Bukit Nanas / Bukit Nanas Monorail', 'right']], 700, 92),
  station: { text: 'Dang Wangi', ink: '#ffffff', back: LRT, code: ['KJ12', '#a50c44'], w: 700, h: 96 },
};

export const hall = {
  ...PLAN,
  look: { floor: 0xd6d2c6, wall: 0xdcccb0, ceiling: 0x34353a },
  gateColor: 0x9ca3a8,
  boards: [
    // Walking south-west from the gates, the exit A is ahead. Walking north-east, exit B.
    { at: [-19.5, 0], dir: east, board: 'exitsWest', w: 3.6, h: 0.63, rear: 'trainsUp' },
    { at: [19.5, 0], dir: west, board: 'exitsEast', w: 3.6, h: 0.63, rear: 'trainsUp' },
    // Over the opening of the way to the monorail, which is lower than the hall
    { at: [-26, 6.93], dir: south, board: 'toMonorail', w: 4.2, h: 0.55, low: 3.28 },
  ],
  marks: [
    { at: [-20.5, 0], dir: east, letters: ['floorA'] }, { at: [20.5, 0], dir: west, letters: ['floorB'] },
  ],
  // Grey flap gates with a red mark, and two ticket machines on the north-west wall.
  *more(t, { F, R, lit, plain }) {
    const { b, wall } = t;
    // 1 cm short of the walls: the ends of the closed sides would lie in the plane of the walls and flicker with them.
    for (const { u } of PLAN.gates) sides(t, F, { u, v0: -6.99, v1: 6.99 }, lit);
    yield;
    const n = plain ? 2 : 4;
    for (let i = 0; i < n; i++) {
      const u = -10 + i * 4.5 * (plain ? 2 : 1);
      b.use(0x8d9399, KIND.paint, { lit }).box(u - 0.42, u + 0.42, F, F + 1.75, -7, -6.4, 'xXYZ');
      b.use(0x4aa3ff, 0, { glow: 0.8 }).box(u - 0.28, u + 0.28, F + 1.15, F + 1.6, -6.4, -6.38, 'Z');
      if (!plain) b.use(0xd22a35, 0, { glow: 0.5 }).box(u + 0.1, u + 0.3, F + 1.02, F + 1.08, -6.4, -6.38, 'Z');
      wall(u - 0.42, -6.4, u + 0.42, -6.4, F - 0.2, R);
      for (const k of [-0.42, 0.42]) wall(u + k, -7, u + k, -6.4, F - 0.2, R);
    }
  },
};
