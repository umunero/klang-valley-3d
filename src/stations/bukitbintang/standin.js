// Stands in for the real hall of the MRT station Bukit Bintang (concourse.js) until that is ready: the escalators, the stairs and the
// outline of the hall as they will be, with plain walls and without anything that tells where one is. It lets the whole station be
// walked through and looked at in the game. Who brings concourse.js throws this file away.

import { KIND } from '../../world/build.js';
import { escalator, stairs } from '../hall/flights.js';
import { open } from '../hall/open.js';
import { wayUp } from '../hall/ways.js';
import { gates } from '../parts.js';
import { CEILINGS, COLUMNS, ESCALATOR, ESCALATORS, EXITS, FLOORS, GATES, HALL, HALL_RED, OPENINGS, RED, STAIRS } from './plan.js';

const WHITE = 0xeeeeea, LIT = 0.84;

const block = (t, u0, u1, v0, v1, lo, hi) => { for (const [a, b, c, d] of [[u0, v0, u1, v0], [u1, v0, u1, v1], [u1, v1, u0, v1], [u0, v1, u0, v0]]) t.wall(a, b, c, d, lo, hi); };

export function* standin(t) {
  const { b } = t, hall = { y: FLOORS.hall, high: CEILINGS.hall }, F = hall.y, R = F + hall.high;
  for (const { runs, v, low, high, foot, top } of ESCALATORS) yield* escalator(t, { foot: [foot, v], top: [top, v], y0: FLOORS[low], y1: FLOORS[high], wide: ESCALATOR.wide, through: low === 'lower' ? [FLOORS.upper] : [], runs });
  for (const { v, wide, low, high, foot, top, flights, steps } of STAIRS.halves) yield* stairs(t, { foot: [foot, v], top: [top, v], y0: FLOORS[low], y1: FLOORS[high], wide, steps, flights, rest: STAIRS.rest });
  // Between the two halves of the stairs.
  const [u0, u1, v0, v1] = STAIRS.landing, y = FLOORS.middle;
  t.floor([[u0 - 0.3, y, v0], [u1, y, v0], [u1, y, v1], [u0 - 0.3, y, v1]]);
  b.use(0x5d5f62, KIND.tile, { lit: LIT }).box(u0, u1, y - 0.2, y, v0, v1);
  for (const [a, c, d, e] of [[u0, v1, u1, v1], [u1, v1, u1, v0], [u1, v0, u0, v0]]) t.wall(a, c, d, e, y - 0.3, y + 2.5);
  // The ways up to the street, each with its lanes from left to right.
  const ways = EXITS.map(({ dir, up, down, stairs: steps }) => {
    const all = [[up, 'up'], [down, 'down'], [steps, 'stairs']].filter(([p]) => p), at = [0, 1].map((k) => all.reduce((sum, [p]) => sum + p[k] / all.length, 0));
    const right = ([u, v]) => (v - at[1]) * dir[0] - (u - at[0]) * dir[1];
    return { at, dir, half: all.length > 1 ? 1.85 : 1.4, rise: 3, lanes: all.sort((p, q) => right(p[0]) - right(q[0])).map(([, name]) => name) };
  });
  yield* open(t, {
    ...hall, outline: HALL, openings: OPENINGS.hall, rim: FLOORS.upper + CEILINGS.upper, floor: { color: 0xdad8d0 }, wall: { color: WHITE },
    heads: ESCALATORS.map(({ foot, top, v }) => ({ at: [top + Math.sign(top - foot) * ESCALATOR.comb, v], half: ESCALATOR.wide / 2 })),
    gaps: ways.map(({ at, half }) => ({ at, half })), leave: [[...HALL_RED, RED - 0.5, RED + 0.5]],
    ceiling: { color: 0x3a322c, lines: [{ u0: -66, u1: 60, v0: -1.4, v1: 3.4, every: 5.5 }, { u0: -40, u1: 32, v0: -5.4, v1: -3, every: 5.5 }] },
  });
  for (const u of COLUMNS.hall) {
    const along = [u - COLUMNS.long / 2, u + COLUMNS.long / 2], across = [COLUMNS.v - COLUMNS.wide / 2, COLUMNS.v + COLUMNS.wide / 2];
    block(t, ...along, ...across, F, F + 3);
    b.use(WHITE, KIND.panel, { lit: LIT }).box(...along, F, R, ...across, 'xXzZ');
    b.use(0x7d1820, KIND.paint, { lit: LIT }).box(along[0] - 0.01, along[1] + 0.01, F, R, COLUMNS.v - 0.22, COLUMNS.v + 0.22, 'xX');
  }
  for (const gate of GATES) {
    gates(t, F, gate, 1);
    const { office: o, counter: c } = gate;
    if (o) {
      block(t, o.u0, o.u1, o.v0, o.v1, F, F + 3);
      b.use(WHITE, KIND.panel, { lit: LIT }).box(o.u0, o.u1, F, R, o.v0, o.v1, 'xXzZ');
    }
    if (c) {
      block(t, c.u - c.r, c.u + c.r, c.v - c.r, c.v + c.r, F, F + 1.2);
      b.use(WHITE, KIND.paint, { lit: LIT }).tube([c.u, F, c.v], [c.u, F + 1.05, c.v], c.r, c.r, 24);
    }
  }
  for (const way of ways) yield* wayUp(t, hall, way);
}
