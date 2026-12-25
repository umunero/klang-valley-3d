// AEON Taman Maluri, both wings, as the real mall looks (photos of Wikimedia Commons and Street View, 26 December 2026). The skins of the walls
// are in aeon-new.js (the New Wing with its tower) and aeon-old.js (the Old Wing), the tools for them in aeon-skin.js, the small things close by
// (paving to the doors, signs, canopies) in aeon-near.js. Where each part comes from and what is by eye: docs/places/maluri.md.

import { newWing } from './aeon-new.js';
import { aeonSmall } from './aeon-near.js';
import { oldWing } from './aeon-old.js';

export { NEW_WING } from './aeon-new.js';

// The names of the boards all start with "aeon", so that they cannot meet those of the other files of Maluri.
export const boards = {
  aeonStyle: { text: 'AEON STYLE', ink: '#ffffff', back: '#1c1e22', w: 512, h: 64, weight: 700 },
  aeonLower: { text: 'AEON Maluri  Lower floor', ink: '#c4177c', back: '#f4f4f2', w: 512, h: 56, weight: 700 },
  aeonWay: { text: 'AEON Maluri', ink: '#ffffff', back: '#c4177c', w: 384, h: 144, weight: 800 },
};

export function* aeon(t) {
  yield* newWing(t);
  yield* oldWing(t);
}

// Small things within reach of the stations: paving, yellow paving, signs on posts, the walkway along the south-east front.
export function* aeonNear(t) {
  yield* aeonSmall(t);
}
