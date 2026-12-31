// Finds a way on foot along streets and paths, like the line of a car's navigation, and across open
// ground where that saves a lot. Runs in the background helper, see make.js. All in world metres.

import { AREA, COVERED, ONEWAY, ROAD } from '../../shared/kinds.js';
import { clamp } from '../core/math.js';
import { OVER, columnSpots, solidOf } from './roads.js';
import { shoresOf } from './shores.js';

const STEP = 16; // longest piece between two points of the net
const REACH = 45; // how far away from the start and the goal the net is joined
const WALL = 400; // a wall between a place and the street beside it counts as so many metres more
const STOP = 250; // the same for a motorway or a river without a bridge
const FIELD = 10; // side of the squares open ground is divided into
const OPEN = 1.9; // how long a metre feels there
const APART = 20; // metres between two points of the finished way
const CLIMB = 1.5; // every metre up or down feels as long as so many metres more: nobody goes up stairs and down again to save a few steps
const CELL = 14;
const LOW = OVER; // a path this much above the ground can only be left at its ends
const STEP_UP = 0.55; // people get up a step as high as this, see walk() in src/life/player.js

// How long a metre feels on each kind of road, compared with a quiet street.
const COST = {
  [ROAD.motorway]: 9, [ROAD.trunk]: 2.4, [ROAD.primary]: 1.25, [ROAD.secondary]: 1.15, [ROAD.tertiary]: 1.05, [ROAD.street]: 1,
  [ROAD.service]: 1.05, [ROAD.plaza]: 1, [ROAD.path]: 1, [ROAD.steps]: 1.2, [ROAD.track]: 1.25,
};

// Lines that stand in the way, found quickly by place.
class Lines {
  constructor() {
    this.cells = new Map();
  }

  add(ax, az, bx, bz) {
    this.each(ax, az, bx, bz, (key) => {
      if (!this.cells.has(key)) this.cells.set(key, []);
      this.cells.get(key).push(ax, az, bx, bz);
    });
  }

  // Runs through the cells around a line until run says true.
  each(ax, az, bx, bz, run) {
    const x1 = Math.floor(Math.max(ax, bx) / CELL), z0 = Math.floor(Math.min(az, bz) / CELL), z1 = Math.floor(Math.max(az, bz) / CELL);
    for (let cx = Math.floor(Math.min(ax, bx) / CELL); cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) if (run(cx * 100000 + cz)) return true;
    return false;
  }

  // Does the way from a to b meet one of them? fromRight: count only those that it comes to from their right side.
  crossed(ax, az, bx, bz, fromRight = false) {
    return this.each(ax, az, bx, bz, (key) => {
      const list = this.cells.get(key);
      if (list) for (let i = 0; i < list.length; i += 4) if (meet(ax, az, bx, bz, list[i], list[i + 1], list[i + 2], list[i + 3]) && (!fromRight || side(list[i], list[i + 1], list[i + 2], list[i + 3], ax, az) > 0)) return true;
      return false;
    });
  }
}

const side = (ax, az, bx, bz, x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax);
function meet(ax, az, bx, bz, cx, cz, dx, dz) {
  return side(ax, az, bx, bz, cx, cz) > 0 !== side(ax, az, bx, bz, dx, dz) > 0 && side(cx, cz, dx, dz, ax, az) > 0 !== side(cx, cz, dx, dz, bx, bz) > 0;
}

// Streets and paths as points with links between them.
class Net {
  constructor(walls) {
    this.walls = walls;
    this.at = new Map(); // place -> number of the point
    this.x = [];
    this.z = [];
    this.lift = [];
    this.links = []; // for each point: other point, cost, road, other point, ...
    this.ends = new Set(); // points where a low bridge begins or ends
  }

  point(x, z, lift) {
    const key = ((Math.round(x * 10) + 5e5) * 7e5 + Math.round(z * 10) + 2e5) * 64 + clamp(Math.round(lift / 2), 0, 63);
    let i = this.at.get(key);
    if (i === undefined) {
      this.at.set(key, (i = this.x.length));
      this.x.push(x);
      this.z.push(z);
      this.lift.push(lift);
      this.links.push([]);
    }
    return i;
  }

