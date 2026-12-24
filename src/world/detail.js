// How much of a map tile is built: 2 everything, 1 simple buildings and roads, 0 only what is big, -1 nothing.

import { TILE } from '../../shared/geo.js';

// near, mid, far: metres, see settings.js. x, z: where the player is. had: what the tile has already. It is kept a little
// longer than needed, so walking back and forth is cheap.
export function detailAt({ near, mid, far }, tx, tz, x, z, had = -1) {
  const dx = Math.max(tx * TILE - x, 0, x - (tx + 1) * TILE), dz = Math.max(tz * TILE - z, 0, z - (tz + 1) * TILE);
  const d = Math.hypot(dx, dz);
  const slack = (level) => (had >= level ? 140 : 0);
  if (d < near + slack(2)) return 2;
  if (d < mid + slack(1)) return 1;
  if (d < far + slack(0)) return 0;
  return -1;
}
