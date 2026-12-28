// The lanes of the jammed roads in one tile of the map, for the cars in the 3D city, see src/life/jam.js. Worked out in the background when the
// player comes near. Which streets these are stands in public/jams.txt, see streets.js.
//
// A street becomes short pieces, each for one way of driving, and each knows the one that comes after it. Where nothing comes after it, mostly at an
// underpass, which the map leaves out, the cars go down into the ground.

import { TILE } from '../../shared/geo.js';
import { LINK, ONEWAY, ROAD } from '../../shared/kinds.js';
import { bendsOf, columnSpots } from '../world/roads.js';
import { AGAINST, ALONG, BEYOND, BOTH, POINT, RISES, SINKS, WAY } from './streets.js';

const LONGEST = 70; // metres of a piece
const BEND = 1.3, CORNER = 2.1; // radians: up to here a street goes on, up to here it turns off
const FORK = 1; // and where a road forks, both ways look about the same way
const CAR = 0.95; // half as wide as a car, and a little room
const NARROW = 2.55; // metres: beside a column the lanes move together, but not more than this
const INSIDE = 45; // metres between the two sides of a road, at most
const BORDER = 0.7; // metres to the edge of the tile: there the street goes on in the next one

export const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)); // from a to b, to the right is positive

export function lengthOf({ pts, n }) {
  let l = 0;
  for (let i = 1; i < n; i++) l += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  return l;
}

// Which way a street looks where somebody drives onto it or leaves it. dir: 1 along its points, -1 against them.
export function heading({ pts, n }, dir, atEnd) {
  const from = dir > 0 === atEnd ? n - 1 : 0, step = from ? -1 : 1, x = pts[from * 2], z = pts[from * 2 + 1];
  let i = from + step;
  while (i > 0 && i < n - 1 && Math.hypot(pts[i * 2] - x, pts[i * 2 + 1] - z) < 12) i += step;
  const a = Math.atan2(pts[i * 2 + 1] - z, pts[i * 2] - x);
  return atEnd ? a + Math.PI : a;
}

export const lanesOf = ({ flags, lanes }) => Math.max(1, flags & ONEWAY ? lanes : lanes >> 1); // for one way of driving

// How good a street is to go on, the lower the better. turn: radians between them. same: it is the same road.
export const costOf = (from, to, turn, same) => Math.abs(turn) + (Math.abs(turn) > BEND ? 1 : 0) + Math.max(0, to.cls - from.cls) * 0.15
  + (to.flags & LINK ? 0.1 : 0) + Math.max(0, lanesOf(from) - lanesOf(to)) * 0.1 - (same ? 2 : 0);

