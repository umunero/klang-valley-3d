// What the way on foot between Dang Wangi and Bukit Nanas looks like, piece by piece, see src/transit/walks/dangwangi.js for where it
// runs and src/transit/walks/rooms.js for what a look can say. Seen in the video walks and on Street View of 25 December 2026
// (docs/places/dangwangi.md): below the ground the beige and pale grey of the hall; on Jalan Ampang a glazed hall at the head of the
// escalators and a footbridge with white steel and a roof; along Jalan Sultan Ismail a covered walkway with tan tile, a yellow
// guide strip, grey steel posts and clear and teal roof panels; at the end a long covered stair.
// Not known: how far the real walkway is open to the road. Here every piece is closed, with a band of windows.

import { KIND } from '../../world/build.js';

const BEIGE = 0xdccdb2, PALE = 0xd6d1c5, SLATE = 0x3a3b40, TAN = 0xcab792, YELLOW = 0xe3b81c, STEEL = 0xa9b2b8, WHITE = 0xe9e8e3, TEAL = 0x2fa09a, GREY = 0x8d969b;

export const BOARDS = {};

// Below the ground, as the hall: beige walls, a pale floor and a dark ceiling.
const DEEP = { wall: BEIGE, floor: PALE, ceiling: SLATE };

// The yellow guide strip along the floor of the covered walkway: one box with a rough top.
function* strip(t, leg) {
  const { long, y } = leg;
  t.b.use(YELLOW, KIND.bumps, { night: 0.5, lit: 0.45 }).box(0.8, long - 0.8, y, y + 0.02, -0.21, 0.21, 'Y');
  yield;
}

const WALKWAY = { floor: TAN, wall: WHITE, ceiling: 0xdfe9e7, outside: STEEL, roof: TEAL, windows: [0.95, 2.75], inside: strip };
const BRIDGE = { floor: TAN, wall: WHITE, ceiling: 0xe8e8e3, outside: 0xdfe2e3, roof: GREY, windows: [0.95, 2.8], inside: strip };
const HALL = { floor: TAN, wall: WHITE, ceiling: 0xe8e8e3, outside: 0xc9d0d4, roof: GREY, windows: [0.5, 2.9] };

export const walk = {
  legs: {
    passage: DEEP,
    'long passage': DEEP,
    'foot of the escalators': DEEP,
    'long escalators': { ...DEEP, outside: 0xc9d0d4, roof: GREY },
    forecourt: HALL,
    'foot of the stairs': HALL,
    'stairs to the footbridge': { wall: WHITE, outside: 0xdfe2e3, roof: GREY, windows: [0.9, 2.7] },
    'top of the stairs': BRIDGE,
    footbridge: BRIDGE,
    walkway: WALKWAY,
    'walkway 2': WALKWAY,
    'walkway 3': WALKWAY,
    'walkway 4': WALKWAY,
    'steps down': { wall: WHITE, outside: STEEL, roof: TEAL, windows: [0.9, 2.7] },
    'walkway 5': WALKWAY,
    'walkway 6': WALKWAY,
    'foot of the stair': WALKWAY,
    'stairs to the monorail': { wall: WHITE, outside: STEEL, roof: TEAL, windows: [0.9, 2.7] },
    'top of the stair': { floor: TAN, wall: WHITE, ceiling: 0xdfe9e7, outside: STEEL, roof: TEAL, windows: [0.95, 2.75] },
    gates: { floor: TAN, wall: WHITE, ceiling: 0xdfe9e7, outside: STEEL, roof: TEAL, windows: [0.95, 2.75] },
  },
};
