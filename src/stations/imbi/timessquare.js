// Berjaya Times Square, the mall with its two towers beside Imbi station, on Jalan Imbi. Everything is made in code from the outlines
// of OpenStreetMap and by eye from Street View; docs/places/timessquare.md says what is measured and what is a guess.
//
// The files: timesplan.js (where everything stands), timesparts.js (the walls and piers all of them use), timesmall.js (the mall),
// timesfront.js (its front on Jalan Imbi), timesbridge.js (the footbridge, the canopy and the screen), timestowers.js (the towers), timesstreet.js (small things on the pavement) and
// timespaint.js (the names and the picture of the lobby).

import { canopy, footbridge, screen } from './timesbridge.js';
import { towers } from './timestowers.js';
import { northFront } from './timesfront.js';
import { podium } from './timesmall.js';
import { street } from './timesstreet.js';
import { BOARDS, PICTURES } from './timespaint.js';
import { levels } from './timesparts.js';
import { ALL, at } from './timesplan.js';

export { BOARDS, PICTURES };

const WALL = 30; // the longest piece of a wall that people bump into
const HIGH = 40; // and how high it reaches above the land

// People bump into the whole outline of the mall and the towers: the map's buildings are gone here, and so are their walls.
function bump(t, lv) {
  for (const p of ALL) {
    for (const { w, runs } of lv.sides(p)) {
      for (const run of runs) {
        if (run.y) continue; // a wall that stands on a lower roof is not reached from the street
        const n = Math.max(1, Math.ceil((run.s1 - run.s0) / WALL));
        for (let k = 0; k < n; k++) {
          const s0 = run.s0 + ((run.s1 - run.s0) * k) / n, s1 = run.s0 + ((run.s1 - run.s0) * (k + 1)) / n, a = w.at(s0, 0, 0), c = w.at(s1, 0, 0);
          const low = Math.min(t.ground(a[0], a[2]), t.ground(c[0], c[2])) - 2;
          t.wall(a[0], a[2], c[0], c[2], low, low + HIGH);
        }
      }
    }
  }
}

const lay = (t) => levels((u, v) => t.ground(...at(u, v)));

// What is seen from far away: the whole mall and both towers.
export function* timesSquare(t) {
  const lv = lay(t);
  yield* podium(t, lv);
  yield* northFront(t, lv);
  yield* towers(t, lv);
  yield* footbridge(t, lv);
  canopy(t, lv);
  screen(t);
  bump(t, lv);
}

// Only close by: small things on the pavement in front of the mall.
export function* timesSquareNear(t) {
  yield* street(t);
}
