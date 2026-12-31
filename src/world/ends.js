// Raised roads and footbridges that stop in the air. On the map nothing goes on there: a bridge was drawn only as far as it was known, or the way
// behind it is missing. They are looked for as soon as a tile is unpacked, so that what is drawn, what one bumps into and the guide all know the same:
//   - What is no bridge on the map lies on the ground where it ends. It was only too short to come down as gently as other ways do. Now it is steeper, or
//     a little longer. `bare`: a street gets no pavement there, with the same numbers as `shut`.
//   - A low bridge, over a ditch, comes down to the ground on its last metres. Not above the water: there it is a pier.
//   - What stops just in front of a house goes on to its wall.
//   - A crossing over a raised road, with nothing behind it, ends at the rail of that road.
//   - All others are shut: a rail stands across the end, see shut() in roads.js. `shut` of a way: 1 at its first point, 2 at its last one, 3 at both.
// An end at the wall of a house stays as it is. If nobody bumps into what one sees there, because the house hangs over the ground or is a covered footbridge,
// the end stops people without a rail: that is `stop`, with the same numbers. An end also stays as it is if it meets what the file of a station builds, see
// MEETS and mendEnds() in shared/links.js. If another way does not meet it there but only lies beside it, one gets on to that over a part of the breadth. So it is too where only
// a footpath or stairs go on from a road for cars, they are narrower. That is `part`, again with these numbers, and roads.js draws a rail across the rest.
// A tile knows only its own ways here. That is enough: ways are cut right at its border, and an end that lies there always goes on in the next tile.

import { TILE } from '../../shared/geo.js';
import { AREA, BRIDGE, ROAD, STYLE, ZEBRA } from '../../shared/kinds.js';
import { MEETS } from '../../shared/links.js';
import { holdsBack, standOf } from './buildings.js';
import { OVER, SHORT as UNSEEN } from './roads.js';

const BESIDE = 0.6; // metres: a way goes on as another one if it ends on that, or no further than this beside it
const SAME = 0.35, STEP = 0.55; // metres: and if that is no more than this higher or lower. The second one if both are above the ground: people get up a step like that
const BEHIND = 0.7; // the cosine of 45 degrees: a way within this angle straight behind the end is the one that leads to it
const LOW = 0.95; // metres: a low bridge is not higher. Those for people are 0.5 m high, those for cars 0.9 m
// The steepest ways down, see also tests/ramps.test.js: a footpath, stairs instead of it, stairs of the map (where steeper ones begin in the middle of a
// footbridge its rail does not open for them, see floorAt() in roads.js), a street, a motorway.
const RAMP = 0.35, STAIRS = 0.8, STEEP = 0.85, DRIVE = 0.178, FAST = 0.12;
const EASY = [0.17, 0.28]; // a low bridge comes down like this if it is long enough: for driving, for walking
const MORE = 1.5; // metres: if a way would only be a bit too steep, it gets so much longer than on the map
const BEFORE = 0.8; // metres that stay free then in front of a house
const CLOSE = 0.15; // metres: so close to its wall an end is at a house
const REACH = 4; // metres: and from so far away it goes on to it
const SLIT = 0.25; // metres: so much of the way may be open beside the corner of the house. Nobody gets through there
const RAIL = 0.3; // metres that the rails stand out at the sides
const SHORE = 2; // metres beyond the end: is there water?
const LEVEL = 1.2; // metres: ways that touch and whose heights differ by less belong together
const POST = 4.4; // metres: under a lower way stands no column, see placeColumns() in scripts/lib/site.mjs
const SHORT = 0.1; // metres: a way gets no new point so close to another one
const LANDING = 2; // metres: so much of it may lie on another way at its upper end

