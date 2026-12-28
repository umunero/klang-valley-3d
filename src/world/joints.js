// The map divides a street into pieces. Where exactly two of them meet and neither stays back for a junction, the street goes on from one to
// the other, often at an angle. If both ended square there, a wedge of grass would lie in the road at the outside of the bend. So they end at
// a slant, both on the same line in the middle between their directions, as at a bend within a piece: see trace() in roads.js.

import { ROAD } from '../../shared/kinds.js';

// Metres: a shorter piece has no direction of its own. There are some at the borders of the tiles. The points of the map lie 0.1 m apart, and no
// two of them exactly this far: so both tiles agree on what is a stub.
export const STUB = 0.35;
export const NARROWS = 6; // metres: a piece that is less wide than the one before it begins as wide, and has its own width after so many at the latest
export const LEAST = 0.6; // metres: so much of a piece is drawn at least, however far it stays back for a junction
const NONE = [null, null];
export const SHARP = 1.5; // from this `bend` on, about 113°, the corner between two slants would stick out like the tip of an arrow

// Gives for every piece of a road for cars those that go on from it, [at its start, at its end], each as { e, end }: the other piece, and
// which of its ends is there, 0 its start or 1 its end. null: there is a junction, or the road ends. The nodes of the map have the same
// numbers in all tiles, so a street also goes on at the border of a tile.
export function partners(tile) {
  const nodes = new Map(), out = new Map();
  for (const e of [...tile.roads, ...(tile.beyond?.roads ?? [])]) {
    if (e.cls > ROAD.service) continue;
    for (const end of [0, 1]) {
      const node = end ? e.b : e.a, there = nodes.get(node);
      if (node < 0) continue;
      if (there) there.push({ e, end });
      else nodes.set(node, [{ e, end }]);
    }
  }
  for (const there of nodes.values()) {
    if (there.length !== 2 || there.some(({ e, end }) => (end ? e.tb : e.ta) > 0)) continue;
    there.forEach(({ e, end }, i) => {
      if (!out.has(e)) out.set(e, [null, null]);
      out.get(e)[end] = there[1 - i];
    });
  }
  return out;
}

// The direction [x, z] in which a line leads away from its start (end 0) or its end (end 1). null: it is only a stub.
export function away({ pts, n }, end) {
  let way = null, total = 0;
  for (let i = 1; i < n; i++) {
    const at = end ? n - 1 - i : i, before = end ? at + 1 : at - 1, from = end ? n - 1 : 0;
    const dx = pts[at * 2] - pts[from * 2], dz = pts[at * 2 + 1] - pts[from * 2 + 1], l = Math.hypot(dx, dz);
    if (!way && l > 0.05) way = [dx / l, dz / l];
    total += Math.hypot(pts[at * 2] - pts[before * 2], pts[at * 2 + 1] - pts[before * 2 + 1]);
    if (total >= STUB) return way;
  }
  return null;
}

// Is a piece at least so many metres long, as it is drawn?
function reaches({ pts, n, ta, tb }, metres) {
  let rest = metres > LEAST ? metres + ta + tb : metres;
  for (let i = 1; i < n && rest > 0; i++) rest -= Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  return rest <= 0;
}

// How a street goes on from the pieces of a tile: gives a function that tells for a piece [at its start, at its end] either null or
//   mates: the piece that goes on from there, and those after it as long as they are only stubs. last: the last of them, as { e, end }
//   own, way: the directions [x, z] in which this piece and the street behind the joint lead away from there. own is null for a stub.
//   bend: the tangent of half the angle between the two. By so much for each metre of half its width the corner at the outside of the bend
//     reaches further than a square end would, and the one at the inside less far.
//   sharp: the street turns back. Then both end square, and the corner between them gets round.
//   tight: one of the two is too short to cover what the slant takes away from the other one at the inside of the bend, and ends square behind
//     that. So both end square at the inside.
// drawn: gives the line of a piece as it is drawn, if that has fewer points than on the map.
export function joints(tile, drawn = (e) => e) {
  const next = partners(tile);
  const at = (e, end) => {
    const mates = [];
    let way = null, last = null;
    for (let q = next.get(e)[end]; q && !way && mates.length < 4; q = next.get(q.e)[1 - q.end]) {
      last = q;
      mates.push(q.e);
      way = away(drawn(q.e), q.end);
    }
    const own = last && away(drawn(e), end);
    if (!way && !own) return null;
    way ??= [-own[0], -own[1]];
    const cos = own ? -(own[0] * way[0] + own[1] * way[1]) : 1, bend = Math.sqrt(Math.max(0, 1 - cos) / Math.max(1e-9, 1 + cos));
    return { mates, own, way, bend, sharp: bend > SHARP, tight: false, last };
  };
  const slants = (e, end) => at(e, end)?.sharp === false;
  return (e) => (next.has(e) ? [0, 1].map((end) => {
    const joint = at(e, end);
    if (joint?.sharp === false) {
      const { e: other, end: there } = joint.last, metres = (joint.bend * Math.max(e.width, other.width)) / 2;
      joint.tight = (!reaches(drawn(e), metres) && !slants(e, 1 - end)) || (!reaches(drawn(other), metres) && !slants(other, 1 - there));
    }
    return joint;
  }) : NONE);
}
