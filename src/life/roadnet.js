// The lanes of the roads near the player: which piece of road joins which, where the junctions are,
// where in the road each lane runs, and where cars can be left standing at the side.
//
// Built from the road graph of the detailed tiles (see graph() in world/roads.js). Tiles come and
// go while the player walks, so pieces can be added and taken away at any time.

import { BRIDGE, LINK, ONEWAY, ROAD } from '../../shared/kinds.js';

export const SPEED = [27.8, 20.8, 16.7, 13.9, 12.5, 8.3, 4.2]; // m/s by road class

const INNER = 24; // junction points closer than this belong to the same junction
const WIDEST = 46; // but a junction is never longer than this
const PARKED_WIDTH = 1.86; // the widest car that stands at the side
const KERB_GAP = 0.3;
const HALF = 0.93; // half the width of the widest car that drives past parked ones
const PICK = [2.5, 3.2, 4, 3.6, 2.6, 0.55, 0.08]; // how likely a metre of road of each class gets a car
const TURN = [10, 9, 8, 6, 4, 1.1, 0.15]; // how much drivers like to turn into each class
const CELL = 40;

const key = (i, j) => i * 100003 + j;
export const angle = (a, b) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

export class RoadNet {
  constructor(terrain) {
    this.terrain = terrain;
    this.tiles = new Map(); // key -> the pieces of road of that tile
    this.byId = new Map(); // junction number -> node
    this.places = new Map(); // place -> nodes, to join points that are the same spot under two numbers
    this.grid = new Map(); // 40 m squares -> pieces of road
    this.edges = [];
    this.junctions = [];
    this.spawn = []; // pieces where a car can appear
    this.sum = []; // running total of their weights
    this.total = 0;
    this.room = 0; // metres of lane among those pieces
    this.dirty = false;
    this.next = 1;
  }

  has(tile) {
    return this.tiles.has(tile);
  }

  // This and the other generators here yield now and then, see core/chores.js.
  *add(tile, graph, names = []) {
    const { edges: E, pts: P } = graph;
    const list = [];
    this.tiles.set(tile, list);
    this.dirty = true;
    for (let i = 0; i < E.length; i += 9) {
      if (i % 270 === 261) yield;
      const first = E[i + 7], n = E[i + 8];
      const pts = new Float64Array(n * 3); // x, z, height above the ground
      const s = new Float64Array(n);
      for (let k = 0; k < n; k++) {
        const x = P[(first + k) * 3], z = P[(first + k) * 3 + 1];
        const lift = P[(first + k) * 3 + 2] - this.terrain.at(x, z);
        pts[k * 3] = x;
        pts[k * 3 + 1] = z;
        pts[k * 3 + 2] = lift > 0.05 ? lift : 0;
        if (k) s[k] = s[k - 1] + Math.hypot(x - pts[k * 3 - 3], z - pts[k * 3 - 2]);
      }
      const length = s[n - 1];
      if (n < 2 || length < 0.5) continue; // such a stub only joins two spots that are one node anyway
      const e = {
        id: this.next++, tile, cls: E[i + 2], flags: E[i + 3], lanes: Math.max(1, E[i + 4]), width: E[i + 5] / 10,
        name: names[E[i + 6]] ?? '', oneway: (E[i + 3] & ONEWAY) > 0, pts, s, n, length, a: null, b: null,
        inner: null, soon: null, park: 0, parked: null, stopA: 0, stopB: 0, legs: [null, null], seen: 0, alive: true,
      };
      e.a = this.node(E[i], pts[0], pts[1], P[first * 3 + 2]);
      e.b = this.node(E[i + 1], pts[n * 3 - 3], pts[n * 3 - 2], P[(first + n - 1) * 3 + 2]);
      e.a.edges.push(e);
      e.b.edges.push(e);
      this.index(e);
      list.push(e);
    }
    return list;
  }

  remove(tile) {
    const list = this.tiles.get(tile);
    if (!list) return;
    for (const e of list) {
      e.alive = false;
      for (const n of [e.a, e.b]) {
        const at = n.edges.indexOf(e);
        if (at >= 0) n.edges.splice(at, 1);
        if (!n.edges.length) this.forget(n);
      }
      this.eachCell(e, (c) => {
        const cell = this.grid.get(c);
        if (!cell) return;
        const at = cell.indexOf(e);
        if (at >= 0) cell.splice(at, 1);
        if (!cell.length) this.grid.delete(c);
      });
    }
    this.tiles.delete(tile);
    this.dirty = true;
  }

