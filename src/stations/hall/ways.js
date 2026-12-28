// The ways up from a ticket hall to the street: a mouth in its wall, escalators and stairs beside each other between white walls, and
// the daylight at the top. People walk on them up to where the game goes on in the street. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { DOWN, flat } from '../../world/fronts.js';
import { standing } from '../parts.js';
import { escalator, lay, stairs } from './flights.js';

const LIT = 0.84, SLOPE = Math.sqrt(3);
const RAIL = 2.75, FAR = 2.9; // so far the handrails of escalators reach from their slope, and from the mouth to the first step where nothing else is said
const ROOM = 2.95; // over the steps, up to the ceiling
const RISER = 1 / 6, TREAD = 0.3, REST = 1.4;
const STAND = 3.5, BUMP = 6; // so far over the floor of the hall people walk on it, and so high its walls hold them. What is above one only sees
const WHITE = 0xf1f1ee, SKY = 0xdfeaf2, FRAME = 0x33373b;

// The street is there at the same time as the hall. If the floors and walls of a way up reached into it, people would trip over them there.
// The game changes to the street about 2 m up.
const short = (t, F) => ({
  ...t,
  floor(p) {
    const kept = [], top = F + STAND;
    p.forEach((a, i) => {
      const c = p[(i + 1) % p.length];
      if (a[1] <= top) kept.push(a);
      if (a[1] <= top !== c[1] <= top) { const k = (top - a[1]) / (c[1] - a[1]); kept.push(a.map((x, n) => x + (c[n] - x) * k)); }
    });
    if (kept.length > 2) t.floor(kept);
  },
  wall: (u0, v0, u1, v1, lo, hi) => { if (lo < F + BUMP) t.wall(u0, v0, u1, v1, lo, Math.min(hi, F + BUMP)); },
});

// Stairs in such a way, from its first step on: what flights.js wants to know, but for the heights. flights: how many steps each flight has.
export function stairsOf({ at, dir, foot = FAR, rise, flights, rest = REST }, q = 0) {
  const l = Math.hypot(...dir), [du, dv] = [dir[0] / l, dir[1] / l], steps = Math.round(rise / RISER), spot = (s) => [at[0] + du * s - dv * q, at[1] + dv * s + du * q];
  const count = flights?.length ?? Math.max(1, Math.round(rise / 3.3)), long = (steps - count) * TREAD + (count - 1) * rest;
  return { foot: spot(foot), top: spot(foot + long), steps, flights: flights ?? count, rest };
}

// So far along a flight it is as high as y.
function reach({ ramps }, y) {
  const { a, b, y0, y1 } = ramps.find((ramp) => ramp.y1 > y);
  return a + ((b - a) * (y - y0)) / (y1 - y0);
}

