// What the files of the two platforms of Bukit Bintang share: their sizes, flat pieces that lie along the platform (u), across it (v)
// or level, and light that is painted onto them. Nothing here needs three.js.
//
// Heights are metres above the lower rails, as in plan.js, or h: metres above the floor of a platform. d is a depth: metres from the
// glass of the platform doors into the room, the way photos show it.

import { DOWN, UP, flat } from '../../world/fronts.js';
import { BEHIND, CEILINGS, COLUMNS, DOORS as EVERY, FLOORS, OPENINGS, PLATFORM, SHAFT, STAIRS } from './plan.js';

// The fixed glass between the doors. The leaves that move stand 0.13 m behind it, see doors.js.
export const GLASS = -1.75;
export const at = (d) => GLASS - d;
export const ROOM = [0, 0, -1], DOORS = [0, 0, 1]; // what the door wall looks at, and what the red wall looks at

// A platform door: half of the opening with its frame, how high it is, the metal above it with its joint, and how far that stands out.
export const DOOR = { half: 1.11, high: 2.21, top: 3.12, joint: 2.73, out: 0.1 };
export const COLUMN = { half: COLUMNS.long / 2, deep: GLASS - COLUMNS.v + COLUMNS.wide / 2 };
// Along the doors the ceiling is lower and smooth: up to `to`, in the high middle of the lower platform only up to `tall`. Behind it comes
// a dark gap, then the slats. In the smooth ceiling lie two lines of light: the middle of each, and half of how wide it is. Between them runs
// a dark groove.
export const LOW = { high: DOOR.top, to: 2.44, tall: 1.935, gap: 2.58 };
export const LINES = { near: 0.355, thin: 0.055, far: 1.5, wide: 0.06, groove: [0.6, 0.71] };
// Above platform 1 the ceiling is open twice, for the escalators to the hall. Round both openings it is smooth and low, as along the doors: up to
// `side` metres from the doors, and over a strip at the east end. At the west end it rises along the pair of escalators, over `rise` metres, to a white wall. Beside
// it runs a black gap, and panes of glass hang round the opening, so far from the doors and down to `down` over the floor. [P: a film, its
// camera worked out at four places]
export const OPEN = { side: 3.3, gap: 0.08, strip: 0.75, rise: 2.65, glass: 3.46, down: 2.42 };
// The round lamps between the slats: along the platform, one at every column and two in between by each of them, and metres from the doors.
export const LAMPS = { every: EVERY * 0.75, first: 0, rows: [3.25, 6.2, 9.15] };
// Where smooth panels with slots hang instead of slats, along the lower platform and the upper one: at both ends, and beside the open
// shaft. The slots: from, to in d.
export const SMOOTH = [[[PLATFORM.u0, -33.9], [-22.6, SHAFT.u0], [SHAFT.u1, 22.6], [42.4, PLATFORM.u1]], [[PLATFORM.u0, -33.9], [39.75, PLATFORM.u1]]];
export const SLOTS = [[2.86, 3.15], [4.95, 5.25], [7.15, 7.45], [9.1, 9.4]];
export const REDFROM = BEHIND.upper.at(-1)[0]; // from here to the west the wall behind the platforms is the red one
// Colours that several of the files use, by eye.
export const TONE = { white: 0xdedfdc, granite: 0xc5c2b9, stone: 0x464544, skirt: 0x141416, frame: 0x24272a, pane: 0x0b0c0f, steel: 0xb0b2b1, sheet: 0xc4c1ba, panel: 0x6f675d, smooth: 0x665c50, dark: 0x1b1b1b, lamp: 0xfff8ea };
// The high middle of the lower platform: how far from the doors the wall over them stands, and the two white beams across, along the
// platform and up. landing: where the stairs turn round on the eastern one, its side.
export const HIGH = { wall: 2.14, beams: [[-5.65, -3.05], [3.55, 6.15]], beam: [5.5, 7.1], landing: STAIRS.landing[3] };
// The ceilings that follow the escalators and stairs down on both sides of it: how high they are at u. They lead from the edge of the low ceiling up to the
// edge of the opening in the floor of platform 1.
const UNDER = FLOORS.lower + CEILINGS.lower, [[EAST], [WEST]] = OPENINGS.upper[0];
export const slope = (u) => UNDER + (SHAFT.high - UNDER) * (u < 0 ? (u - SHAFT.u0) / (EAST - SHAFT.u0) : (SHAFT.u1 - u) / (SHAFT.u1 - WEST));
export const GAP = 0.06; // a black gap between such a ceiling and what is beside it: how deep it is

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
    stand: (u0, u1, v0, v1, y) => t.floor([[u0, y + up, v0], [u1, y + up, v0], [u1, y + up, v1], [u0, y + up, v1]]), // where one can walk
    done() { b.move = g.move = before; },
    // An upright piece along the platform, between two heights, that looks towards `to`.
    along(u0, u1, y0, y1, v, to, uvs = null) { flat(b, [[u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v]], to, uvs); return k; },
    // An upright piece across it. to: 1 looks to the west (+u), -1 to the east.
    across(u, y0, y1, v0, v1, to, uvs = null) { flat(b, [[u, y0, v0], [u, y0, v1], [u, y1, v1], [u, y1, v0]], [to, 0, 0], uvs); return k; },
    floor(u0, u1, v0, v1, y, uvs = null) { flat(b, [[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]], UP, uvs); return k; },
    ceiling(u0, u1, v0, v1, y, uvs = null) { flat(b, [[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]], DOWN, uvs); return k; },
    // A box by depths: d0 is the side at the doors.
    block(u0, u1, y0, y1, d0, d1, sides = 'xXyYzZ') { b.box(u0, u1, y0, y1, at(d1), at(d0), sides); return k; },
    // A round thing under a ceiling: its side, and its lower end if it has one.
    knob(u, v, y0, y1, r0, r1, n, end = true) {
      b.tube([u, y0, v], [u, y1, v], r0, r1, n, false);
      if (end) flat(b, Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * Math.PI * 2) * r0, y0, v + Math.sin((i / n) * Math.PI * 2) * r0]), DOWN);
      return k;
    },
    // Thin joints between panels, each one flat piece of 1 cm. They get the colour and the kind of the panels; mirror.js makes them darker or
    // brighter: `share` is what is left of that colour, 0 to 2. Far away a joint is thinner than a dot of the screen: single dots of it would
    // be left, which glitter when one walks. So it fades into the panel there. Its mark says which way it is thin. Weak devices have no joints.
    joints(color, kind, share, make) {
      if (t.plain) return k;
      const from = b.pos.length / 3;
      b.use(color, kind, { lit: k.lit });
      make();
      const span = (i, n) => { const q = [0, 2, 4, 6].map((j) => b.uv[i * 2 + j + n]); return Math.max(...q) - Math.min(...q); };
      for (let i = from; i < b.pos.length / 3; i += 4) for (let j = 3; j < 16; j += 4) b.info[i * 4 + j] = (span(i, 0) < span(i, 1) ? 100 : 150) + Math.round(share * 20);
      return k;
    },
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