  // road and back: what it is like in both directions.
  link(a, b, factor, road, back = road) {
    if (a === b) return;
    const { x, z } = this;
    // Only a bridge leads over a wall.
    if ((this.lift[a] < 2 || this.lift[b] < 2) && this.walls.crossed(x[a], z[a], x[b], z[b])) return;
    const cost = Math.hypot(x[a] - x[b], z[a] - z[b]) * factor + Math.abs(this.lift[a] - this.lift[b]) * CLIMB;
    this.links[a].push(b, cost, road);
    this.links[b].push(a, cost, back);
  }

  road(tile, e, box) {
    const { pts, n, lift } = e, factor = COST[e.cls] * (lift ? 1.4 : 1);
    // Cars keep to the left, so a one-way road has its kerb on the left.
    const big = e.cls >= ROAD.primary && e.cls <= ROAD.tertiary, half = e.width / 2;
    const road = big ? { half, left: !!(e.flags & ONEWAY) } : null, back = big ? { half, left: false } : null;
    let last = -1;
    for (let i = 0; i < n; i++) {
      const x = tile.ox + pts[i * 2], z = tile.oz + pts[i * 2 + 1], h = lift ? lift[i] : 0;
      if (i && last >= 0) {
        // Long pieces get points in between, where a way can join them.
        const ax = this.x[last], az = this.z[last], ah = this.lift[last], parts = Math.ceil(Math.hypot(x - ax, z - az) / STEP);
        for (let k = 1; k < parts; k++) {
          const q = k / parts, bx = ax + (x - ax) * q, bz = az + (z - az) * q;
          if (!inside(box, bx, bz)) break; // out there nobody knows the buildings
          const between = this.point(bx, bz, ah + (h - ah) * q);
          this.link(last, between, factor, road, back);
          last = between;
        }
      }
      const here = inside(box, x, z) ? this.point(x, z, h) : -1;
      if (here >= 0 && last >= 0) this.link(last, here, factor, road, back);
      if (here >= 0 && (!i || i === n - 1) && low(e)) this.ends.add(here);
      last = here;
    }
  }
}

const low = (e) => e.cls > ROAD.service && !!e.lift && Math.max(...e.lift) < 2; // a low footbridge
const closed = (e) => e.flags & COVERED && !low(e); // other ways with a roof may lead through houses

const inside = (box, x, z) => x >= box.x0 && x <= box.x1 && z >= box.z0 && z <= box.z1;

// Does a building stand on the ground, so that nobody walks through below it?
const blocks = (b) => b.min < 2.2 && b.h > 0.6;

// Is a part of an outline, or what is in it, so close to a place that a way could begin there?
function close(tile, r, { x, z }) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < r.length; i += 2) {
    x0 = Math.min(x0, r[i]);
    x1 = Math.max(x1, r[i]);
    z0 = Math.min(z0, r[i + 1]);
    z1 = Math.max(z1, r[i + 1]);
  }
  return x > tile.ox + x0 - REACH && x < tile.ox + x1 + REACH && z > tile.oz + z0 - REACH && z < tile.oz + z1 + REACH;
}

function within(r, x, z) {
  let odd = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
  }
  return odd;
}