  node(id, x, z, y) {
    let node = this.byId.get(id);
    if (node) return node;
    const i = Math.floor(x), j = Math.floor(z);
    for (let a = i - 1; a <= i + 1 && !node; a++) {
      for (let b = j - 1; b <= j + 1 && !node; b++) {
        node = this.places.get(key(a, b))?.find((o) => Math.hypot(o.x - x, o.z - z) < 0.6 && Math.abs(o.y - y) < 1.5);
      }
    }
    if (!node) {
      node = { x, z, y, edges: [], ids: [], junction: null, soon: null, root: null, box: null };
      const c = key(i, j);
      if (!this.places.has(c)) this.places.set(c, []);
      this.places.get(c).push(node);
    }
    node.ids.push(id);
    this.byId.set(id, node);
    return node;
  }

  forget(node) {
    for (const id of node.ids) this.byId.delete(id);
    const c = key(Math.floor(node.x), Math.floor(node.z));
    const list = this.places.get(c);
    if (!list) return;
    const at = list.indexOf(node);
    if (at >= 0) list.splice(at, 1);
    if (!list.length) this.places.delete(c);
  }

  eachCell(e, fn) {
    const done = new Set();
    for (let k = 1; k < e.n; k++) {
      const ax = e.pts[k * 3 - 3], az = e.pts[k * 3 - 2], bx = e.pts[k * 3], bz = e.pts[k * 3 + 1];
      for (let i = Math.floor((Math.min(ax, bx) - 1) / CELL); i <= Math.floor((Math.max(ax, bx) + 1) / CELL); i++) {
        for (let j = Math.floor((Math.min(az, bz) - 1) / CELL); j <= Math.floor((Math.max(az, bz) + 1) / CELL); j++) {
          const c = key(i, j);
          if (!done.has(c)) done.add(c), fn(c);
        }
      }
    }
  }

  index(e) {
    this.eachCell(e, (c) => {
      if (!this.grid.has(c)) this.grid.set(c, []);
      this.grid.get(c).push(e);
    });
  }