// Runs fn on every piece of a line that comes within `room` of a place: how far away it is, and which part of the piece comes before that point.
// from, to: only on these pieces, the last one does not count
export function around({ pts, n = pts.length / 2 }, x, z, room, fn, from = 1, to = n) {
  for (let i = from; i < to; i++) {
    const ax = pts[i * 2 - 2], az = pts[i * 2 - 1], dx = pts[i * 2] - ax, dz = pts[i * 2 + 1] - az, l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0, bx = ax + dx * t - x, bz = az + dz * t - z;
    if (Math.abs(bx) >= room || Math.abs(bz) >= room) continue; // most are far away, and hypot() takes long
    const far = Math.hypot(bx, bz);
    if (far < room && fn(far, i, t)) return true;
  }
  return false;
}

// Is it so short that it is not drawn? Then what lies at its two ends meets, see joints() in roads.js.
const tiny = ({ pts, n }) => {
  let long = 0;
  for (let i = 1; i < n; i++) long += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  return long < UNSEEN;
};

export const heightAt = ({ lift }, i, t) => (lift ? lift[i - 1] + (lift[i] - lift[i - 1]) * t : 0);

// How high a way is where it comes closest to a place, or null if it is not that close.
function heightOf(e, x, z, room) {
  let high = null, least = room;
  around(e, x, z, room, (far, i, t) => {
    if (far < least) [least, high] = [far, heightAt(e, i, t)];
  });
  return high;
}

export function holds(rings, x, z) {
  let odd = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
    }
  }
  return odd;
}

// How far it is from a place to the wall of a house, straight on in the direction dx, dz. 0: it is at the wall or in the house.
function toWall({ rings }, x, z, dx, dz) {
  if (holds(rings, x, z)) return 0;
  let least = Infinity;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (around({ pts: [r[j], r[j + 1], r[i], r[i + 1]] }, x, z, CLOSE, () => true)) return 0;
      const ex = r[i] - r[j], ez = r[i + 1] - r[j + 1], ax = r[j] - x, az = r[j + 1] - z, det = dx * ez - dz * ex;
      const metres = (ax * ez - az * ex) / det, along = (ax * dz - az * dx) / det;
      if (metres > 0 && metres < least && along >= 0 && along <= 1) least = metres;
    }
  }
  return least;
}

// The space that a line takes, with some room around it: does a place lie in it?
function boxOf(pts) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    x0 = Math.min(x0, pts[i]);
    x1 = Math.max(x1, pts[i]);
    z0 = Math.min(z0, pts[i + 1]);
    z1 = Math.max(z1, pts[i + 1]);
  }
  return (x, z, room) => x > x0 - room && x < x1 + room && z > z0 - room && z < z1 + room;
}

// The points of a way, from one of its ends on: x, z, h: how high, s: metres from that end.
function backFrom({ pts, lift, n }, last) {
  const out = [];
  let s = 0;
  for (let k = 0; k < n; k++) {
    const i = last ? n - 1 - k : k, x = pts[i * 2], z = pts[i * 2 + 1];
    if (k) s += Math.hypot(x - out[k - 1].x, z - out[k - 1].z);
    out.push({ x, z, h: lift[i], s });
  }
  return out;
}

// Gives the way other points, in the order of backFrom().
function put(e, points, last) {
  if (last) points.reverse();
  Object.assign(e, { n: points.length, pts: Float32Array.from(points.flatMap((p) => [p.x, p.z])), lift: Float32Array.from(points, (p) => p.h) });
}

// The place so many metres from the end
function placeAt(points, s) {
  let k = 1;
  while (k < points.length - 1 && points[k].s < s) k++;
  return between(points[k - 1], points[k], s);
}
function between(p, q, s) {
  const t = q.s > p.s ? Math.max(0, Math.min(1, (s - p.s) / (q.s - p.s))) : 0;
  return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, h: p.h + (q.h - p.h) * t, s };
}

// From the ground at its end a way rises as steeply as this, until it is as high as it was.
function rise(points, slope) {
  let k = 1;
  while (k < points.length - 1 && points[k].s * slope < points[k].h) k++;
  const p = points[k - 1], q = points[k], under = p.h - p.s * slope, over = q.s * slope - q.h, s = p.s + ((q.s - p.s) * under) / (under + over || 1);
  const top = over > 0 && s - p.s > SHORT && q.s - s > SHORT ? between(p, q, s) : null;
  for (let i = 0; i < k; i++) points[i].h = points[i].s * slope;
  if (top) points.splice(k, 0, top);
}

