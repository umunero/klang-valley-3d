// The shape of the ticket hall of the MRT station Merdeka, for its looks (hall.js) and for the way on foot to the LRT Plaza Rakyat
// (src/transit/walks/plazarakyat.js). Only numbers, so that the planner and the lesson can use it too.
// u along the platform, it grows to the west-north-west (to 118 Mall); v grows to the north-north-east (to Plaza Rakyat).
// Every row is [from, to along the platform, from, to across it].

import { UPPER, WELL } from '../../../shared/station.js';

const toB = [-1, 0], toAD = [1, 0], north = [0, 1], south = [0, -1], long = WELL.foot - WELL.head;

export const PLAN = {
  y: UPPER, high: 4.2,
  // The paid hall over the platform | the unpaid corridor to B | the unpaid hall to A and D, and its two arms. They are short, so
  // that the stairs of A and D end beside the stairs from the street, not under them.
  names: ['hall', 'way to B', 'way to A and D', 'way to A', 'way to D'],
  rooms: [[-28, 22, -13, 12], [-72, -28, -13, -5], [22, 34, -6, 6], [23, 30, 6, 13], [23, 30, -11, -6]],
  // The two escalators from the platform come up through the floor.
  wells: [{ level: 0, at: [WELL.head, 0], dir: toAD, long, half: WELL.half, open: true }, { level: 0, at: [-WELL.head, 0], dir: toB, long, half: WELL.half, open: true }],
  exits: [
    { name: 'A', at: [25, 13], dir: north, board: 'pintuA' },
    { name: 'B', at: [-72, -9], dir: toB, board: 'pintuB' },
    { name: 'D', at: [25, -11], dir: south, board: 'pintuD' },
  ],
  // The way to the LRT: no street, no ticket.
  links: [{ name: 'C', at: [11, 12], dir: north, long: 1, half: 2.4, open: true }],
  // Places from which one sees into the wings and the arms.
  corners: [[-22, -8.2], [-34, -8.2], [-55, -8.2], [-10, -3], [0, 0], [3.5, 5], [11, 8.5], [19.5, 3], [26, 0], [25, 9], [25, -9]],
  // Five gates in the west and eight in the east, with a closed side at both walls.
  gates: [{ u: -28, v0: -13, v1: -5, shut: 0.8 }, { u: 22, v0: -6, v1: 6, shut: 0.8 }],
  // Where one stands to buy a ticket, before the middle one of the three machines in the west and in the east: see `more` in hall.js.
  shops: [{ at: [-42.7, -11.7], way: [[-55, -8.2]] }, { at: [32.1, 4.7], way: [[26, 0]] }],
  // Two rows of seven pillars in the paid hall, one for every state and the federal territory of Kuala Lumpur: [u, v, half as wide, half as
  // deep as they are]. Not known: the real ones.
  posts: [-10.6, 9].flatMap((v) => Array.from({ length: 7 }, (_, i) => [-22.5 + 4.9 * i, v, 0.5, 0.75])),
};
