// The stairs of Pintu C as one sees them from inside the gates of the MRT station Bukit Bintang (KG18A), at the left of whoever comes up from the
// platforms. Their side is of steel, down to the floor, with a broad bright edge along the steps, and glass stands on it. The upper flight leaves
// the hall through its ceiling: from below it is black, and under it the red wall ends. Across their mouth a white board hangs from the ceiling.
// Measured in two films, see docs/places/bukitbintang-mrt.md. Coordinates: along, height, across. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { lay } from '../hall/flights.js';
import { stairsOf } from '../hall/ways.js';
import { GLASS } from '../parts.js';
import { HALL_RED, RED, STAIR_C } from './plan.js';

const LIT = 0.84, SLOPE = Math.sqrt(3);
const SIDE = 0x8f908f, EDGE = 0xa3a4a2, LINE = 0x3a3a3a, DARK = 0x17171a, DARK_RED = 0x4a1518, FRAME = 0x55585a;
export const END = 21.1; // so far their side reaches down to the floor. From there on one looks under the upper flight
const LOW = 1.45; // so high it begins there
const PROUD = 0.06, RIM = 0.17; // the bright edge: so far it stands out, and so high its top lies over the steps
const PANE = 1.14; // the glass ends so high over the steps, or at the ceiling
const BOARD = { u: STAIR_C.mouth - 0.08, half: 0.06, low: 2.9, frame: 0.2, side: 0.1 }; // the one across the mouth: so low it hangs, and how wide its frame is above and beside it

// So high over the floor of the hall it is black under their upper flight. The red wall of the platforms has to end below that.
export const under = (u) => LOW + (END - u) / SLOPE;
// How high the steps are at u, and where their slope changes.
export const profile = (way) => {
  const f = lay({ ...stairsOf(way), y0: 0, y1: way.rise }), first = STAIR_C.mouth - way.foot;
  return { at: (u) => f.at(first - u), bends: f.bends.map((s) => first - s), first };
};
// Where the upper flight goes through the ceiling, `high` over the floor: from there to END the hall has none.
export const through = (high) => END - (high - LOW) * SLOPE;

export function stairSide(t, F, R, way) {
  const { b, g, own = b, plain } = t, V = STAIR_C.side + 0.01, high = R - F, { at, bends, first } = profile(way), out = through(high), top = (u) => Math.min(high + 0.02, at(u) + RIM);
  const gone = [...Array(400)].map((_, i) => END - i * 0.02).find((u) => at(u) + RIM > high) ?? out; // there its edge meets the ceiling
  const cuts = (from, to, ...more) => [...new Set([from, to, ...[...bends, ...more].filter((u) => u < from - 0.01 && u > to + 0.01)])].sort((p, q) => q - p);
  // From u to u a strip between two lines, at v or from v to v.
  const strip = (us, y0, y1, v0, v1, n) => { for (let i = 1; i < us.length; i++) { const [p, q] = [us[i - 1], us[i]]; flat(n === undefined || !n[3] ? own : b, [[p, F + y0(p), v0], [q, F + y0(q), v0], [q, F + y1(q), v1], [p, F + y1(p), v1]], n ?? [0, 0, 1]); } };
  own.use(SIDE, KIND.steel, { lit: LIT });
  strip(cuts(first + 0.12, END), () => 0, (u) => at(u) + 0.02, V, V);
  strip(cuts(END, out, gone), under, (u) => Math.min(high + 0.02, at(u) + 0.02), V, V);
  // Its broad edge: slanted below, upright, and rounded at the top.
  const edge = cuts(first + 0.12, gone);
  own.use(LINE, KIND.steel, { lit: LIT }); // it throws a thin shadow
  strip(edge, (u) => at(u) - 0.17, (u) => at(u) - 0.12, V, V + PROUD, [0, -0.6, 0.8]);
  own.use(EDGE, KIND.steel, { lit: LIT });
  strip(edge, (u) => at(u) - 0.12, (u) => at(u) + 0.09, V + PROUD, V + PROUD);
  strip(edge, (u) => at(u) + 0.09, top, V + PROUD, V - 0.04, [0, 0.8, 0.6]);
  own.use(DARK, KIND.paint, { lit: LIT });
  strip([first + 0.12, END], () => 0, () => 0.25, V + 0.012, V + 0.012);
  // Under the upper flight.
  b.use(DARK, KIND.paint, { lit: 0.4 });
  flat(b, [[END, F + LOW, RED], [END, F + LOW, V], [out, R, V], [out, R, RED]], [-0.5, -0.87, 0]);
  own.use(DARK_RED, KIND.paint, { lit: 0.6 });
  flat(own, [[END, F, RED], [END, F, V], [END, F + LOW, V], [END, F + LOW, RED]], [-1, 0, 0]);
  strip([END, HALL_RED[1] - 0.02], () => 0, under, RED, RED);
  // The glass on it, behind the edge.
  g.use(GLASS, KIND.glass, { glow: 0.03, lit: LIT });
  const v = V - 0.05, all = cuts(first - 0.3, gone, first - (high - PANE) * SLOPE), over = (u) => Math.min(high, at(u) + PANE);
  for (let i = 1; i < all.length; i++) { const [p, q] = [all[i - 1], all[i]]; g.face([[p, F + at(p) + RIM - 0.02, v], [q, F + Math.min(high, at(q) + RIM - 0.02), v], [q, F + over(q), v], [p, F + over(p), v]]); }
  t.wall(first, V, END, V, F - 0.3, F + 2);
  // The board across the mouth, in a frame of dark steel, with a small green sign at the end towards the gates.
  const [u0, u1, y, v0, v1] = [BOARD.u - BOARD.half, BOARD.u + BOARD.half, F + BOARD.low, STAIR_C.side - STAIR_C.wide, STAIR_C.side], e = 0.015;
  b.use(0xf1f1ee, KIND.panel, { lit: LIT }).box(u0, u1, y, R - BOARD.frame, v0, v1 - BOARD.side, 'xXy');
  b.use(FRAME, KIND.steel, { lit: LIT }).box(u0 - e, u1 + e, R - BOARD.frame, R, v0, v1 - BOARD.side, 'xXy').box(u0 - e, u1 + e, y, R, v1 - BOARD.side, v1, 'xXyzZ');
  b.use(0x0f7a45, KIND.plain, { glow: 0.3, lit: LIT }).box(u0 - 0.01, u0, R - 0.4, R - 0.24, v1 - 0.3, v1 - 0.14, 'x');
}