  // The closest piece of road to a point: { edge, d (from its middle line), s (along), side (positive
  // is left of the a to b direction), y, dx, dz (direction there) } or null. skip: a piece to leave out.
  nearest(x, z, y = null, reach = 20, skip = null) {
    let best = null;
    const out = {};
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) {
      for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) {
        for (const e of this.grid.get(key(i, j)) ?? []) {
          if (e === skip) continue;
          for (let k = 1; k < e.n; k++) {
            const ax = e.pts[k * 3 - 3], az = e.pts[k * 3 - 2], dx = e.pts[k * 3] - ax, dz = e.pts[k * 3 + 1] - az;
            const l2 = dx * dx + dz * dz;
            if (!l2) continue;
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
            const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
            if (d > reach || (best && d >= best.d)) continue;
            const h = this.terrain.at(ax + dx * t, az + dz * t) + e.pts[k * 3 - 1] + (e.pts[k * 3 + 2] - e.pts[k * 3 - 1]) * t;
            if (y !== null && Math.abs(h - y) > 2.5) continue;
            const l = Math.sqrt(l2);
            best = out;
            Object.assign(out, { edge: e, d, s: e.s[k - 1] + l * t, y: h, dx: dx / l, dz: dz / l, side: ((x - ax) * dz - (z - az) * dx) / l });
          }
        }
      }
    }
    return best;
  }

  // Is a place on any road, or closer to it than this many metres?
  onRoad(x, z, margin) {
    for (let i = Math.floor((x - 14) / CELL); i <= Math.floor((x + 14) / CELL); i++) {
      for (let j = Math.floor((z - 14) / CELL); j <= Math.floor((z + 14) / CELL); j++) {
        for (const e of this.grid.get(key(i, j)) ?? []) {
          for (let k = 1; k < e.n; k++) {
            if (e.pts[k * 3 - 1] > 2 && e.pts[k * 3 + 2] > 2) continue; // high above
            const ax = e.pts[k * 3 - 3], az = e.pts[k * 3 - 2], dx = e.pts[k * 3] - ax, dz = e.pts[k * 3 + 1] - az;
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
            if (Math.hypot(x - ax - dx * t, z - az - dz * t) < e.width / 2 + margin) return true;
          }
        }
      }
    }
    return false;
  }

  // The middle of a road after s metres, and how high it is above the ground there.
  place(e, s) {
    let k = 1;
    while (k < e.n - 1 && e.s[k] < s) k++;
    const t = Math.max(0, Math.min(1, (s - e.s[k - 1]) / (e.s[k] - e.s[k - 1] || 1))), a = k * 3 - 3, b = k * 3;
    return { x: e.pts[a] + (e.pts[b] - e.pts[a]) * t, z: e.pts[a + 1] + (e.pts[b + 1] - e.pts[a + 1]) * t, lift: e.pts[a + 2] + (e.pts[b + 2] - e.pts[a + 2]) * t };
  }

  // ---------- junctions ----------

  // Call after tiles were added or removed. Works everything out on the side; what the cars use
  // changes at the very end, all at once. Gives true if there was something to do.
  *update() {
    if (!this.dirty) return false;
    this.dirty = false;
    const edges = [];
    for (const list of this.tiles.values()) edges.push(...list);
    const nodes = new Set();
    for (const e of edges) nodes.add(e.a).add(e.b);
    yield;
    for (const n of nodes) {
      n.soon = null;
      n.root = n;
      n.box = null;
    }
    yield;
    let work = 0;
    const root = (n) => {
      while (n.root !== n) n = n.root = n.root.root;
      return n;
    };
    const box = (n) => n.box ?? [n.x, n.z, n.x, n.z];
    // Join junction points that are close, also when a plain point lies between them.
    for (const n of nodes) {
      if (n.edges.length < 3) continue;
      if (++work % 60 === 0) yield;
      for (const first of n.edges) {
        let at = first.a === n ? first.b : first.a, e = first, length = first.length;
        const way = [];
        while (at.edges.length === 2 && length < INNER && at !== n) {
          way.push(at);
          e = at.edges[0] === e ? at.edges[1] : at.edges[0];
          at = e.a === at ? e.b : e.a;
          length += e.length;
        }
        if (at === n || at.edges.length < 3 || length >= INNER) continue;
        for (const other of [...way, at]) {
          const p = root(n), q = root(other);
          if (p === q) continue;
          const u = box(p), v = box(q);
          const both = [Math.min(u[0], v[0]), Math.min(u[1], v[1]), Math.max(u[2], v[2]), Math.max(u[3], v[3])];
          if (Math.hypot(both[2] - both[0], both[3] - both[1]) > WIDEST) continue;
          q.root = p;
          p.box = both;
        }
      }
    }
    yield;
    const groups = new Map();
    for (const n of nodes) {
      const r = root(n);
      if (n.edges.length < 3 && r === n && !n.box) continue;
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(n);
    }
    const junctions = [];
    for (const group of groups.values()) {
      if (++work % 60 === 0) yield;
      const j = { nodes: group, x: 0, z: 0, r: 0, signal: false, axis: 0, offset: 0, holders: [], coming: [], first: null };
      for (const n of group) {
        n.soon = j;
        j.x += n.x / group.length;
        j.z += n.z / group.length;
      }
      for (const n of group) {
        const wide = n.edges.reduce((m, e) => Math.max(m, e.width / 2), 0);
        j.r = Math.max(j.r, Math.hypot(n.x - j.x, n.z - j.z) + wide + 3);
      }
      junctions.push(j);
    }
    const stops = new Float32Array(edges.length * 2);
    for (let i = 0; i < edges.length; i++) {
      if (i % 80 === 79) yield;
      const e = edges[i];
      e.soon = e.a.soon && e.a.soon === e.b.soon && e.length < INNER ? e.a.soon : null;
      stops[i * 2] = this.setback(e, e.a);
      stops[i * 2 + 1] = this.setback(e, e.b);
    }
    for (const j of junctions) {
      if (++work % 60 === 0) yield;
      this.lights(j);
    }
    yield;
    for (const n of nodes) n.junction = n.soon;
    edges.forEach((e, i) => {
      e.inner = e.soon;
      e.legs[0] = e.legs[1] = null;
      e.stopA = stops[i * 2];
      e.stopB = stops[i * 2 + 1];
    });
    this.edges = edges;
    this.junctions = junctions;
    this.focus(0, 0, Infinity);
    return true;
  }

  // Only pieces within reach of (x, z) get new cars. Also notes how many metres of lane there are.
  focus(x, z, reach) {
    this.spawn.length = 0;
    this.sum.length = 0;
    this.total = 0;
    this.room = 0;
    for (const e of this.edges) {
      if (e.inner || e.length < 18 || !this.within(e, x, z, reach)) continue;
      const lanes = e.oneway ? e.lanes : e.lanes / 2;
      this.total += e.length * PICK[e.cls] * Math.min(2, lanes * 0.7 + 0.3) * (e.flags & LINK ? 0.5 : 1);
      this.room += e.length * Math.max(1, e.lanes);
      this.spawn.push(e);
      this.sum.push(this.total);
    }
  }

  within(e, x, z, reach) {
    if (reach === Infinity) return true;
    for (let i = 0; i < e.n; i++) {
      const dx = e.pts[i * 3] - x, dz = e.pts[i * 3 + 1] - z;
      if (dx * dx + dz * dz < reach * reach) return true;
    }
    return false;
  }

  // Where cars stop before a junction: far enough that the crossing road is clear.
  setback(e, n) {
    if (n.edges.length < 3) return 0;
    const own = heading(e, e.a === n ? 1 : -1);
    let back = 4;
    for (const f of n.edges) {
      if (f === e) continue;
      back = Math.max(back, f.width / 2 + 2);
      // Roads that meet at a sharp angle stay close together for longer.
      const between = Math.abs(angle(own, heading(f, f.a === n ? 1 : -1)));
      if (between < 1.2) back = Math.max(back, Math.min(18, 2.8 / Math.sin(Math.max(between, 0.12))));
    }
    // Half the piece at most, unless the road just goes on behind it: then the line may lie further back.
    const far = e.a === n ? e.b : e.a;
    return Math.min(back, far.edges.length === 2 ? e.length + 6 : e.length * 0.45);
  }

  // Traffic lights at large junctions: the roads of one direction go, then the others.
  lights(j) {
    const arms = [];
    for (const n of j.nodes) {
      for (const e of n.edges) {
        if (e.soon === j) continue;
        const dir = e.a === n ? 1 : -1;
        arms.push({ e, a: heading(e, dir) });
      }
    }
    const big = arms.filter((m) => m.e.cls <= ROAD.secondary && !(m.e.flags & LINK));
    if (arms.length < 4 || big.length < 3 || arms.some((m) => m.e.cls === ROAD.motorway)) return;
    big.sort((p, q) => p.e.cls - q.e.cls || q.e.width - p.e.width);
    j.axis = big[0].a;
    if (!big.some((m) => Math.abs(Math.sin(m.a - j.axis)) > 0.75)) return;
    j.signal = true;
    j.offset = Math.abs((Math.round(j.x * 7) * 31 + Math.round(j.z * 7)) % 42);
  }

  // The lights that hold back the cars where somebody wants to cross a road: { j, a (the direction of the road,
  // away from the junction) } or null.
  lightsAt(x, z, y) {
    const r = this.nearest(x, z, y, 10), e = r?.edge;
    if (!e || e.inner) return null;
    for (const dir of [1, -1]) {
      const j = (dir > 0 ? e.a : e.b).junction;
      if (j?.signal && (dir > 0 ? r.s : e.length - r.s) < (dir > 0 ? e.stopA : e.stopB) + 10) return { j, a: heading(e, dir) };
    }
    return null;
  }

  // A random point of road, more often on big roads. r, t: random numbers 0 to 1.
  pick(r) {
    const want = r * this.total;
    let lo = 0, hi = this.sum.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (this.sum[m] < want) lo = m + 1;
      else hi = m;
    }
    return this.spawn[lo];
  }

  // ---------- ways on ----------

  // Where a car can go after driving along e in direction dir (1 is a to b). Each way on is
  // { e, d, hops: pieces inside the junction [{ e, d }], junction, turn (radians, right is positive), weight }.
  legs(e, dir) {
    const slot = dir > 0 ? 0 : 1;
    return (e.legs[slot] ??= this.findLegs(e, dir));
  }

  findLegs(e, dir) {
    const start = dir > 0 ? e.b : e.a;
    const h0 = heading(e, -dir) + Math.PI; // the direction at the end
    const junction = start.junction;
    const out = [], turned = [];
    const queue = [{ node: start, hops: [] }];
    const seen = new Set([start]);
    while (queue.length) {
      const { node, hops } = queue.shift();
      for (const f of node.edges) {
        if (f === e) continue;
        const d = f.a === node ? 1 : -1;
        if (f.oneway && d < 0) continue;
        if (junction && f.inner === junction) {
          const next = d > 0 ? f.b : f.a;
          if (!seen.has(next)) seen.add(next), queue.push({ node: next, hops: [...hops, { e: f, d }] });
          continue;
        }
        const turn = angle(h0, heading(f, d));
        const far = d > 0 ? f.b : f.a;
        let weight = TURN[f.cls] * (1.2 + Math.cos(turn));
        if (far.edges.length < 2) weight *= 0.03; // a dead end
        if (f.name && f.name === e.name) weight *= 1.8;
        if (f.flags & LINK) weight *= 0.6;
        const leg = { e: f, d, hops, junction: junction ?? null, turn, weight };
        // Turning right back is only for when there is nothing else.
        (Math.abs(turn) > 2.7 ? turned : out).push(leg);
      }
    }
    return out.length ? out : turned;
  }

  // ---------- where in the road ----------

  laneCount(e, dir) {
    if (e.oneway) return dir > 0 ? e.lanes : 1;
    return e.lanes >= 2 ? Math.floor(e.lanes / 2) : 1;
  }

  // How far left of the middle line lane k runs, seen in the direction of travel (negative: right).
  offset(e, dir, k, bike = false) {
    const w = e.width;
    const lane = w / e.lanes;
    let off = !e.oneway && e.lanes < 2 ? Math.max(w / 4, 0.9) : w / 2 - (Math.min(k, this.laneCount(e, dir) - 1) + 0.5) * lane;
    const left = e.park === 2 || e.park === dir, right = e.park === 2 || e.park === -dir;
    // Where the parked cars end, measured from the middle line.
    const inner = w / 2 - KERB_GAP - PARKED_WIDTH;
    // Past parked cars everybody keeps further out, also the other direction, which must make room.
    if (left) off = Math.min(off, inner - 0.12 - HALF);
    if (right) off = e.oneway ? Math.max(off, -(inner - 0.12 - HALF)) : Math.max(off, w / 2 - 1.05);
    if (bike && !left) off = Math.min(off + 0.8, w / 2 - 0.5);
    return off;
  }

  // The points of a lane, in the direction of travel, as x, z, lift, x, z, lift ...
  lanePoints(e, dir, off, out) {
    out.length = 0;
    const { pts, n } = e;
    // Points very close together would make the lane zigzag.
    const keep = [];
    for (let k = 0; k < n; k++) {
      const i = dir > 0 ? k : n - 1 - k;
      const last = keep[keep.length - 1];
      if (last === undefined || Math.hypot(pts[i * 3] - pts[last * 3], pts[i * 3 + 1] - pts[last * 3 + 1]) > 2 || (k === n - 1 && keep.length < 2)) keep.push(i);
      else if (k === n - 1) keep[keep.length - 1] = i;
    }
    for (let k = 0; k < keep.length; k++) {
      const i = keep[k] * 3, p = keep[Math.max(0, k - 1)] * 3, q = keep[Math.min(keep.length - 1, k + 1)] * 3;
      let ax = pts[i] - pts[p], az = pts[i + 1] - pts[p + 1], bx = pts[q] - pts[i], bz = pts[q + 1] - pts[i + 1];
      const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
      if (la) ax /= la, az /= la;
      if (lb) bx /= lb, bz /= lb;
      if (!la) ax = bx, az = bz;
      if (!lb) bx = ax, bz = az;
      let mx = ax + bx, mz = az + bz;
      const ml = Math.hypot(mx, mz) || 1;
      mx /= ml;
      mz /= ml;
      const stretch = Math.min(1.35, 1 / Math.max(0.3, mx * ax + mz * az));
      const x = pts[i] + mz * off * stretch, z = pts[i + 1] - mx * off * stretch;
      const m = out.length;
      // Inside a sharp bend the offset line can run against the road; that corner is left out.
      if (m >= 6 && (x - out[m - 3]) * (pts[i] - pts[p]) + (z - out[m - 2]) * (pts[i + 1] - pts[p + 1]) < 0) out.length -= 3;
      out.push(x, z, pts[i + 2]);
    }
    return out;
  }

  // ---------- cars at the side of the road ----------

  // Fills the streets of a tile with standing cars. The same street always gets the same cars.
  // rand(seed) gives a random number maker, free(x, y, z) says if the spot is not inside a wall.
  *park(list, rand, free) {
    const all = [];
    let work = 0;
    for (const e of list) {
      if (++work % 25 === 0) yield;
      e.park = 0;
      e.parked = null;
      if (e.cls !== ROAD.street || e.flags & (BRIDGE | LINK) || e.length < 24) continue;
      if (e.oneway ? e.lanes !== 1 || e.width < 4.5 : e.lanes !== 2 || e.width < 6.2) continue;
      let raised = false;
      for (let k = 0; k < e.n; k++) raised ||= e.pts[k * 3 + 2] > 0.3;
      if (raised) continue;
      const mx = e.pts[0] + e.pts[e.n * 3 - 3], mz = e.pts[1] + e.pts[e.n * 3 - 2];
      const next = rand(Math.round(mx * 5) * 7919 + Math.round(mz * 5));
      const which = next();
      // Sides seen from a: 1 left, -1 right. One-way streets park on the left.
      const sides = e.oneway ? (which < 0.6 ? [1] : []) : e.width >= 10 && which < 0.5 ? [1, -1] : which < 0.4 ? [1] : which < 0.8 ? [-1] : [];
      if (!sides.length) continue;
      const slots = [];
      for (const side of sides) this.row(e, side, next, free, slots);
      yield;
      if (!slots.length) continue;
      const used = [...new Set(slots.map((q) => q.side))];
      e.park = used.length > 1 ? 2 : used[0];
      e.parked = slots;
      all.push(...slots);
    }
    return all;
  }

  row(e, side, next, free, slots) {
    const from = e.a.edges.length > 2 ? 10 : 6, to = e.length - (e.b.edges.length > 2 ? 10 : 6);
    let full = next() < 0.7;
    for (let s = from + next() * 3, n = 0; s <= to; s += 5.8, n++) {
      if (next() < (full ? 0.22 : 0.4)) full = !full;
      const chance = next(), kind = next(), tone = next(), jitter = next();
      if (!full || chance > 0.82) continue;
      let k = 1;
      while (k < e.n - 1 && e.s[k] < s) k++;
      // No parking in a bend.
      const bend = (i) => Math.atan2(e.pts[i * 3 + 1] - e.pts[i * 3 - 2], e.pts[i * 3] - e.pts[i * 3 - 3]);
      let lo = k, hi = k;
      while (lo > 1 && e.s[lo - 1] > s - 4) lo--;
      while (hi < e.n - 1 && e.s[hi] < s + 4) hi++;
      if (Math.abs(angle(bend(lo), bend(hi))) > 0.12) continue;
      const t = (s - e.s[k - 1]) / (e.s[k] - e.s[k - 1] || 1);
      const ax = e.pts[k * 3 - 3], az = e.pts[k * 3 - 2];
      const h = bend(k);
      const off = (e.width / 2 - KERB_GAP - PARKED_WIDTH / 2 + jitter * 0.08) * side;
      const x = ax + (e.pts[k * 3] - ax) * t + Math.sin(h) * off, z = az + (e.pts[k * 3 + 1] - az) * t - Math.cos(h) * off;
      const other = this.nearest(x, z, null, 14, e);
      if (other && other.d < other.edge.width / 2 + 1.2) continue;
      const y = this.terrain.at(x, z);
      if (!free(x, y, z)) continue;
      slots.push({ x, y, z, turn: e.oneway || side > 0 ? h : h + Math.PI, side, kind, tone, key: `${Math.round(x)}_${Math.round(z)}` });
    }
  }
}

// The direction a piece of road sets off in, from its a end (dir 1) or its b end (dir -1).
export function heading(e, dir) {
  const { pts, n } = e;
  const from = dir > 0 ? 0 : n - 1;
  let i = from;
  for (let k = 1; k < n; k++) {
    i = dir > 0 ? k : n - 1 - k;
    if (Math.hypot(pts[i * 3] - pts[from * 3], pts[i * 3 + 1] - pts[from * 3 + 1]) > 6) break;
  }
  return Math.atan2(pts[i * 3 + 1] - pts[from * 3 + 1], pts[i * 3] - pts[from * 3]);
}