// Finds the cheapest way over streets and open ground to one of the goals. Open ground is a field of
// squares; only those the search comes to are looked at. Returns the points { x, z, lift, i } with i for a
// point of the net.
// indoors: is a place in a building close to the start? shores: the edges of water, which is on the left of each.
function search(net, box, stops, ramps, shores, from, goals, indoors) {
  const n = net.x.length, cols = Math.ceil((box.x1 - box.x0) / FIELD) + 1, rows = Math.ceil((box.z1 - box.z0) / FIELD) + 1;
  const GOAL = n + cols * rows, cost = new Float64Array(GOAL + 1).fill(Infinity), before = new Int32Array(GOAL + 1).fill(-1), done = new Uint8Array(GOAL + 1);
  const X = (p) => (p < n ? net.x[p] : box.x0 + (((p - n) % cols) + 0.5) * FIELD);
  const Z = (p) => (p < n ? net.z[p] : box.z0 + (Math.floor((p - n) / cols) + 0.5) * FIELD);
  const away = (p) => goals.reduce((least, g) => Math.min(least, Math.hypot(X(p) - g.x, Z(p) - g.z)), Infinity);
  const square = (x, z) => clamp(Math.floor((z - box.z0) / FIELD), 0, rows - 1) * cols + clamp(Math.floor((x - box.x0) / FIELD), 0, cols - 1);
  const solid = (ax, az, bx, bz) => net.walls.crossed(ax, az, bx, bz) || ramps.crossed(ax, az, bx, bz);
  const free = (ax, az, bx, bz) => !solid(ax, az, bx, bz) && !stops.crossed(ax, az, bx, bz);
  // The points of the net on the ground in each square: the first one, and after each point the next.
  const first = new Int32Array(cols * rows).fill(-1), next = new Int32Array(n).fill(-1);
  for (let p = 0; p < n; p++) {
    if (net.lift[p] > LOW) continue;
    const q = square(net.x[p], net.z[p]);
    next[p] = first[q];
    first[q] = p;
  }

  // Low bridges often end on open ground, on stairs of one step or without any. One gets there from all squares around: the middle
  // of its own square may lie behind a rail.
  const feet = new Map(), beside = new Map(); // point -> squares, square -> points
  for (const p of net.ends) {
    if (net.lift[p] > (net.links[p].length > 3 ? LOW : STEP_UP)) continue;
    const q = square(net.x[p], net.z[p]), cx = q % cols, cz = Math.floor(q / cols), list = [];
    for (let z = Math.max(0, cz - 1); z <= Math.min(rows - 1, cz + 1); z++) for (let x = Math.max(0, cx - 1); x <= Math.min(cols - 1, cx + 1); x++) list.push(z * cols + x);
    feet.set(p, list);
    for (const s of list) beside.set(s, [...(beside.get(s) ?? []), p]);
  }

  const heap = [], rank = []; // points and what they cost with the rest of the way, the lowest first
  const push = (p, r) => {
    let i = heap.length;
    while (i) {
      const up = (i - 1) >> 1;
      if (rank[up] <= r) break;
      heap[i] = heap[up];
      rank[i] = rank[up];
      i = up;
    }
    heap[i] = p;
    rank[i] = r;
  };
  const pop = () => {
    const top = heap[0], p = heap.pop(), r = rank.pop(), size = heap.length;
    if (!size) return top;
    let i = 0;
    for (;;) {
      let k = i * 2 + 1;
      if (k >= size) break;
      if (k + 1 < size && rank[k + 1] < rank[k]) k++;
      if (rank[k] >= r) break;
      heap[i] = heap[k];
      rank[i] = rank[k];
      i = k;
    }
    heap[i] = p;
    rank[i] = r;
    return top;
  };
  const reach = (p, c, last) => {
    if (c >= cost[p]) return;
    cost[p] = c;
    before[p] = last;
    push(p, c + (p === GOAL ? 0 : away(p)));
  };

  // Over open ground.
  const cross = (p, q, d) => {
    const c = cost[p] + d * OPEN;
    if (c >= cost[q] || solid(X(p), Z(p), X(q), Z(q))) return;
    reach(q, c + (stops.crossed(X(p), Z(p), X(q), Z(q)) ? STOP : 0), p);
  };

  // Everything near a place, with what it costs to get there, or from there to the place. A wall between them is possible, but dear:
  // the middle of a house is behind one. Water is not: one only gets out of it.
  const around = (place, there = false) => {
    const out = [], reachable = (p) => {
      const x = X(p), z = Z(p), d = Math.hypot(x - place.x, z - place.z);
      if (d >= REACH || (there ? shores.crossed(x, z, place.x, place.z, true) : shores.crossed(place.x, place.z, x, z, true))) return;
      out.push([p, free(place.x, place.z, x, z) ? d * 1.3 : d * 2.5 + WALL]);
    };
    const r = Math.ceil(REACH / FIELD), at = square(place.x, place.z), cx = at % cols, cz = Math.floor(at / cols);
    for (let z = Math.max(0, cz - r); z <= Math.min(rows - 1, cz + r); z++) {
      for (let x = Math.max(0, cx - r); x <= Math.min(cols - 1, cx + r); x++) {
        const q = z * cols + x;
        reachable(n + q);
        for (let p = first[q]; p >= 0; p = next[p]) reachable(p);
      }
    }
    // Somebody on a low bridge can also walk on between its rails.
    if (place.lift > LOW) {
      for (let p = 0; p < n; p++) {
        const d = Math.hypot(X(p) - place.x, Z(p) - place.z);
        if (d < REACH && net.lift[p] > LOW && net.lift[p] < 2 && !solid(place.x, place.z, X(p), Z(p))) out.push([p, d * 1.3]);
      }
    }
    return out;
  };
  // Somebody on a bridge starts from its closest points.
  const above = (place) => {
    const out = [];
    if (place.lift > 0.6) {
      for (let p = 0; p < n; p++) {
        const d = Math.hypot(net.x[p] - place.x, net.z[p] - place.z), dh = Math.abs(net.lift[p] - place.lift);
        if (d < 25 && dh < 0.8 + d * 0.65) out.push([p, d * 1.3 + dh * 2]);
      }
    }
    return out;
  };
  const ends = new Map(); // point -> cost of the rest, and which goal that is
  goals.forEach((g, k) => {
    for (const [p, c] of around(g, true)) if (!(ends.get(p)?.[0] <= c + (g.more ?? 0))) ends.set(p, [c + (g.more ?? 0), k]);
  });
  let closest = -1, least = Infinity; // in case there is no way in, as with a big mall
  // Who stands in front of a big mall cannot begin with a step through its wall: inside is open ground up to the middle of it.
  const up = above(from), out = indoors(from.x, from.z);
  for (const [p, c] of up.length ? up : around(from)) if (c < WALL || out || !indoors(X(p), Z(p))) reach(p, c, -1);
  while (heap.length) {
    const p = pop();
    if (done[p]) continue;
    done[p] = 1;
    if (p === GOAL) break;
    const x = X(p), z = Z(p), c = cost[p], short = away(p) + c * 0.1;
    if (short < least) [closest, least] = [p, short];
    if (ends.has(p)) reach(GOAL, c + ends.get(p)[0], p);
    if (p < n) {
      const links = net.links[p];
      for (let i = 0; i < links.length; i += 3) reach(links[i], c + links[i + 1], p);
      if (feet.has(p)) for (const s of feet.get(p)) if (!done[n + s]) cross(p, n + s, Math.hypot(X(n + s) - x, Z(n + s) - z));
      if (net.lift[p] > LOW) continue;
      const q = n + square(x, z);
      if (!done[q]) cross(p, q, Math.hypot(X(q) - x, Z(q) - z));
      continue;
    }
    const cx = (p - n) % cols, cz = Math.floor((p - n) / cols);
    for (let k = first[p - n]; k >= 0; k = next[k]) if (!done[k]) cross(p, k, Math.hypot(net.x[k] - x, net.z[k] - z));
    if (beside.has(p - n)) for (const k of beside.get(p - n)) if (!done[k]) cross(p, k, Math.hypot(net.x[k] - x, net.z[k] - z));
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dz) || cx + dx < 0 || cx + dx >= cols || cz + dz < 0 || cz + dz >= rows) continue;
        const q = p + dz * cols + dx;
        if (!done[q]) cross(p, q, (dx && dz ? Math.SQRT2 : 1) * FIELD);
      }
    }
  }
  const last = before[GOAL] < 0 ? closest : before[GOAL];
  if (last < 0) return null;
  const far = goals.map((g) => Math.hypot(X(last) - g.x, Z(last) - g.z));
  const goal = before[GOAL] < 0 ? far.indexOf(Math.min(...far)) : ends.get(last)[1], to = goals[goal];
  const way = [];
  for (let p = last; p >= 0; p = before[p]) way.push({ x: X(p), z: Z(p), lift: p < n ? net.lift[p] : 0, i: p < n ? p : -1 });
  return { way: straighten(way.reverse(), free), open: free(X(last), Z(last), to.x, to.z), goal, free, solid };
}

