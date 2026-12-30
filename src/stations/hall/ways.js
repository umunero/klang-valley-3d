// The ways up from a ticket hall to the street, each in one piece: from its mouth in the wall of the hall over escalators and stairs that lie beside each
// other, between white walls and under a ceiling that rises with them, up to the level floor of a glass house in the street. Where every step lies says
// climb.js. The house, and what stands around the openings in its floor, belong to the street: crystal() in ../parts.js. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { DOWN, flat } from '../../world/fronts.js';
import { standing } from '../parts.js';
import { escalator, stairs } from './flights.js';

const LIT = 0.84;
const RAIL = 2.75, ROUND = 2.32; // so far the handrails of escalators reach from their slope, and their sides up to where they are round
const BODY = 1; // how deep the sides of an escalator reach below its steps. Beside stairs that lie lower they reach down to these
const BUMP = 1.5; // metres: the pieces of the walls that people bump into
const HOLD = 0.95; // so high over a floor or a step a railing holds people
const WHITE = 0xf1f1ee, STEEL = 0x979da2, STEPS = { tread: 0x5d5f62, front: 0x46484b, line: 0xd9d9d4 };

const between = (from, to, ...more) => [...new Set([from, to, ...more.filter((s) => s > from + 0.01 && s < to - 0.01)])].sort((a, b) => a - b);

