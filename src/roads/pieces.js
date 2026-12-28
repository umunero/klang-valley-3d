// The lanes of the jammed roads in one tile of the map, for the cars in the 3D city, see src/life/jam.js. Worked out in the background when the
// player comes near. Which streets these are stands in public/jams.txt, see streets.js.
//
// A street becomes short pieces, each for one way of driving, and each knows the one that comes after it. Where nothing comes after it, mostly at an
// underpass, which the map leaves out, the cars go down into the ground.

import { TILE } from '../../shared/geo.js';
import { LINK, ONEWAY, ROAD } from '../../shared/kinds.js';
import { clamp } from '../core/math.js';
import { bendsOf, columnSpots } from '../world/roads.js';
import { AGAINST, ALONG, BEYOND, BOTH, POINT, RISES, SINKS, WAY, ZIP } from './streets.js';

const LONGEST = 70; // metres of a piece
const BEND = 1.3, CORNER = 2.1; // radians: up to here a street goes on, up to here it turns off
const FORK = 1; // and where a road forks, both ways look about the same way
const CAR = 0.95; // half as wide as a car, and a little room
const BIKE = 1.3; // metres from the middle of a lane to a motorbike that rides beside the cars, at least
const NARROW = 2.55; // metres: beside a column and beside the other side of the road the lanes move together, but not more than this
const FACING = 2.7; // metres: so far apart are at least the middles of two lanes in which the cars come towards each other
const SHORE = 1.15; // metres from the middle of a lane to the edge of the road, at least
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
  const over = (a, on, b, to) => {
    if (on === to) return false;
    const from = outOf(a) + Math.PI, side = (w) => angle(from, w), end = side(inOf(on)), b0 = side(outOf(b) + Math.PI), b1 = side(inOf(to));
    const near = [b0, b1].some((s) => Math.abs(s) < 0.35 || Math.abs(angle(end, s)) < 0.35), within = (s) => (end > 0 ? s > 0 && s < end : s < 0 && s > end);
    return !near && within(b0) !== within(b1);
  };
  const exits = (w) => [w.next, w.other].filter(Boolean);
  // So many metres away from there, looking this way, one is beside both parts of the other road. The narrower the angle, the more it takes.
  const beside = (way, b, to) => Math.max(...[[outOf(b) + Math.PI, b.e], [inOf(to), to.e]].map(([its, e]) => (e.width / 2 + 2.5) / Math.max(0.5, Math.sin(Math.min(Math.PI / 2, Math.abs(angle(way, its)))))));
  for (const here of coming.values()) {
    for (const a of here) for (const b of here) for (const on of exits(a)) for (const to of exits(b)) {
      if (a === b || !over(a, on, b, to)) continue;
      a.gate ||= a.road !== b.road ? (a.road < b.road ? 1 : 2) : a.beyond !== b.beyond ? 1 + a.beyond : ways.indexOf(a) < ways.indexOf(b) ? 1 : 2;
      a.before = Math.max(a.before, beside(outOf(a) + Math.PI, b, to));
      a.after = Math.max(a.after, beside(inOf(on), b, to));
    }
  }
  // Two roads with two sides each cross at four places. Who has passed the first one does not stop at the second.
  for (const a of ways.filter((w) => w.gate)) for (const to of exits(a)) {
    if (!to.gate || to.long >= INSIDE) continue;
    a.after = Math.max(a.after, to.long + to.after);
    to.inside = true;
  }
  for (const a of ways) if (a.inside) a.gate = a.before = a.after = 0;

  const about = [], pts = [], spots = columnSpots(tile), lines = straights(ways);
  let pieces = 0;
  for (const way of ways) {
    way.parts = Math.max(1, Math.ceil(way.long / LONGEST));
    way.first = pieces;
    pieces += way.parts;
  }
  // Where two ways run together, the one from the left keeps to the lanes on the left. Where a road only gets more lanes or fewer, those go on that are
  // straight ahead, and if two answers are as good as each other, those that somebody drives in.
  const middle = ({ e }) => { const n = lanesOf(e), wide = e.width / Math.max(1, e.lanes); return e.width / 2 - (n - 0.5) * wide; }, bits = (n) => (1 << n) - 1;
  const used = (way) => {
    if (way.used) return way.used;
    const n = lanesOf(way.e);
    way.used = bits(n); // for a road that runs in a circle
    let own = 0;
    for (const w of coming.get(way.from) ?? []) for (const by of [w.next === way && skipTo(w, way), w.other === way && spareOf(w)]) if (by !== false) own |= by < 0 ? used(w) << -by : used(w) >> by;
    return (way.used = own & bits(n) || bits(n));
  };
  const spareOf = ({ e, other }) => Math.max(0, lanesOf(e) - lanesOf(other.e)); // the left one of a fork
  const skipTo = (way, to) => {
    if (!to || way.other) return 0;
    const n = lanesOf(way.e), m = lanesOf(to.e);
    if (to.into > 1) {
      const rival = coming.get(way.to).find((w) => w !== way && (w.next === to || w.other === to));
      return rival && angle(outOf(way), outOf(rival)) < 0 ? -Math.max(0, m - n) : 0;
    }
    let best = 0, least = Infinity;
    for (let by = Math.min(0, n - m); by <= Math.max(0, n - m); by++) {
      const on = (by < 0 ? used(way) << -by : used(way) >> by) & bits(m);
      let cost = Math.abs(middle(to) - by * (to.e.width / Math.max(1, to.e.lanes)) - middle(way)) + Math.abs(by) * 0.01;
      for (let k = 0; k < m; k++) if (on & (1 << k)) cost -= 0.1;
      if (cost < least) [best, least] = [by, cost];
    }
    return best;
  };
  for (const way of ways) {
    const { e, dir, long, parts, next, other } = way, lanes = lanesOf(e), wide = e.width / Math.max(1, e.lanes), right = e.width / 2 - lanes * wide;
    const line = lineOf(e, dir, parts, long, ground);
    for (let p = 0; p < parts; p++) {
      const last = p === parts - 1, part = line.slice(line.cuts[p], line.cuts[p + 1] + 1);
      const sort = (way.sort & BEYOND) | (p ? 0 : way.sort & RISES) | (last ? way.sort & SINKS : 0);
      const lack = lacking(lines, way, part, right + wide / 2, (e.width - wide) / 2), { lane, edge, closed } = around(spots, part, together(right, wide, lanes, lack));
      const brink = (room) => Math.max(BIKE, Math.min(lane / 2 - 0.25, room / 2)); // beside another road in the middle between both
      about.push(way.road, e.cls, lanes, closed, lane, edge, brink(lack.beside.left), brink(lack.beside.right), sort,
        last ? next?.first ?? -1 : way.first + p + 1, last ? skipTo(way, next) : 0,
        last ? other?.first ?? -1 : -1, last && other ? spareOf(way) : 0,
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

// The straight parts of all ways, in the direction of driving: start, direction, length, how high both ends are above the ground, how many lanes, and
// how far left of the middle line the middles of the first and of the last one are.
function straights(ways) {
  const out = [];
  for (const way of ways) {
    const { e, dir } = way, { pts, lift, n } = e, lanes = lanesOf(e), wide = e.width / Math.max(1, e.lanes), last = (e.width - wide) / 2;
    for (let k = 1, i = dir > 0 ? 0 : n - 1; k < n; k++, i += dir) {
      const j = i + dir, x = pts[i * 2], z = pts[i * 2 + 1], dx = pts[j * 2] - x, dz = pts[j * 2 + 1] - z, l = Math.hypot(dx, dz);
      if (l > 0.02) out.push({ way, x, z, dx: dx / l, dz: dz / l, l, ha: lift ? lift[i] : 0, hb: lift ? lift[j] : 0, lanes, first: last - (lanes - 1) * wide, last });
    }
  }
  return out;
}

// On the map the two sides of a big road are often closer together than their lanes need: then the asphalt of one lies on that of the other. So does that
// of two roads before they join. How many metres does the first lane of this part have to go to the left, and the last one to the right, so that nobody
// drives through the cars there? Both roads give way, the one with more lanes more. first, last: where these lanes are now. beside: metres between the
// middles of our first lane and of the closest one on its right after that, `left` as it is the lane that goes to the left. And of the last one on its left.
function lacking(lines, way, part, first, last) {
  const lanes = lanesOf(way.e), need = { left: 0, right: 0, beside: { left: Infinity, right: Infinity } };
  for (let k = 1; k < part.length; k++) {
    const a = part[k - 1], b = part[k], l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
    if (!(l > 0.02)) continue;
    for (const o of lines) {
      const same = dx * o.dx + dz * o.dz;
      if (o.way.e === way.e || Math.abs(same) < 0.93) continue;
      // For a fork see part() in lanes.js. Those that come after ours and before it are not beside it.
      if (same > 0 && (o.way.from === way.from || o.way.from === way.to || o.way.to === way.from)) continue;
      // Beside which part of ours does it run? It may come closer or go away there, so both ends are looked at.
      const from = (o.x - a.x) * dx + (o.z - a.z) * dz, to = from + same * o.l, start = Math.max(0, Math.min(from, to)), end = Math.min(l, Math.max(from, to));
      if (start > end) continue;
      for (const s of [start, end]) {
        if (same > 0 && o.way.to === way.to && way.long - a.s - s < ZIP) continue; // there everybody lets one in
        const t = (s - from) / (to - from), x = o.x + o.dx * o.l * t - a.x - dx * s, z = o.z + o.dz * o.l * t - a.z - dz * s, right = z * dx - x * dz;
        if (Math.abs(right) > 30 || Math.abs(a.h + ((b.h - a.h) * s) / l - o.ha - (o.hb - o.ha) * t) > 2 || (same < 0 && right < 0)) continue;
        const least = same < 0 ? FACING : NARROW, is = same < 0 ? right + first + o.first : right > 0 ? right + first - o.last : o.first - right - last;
        const side = right > 0 ? 'left' : 'right', both = lanes + o.lanes - 2;
        need[side] = Math.max(need[side], (least - is) * (both ? (lanes - 1) / both : 0.5));
        need.beside[side] = Math.min(need.beside[side], Math.max(is, least));
      }
    }
  }
  return need;
}

// The first lane goes so many metres to the left, and the last one to the right. The others share what is between them. If that is not enough for all,
// nobody drives in the lanes on that side.
function together(edge, lane, lanes, { left, right }) {
  const most = edge + lanes * lane, room = lanes - 1;
  if (left < 0.05 && right < 0.05) return { edge, lane, lanes, closed: 0 };
  let first = clamp(edge + lane / 2 + left, edge + SHORE, most - SHORE), last = clamp(most - lane / 2 - right, edge + SHORE, most - SHORE), gone = 0;
  if (!room) return { edge: (left > right ? first : last) - lane / 2, lane, lanes, closed: 0 };
  // On the free side they may go up to the edge of the road.
  if (left >= right) last = Math.max(last, Math.min(right > 0.05 ? last : most - SHORE, first + room * NARROW));
  else first = Math.min(first, Math.max(left > 0.05 ? first : edge + SHORE, last - room * NARROW));
  while (gone < room && last - first < (room - gone) * NARROW - 0.2) gone++;
  const wide = gone < room ? (last - first) / (room - gone) : lane, bits = (1 << gone) - 1;
  return left >= right ? { edge: first - (gone + 0.5) * wide, lane: wide, lanes, closed: bits } : { edge: first - wide / 2, lane: wide, lanes, closed: bits << (lanes - gone) };
}

// Some columns of viaducts stand on the road. The lanes move together to leave them room, and where that is not enough nobody drives in their lane.
// If they would close all lanes, none is closed. edge: metres from the middle line to the right edge of the lanes, less than 0 is right of it.
function around(spots, part, { edge, lane, lanes, closed: gone }) {
  const most = edge + lanes * lane;
  let from = edge, to = most, closed = gone;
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
  if (closed === gone || closed === (1 << lanes) - 1) return { lane, edge, closed: gone };
  return !gone && to - from >= NARROW * lanes ? { lane: (to - from) / lanes, edge: from, closed: 0 } : { lane, edge, closed };
}