// Over open ground straight from corner to corner, not from square to square.
function straighten(way, free) {
  const out = [];
  for (let i = 0; i < way.length; ) {
    out.push(way[i]);
    let k = i + 1;
    // As far as the open ground goes and the next point can be seen.
    if (way[i].i < 0 || way[k]?.i < 0) while (way[k]?.i < 0 && way[k + 1] && free(way[i].x, way[i].z, way[k + 1].x, way[k + 1].z)) k++;
    i = k;
  }
  return out;
}

// The larger road that leads from one point of the net to the next one, if it is one.
function roadOf(net, a, b) {
  if (a < 0 || b < 0) return null;
  const links = net.links[a];
  let best = null, least = Infinity;
  for (let i = 0; i < links.length; i += 3) if (links[i] === b && links[i + 1] < least) [best, least] = [links[i + 2], links[i + 1]];
  return best;
}

// tiles: the unpacked map tiles around. want: { from: { x, z, lift }, to: [{ x, z, more }, ...], box, walls }. more: metres that count on top there, for the rest of a way. box: ways are
// looked for between { x0, x1, z0, z1 }. walls: those that are not on the map, as x0, z0, x1, z1.
// Returns { points, goal, open }, or null without a way. goal: which place it leads to, the one with the
// shortest way. points: x, z, y, x, z, y ... from the start to the goal, both left out. open: is there
// nothing between the last point and the goal? Otherwise it is as close as one can get.
export function* findWay(tiles, want, terrain) {
  const { from, to, box } = want;
  // stops: what is better crossed on a bridge. ramps: the low ends of bridges, and the edges of water, which are in shores, too.
  const walls = new Lines(), stops = new Lines(), ramps = new Lines(), shores = new Lines();
  // The squares of the open ground reach a bit over the edge of the box.
  const touches = (ax, az, bx, bz) => Math.max(ax, bx) > box.x0 - FIELD * 2 && Math.min(ax, bx) < box.x1 + FIELD * 2 && Math.max(az, bz) > box.z0 - FIELD * 2 && Math.min(az, bz) < box.z1 + FIELD * 2;
  const line = (list, tile, pts, closed) => {
    const n = pts.length / 2;
    for (let i = closed ? 0 : 1, j = closed ? n - 1 : 0; i < n; j = i++) {
      const ax = tile.ox + pts[j * 2], az = tile.oz + pts[j * 2 + 1], bx = tile.ox + pts[i * 2], bz = tile.oz + pts[i * 2 + 1];
      if (touches(ax, az, bx, bz)) list.add(ax, az, bx, bz);
    }
  };
  // The solid part of a raised road: rails on both sides and a wall at the high end. The same where it stops in the air, see ends.js: a bit further out, or the
  // point of the net at that end would lie on the line.
  const outline = (tile, e) => {
    const top = solidOf(e), w = e.width / 2 + 0.3;
    for (let i = 1; i < e.n; i++) {
      const [ax, az, bx, bz] = e.pts.subarray(i * 2 - 2, i * 2 + 2), h0 = e.lift[i - 1], h1 = e.lift[i], l = Math.hypot(bx - ax, bz - az);
      if (l < 0.05 || Math.max(h0, h1) <= LOW || Math.min(h0, h1) >= top) continue;
      const at = (h) => clamp((h - h0) / (h1 - h0 || 1), 0, 1), edge = (h) => (h < LOW ? at(LOW) : h > top ? at(top) : null);
      const t0 = edge(h0) ?? 0, t1 = edge(h1) ?? 1;
      const p = (t, side) => [ax + (bx - ax) * t - ((bz - az) / l) * w * side, az + (bz - az) * t + ((bx - ax) / l) * w * side];
      for (const side of [-1, 1]) line(ramps, tile, [...p(t0, side), ...p(t1, side)], false);
      if (h0 > top) line(ramps, tile, [...p(t0, -1), ...p(t0, 1)], false);
      if (h1 > top) line(ramps, tile, [...p(t1, -1), ...p(t1, 1)], false);
      const shut = (t, out) => line(ramps, tile, [...p(t, -1), ...p(t + out / l, -1), ...p(t + out / l, 1), ...p(t, 1)], false);
      if (i === 1 && e.shut & 1 && h0 < top) shut(0, -0.1);
      if (i === e.n - 1 && e.shut & 2 && h1 < top) shut(1, 0.1);
    }
  };
  for (const tile of tiles) {
    for (const b of tile.buildings) if (blocks(b)) for (const r of b.rings) line(walls, tile, r, true);
    for (const a of tile.areas) if (a.kind === AREA.water) for (const r of a.rings) line(stops, tile, r, true);
    for (const r of tile.rivers) line(stops, tile, r.pts, false);
    for (let i = 0, edges = shoresOf(tile); i < edges.length; i += 4) for (const list of [ramps, shores]) line(list, tile, edges.slice(i, i + 4), false);
    for (const e of tile.roads) {
      if (closed(e)) continue;
      if (!e.lift) {
        if (e.cls <= ROAD.trunk) line(stops, tile, e.pts, false);
        continue;
      }
      outline(tile, e);
    }
    const spots = columnSpots(tile);
    for (let i = 0; i < spots.length; i += 3) {
      const [x, z, r] = spots.slice(i, i + 3);
      line(walls, tile, [x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r], true);
    }
    yield;
  }
  for (let i = 0, w = want.walls ?? []; i < w.length; i += 4) if (touches(w[i], w[i + 1], w[i + 2], w[i + 3])) walls.add(w[i], w[i + 1], w[i + 2], w[i + 3]);
  const net = new Net(walls);
  for (const tile of tiles) {
    for (const e of tile.roads) if (!closed(e)) net.road(tile, e, box);
    yield;
  }
  const houses = tiles.flatMap((tile) => tile.buildings.filter((b) => blocks(b) && close(tile, b.rings[0], from)).map((b) => [tile, b.rings]));
  const found = search(net, box, stops, ramps, shores, from, to, (x, z) => houses.some(([tile, rings]) => rings.reduce((odd, r) => odd !== within(r, x - tile.ox, z - tile.oz), false)));
  if (!found) return null;
  yield;
  return { points: Float32Array.from(finish(net, found, from, to[found.goal], terrain)), goal: found.goal, open: found.open };
}

