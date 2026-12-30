// A way from a ticket hall up to the street in one piece: from its mouth in the wall of the hall over every step to the level floor of its glass house. The
// openings in the ground (src/transit/stations.js), the walk (src/transit/walks/), what is drawn (ways.js and heads.js here) and the tests all read it from here,
// so that they fit together. Only numbers, no three.js: the page knows it from the start. The example is EXITS in ../bukitbintang/plan.js.
//
// On a way s is so many metres from its mouth, q so many to the right of whoever goes up. Heights count from the rails, as in the plan of the station.

import { lay } from './lay.js';

const SLOPE = Math.sqrt(3); // metres forward for every metre up
const COMB = 1.9, RAIL = 2.75; // from the end of the slope of an escalator to its last step, and to the end of its handrail
const ROOM = 2.95; // over the steps of an escalator, up to the ceiling
const DROP = 0.5; // so far below the street the ceiling ends
const EDGE = 0.1; // the opening in the ground reaches so far under the walls around it
const WALL = 0.3; // beside the stairs, see tunnelOf()

const sum = (list) => list.reduce((a, b) => a + b, 0);

// One flight of stairs or one escalator. from, to: where its first and its last step stand, or where its slope begins and ends. head: there the level floor
// begins, or a landing. ends: so far its sides, or its handrails, hold people. at(s): how high it is. shape: what flights.js wants to know for drawing it.
function flight(way, kind, q, wide, from, y0, y1, { steps, tread, rest } = {}) {
  const stairs = kind === 'stairs', long = stairs ? (sum(steps) - steps.length) * tread + (steps.length - 1) * rest : (y1 - y0) * SLOPE, to = from + long;
  const shape = { foot: way.spot(from, q), top: way.spot(to, q), y0, y1, ...(stairs && { steps: sum(steps), flights: steps, rest }) }, f = lay(shape);
  return { kind, q, wide, from, to, y0, y1, shape, f, at: (s) => f.at(s - from), head: to + (stairs ? 0 : COMB), ends: stairs ? [from - 0.25, to + 0.25] : [from - RAIL, to + RAIL] };
}

// row: one of EXITS. hall: { y, high }, its floor and from there up to its ceiling.
export function climb(row, { y: F, high: tall }) {
  const { name, at, dir, half, lanes, foot, street, drop = DROP, turn, place: [X, Z], door, w, porch } = row, l = Math.hypot(...dir), [du, dv] = [dir[0] / l, dir[1] / l], wide = (2 * half) / lanes.length;
  const way = { name, at, dir: [du, dv], half, lanes, foot, plate: row.plate, floor: F, street, spot: (s, q = 0) => [at[0] + du * s - dv * q, at[1] + dv * s + du * q] };
  // Where the stairs go on beside themselves, both parts have steps of the same height.
  const first = turn ? F + ((street - F) * sum(row.steps)) / sum([...row.steps, ...turn.steps]) : street;
  way.flights = lanes.map((kind, i) => flight(way, kind, -half + wide * (i + 0.5), wide, foot, F, first, row));
  if (turn) {
    const { q, long } = turn, [{ to }] = way.flights;
    way.landing = { s0: to, s1: to + long, q0: -half, q1: q + turn.wide / 2, y: first };
    way.flights.push(flight(way, 'stairs', q, turn.wide, to + long, first, street, turn));
  }
  // The ceiling is that of the hall, then it rises with the escalators. Stairs have landings, so they stay behind it.
  const high = F + tall, bend = foot + (tall - ROOM) * SLOPE;
  way.bend = bend;
  way.tail = turn ? way.landing.s1 : bend + (street - drop - high) * SLOPE; // there it ends, and one sees the house
  way.ceiling = (s) => high + Math.max(0, s - bend) / SLOPE;
  way.top = way.flights.filter((f) => f.y1 === street); // what ends at the level floor
  // How the house sees it: x down the stairs, z to the right of whoever goes down, as in the frame of an entrance.
  way.house = (s, q) => [X - s, Z - q];
  way.from = (x, z) => [X - x, Z - z];
  if (door !== undefined) Object.assign(way, { door, w, porch, goal: porch?.foot ?? [door - 1, 0] });
  // Where the ground is open: over each flight, from right behind its head to the end of the ceiling, up to the walls beside it.
  way.open = way.top.map(({ q, wide, head }) => ({ s0: way.tail, s1: head, q0: q - wide / 2, q1: q + wide / 2 }));
  return way;
}

// The entrance of a way in the world, from where its station lies: { x, z, a }, as in shared/stations.js.
export function entranceOf(st, { spot, dir: [du, dv], from }) {
  const [s, q] = from(0, 0), [u, v] = spot(s, q), out = (a, c) => [st.tx * a - st.tz * c, st.tz * a + st.tx * c], [x, z] = out(u, v), [c, d] = out(-du, -dv);
  return { x: st.x + x, z: st.z + z, a: Math.atan2(d, c) };
}

// The openings of a way in the level floor, for its entrance: { x0, x1, z0, z1, drop }, down the stairs and to the right of whoever goes down. drop: so far below
// the street the ceiling ends there.
export function openingsOf({ open, house, street, tail, ceiling }) {
  return open.map(({ s0, s1, q0, q1 }) => {
    const [x1, z1] = house(s0, q0), [x0, z0] = house(s1, q1);
    return { x0, x1, z0, z1, drop: street - ceiling(tail) };
  });
}

// The one in the ground under them, around all of them and `more` metres wider: beside a head that lies further down the floor of the house hides it.
export function holeOf(way, more = EDGE) {
  const all = openingsOf(way), least = (k) => Math.min(...all.map((q) => q[k])) - more, most = (k) => Math.max(...all.map((q) => q[k])) + more;
  return { x0: least('x0'), x1: most('x1'), z0: least('z0'), z1: most('z1') };
}

// And from there on down to the hall, below the ground: in the same numbers, with the walls beside the stairs.
export function tunnelOf(way) {
  const sides = way.flights.flatMap(({ q, wide }) => [q - wide / 2, q + wide / 2]), [x1, z1] = way.house(0, Math.min(...sides)), [, z0] = way.house(0, Math.max(...sides));
  return { x0: holeOf(way).x1, x1, z0: z0 - WALL, z1: z1 + WALL };
}