// tile: see decode() in tile.js. plan: what readStreets() says about it. ground: its height, asked in metres of the tile.
// Gives null, or { about, pts }: what WORDS in streets.js says for every piece, and the points of all of them in metres of the world.
export function jamPieces(tile, { count, ways: list }, ground) {
  const streets = tile.roads.filter((e) => e.cls <= ROAD.street), ways = [], leaving = new Map(), coming = new Map();
  if (streets.length !== count) return null; // jams.txt was made for another map
  const put = (map, at, way) => (map.has(at) ? map.get(at).push(way) : map.set(at, [way]));
  const add = (e, dir, road, beyond) => {
    const way = { e, dir, road, beyond, from: dir > 0 ? e.a : e.b, to: dir > 0 ? e.b : e.a, next: null, other: null, into: 0, gate: 0, before: 0, after: 0, long: lengthOf(e), sort: beyond ? BEYOND : 0 };
    ways.push(way);
    put(leaving, way.from, way);
    put(coming, way.to, way);
  };
  for (let i = 0; i < list.length; i += WAY) {
    const e = streets[list[i]], dir = list[i + 1];
    if (dir !== AGAINST) add(e, ALONG, list[i + 2], list[i + 3] > 0);
    if (dir === AGAINST || (dir === BOTH && !(e.flags & ONEWAY))) add(e, AGAINST, list[i + 2], list[i + 3] > 0);
  }

  const inOf = (w) => heading(w.e, w.dir, false), outOf = (w) => heading(w.e, w.dir, true);
  const atBorder = ({ e, dir }, back) => {
    const i = dir > 0 === back ? 0 : e.n - 1, x = e.pts[i * 2], z = e.pts[i * 2 + 1];
    return Math.min(x, z) < BORDER || Math.max(x, z) > TILE - BORDER;
  };
  // Where a road forks, `next` is the part on the right.
  const fork = (way, to) => {
    if (angle(inOf(way.next), inOf(to)) > 0) [way.next, way.other] = [to, way.next];
    else way.other = to;
    to.into++;
  };
  for (const way of ways) {
    const own = outOf(way), found = [];
    for (const to of leaving.get(way.to) ?? []) {
      const turn = angle(own, inOf(to));
      if (to.e !== way.e && Math.abs(turn) < CORNER) found.push({ to, turn, cost: costOf(way.e, to.e, turn, to.road === way.road && !to.beyond) });
    }
    if (!found.length) continue;
    const first = found.reduce((a, b) => (b.cost < a.cost ? b : a)).to;
    way.next = first;
    first.into++;
    const second = found.find(({ to, turn }) => to !== first && to.road === first.road && !to.beyond && !first.beyond && Math.abs(turn) < FORK);
    if (second) fork(way, second.to);
  }
  // A way that nobody leads to gets a part of the cars that pass its start.
  for (const way of ways) {
    if (way.into || atBorder(way, true)) continue;
    const own = inOf(way), turn = (w) => Math.abs(angle(outOf(w), own));
    const from = (coming.get(way.from) ?? []).filter((w) => w.e !== way.e && !w.other && turn(w) < CORNER).sort((a, b) => turn(a) - turn(b))[0];
    if (from?.next) fork(from, way);
    else if (from) {
      from.next = way;
      way.into++;
    } else way.sort |= RISES;
  }
  for (const way of ways) if (!way.next && !atBorder(way, false)) way.sort |= SINKS;

  // Where two of them cross on the same level, the cars go in turns: `gate` says in which one, `before` how many metres before the end they stop, and
  // `after` how many metres behind the end the crossing is over.
  for (const here of coming.values()) {
    for (const a of here) for (const b of here) {
      if (a === b || !a.next || !b.next || a.next === b.next || a.gate) continue;
      const from = outOf(a) + Math.PI, side = (w) => angle(from, w), end = side(inOf(a.next)), b0 = side(outOf(b) + Math.PI), b1 = side(inOf(b.next));
      const near = [b0, b1].some((s) => Math.abs(s) < 0.35 || Math.abs(angle(end, s)) < 0.35), within = (s) => (end > 0 ? s > 0 && s < end : s < 0 && s > end);
      if (near || within(b0) === within(b1)) continue;
      a.gate = a.road !== b.road ? (a.road < b.road ? 1 : 2) : a.beyond !== b.beyond ? 1 + a.beyond : ways.indexOf(a) < ways.indexOf(b) ? 1 : 2;
      a.before = a.after = b.e.width / 2 + 2.5;
    }
  }
  // Two roads with two sides each cross at four places. Who has passed the first one does not stop at the second.
  for (const a of ways.filter((w) => w.gate && w.next.gate && w.next.long < INSIDE)) {
    a.after = a.next.long + a.next.before;
    a.next.inside = true;
  }
  for (const a of ways) if (a.inside) a.gate = a.before = a.after = 0;

  const about = [], pts = [], spots = columnSpots(tile);
  let pieces = 0;
  for (const way of ways) {
    way.parts = Math.max(1, Math.ceil(way.long / LONGEST));
    way.first = pieces;
    pieces += way.parts;
  }
  // Where two ways run together, the one from the left keeps to the lanes on the left.
  const skipTo = (way, to) => {
    if (!to || to.into < 2) return 0;
    const own = outOf(way), rival = coming.get(way.to).find((w) => w !== way && (w.next === to || w.other === to));
    return rival && angle(own, outOf(rival)) < 0 ? -Math.max(0, lanesOf(to.e) - lanesOf(way.e)) : 0;
  };
  for (const way of ways) {
    const { e, dir, long, parts, next, other } = way, lanes = lanesOf(e), wide = e.width / Math.max(1, e.lanes), right = e.width / 2 - lanes * wide;
    const line = lineOf(e, dir, parts, long, ground);
    for (let p = 0; p < parts; p++) {
      const last = p === parts - 1, part = line.slice(line.cuts[p], line.cuts[p + 1] + 1);
      const sort = (way.sort & BEYOND) | (p ? 0 : way.sort & RISES) | (last ? way.sort & SINKS : 0);
      const { lane, edge, closed } = beside(spots, part, right, wide, lanes);
      about.push(way.road, e.cls, lanes, closed, lane, edge, sort,
        last ? next?.first ?? -1 : way.first + p + 1, last ? skipTo(way, next) : 0,
        last ? other?.first ?? -1 : -1, last && other ? Math.max(0, lanes - lanesOf(other.e)) : 0, // the left one of a fork
        last ? way.gate : 0, last ? way.before : 0, last ? way.after : 0, pts.length / POINT, part.length);
      for (const { x, y, z, tilt } of part) pts.push(tile.ox + x, y, tile.oz + z, tilt);
    }
  }
  return { about: Float32Array.from(about), pts: Float32Array.from(pts) };
}