function finish(net, { way, open, free, solid }, from, to, terrain) {
  // Straight to the first and from the last corner that can be seen.
  let a = 0, b = way.length - 1;
  if (way[0].lift > 0.6) {
    // From a bridge: leave out the first point if it is behind them.
    if (b && Math.hypot(way[1].x - from.x, way[1].z - from.z) < Math.hypot(way[1].x - way[0].x, way[1].z - way[0].z)) a = 1;
  } else while (a < b && Math.hypot(way[a + 1].x - from.x, way[a + 1].z - from.z) < 30 && free(from.x, from.z, way[a + 1].x, way[a + 1].z)) a++;
  while (open && b > a && Math.hypot(way[b - 1].x - to.x, way[b - 1].z - to.z) < 30 && free(to.x, to.z, way[b - 1].x, way[b - 1].z)) b--;
  const pts = [];
  for (let i = a; i <= b; i++) {
    const { x, z, lift } = way[i], p = way[Math.max(a, i - 1)], q = way[Math.min(b, i + 1)];
    // On larger roads along the pavement: on the kerb side of a one-way road, else on the right, where
    // cars come towards you.
    const road = i < b ? roadOf(net, way[i].i, q.i) : i > a ? roadOf(net, p.i, way[i].i) : null;
    let dx = 0, dz = 0;
    if (road && Math.max(lift, p.lift, q.lift) < LOW) {
      const l = Math.hypot(q.x - p.x, q.z - p.z) || 1, out = (road.half + 1.2) * (road.left ? -1 : 1);
      dx = (-(q.z - p.z) / l) * out;
      dz = ((q.x - p.x) / l) * out;
      if (!free(x, z, x + dx * 1.2, z + dz * 1.2)) dx = dz = 0;
    }
    pts.push([x + dx, z + dz, lift]);
  }
  // Beside a road the corner of a building may be in the way, or water, or the rail of a bridge: there back onto the road.
  const clear = ([ax, az], [bx, bz]) => !solid(ax, az, bx, bz);
  const back = (i) => {
    if (pts[i]) [pts[i][0], pts[i][1]] = [way[a + i].x, way[a + i].z];
  };
  for (let i = 0; i < pts.length + (open ? 1 : 0); i++) {
    if (clear(pts[i - 1] ?? [from.x, from.z], pts[i] ?? [to.x, to.z])) continue;
    back(i - 1);
    back(i);
  }
  // Even steps, so there is always a next point close by.
  const out = [];
  let [lx, lz] = [from.x, from.z];
  pts.forEach(([x, z, lift], i) => {
    const d = Math.hypot(x - lx, z - lz), before = i ? pts[i - 1][2] : lift;
    // On bridges every point counts: they are narrow, with rails.
    const low = Math.max(before, lift, pts[i + 1]?.[2] ?? 0) < 0.1;
    if (i && low && d < APART * 0.5 && i < pts.length - 1 && Math.abs(turn(pts, i)) < 0.35 && clear([lx, lz], pts[i + 1])) return;
    const parts = Math.max(1, Math.ceil(d / (APART * 1.4)));
    for (let k = 1; k <= parts; k++) {
      const q = k / parts, px = lx + (x - lx) * q, pz = lz + (z - lz) * q;
      out.push(px, pz, terrain.at(px, pz) + clamp(before + (lift - before) * q, 0, 60));
    }
    [lx, lz] = [x, z];
  });
  return out;
}

// By how much the way turns at a point, in radians.
function turn(pts, i) {
  const a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]), b = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}
