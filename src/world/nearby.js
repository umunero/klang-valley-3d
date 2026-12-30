// To ask all ways or all houses of a tile at every step would take long. So they are sorted once into squares of the map, and sorted() tells which ones may be near a place, and
// which of their pieces.

import { ROAD } from '../../shared/kinds.js';

const SQUARE = 32; // metres

export const walked = (e) => e.cls > ROAD.service; // is it a way on foot?
export const key = (x, z) => Math.round(x * 10) * 20000 + Math.round(z * 10); // the same for all points of a tile that lie at the same place

// Returns a function of x and z, and that a list: { e: a way or a house, from: the first one of its pieces, to: the one after the last }.
// lineOf: the points of one of them, roomOf: so many metres around it count, too
export function sorted(list, lineOf, roomOf) {
  const squares = new Map(), none = [], at = (v) => Math.floor(v / SQUARE);
  for (const e of list) for (let line = lineOf(e), room = roomOf(e), n = line.length / 2, from = 1; from < n;) {
    let x0 = line[from * 2 - 2], z0 = line[from * 2 - 1], x1 = x0, z1 = z0, to = from;
    // Some pieces together, up to about the size of a square. A house stays whole
    for (; to < n && (e.rings || (x1 - x0 < SQUARE && z1 - z0 < SQUARE)); to++) {
      const x = line[to * 2], z = line[to * 2 + 1];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    for (let x = at(x0 - room); x <= at(x1 + room); x++) for (let z = at(z0 - room); z <= at(z1 + room); z++) {
      const k = x * 4096 + z, there = squares.get(k), last = there?.[there.length - 1];
      if (last?.e === e) last.to = to;
      else if (there) there.push({ e, from, to });
      else squares.set(k, [{ e, from, to }]);
    }
    from = to;
  }
  return (x, z) => squares.get(at(x) * 4096 + at(z)) ?? none;
}

// The same for ways: with all of their breadth and so many metres beside them
export const lines = (list, room) => sorted(list, (e) => e.pts, (e) => e.width / 2 + room);
