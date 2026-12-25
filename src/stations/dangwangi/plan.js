// The shape of the ticket hall of the LRT station Dang Wangi (KJ12), for its looks (hall.js) and for the way on foot to the
// monorail station Bukit Nanas (src/transit/walks/dangwangi.js). Only numbers, so that the planner and the lesson can use it too.
// u along the platform, it grows to the north-north-east; v grows to the right of that, east-south-east. Every row is
// [from, to along the platform, from, to across it].
//
// The two real exits are far from the middle of the platform: A on Jalan Ampang, 100 m to the south-east, and B on the other
// side, towards the river. The hall below is not measured: it has one hall over the platform with a row of gates at each end and a
// short arm to each exit. The real passage to Jalan Ampang leaves from the hall to the south-east, outside the gates, so the way on
// foot to Bukit Nanas begins in the south-east wall of the arm to A (link C) and has no gates of its own, see walks/dangwangi.js.

import { UPPER, WELL } from '../../../shared/station.js';

const west = [1, 0], east = [-1, 0], long = WELL.foot - WELL.head;

export const PLAN = {
  y: UPPER, high: 4,
  // Paid, over the platform | unpaid, the arm to A | unpaid, the arm to B.
  names: ['hall', 'way to A', 'way to B'],
  rooms: [[-18, 18, -7, 7], [-46, -18, -7, 7], [18, 38, -7, 7]],
  // The two escalators from the platform come up through the floor.
  wells: [{ level: 0, at: [WELL.head, 0], dir: west, long, half: WELL.half, open: true }, { level: 0, at: [-WELL.head, 0], dir: east, long, half: WELL.half, open: true }],
  exits: [
    { name: 'A', at: [-46, 0], dir: east, board: 'pintuA' },
    { name: 'B', at: [38, 0], dir: west, board: 'pintuB' },
  ],
  // To the monorail: not a street, but it leaves the arm to A through its south-east wall, a few metres behind the gates. The
  // real passage to Jalan Ampang leaves the hall to the south-east (OpenStreetMap).
  links: [{ name: 'C', at: [-26, 7], dir: [0, 1], long: 1, half: 2.4, open: true }],
  // Places from which one sees into the arms.
  corners: [[-44, 0], [-34, 0], [-16, 3.6], [-16, -3.6], [0, 0], [-26, 4.5], [16, 3.6], [16, -3.6], [30, 0], [36, 0]],
  // Eight gates at each end, with a closed side at both walls.
  gates: [{ u: -18, v0: -6.6, v1: 6.6, shut: 0.8 }, { u: 18, v0: -6.6, v1: 6.6, shut: 0.8 }],
};
