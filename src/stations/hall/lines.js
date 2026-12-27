// The lines that part a ticket hall below the ground: rows of ticket gates and fences, as the plan of the hall has them (see ../README.md). Each is
// a line on the floor, across the hall, { u, v0, v1 }, or along it, { v, u0, u1 }. Only numbers: the hall is built with them, and the planner
// finds the way through them.

import { gateRow } from '../../../shared/station.js';

// The line as a box without thickness: [u from, to, v from, to]. And only from where to where it goes.
export const boxOf = ({ u, v, u0 = u, u1 = u, v0 = v, v1 = v }) => [u0, u1, v0, v1];
export const endsOf = ({ v, u0, u1, v0, v1 }) => (v === undefined ? [v0, v1] : [u0, u1]);

// The place s along the line and a metres beside it.
export const spotAt = ({ u, v }, s, a = 0) => (v === undefined ? [u + a, s] : [s, v + a]);

// How far a place is from the line: below 0 on one side of it, above 0 on the other one. Past its ends it is not beside it.
export const besideOf = (g, u, v) => (g.v === undefined ? u - g.u : v - g.v);
export const within = (g, u, v) => (g.v === undefined ? v > g.v0 && v < g.v1 : u > g.u0 && u < g.u1);

// { posts, lanes }: where the machines of a row of gates stand and where one walks between them, along the row. A row in which not all of them are
// equally far from each other says it by itself.
export function lanesIn(row) {
  if (row.lanes) return row;
  const [v0, v1] = endsOf(row);
  return gateRow({ v0, v1 });
}

// How far two rooms reach into each other, along the hall and across it. 0: they touch there.
const overlap = (r, q) => [Math.min(r[1], q[1]) - Math.max(r[0], q[0]), Math.min(r[3], q[3]) - Math.max(r[2], q[2])];

// Does this line stand where two rooms touch?
export function between(g, r, q) {
  const [du, dv] = overlap(r, q);
  if (g.v === undefined) return du < 0.01 && Math.abs(g.u - Math.max(r[0], q[0])) < 1 && g.v0 < Math.min(r[3], q[3]) && g.v1 > Math.max(r[2], q[2]);
  return dv < 0.01 && Math.abs(g.v - Math.max(r[2], q[2])) < 1 && g.u0 < Math.min(r[1], q[1]) && g.u1 > Math.max(r[0], q[0]);
}

// A number for every room of a hall. Two rooms have the same one if one can walk from one to the other without passing gates or a fence.
// For that the lines have to stand where two rooms touch, and close that place from wall to wall.
export function areas({ rooms, gates = [], fences = [] }) {
  const lines = [...gates, ...fences], of = rooms.map((_, i) => i);
  const meet = (r, q) => { const [du, dv] = overlap(r, q); return Math.min(du, dv) > -0.01 && Math.max(du, dv) > 1 && !lines.some((g) => between(g, r, q)); };
  rooms.forEach((r, i) => rooms.slice(0, i).forEach((q, k) => {
    if (of[i] === of[k] || !meet(r, q)) return;
    const [from, to] = [of[i], of[k]];
    of.forEach((n, j) => { if (n === from) of[j] = to; });
  }));
  return of;
}