// Closes them all. Nothing is taken away, and no road for cars is added: the streets of the jams are known by their number, see src/roads/pieces.js.
// terrain: the heights of the land, to compare a way with the houses. Without it the land is flat.
export function closeEnds(tile, terrain = null) {
  const { ox, oz, roads, buildings } = tile, ends = [], boxed = (list) => list.map((e) => ({ e, box: boxOf(e.pts) }));
  const ground = terrain ? (x, z) => terrain.at(ox + x, oz + z) : () => 0;
  let raised = null, flat = null, houses = null, bits = null; // the ways in the air, those on the ground and the houses, each with its box, only made where they are needed. bits: the tiny ones, both ends

  // Is there water at a place, as the picture of the ground shows it? Later areas lie on top of earlier ones.
  const wet = (x, z) => {
    let water = tile.rivers.some((r) => around(r, x, z, r.width / 2, () => true));
    for (const { kind, rings } of tile.areas) if (kind >= AREA.water && holds(rings, x, z)) water = kind === AREA.water || kind === AREA.pool;
    return water;
  };

  // How many metres of a way can be made lower: up to the first other raised way that lies on it or, for driving, touches it, or to its other end. What it goes on
  // as behind that end does not count.
  const freeOf = (e, points, last) => {
    const end = points[points.length - 1], { x: px, z: pz } = points[points.length - 2], total = end.s - Math.max(0, last ? e.ta : e.tb), walk = e.cls > ROAD.service;
    for (let s = 0.5, k = 1; s < total; s += 0.5) {
      while (k < points.length - 1 && points[k].s < s) k++;
      const p = between(points[k - 1], points[k], s);
      const meets = ({ e: o, box }) => {
        const room = (e.width + o.width) / 2;
        return o !== e && box(p.x, p.z, room) && around(o, p.x, p.z, room, (far, i, t) => {
          const high = heightAt(o, i, t);
          if (high <= OVER || Math.abs(high - p.h) > LEVEL) return false;
          if ((i > 1 || t > 0) && (i < o.n - 1 || t < 1)) return far < (walk ? o.width / 2 : room);
          const x = o.pts[(i - 1 + t) * 2], z = o.pts[(i - 1 + t) * 2 + 1]; // it ends there
          return far < e.width / 2 && (x - end.x) * (end.x - px) + (z - end.z) * (end.z - pz) < -CLOSE * (end.s - points[points.length - 2].s);
        });
      };
      if (raised.some(meets)) return s;
    }
    return total;
  };

  // Is it on a raised road for cars there?
  const onRoad = ({ x, z, h }) => raised.some(({ e: o, box }) => o.cls <= ROAD.service && box(x, z, o.width / 2)
    && around(o, x, z, o.width / 2 - 0.2, (far, i, t) => Math.abs(heightAt(o, i, t) - h) < LEVEL));

  // What is to be done at one end: { on }: it goes on so many metres, to a house or, with { down }, only until it is on the ground. { down }: it comes down as
  // steeply as that, { stairs }: as stairs. { cut }: it ends so many metres before. { shut } and { stop }: see above. Or null
  const look = (e, last) => {
    const { pts, lift, n } = e, i = last ? n - 1 : 0, h = lift[i], x = pts[i * 2], z = pts[i * 2 + 1];
    const outside = (v) => v < 0.06 || v > TILE - 0.06;
    if (h <= OVER || (last ? e.tb : e.ta) > 0 || outside(x) || outside(z) || (e.meets ?? 0) & (last ? 2 : 1)) return null;
    if (pts[0] === pts[n * 2 - 2] && pts[1] === pts[n * 2 - 1]) return null; // a ring
    if (MEETS.some(([mx, mz]) => Math.hypot(ox + x - mx, oz + z - mz) < 0.2)) return null;
    const points = backFrom(e, last), before = points.find((p) => p.s > 0.3) ?? points[n - 1], l = Math.hypot(x - before.x, z - before.z) || 1;
    const dx = (x - before.x) / l, dz = (z - before.z) / l; // the way out
    raised ??= boxed(roads.filter((o) => o.lift && !tiny(o)));
    bits ??= roads.filter((o) => o.lift && tiny(o)).map(({ pts: p, n }) => [p[0], p[1], p[n * 2 - 2], p[n * 2 - 1]]);
    if (bits.some(([ax, az, bx, bz]) => (outside(ax) || outside(az) ? Math.hypot(bx - x, bz - z) : outside(bx) || outside(bz) ? Math.hypot(ax - x, az - z) : 1) < 0.1)) return null; // the last bit up to the border
    const drive = e.cls <= ROAD.service;
    let on = false, part = true; // does another way go on there? And only beside it, or from a road only a footpath?
    for (const { e: o, box } of h < SAME ? [...raised, ...(flat ??= boxed(roads.filter((o) => !o.lift)))] : raised) {
      const room = o.width / 2 + BESIDE;
      const goesOn = (far, k, t) => {
        const high = heightAt(o, k, t), at = (v) => o.pts[k * 2 - 2 + v] + (o.pts[k * 2 + v] - o.pts[k * 2 - 2 + v]) * t, ending = (k === 1 && !t) || (k === o.n - 1 && t === 1);
        if (Math.abs(high - h) >= (high > SAME ? STEP : SAME)) return false;
        if ((at(0) - x) * dx + (at(1) - z) * dz < -Math.max(CLOSE, BEHIND * far) && (ending || far >= o.width / 2)) return false; // it only leads here: this is the end of a short piece behind it
        if (drive ? o.cls <= ROAD.service : far < CLOSE && o.cls > ROAD.service) part = false;
        return true;
      };
      if (o !== e && box(x, z, room) && around(o, x, z, room, goesOn)) on = true;
    }
    if (on) return part ? { part } : null;

    houses ??= buildings.filter((b) => b.style !== STYLE.canopy || b.bridge).map((b) => ({ b, box: boxOf(b.rings[0]) }));
    // Those that have a wall at this height, or begin a step above it. On a hillside the roof of a house can lie below a way that is not as high above the ground
    // as the house.
    const y = ground(x, z) + h, close = houses.filter(({ box }) => box(x, z, REACH + e.width));
    const beside = close.filter(({ b }) => { const { top, bottom } = standOf(b, ground); return top > y + STEP && bottom < y + STEP; });
    if (beside.some(({ b }) => b.bridge && !toWall(b, x, z, dx, dz))) return { stop: true }; // at a covered footbridge that the map has as a house
    // From the middle and from both corners to the wall. If a corner is beside the house: from a bit further in
    const toHouse = (w, list = beside) => Math.min(Infinity, ...list.map(({ b }) => toWall(b, x - dz * w, z + dx * w, dx, dz)));
    const gaps = [-1, 1].map((side) => { const far = toHouse(side * (e.width / 2 + RAIL)); return far < REACH ? far : toHouse(side * (e.width / 2 - SLIT)); });
    const gap = Math.max(toHouse(0), ...gaps), inside = (far) => !outside(x + dx * far) && !outside(z + dz * far);
    const stop = gap < REACH && beside.some(({ b }) => !holdsBack(b) && !toWall(b, x + dx * gap, z + dz * gap, dx, dz));
    if (!gap) return stop ? { stop } : null;

    const bridge = e.flags & BRIDGE, walk = e.cls > ROAD.service;
    if ((!bridge || h <= LOW) && !wet(x + dx * SHORE, z + dz * SHORE)) {
      const free = freeOf(e, points, last), high = placeAt(points, free).h, slope = high / free;
      const most = e.cls === ROAD.steps ? STEEP : walk ? RAMP : e.cls <= ROAD.trunk && !bridge ? FAST : DRIVE;
      if (slope <= most) return { down: bridge ? Math.max(slope, EASY[+walk]) : slope };
      const stairs = walk && e.cls !== ROAD.steps && free > points[n - 1].s - LANDING && !(e.flags & ZEBRA); // the whole way: it cannot be a ramp and stairs
      if (stairs && slope <= STAIRS) return { down: slope, stairs };
      const down = stairs ? STAIRS : most, more = high / down - free, low = close.filter(({ b }) => holdsBack(b));
      if (more < MORE && inside(more) && [-1, 0, 1].every((side) => toHouse((side * e.width) / 2, low) > more + BEFORE)) return { on: more, down, stairs };
    }
    if (gap < REACH && inside(gap)) return { on: gap + 0.02, stop };
    // A crossing over a raised road: there is no pavement beside that, so it ends at the rail of the road
    if (e.flags & ZEBRA) for (let s = 0.2; s < points[n - 1].s; s += 0.2) if (onRoad(placeAt(points, s))) return { cut: s };
    return { shut: true };
  };

  for (const e of roads) {
    if (!e.lift || e.steel || e.made || tiny(e)) continue; // drawn or made by hand for a station, or not drawn at all
    for (const last of [false, true]) {
      const what = look(e, last);
      if (what) ends.push({ e, last, what });
    }
  }

  for (const { e, last, what: { down, stairs, on, cut, shut, stop, part } } of ends) {
    const old = { pts: e.pts, lift: e.lift, n: e.n }, bit = last ? 2 : 1;
    let points = backFrom(e, last);
    if (shut) e.shut = (e.shut ?? 0) | bit;
    if (stop) e.stop = (e.stop ?? 0) | bit;
    if (part) e.part = (e.part ?? 0) | bit;
    if (on) {
      const [end] = points, before = points.find((p) => p.s > 0.3) ?? points[points.length - 1], k = on / (Math.hypot(end.x - before.x, end.z - before.z) || 1);
      put(e, [{ x: end.x + (end.x - before.x) * k, z: end.z + (end.z - before.z) * k, h: end.h }, ...points], last);
      points = backFrom(e, last);
    }
    if (cut) put(e, [placeAt(points, cut), ...points.filter((p) => p.s > cut)], last);
    if (down === undefined) continue;
    rise(points, down);
    put(e, points, last);
    e.bare = (e.bare ?? 0) | bit;
    if (stairs) e.cls = ROAD.steps;
    follow(tile, old, e);
  }
  return tile;
}