// hall: { y, high }. way: what climb() made of a row of the plan of the station. What it looks like:
// bar: the colour of the handrails beside stairs. glass: -1 or 1, on this side one looks in from the hall: the hall draws what one sees there. notes: boards on
// the escalators. floor: the colour of the floor behind the mouth.
export function* wayUp(t, { y: F, high }, way, { bar, glass = 0, notes = null, floor = 0x8d8b86 } = {}) {
  const { at, dir: [du, dv], half, foot, plate, flights, landing, street, bend, tail, ceiling, spot, top } = way, { plain } = t, here = (make) => standing(t, at[0], 0, at[1], Math.atan2(dv, du), make);
  const beside = (f) => flights.filter((q) => q.from === f.from && Math.abs(Math.abs(q.q - f.q) - (q.wide + f.wide) / 2) < 0.01); // the ones right beside a flight
  const lower = (f) => Math.max(0, ...beside(f).flatMap((q) => between(f.from, q.to, ...q.f.bends.map((s) => s + q.from), f.to).map((s) => f.at(s) - q.at(s)))); // and how much lower they lie at most

  for (const f of flights) {
    if (f.kind === 'stairs') yield* stairs(t, { ...f.shape, wide: f.wide, ...STEPS, bar, shut: false });
    else yield* escalator(t, { ...f.shape, wide: f.wide, glass: false, shut: false, runs: f.kind, notes, plate, above: false, body: Math.max(BODY, lower(f) + 0.3) });
  }
  yield;

  // The walls beside the steps: at q, from s to s, along the flight f. to: 1 or -1, where they look. open: from the hall one looks in here, up to its ceiling.
  const first = flights[0], last = flights.at(-1);
  const sides = landing ? [
    { q: -half, from: 0, to: landing.s1, f: first, look: 1 }, { q: half, from: 0, to: landing.s0, f: first, look: -1 }, { q: landing.q1, from: landing.s0, to: last.head, f: last, look: -1 },
    { q: last.q - last.wide / 2, from: landing.s1, to: last.head, f: last, look: 1 },
  ] : [{ q: -half, from: 0, to: first.head, f: first, look: 1 }, { q: half, from: 0, to: last.head, f: last, look: -1 }];
  here((o) => {
    const { b } = o, across = [-half, half];
    b.use(floor, KIND.tile, { lit: LIT }).box(0, foot + 0.4, F, F, ...across, 'Y');
    o.floor([[-0.05, F, -half], [-0.05, F, half], [foot + 0.3, F, half], [foot + 0.3, F, -half]]);
    if (landing) {
      const { s0, s1, q0, q1, y } = landing;
      b.use(STEPS.tread, KIND.stone, { lit: LIT }).box(s0, s1, y, y, q0, q1, 'Y');
      o.floor([[s0 - 0.05, y, q0], [s0 - 0.05, y, q1], [s1 + 0.05, y, q1], [s1 + 0.05, y, q0]]);
    }
    for (const { q, from, to, f, look } of sides) {
      const bends = f.f.bends.map((s) => s + f.from), least = look === -glass ? F + high + 0.02 : -Infinity, low = (s) => Math.max(least, f.at(s) - 0.4), stair = f.kind === 'stairs';
      const wall = (cuts, up) => {
        for (let i = 1; i < cuts.length; i++) {
          const [a, c] = [cuts[i - 1], cuts[i]], ring = [[a, low(a)], [c, low(c)], [c, up(c)], [a, up(a)]];
          if (ring[3][1] - ring[0][1] + ring[2][1] - ring[1][1] > 0.02) flat(b, ring.map(([s, y]) => [s, Math.max(y, low(s)), q]), [0, 0, look], ring.map(([s, y]) => [s, (y - F) * 0.38]));
        }
      };
      // Up to the ceiling, and behind its end up to the floor of the house.
      const over = least > -Infinity ? [...Array(200)].map((_, i) => from + ((to - from) * i) / 200).filter((s, i, all) => i && (f.at(all[i - 1]) - 0.4 < least) !== (f.at(s) - 0.4 < least)) : [];
      b.use(WHITE, KIND.panel, { lit: LIT });
      if (from < tail) wall(between(from, Math.min(to, tail), bend, ...bends, ...over), ceiling);
      if (to > tail) wall(between(Math.max(from, tail), to, ...bends), () => street);
      if (stair && look !== -glass) skirting(b, between(from, to, ...bends), f.at, q + look * 0.012, look);
      for (let s = from; s < to - 0.01; s += BUMP) {
        const e = Math.min(to, s + BUMP);
        o.wall(s, q, e, q, f.at(s) - 0.5, e > tail ? street + HOLD : ceiling(e) + 0.5);
      }
    }
    if (landing) {
      // At the landing one turns: straight ahead a wall closes the way, and behind the stairs beside it another one.
      const { s0, s1, q1, y } = landing, inner = last.q - last.wide / 2;
      b.use(WHITE, KIND.panel, { lit: LIT });
      for (const [s, a, c, to] of [[s1, -half, inner, -1], [s0, half, q1, 1]]) {
        flat(b, [[s, y - 0.4, a], [s, y - 0.4, c], [s, ceiling(s), c], [s, ceiling(s), a]], [to, 0, 0], [[a, 0], [c, 0], [c, (ceiling(s) - y) * 0.38], [a, (ceiling(s) - y) * 0.38]]);
        b.use(0x17171a, KIND.paint, { lit: LIT });
        flat(b, [[s + to * 0.012, y, a], [s + to * 0.012, y, c], [s + to * 0.012, y + 0.1, c], [s + to * 0.012, y + 0.1, a]], [to, 0, 0]);
        b.use(WHITE, KIND.panel, { lit: LIT });
        o.wall(s, a, s, c, y - 0.5, ceiling(s));
      }
    }
    // Between two flights that are not equally high all the way: neither people nor the camera get through under the higher one.
    for (const f of flights) for (const n of beside(f)) {
      if (n.q < f.q) continue;
      const q = (f.q + f.wide / 2 + n.q - n.wide / 2) / 2, to = Math.max(f.head, n.head), [stair, moving] = f.kind === 'stairs' ? [f, n] : [n, f];
      for (let s = f.from; s < to; s += BUMP) { const e = Math.min(to, s + BUMP); o.wall(s, q, e, q, Math.min(f.at(s), n.at(s)) - 0.5, Math.max(f.at(e), n.at(e)) + HOLD); }
      // Where stairs reach further into the house than the sides of the escalator, a plate of steel goes on beside them.
      const end = moving.to + ROUND;
      if (stair.kind !== 'stairs' || stair.head < end + 0.05) continue;
      b.use(STEEL, KIND.steel, { lit: LIT });
      for (const k of [-1, 1]) flat(b, [[end - 0.1, stair.at(end) - 0.4, q + k * 0.02], [stair.head, stair.at(stair.head) - 0.4, q + k * 0.02], [stair.head, street + HOLD - 0.02, q + k * 0.02], [end - 0.1, street + HOLD - 0.02, q + k * 0.02]], [0, 0, k]);
      b.box(end - 0.1, stair.head, street + HOLD - 0.02, street + HOLD - 0.02, q - 0.02, q + 0.02, 'Y').box(stair.head, stair.head, street, street + HOLD - 0.02, q - 0.02, q + 0.02, 'X');
    }
    for (const f of flights) if (f.kind !== 'stairs' && foot < RAIL) for (const k of [-0.5, 0.5]) o.wall(foot - RAIL, f.q + k * f.wide, 0, f.q + k * f.wide, F - 0.3, F + HOLD); // the steel of an escalator out in the hall
    // The ceiling, with two lines of light.
    b.use(WHITE, KIND.panel, { lit: 0.72 });
    const roof = landing ? [[0, bend, ...across], [bend, landing.s0, ...across], [landing.s0, tail, landing.q0, landing.q1]] : [[0, bend, ...across], [bend, tail, ...across]];
    for (const [a, c, q0, q1] of roof) flat(b, [[a, ceiling(a), q0], [c, ceiling(c), q0], [c, ceiling(c), q1], [a, ceiling(a), q1]], DOWN);
    b.use(0xfffaf0, 0, { glow: 0.95 });
    for (const q of [-half * 0.5, half * 0.5]) b.beam([bend + 0.4, ceiling(bend + 0.4) - 0.02, q], [tail - 0.4, ceiling(tail - 0.4) - 0.02, q], 0.07, 0.03);
    if (!plain && landing) b.beam([(landing.s0 + landing.s1) / 2, ceiling((landing.s0 + landing.s1) / 2) - 0.02, half], [(landing.s0 + landing.s1) / 2, ceiling((landing.s0 + landing.s1) / 2) - 0.02, landing.q1 - 0.2], 0.07, 0.03);
  });
  // The camera behind somebody who goes down has to look in under the end of the ceiling.
  const edge = [Math.min(...top.map((f) => f.q - f.wide / 2)), Math.max(...top.map((f) => f.q + f.wide / 2))];
  t.lintel?.(...spot(tail, edge[0]), ...spot(tail, edge[1]), ceiling(tail));
  yield;
}

// A dark line along the foot of a wall beside stairs.
function skirting(b, xs, steps, z, to) {
  b.use(0x17171a, KIND.paint, { lit: LIT });
  for (let i = 1; i < xs.length; i++) flat(b, [[xs[i - 1], steps(xs[i - 1]) - 0.2, z], [xs[i], steps(xs[i]) - 0.2, z], [xs[i], steps(xs[i]) + 0.26, z], [xs[i - 1], steps(xs[i - 1]) + 0.26, z]], [0, 0, to]);
}
