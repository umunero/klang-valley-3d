// The ways up from a ticket hall to the street: a mouth in its wall, escalators and stairs beside each other between white walls, and
// the daylight at the top. People walk on them up to where the game goes on in the street. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { DOWN, flat } from '../../world/fronts.js';
import { GLASS, standing } from '../parts.js';
import { escalator, lay, stairs } from './flights.js';

const LIT = 0.84, SLOPE = Math.sqrt(3);
const FOOT = 2.9; // from the mouth to the first step: so far the handrails of escalators reach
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

// hall: { y, high }. at: the middle of the mouth, dir: the way up. half: half its width. lanes: what lies beside each other from left to right for
// somebody who goes up: 'up', 'down' (escalators) or 'stairs'. rise: metres up to the street. glass: -1 or 1, on this side one looks in from
// the hall. notes: boards on the escalators. floor: the colour of the floor behind the mouth.
export function* wayUp(all, { y: F, high }, { at, dir, half, lanes, rise, glass = 0, notes = null, floor = 0x8d8b86 }) {
  const t = short(all, F);
  const l = Math.hypot(...dir), [du, dv] = [dir[0] / l, dir[1] / l], wide = (2 * half) / lanes.length, { plain } = t;
  const spot = (s, q) => [at[0] + du * s - dv * q, at[1] + dv * s + du * q], here = (make) => standing(t, at[0], F, at[1], Math.atan2(dv, du), make);
  const line = lay({ foot: [FOOT, 0], top: [FOOT + rise * SLOPE, 0], y0: 0, y1: rise }), end = FOOT + rise * SLOPE + 4;
  const steps = (s) => line.at(s - FOOT), bend = FOOT + (high - ROOM) * SLOPE, top = (s) => high + Math.max(0, s - bend) / SLOPE;
  const open = Math.min(end - 4, bend + 7), xs = [0, bend, open, end - 2, end]; // from `open` on the roof is of glass
  const last = FOOT + STAND * SLOPE; // so far people get. Beyond that nothing may stop them: the way can lead up over the hall itself

  for (const [i, lane] of lanes.entries()) {
    const q = -half + wide * (i + 0.5), y0 = F, y1 = F + rise;
    if (lane === 'stairs') {
      const n = Math.round(rise / RISER), flights = Math.max(1, Math.round(rise / 3.3)), long = (n - flights) * TREAD + (flights - 1) * REST;
      yield* stairs(t, { foot: spot(FOOT, q), top: spot(FOOT + long, q), y0, y1, wide, steps: n, flights, rest: REST, tread: 0x5d5f62, front: 0x46484b, line: 0xd9d9d4, shut: false });
    } else yield* escalator(t, { foot: spot(FOOT, q), top: spot(FOOT + rise * SLOPE, q), y0, y1, wide, glass: false, shut: false, runs: lane, notes });
  }
  yield;
  here((o) => {
    const { b, g } = o;
    b.use(floor, KIND.tile, { lit: LIT }).box(0, FOOT + 0.4, 0, 0, -half, half, 'Y');
    const [p, q] = [spot(-0.05, -half), spot(-0.05, half)], [r, s] = [spot(FOOT + 0.3, half), spot(FOOT + 0.3, -half)];
    t.floor([p, q, r, s].map(([u, v]) => [u, F, v]));
    // The walls at both sides, up to the ceiling. Where one looks in from the hall they begin above its ceiling, and below that is glass.
    for (const k of [-1, 1]) {
      const low = (x) => (k === glass ? Math.max(high + 0.02, steps(x) - 0.4) : Math.max(0, steps(x) - 0.4)), cuts = [...new Set([...xs, FOOT + 1.5, FOOT + (high + 0.4) * SLOPE])].sort((x, y) => x - y);
      b.use(WHITE, KIND.panel, { lit: LIT });
      for (let i = 1; i < cuts.length; i++) {
        const c = [[cuts[i - 1], low(cuts[i - 1])], [cuts[i], low(cuts[i])], [cuts[i], top(cuts[i])], [cuts[i - 1], top(cuts[i - 1])]];
        if (c[3][1] - c[0][1] + c[2][1] - c[1][1] > 0.02) flat(b, c.map(([x, y]) => [x, y, k * half]), [0, 0, -k], c.map(([x, y]) => [x, y * 0.38]));
      }
      if (k === glass) {
        const to = FOOT + (high - 0.93) * SLOPE;
        g.use(GLASS, KIND.glass, { glow: 0.03, lit: LIT }).face([[0, 0.93, k * (half - 0.02)], [FOOT, 0.93, k * (half - 0.02)], [to, high, k * (half - 0.02)], [0, high, k * (half - 0.02)]]);
      }
      if (lanes.at(k < 0 ? 0 : -1) === 'stairs') skirting(b, steps, k * (half - 0.012), -k, end);
      o.wall(0, k * half, last, k * half, -0.5, BUMP);
    }
    o.wall(last, -half, last, half, -0.5, BUMP); // who runs and jumps is here before the picture is dark
    b.use(WHITE, KIND.panel, { lit: 0.72 });
    for (const [x0, x1] of [[0, bend], [bend, open]]) flat(b, [[x0, top(x0), -half], [x1, top(x1), -half], [x1, top(x1), half], [x0, top(x0), half]], DOWN);
    // The daylight: a roof and an end of glass, between frames of dark steel.
    b.use(SKY, 0, { glow: 0.85 });
    flat(b, [[open, top(open), -half], [end, top(end), -half], [end, top(end), half], [open, top(open), half]], DOWN);
    flat(b, [[end, rise - 0.5, -half], [end, rise - 0.5, half], [end, top(end), half], [end, top(end), -half]], [-1, 0, 0]);
    b.use(FRAME, KIND.paint, { lit: LIT });
    const n = Math.round((end - open) / (plain ? 4 : 1.6));
    for (let i = 0; i <= n; i++) { const x = open + ((end - open) * i) / n; b.beam([x, top(x) - 0.09, -half], [x, top(x) - 0.09, half], 0.09, 0.18); }
    for (const q of plain ? [0] : [-half / 3, half / 3]) b.box(end - 0.06, end - 0.02, rise - 0.5, top(end), q - 0.04, q + 0.04, 'xzZ');
    b.box(end - 0.06, end - 0.02, rise + 2.3, rise + 2.42, -half, half, 'xyY');
    // A line of light over the steps, as far as the ceiling is closed.
    b.use(0xfffaf0, 0, { glow: 0.95 });
    for (const q of [-half * 0.5, half * 0.5]) b.beam([bend + 0.4, top(bend + 0.4) - 0.02, q], [open - 0.4, top(open - 0.4) - 0.02, q], 0.07, 0.03);
  });
}

// A dark line along the foot of a wall beside stairs.
function skirting(b, steps, z, to, end) {
  b.use(0x17171a, KIND.paint, { lit: LIT });
  const xs = [0, FOOT, end - 4, end], y = (x) => (x <= FOOT ? 0 : steps(x));
  for (let i = 1; i < xs.length; i++) flat(b, [[xs[i - 1], y(xs[i - 1]) - 0.2, z], [xs[i], y(xs[i]) - 0.2, z], [xs[i], y(xs[i]) + 0.26, z], [xs[i - 1], y(xs[i - 1]) + 0.26, z]], [0, 0, to]);
}