// hall: { y, high }. at: the middle of the mouth, dir: the way up. half: half its width. foot: so far it is to the first step; escalators with less
// than FAR stand out into the hall. lanes: what lies beside each other from left to right for somebody who goes up: 'up', 'down' (escalators) or
// 'stairs'. rise: metres up to the street. flights, rest: see stairsOf(). glass: -1 or 1, on this side one looks in from the hall: the hall draws
// what one sees there. bar: the colour of the handrails beside stairs. plate: of the steel in the floor, see escalator(). notes: boards on the
// escalators. floor: the colour of the floor behind the mouth.
export function* wayUp(all, { y: F, high }, way) {
  const { at, dir, half, lanes, rise, foot: FOOT = FAR, plate, glass = 0, notes = null, floor = 0x8d8b86 } = way, alone = lanes.every((lane) => lane === 'stairs');
  const t = short(all, F);
  const l = Math.hypot(...dir), [du, dv] = [dir[0] / l, dir[1] / l], wide = (2 * half) / lanes.length, { plain } = t;
  const spot = (s, q) => [at[0] + du * s - dv * q, at[1] + dv * s + du * q], here = (make) => standing(t, at[0], F, at[1], Math.atan2(dv, du), make);
  // The ceiling rises with the escalator. Stairs have landings, so they stay behind it.
  const only = stairsOf(way), flight = lay({ ...only, y0: 0, y1: rise }), line = alone ? flight : lay({ foot: [FOOT, 0], top: [FOOT + rise * SLOPE, 0], y0: 0, y1: rise });
  const end = FOOT + Math.max(rise * SLOPE + 4, line.long + 1.4), bend = FOOT + (high - ROOM) * SLOPE, top = (s) => high + Math.max(0, s - bend) / SLOPE;
  const held = FOOT + STAND * SLOPE + (alone && line.ramps[0].n < STAND / RISER ? only.rest : 0); // so far people get. Beyond that nothing may stop them: the way can lead up over the hall itself
  const open = Math.min(end - 4, bend + 7), xs = [0, bend, open, end - 2, end]; // from `open` on the roof is of glass

  for (const [i, lane] of lanes.entries()) {
    const q = -half + wide * (i + 0.5), y0 = F, y1 = F + rise;
    if (lane === 'stairs') {
      yield* stairs(t, { ...stairsOf(way, q), y0, y1, wide, tread: 0x5d5f62, front: 0x46484b, line: 0xd9d9d4, bar: way.bar, shut: false });
    } else yield* escalator(t, { foot: spot(FOOT, q), top: spot(FOOT + rise * SLOPE, q), y0, y1, wide, glass: false, shut: false, runs: lane, notes, plate, above: false });
  }
  yield;
  here((o) => {
    const { b } = o;
    b.use(floor, KIND.tile, { lit: LIT }).box(0, FOOT + 0.4, 0, 0, -half, half, 'Y');
    const [p, q] = [spot(-0.05, -half), spot(-0.05, half)], [r, s] = [spot(FOOT + 0.3, half), spot(FOOT + 0.3, -half)];
    t.floor([p, q, r, s].map(([u, v]) => [u, F, v]));
    // The walls at both sides, up to the ceiling. Each follows what lies beside it and begins a little below that. Where one looks in from the
    // hall they begin above its ceiling.
    for (const k of [-1, 1]) {
      const stair = lanes.at(k < 0 ? 0 : -1) === 'stairs', beside = stair ? flight : line, steps = (x) => beside.at(x - FOOT), bends = beside.bends.map((s) => s + FOOT);
      const least = k === glass ? high + 0.02 : -1, low = (x) => Math.max(least, steps(x) - 0.4);
      const cuts = [...new Set([...xs, ...bends, ...(k === glass ? [FOOT + reach(beside, least + 0.4)] : [])])].filter((x) => x >= 0 && x <= end).sort((x, y) => x - y);
      b.use(WHITE, KIND.panel, { lit: LIT });
      for (let i = 1; i < cuts.length; i++) {
        const c = [[cuts[i - 1], low(cuts[i - 1])], [cuts[i], low(cuts[i])], [cuts[i], top(cuts[i])], [cuts[i - 1], top(cuts[i - 1])]];
        if (c[3][1] - c[0][1] + c[2][1] - c[1][1] > 0.02) flat(b, c.map(([x, y]) => [x, y, k * half]), [0, 0, -k], c.map(([x, y]) => [x, y * 0.38]));
      }
      if (stair && k !== glass) skirting(b, [0, ...bends, end].filter((x) => x >= 0 && x <= end), steps, k * (half - 0.012), -k);
      // Stairs alone may pass over a hall: their walls begin at their steps.
      if (alone) for (let x = 0; x < held; x += 1.5) o.wall(x, k * half, Math.min(held, x + 1.5), k * half, steps(x) - 0.5, BUMP);
      else {
        o.wall(0, k * half, held, k * half, -0.5, BUMP);
        if (FOOT < RAIL) o.wall(FOOT - RAIL, k * half, 0, k * half, -0.3, 0.95); // the steel out in the hall
      }
    }
    o.wall(held, -half, held, half, alone ? line.at(held - FOOT) - 0.5 : -0.5, BUMP); // who runs and jumps is here before the picture is dark
    b.use(WHITE, KIND.panel, { lit: 0.72 });
    for (const [x0, x1] of [[0, bend], [bend, open]]) flat(b, [[x0, top(x0), -half], [x1, top(x1), -half], [x1, top(x1), half], [x0, top(x0), half]], DOWN);
    // The daylight: a roof and an end of glass, between frames of dark steel.
    b.use(SKY, 0, { glow: 0.85 });
    flat(b, [[open, top(open), -half], [end, top(end), -half], [end, top(end), half], [open, top(open), half]], DOWN);
    flat(b, [[end, rise - 0.5, -half], [end, rise - 0.5, half], [end, top(end), half], [end, top(end), -half]], [-1, 0, 0]);
    b.use(FRAME, KIND.paint, { lit: LIT });
    const n = Math.round((end - open) / (plain ? 4 : 1.6));
    for (let i = 0; i <= n; i++) { const x = open + ((end - open) * i) / n; b.beam([x, top(x) - 0.09, 0.003 - half], [x, top(x) - 0.09, half - 0.003], 0.09, 0.18); } // their ends 3 mm before the walls, or they flicker there
    for (const q of plain ? [0] : [-half / 3, half / 3]) b.box(end - 0.06, end - 0.02, rise - 0.5, top(end), q - 0.04, q + 0.04, 'xzZ');
    b.box(end - 0.06, end - 0.02, rise + 2.3, rise + 2.42, -half, half, 'xyY');
    // A line of light over the steps, as far as the ceiling is closed.
    b.use(0xfffaf0, 0, { glow: 0.95 });
    for (const q of [-half * 0.5, half * 0.5]) b.beam([bend + 0.4, top(bend + 0.4) - 0.02, q], [open - 0.4, top(open - 0.4) - 0.02, q], 0.07, 0.03);
  });
}

// A dark line along the foot of a wall beside stairs.
function skirting(b, xs, steps, z, to) {
  b.use(0x17171a, KIND.paint, { lit: LIT });
  for (let i = 1; i < xs.length; i++) flat(b, [[xs[i - 1], steps(xs[i - 1]) - 0.2, z], [xs[i], steps(xs[i]) - 0.2, z], [xs[i], steps(xs[i]) + 0.26, z], [xs[i - 1], steps(xs[i - 1]) + 0.26, z]], [0, 0, to]);
}
