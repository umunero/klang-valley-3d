// What the files of the underground rooms of Bukit Bintang share: flat pieces that lie along the platform (u), across it (v) or level,
// and light that is painted onto them. Nothing here needs three.js.
//
// Heights are metres above the lower rails, as in plan.js. d is a depth: metres from the glass of the platform doors into the room.

import { DOWN, UP, flat } from '../../world/fronts.js';
import { PLATFORM } from './plan.js';

export const at = (d) => PLATFORM.doors - d;
export const ROOM = [0, 0, -1], DOORS = [0, 0, 1]; // what the door wall looks at, and what the red wall looks at

export const range = (from, to, step) => {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};

// The tools of a station, but with heights above the lower rails instead of above the middle of the station.
// k.b and k.g still move as before: call k.done() at the end.
export function kit(t, up) {
  const { b, g } = t, before = b.move, move = (x, y, z) => t.move(x, y + up, z);
  b.move = g.move = move;
  const k = {
    ...t, move, plain: t.plain, lit: t.lit ?? 0.84,
    wall: (u0, v0, u1, v1, lo, hi) => t.wall(u0, v0, u1, v1, lo + up, hi + up),
    done() { b.move = g.move = before; },
    // An upright piece along the platform, between two heights, that looks towards `to`.
    along(u0, u1, y0, y1, v, to, uvs = null) { flat(b, [[u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v]], to, uvs); return k; },
    // An upright piece across it. to: 1 looks to the west (+u), -1 to the east.
    across(u, y0, y1, v0, v1, to, uvs = null) { flat(b, [[u, y0, v0], [u, y0, v1], [u, y1, v1], [u, y1, v0]], [to, 0, 0], uvs); return k; },
    floor(u0, u1, v0, v1, y, uvs = null) { flat(b, [[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]], UP, uvs); return k; },
    ceiling(u0, u1, v0, v1, y, uvs = null) { flat(b, [[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]], DOWN, uvs); return k; },
    // A box by depths: d0 is the side at the doors.
    block(u0, u1, y0, y1, d0, d1, sides = 'xXyYzZ') { b.box(u0, u1, y0, y1, at(d1), at(d0), sides); return k; },
    // Makes what `make` draws brighter or darker, corner by corner: how(u, y, v) gives a factor.
    shade(how, make) {
      const from = b.paint.length / 4, places = [], was = b.move;
      b.move = (x, y, z) => { places.push(x, y, z); return was(x, y, z); };
      make();
      b.move = was;
      for (let i = from, p = 0; i < b.paint.length / 4 && p < places.length; i++, p += 3) {
        const f = how(places[p], places[p + 1], places[p + 2]);
        for (let c = 0; c < 3; c++) b.paint[i * 4 + c] = Math.max(0, Math.min(255, Math.round(b.paint[i * 4 + c] * f)));
      }
      return k;
    },
  };
  return k;
}

// A factor that changes evenly between some places: ramp(x, [[0, 1], [2, 0.5]]) is 0.75 at 1.
export function ramp(x, stops) {
  if (x <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [a, p] = stops[i - 1], [c, q] = stops[i];
    if (x <= c) return p + ((q - p) * (x - a)) / (c - a);
  }
  return stops.at(-1)[1];
}
