// How much of the city is shown, by how far away it is.

import { TILE } from '../../shared/geo.js';

// A map tile: 2 everything, 1 a simpler version, 0 only a little, -1 nothing.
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

// Beyond so many metres the haze hides everything.
export const hazeEnd = ({ view, plain }) => view * (plain ? 2.6 : 3.4);

// A famous building: 'near' with all details, 'far' a simple version, or null. tall, r: its size, see shared/landmarks.js.
// away: metres from its edge. had: what is shown of it now. dots: how high on the screen a thing of one metre is that
// stands one metre away, here on a phone of 640 dots.
// Every one has a surface of its own. That is what costs a weak processor most, and when the graphics chip meets its program the picture stands still. So those
// that would be less than five dots high are left out, on weak devices less than ten. They stand behind other houses anyway.
export function famousOf(quality, { tall, r }, away, had = null, dots = 425) {
  if (away < quality.famous * (had === 'near' ? 1.25 : 1)) return 'near';
  const end = Math.min(hazeEnd(quality), (Math.max(tall, r / 2) * dots) / (quality.plain ? 10 : 5));
  return away < end * (had ? 1.15 : 1) ? 'far' : null;
}