// The points of a way in the direction of driving. They lie on the road as roads.js draws it: a road on the ground follows it on both sides, a raised
// one is level from side to side. parts: into so many it is cut, cuts: where each of them begins.
function lineOf({ pts, lift, n, width }, dir, parts, long, ground) {
  const line = [], half = width / 2, bends = [];
  const put = (x, z, h, dx, dz, s) => {
    const l = Math.hypot(dx, dz) || 1, sx = (dz / l) * half, sz = (-dx / l) * half, raised = h > 0.02;
    const a = raised ? 0 : ground(x + sx, z + sz), b = raised ? 0 : ground(x - sx, z - sz);
    line.push({ x, y: raised ? ground(x, z) + h : (a + b) / 2, z, tilt: (a - b) / width, h: raised ? h : 0, s });
  };
  let run = 0;
  for (let k = 1, i = dir > 0 ? 0 : n - 1; k < n; k++, i += dir) {
    const j = i + dir, ax = pts[i * 2], az = pts[i * 2 + 1], dx = pts[j * 2] - ax, dz = pts[j * 2 + 1] - az, l = Math.hypot(dx, dz);
    const ha = lift ? lift[i] : 0, hb = lift ? lift[j] : 0;
    if (!line.length) put(ax, az, ha, dx, dz, 0);
    if (l < 0.02) continue;
    bends.length = 0;
    if (ha < 0.02 || hb < 0.02 || l > 20) bendsOf(ax, az, ax + dx, az + dz, 0, 1, bends).sort((p, q) => p - q);
    bends.push(1);
    for (const t of bends) if (run + l * t - line[line.length - 1].s > 0.05 || (t === 1 && k === n - 1)) put(ax + dx * t, az + dz * t, ha + (hb - ha) * t, dx, dz, run + l * t);
    run += l;
  }
  const out = [line[0]], cuts = [0];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    for (let to; cuts.length < parts && (to = (long * cuts.length) / parts) < b.s - 0.01; ) {
      const t = (to - a.s) / (b.s - a.s), mix = (key) => a[key] + (b[key] - a[key]) * t;
      out.push({ x: mix('x'), y: mix('y'), z: mix('z'), tilt: mix('tilt'), h: mix('h'), s: to });
      cuts.push(out.length - 1);
    }
    out.push(b);
  }
  cuts.push(out.length - 1);
  return Object.assign(out, { cuts });
}

// Some columns of viaducts stand on the road. The lanes move together to leave them room, and where that is not enough nobody drives in their lane.
// If they would close all lanes, none is closed. edge: metres from the middle line to the right edge of the lanes, less than 0 is right of it.
function beside(spots, part, edge, lane, lanes) {
  const most = edge + lanes * lane;
  let from = edge, to = most, closed = 0;
  for (let i = 0; i < spots.length; i += 3) {
    const x = spots[i], z = spots[i + 1], r = spots[i + 2] + CAR;
    for (let k = 1; k < part.length; k++) {
      const a = part[k - 1], b = part[k], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
      if (!l || a.h > 1.5 || b.h > 1.5) continue;
      const along = ((x - a.x) * dx + (z - a.z) * dz) / l, left = ((x - a.x) * dz - (z - a.z) * dx) / l;
      if (along < -r || along > l + r || left < edge - r || left > most + r) continue;
      if (left * 2 < edge + most) from = Math.max(from, left + spots[i + 2] + 0.2);
      else to = Math.min(to, left - spots[i + 2] - 0.2);
      for (let q = 0; q < lanes; q++) if (Math.abs(left - edge - (q + 0.5) * lane) < r) closed |= 1 << q;
    }
  }
  if (!closed || closed === (1 << lanes) - 1) return { lane, edge, closed: 0 };
  return to - from >= NARROW * lanes ? { lane: (to - from) / lanes, edge: from, closed: 0 } : { lane, edge, closed };
}
