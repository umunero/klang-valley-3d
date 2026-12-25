// Maluri: the MRT station KG22 below Jalan Cheras and the LRT station AG13 over it, 150 m apart, with AEON Maluri, Sunway Velocity Mall and SMK
// Yaacob Latiff around them. Looked up on 25 December 2026 (OpenStreetMap, Wikimedia Commons, Wikipedia, Street View); what matches, what
// differs and where it is from is in docs/places/maluri.md, how it is built in docs/handover/maluri.md.
//   MRT: four pavilions on the street (A, B, D and the door of AEON), a ticket hall over the island platform with free halls at both ends, and
//        an arm to Entrance C where the long escalator to the LRT starts.
//   LRT: the old raised hall and platforms of the Ampang Line (the look comes from lines/ampang.js), the covered way from the MRT ends in its wall.

import ampang from './lines/ampang.js';
import kajang from './lines/kajang.js';
import { aeon, aeonNear } from './maluri/aeon.js';
import { boards } from './maluri/boards.js';
import { aboveDoors } from './maluri/ceiling.js';
import { entrances } from './maluri/entrances.js';
import { hall } from './maluri/hall.js';
import { house } from './maluri/link.js';
import { school, schoolNear } from './maluri/school.js';
import { parking, stops } from './maluri/street.js';
import { velocity, velocityNear } from './maluri/velocity.js';

// The way on foot from the MRT to the LRT: the building of Entrance C over the long escalator (link.js), and the covered way over Jalan Cheras.
// Not known: the real inside of the covered way. The outside has a blue roof, as in the pictures; the sides are grey concrete with glass above.
const CONCRETE = 0xb9bbb6, BLUE = 0x2f5bb7;
const covered = { floor: 0xb4b3ad, wall: 0xe6e6e2, outside: CONCRETE, roof: BLUE, windows: [1.1, 2.6] };
const walk = {
  legs: {
    up: { shell: house, windows: null }, // inside the building: no windows
    landing: { windows: null },
    bridge: covered,
    turn: covered,
    door: covered,
  },
};

export default {
  id: 'maluri', x: 1640, z: 3560, r: 330,
  bare: [],
  boards, entrances, hall, walk,
  // Below ground: the look of the Kajang Line. Raised: the look of the Ampang Line. Both lines have a look of their own for what a file has once,
  // like the colour of the hanging signs; where they differ, the LRT wins (docs/handover/maluri.md, "Needed from the shared code").
  room: kajang.room, seat: kajang.seat, escalator: kajang.escalator,
  signs: ampang.signs, inside: { ...ampang.inside, ceiling: aboveDoors(ampang.inside.ceiling) }, platform: ampang.platform, shell: ampang.shell,
  *far(t) { yield* aeon(t); yield* velocity(t); yield* school(t); },
  *near(t) { yield* stops(t); yield* parking(t); yield* aeonNear(t); yield* velocityNear(t); yield* schoolNear(t); },
};