// The columns under a way that is lower or higher now: they are as much shorter or longer, and where it is too low for one there is none.
export function follow(tile, old, e) {
  const c = tile.columns, list = []; // a new list: the old one belongs to the data of the map
  for (let i = 0; i < c.length; i += 6) {
    const x = c[i] / 10, z = c[i + 1] / 10, was = heightOf(old, x, z, 0.2), is = was === null ? null : heightOf(e, x, z, 0.2);
    const by = Math.abs((was ?? 0) - 1.1 - c[i + 2] / 10) < 2 ? was - is : 0; // else it carries another way
    if (Math.abs(by) < 0.05) list.push(...c.slice(i, i + 6));
    else if (is >= POST) list.push(c[i], c[i + 1], Math.round(c[i + 2] - by * 10), c[i + 3], c[i + 4], c[i + 5]);
  }
  if (list.length !== c.length || list.some((v, i) => v !== c[i])) tile.columns = list;
}

// Columns of footbridges that carry nothing. To keep a road below the bridge free they were put further along it, and some of them past its end.
export function clearColumns(tile) {
  const c = tile.columns, ways = tile.roads.filter((e) => e.lift), list = [];
  for (let i = 0; i < c.length; i += 6) {
    const x = c[i] / 10, z = c[i + 1] / 10, idle = c[i + 4] > 20 && c[i + 4] < 40 // so wide are ways on foot. Those of the monorail are narrower, and all others wider
      && !ways.some((e) => around(e, x, z, e.width / 2 + 0.6, (_, k, t) => heightAt(e, k, t) > c[i + 2] / 10));
    if (!idle) list.push(...c.slice(i, i + 6));
  }
  if (list.length < c.length) tile.columns = list;
}
