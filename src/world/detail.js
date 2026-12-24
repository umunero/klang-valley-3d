// How much of a map tile is shown: 2 everything, 1 a simpler version, 0 only a little, -1 nothing.

import { TILE } from '../../shared/geo.js';

// quality: a level of settings.js. x, z: where the player is. had: what is shown of the tile now.
export function detailOf({ near, mid, far }, tx, tz, x, z, had = -1) {
  const dx = Math.max(tx * TILE - x, 0, x - (tx + 1) * TILE), dz = Math.max(tz * TILE - z, 0, z - (tz + 1) * TILE);
  const d = Math.hypot(dx, dz);
  // Tiles keep their detail a little longer than needed, so walking back and forth is cheap.
  const slack = (level) => (had >= level ? 140 : 0);
  if (d < near + slack(2)) return 2;
  if (d < mid + slack(1)) return 1;
  if (d < far + slack(0)) return 0;
  return -1;
}
