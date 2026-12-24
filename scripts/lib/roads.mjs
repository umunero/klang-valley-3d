// Turns OSM roads and paths into a connected network, with ramps up to bridges and flyovers.

import { TILE, inWorld, tileKey } from '../../shared/geo.js';
import { wayNodes, wayTags } from './osm.mjs';
import { Buckets, crossing } from './shapes.mjs';

const CLASS = {
  motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4,
  unclassified: 5, residential: 5, living_street: 5, service: 6,
  pedestrian: 7, footway: 8, path: 8, cycleway: 8, steps: 9, track: 10,
};
export const DRIVE = 6; // classes up to this one are for cars
const STEPS = CLASS.steps;

// Lane width and total shoulder width by class.
const LANE = [3.6, 3.5, 3.4, 3.3, 3.2, 3.0, 2.6];
const SHOULDER = [2.4, 1.4, 1, 0.8, 0.6, 0.4, 0.2];
const SLOPE = [0.045, 0.05, 0.06, 0.065, 0.07, 0.08, 0.1, 0.12, 0.16, 0.62, 0.12];
export const DECK = [0, 5.8, 10.8, 15.8, 20.8]; // road height above ground by bridge layer
const yes = (v) => v !== undefined && v !== 'no';

function describe(tags) {
  const link = tags.highway.endsWith('_link');
  const cls = CLASS[link ? tags.highway.slice(0, -5) : tags.highway];
  if (cls === undefined || tags.indoor === 'yes' || tags.area === 'yes') return null;
  if (yes(tags.tunnel) && tags.tunnel !== 'building_passage' && tags.tunnel !== 'covered') return null;
  if (tags.access === 'private' && cls === 6 && tags.service === 'driveway') return null;
  const one = tags.oneway === '-1' ? -1 : tags.oneway === 'yes' || tags.junction === 'roundabout' || (cls === 0 && !link) ? 1 : 0;
  let lanes = parseInt(tags.lanes, 10);
  if (!(lanes >= 1 && lanes <= 8)) lanes = link ? 1 : one ? [3, 3, 2, 2, 1, 1, 1][cls] ?? 1 : 2;
  let width;
  if (cls <= DRIVE) {
    width = lanes * LANE[cls] + SHOULDER[cls];
    if (cls === 6) width = one ? 3.4 : tags.service === 'parking_aisle' ? 5.4 : 4.8;
    if (lanes === 1) width = Math.max(width, cls === 6 ? 3.4 : 4.6);
  } else width = [3.2, 2.2, 2.4, 2.8][cls - 7] ?? 2.4;
  if (cls === 7) width = 5;
  const bridge = yes(tags.bridge);
  return {
    cls, link, one, lanes, width,
    name: tags.name ?? tags.ref ?? '',
    level: bridge ? Math.min(4, Math.max(1, parseInt(tags.layer, 10) || 1)) : 0,
    under: tags.tunnel === 'building_passage' || yes(tags.covered),
    zebra: tags.footway === 'crossing' || tags.cycleway === 'crossing',
    aisle: tags.service === 'parking_aisle' || tags.service === 'driveway',
  };
}

// Bridge layer of a road for cars (0 at ground level), or -1 if the way is something else.
export function carLevel(tags) {
  const d = tags.highway ? describe(tags) : null;
  return d && d.cls <= DRIVE ? d.level : -1;
}

// Highest value first.
class Heap {
  constructor() {
    this.a = [];
  }
  push(v, i) {
    const a = this.a;
    let k = a.push([v, i]) - 1;
    while (k) {
      const up = (k - 1) >> 1;
      if (a[up][0] >= a[k][0]) break;
      [a[up], a[k]] = [a[k], a[up]];
      k = up;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let k = 0;
      for (;;) {
        let m = k;
        const l = 2 * k + 1;
        if (l < a.length && a[l][0] > a[m][0]) m = l;
        if (l + 1 < a.length && a[l + 1][0] > a[m][0]) m = l + 1;
        if (m === k) break;
        [a[m], a[k]] = [a[k], a[m]];
        k = m;
      }
    }
    return top;
  }
}

const OVER_TRAIN = 5.8; // room for trains under a road
const OVER_CAR = [5.2, 4.7]; // room for cars under a road and under a footbridge
const STEEP = 0.1; // the steepest a road may get
const STAIRS = 0.62; // the same for footpaths, which turn into stairs

// railLines: our own tracks as [[x, z, height above ground], ...]
export function buildRoads(region, railLines) {
  const X = Array.from(region.x);
  const Z = Array.from(region.z);
  const node = (x, z) => {
    X.push(x);
    Z.push(z);
    return X.length - 1;
  };
  const dist = (a, c) => Math.hypot(X[a] - X[c], Z[a] - Z[c]);

  const ways = [];
  const rails = new Buckets(60);
  for (let w = 0; w < region.wayId.length; w++) {
    const tags = wayTags(region, w);
    if (tags.railway && /^(rail|light_rail|subway|monorail)$/.test(tags.railway) && !yes(tags.tunnel) && !yes(tags.bridge)) {
      const n = wayNodes(region, w);
      for (let i = 1; i < n.length; i++) addSegment(rails, [X[n[i - 1]], Z[n[i - 1]], X[n[i]], Z[n[i]], -1]);
    }
    if (!tags.highway) continue;
    const d = describe(tags);
    if (!d) continue;
    let nodes = wayNodes(region, w);
    if (nodes.length < 2) continue;
    if (d.level) nodes = densify(nodes);
    ways.push({ ...d, nodes, id: ways.length });
  }

  // Roads that meet our tracks at ground level get lifted over them.
  const own = new Buckets(60);
  for (const line of railLines) {
    for (let i = 1; i < line.length; i++) {
      const [ax, az, ah] = line[i - 1], [bx, bz, bh] = line[i];
      const s = [ax, az, bx, bz, (ah + bh) / 2];
      if (s[4] > -1.5 && s[4] < 3) addSegment(rails, s);
      if (s[4] > -4) addSegment(own, s);
    }
  }
  const lifted = []; // [x, z, height]
  for (const w of ways) {
    if (w.cls > DRIVE && (!w.level || w.cls === STEPS)) continue;
    const meets = [];
    for (let i = 1; i < w.nodes.length; i++) {
      const a = w.nodes[i - 1], c = w.nodes[i];
      const box = [Math.min(X[a], X[c]), Math.min(Z[a], Z[c]), Math.max(X[a], X[c]), Math.max(Z[a], Z[c])];
      for (const s of own.in(...box)) {
        if (w.cls > DRIVE ? s[4] > 3 : w.level ? s[4] > DECK[w.level] + 1 : s[4] < -1.2 || s[4] > 3) continue;
        const t = crossing(X[a], Z[a], X[c], Z[c], s[0], s[1], s[2], s[3]);
        if (t >= 0) meets.push([X[a] + (X[c] - X[a]) * t, Z[a] + (Z[c] - Z[a]) * t, s[4] + OVER_TRAIN]);
      }
    }
    if (!meets.length) continue;
    if (!w.level) w.nodes = densify(w.nodes);
    w.meets = meets;
    lifted.push(...meets);
  }

  function densify(nodes) {
    const out = [nodes[0]];
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1], c = nodes[i];
      const n = Math.ceil(dist(a, c) / 14);
      for (let k = 1; k < n; k++) out.push(node(X[a] + ((X[c] - X[a]) * k) / n, Z[a] + ((Z[c] - Z[a]) * k) / n));
      out.push(c);
    }
    return out;
  }
  function addSegment(b, s) {
    b.add(s, Math.min(s[0], s[2]), Math.min(s[1], s[3]), Math.max(s[0], s[2]), Math.max(s[1], s[3]));
  }

  // ---------- which bridges are tall ----------

  const cars = new Buckets(60);
  for (const w of ways) {
    if (w.cls > DRIVE) continue;
    for (let i = 1; i < w.nodes.length; i++) {
      const a = w.nodes[i - 1], c = w.nodes[i];
      addSegment(cars, [X[a], Z[a], X[c], Z[c], w.level]);
    }
  }
  const bridges = ways.filter((w) => w.level);
  const owner = new Map();
  const parent = new Map(bridges.map((w) => [w.id, w.id]));
  const root = (i) => {
    while (parent.get(i) !== i) {
      parent.set(i, parent.get(parent.get(i)));
      i = parent.get(i);
    }
    return i;
  };
  for (const w of bridges) {
    for (const n of w.nodes) {
      if (owner.has(n)) parent.set(root(w.id), root(owner.get(n)));
      else owner.set(n, w.id);
    }
  }
  const groups = new Map();
  const needs = []; // [node, height, for cars?]: here a bridge has to clear something
  for (const w of bridges) {
    const r = root(w.id);
    const g = groups.get(r) ?? groups.set(r, { length: 0, tall: false, ways: [] }).get(r);
    g.ways.push(w);
    if (w.level > 1) g.tall = true;
    for (let i = 1; i < w.nodes.length; i++) g.length += dist(w.nodes[i - 1], w.nodes[i]);
    const ends = [w.nodes[0], w.nodes[w.nodes.length - 1]], foot = w.cls > DRIVE;
    for (let i = 1; i < w.nodes.length; i++) {
      const a = w.nodes[i - 1], c = w.nodes[i];
      const box = [Math.min(X[a], X[c]), Math.min(Z[a], Z[c]), Math.max(X[a], X[c]), Math.max(Z[a], Z[c])];
      for (const grid of [cars, rails]) {
        for (const s of grid.in(...box)) {
          const under = grid === cars ? s[4] : 0;
          if (under >= w.level) continue;
          // Sharing an end point is a normal road joining the bridge, not something underneath it.
          const joins = ends.some((e) => (s[0] === X[e] && s[1] === Z[e]) || (s[2] === X[e] && s[3] === Z[e]));
          if (joins || crossing(X[a], Z[a], X[c], Z[c], s[0], s[1], s[2], s[3]) < 0) continue;
          if (!under) g.tall = true;
          const h = Math.min(DECK[w.level], DECK[under] + OVER_CAR[foot ? 1 : 0]);
          if (w.cls !== STEPS) needs.push([a, h, !foot], [c, h, !foot]);
        }
      }
    }
  }
  for (const g of groups.values()) if (g.length > 150) g.tall = true;

  // ---------- heights ----------
  // A bridge likes to be at its full height, and the road after it likes to come down gently. But where
  // streets meet they are on the ground, so a bridge that ends close to a junction already slopes itself,
  // except where it has to clear something. Roads for cars come first. Footpaths follow: they meet every
  // road at its height, by stairs where there is little room.

  const near = new Set();
  const cell = (x, z) => Math.floor(x / 200) * 100003 + Math.floor(z / 200);
  const around = (n) => {
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) near.add(cell(X[n] + i * 200, Z[n] + j * 200));
  };
  const starts = { car: [], foot: [] }; // [node, height] of the bridges
  for (const g of groups.values()) {
    for (const w of g.ways) {
      const foot = w.cls > DRIVE;
      w.nodes.forEach(around);
      // Stairs lead from one height to another.
      if (w.cls !== STEPS) for (const n of w.nodes) starts[foot ? 'foot' : 'car'].push([n, g.tall ? DECK[w.level] : foot ? 0.5 : 0.9]);
    }
  }
  for (const w of ways) {
    if (!w.meets) continue;
    for (const n of w.nodes) {
      for (const [x, z, h] of w.meets) {
        if (Math.hypot(X[n] - x, Z[n] - z) > 11) continue;
        needs.push([n, h, w.cls <= DRIVE]);
        starts[w.cls <= DRIVE ? 'car' : 'foot'].push([n, h]);
        around(n);
      }
    }
    delete w.meets;
  }

  // Ways that leave a point: all roads, those on the ground, and among these the streets.
  const count = () => new Uint8Array(X.length);
  const all = count(), low = count(), street = count(), small = count(), flat = count(), stairs = count(), deck = count(), road = count();
  for (const w of ways) {
    w.nodes.forEach((n, i) => {
      const k = i === 0 || i === w.nodes.length - 1 ? 1 : 2;
      if (w.cls > DRIVE) (w.cls === STEPS ? stairs : w.level ? deck : flat)[n] += k;
      else {
        road[n] = 1;
        all[n] += k;
        if (w.level) return;
        low[n] += k;
        if (!w.link && w.cls >= 2) street[n] += k;
        if (!w.link && w.cls >= 3) small[n] += k;
      }
    });
  }

  const H = new Float64Array(X.length + 10);
  const links = (car) => {
    const next = new Map();
    const join = (a, c, d, s) => (next.get(a) ?? next.set(a, []).get(a)).push(c, d, s);
    for (const w of ways) {
      if (w.cls <= DRIVE !== car || !w.nodes.some((n) => near.has(cell(X[n], Z[n])))) continue;
      for (let i = 1; i < w.nodes.length; i++) {
        const a = w.nodes[i - 1], c = w.nodes[i], d = dist(a, c);
        join(a, c, d, SLOPE[w.cls]);
        join(c, a, d, SLOPE[w.cls]);
      }
    }
    return next;
  };
  // Heights spread from points along the roads and fall, at one slope or as gently as each road likes.
  // They do not pass points that are fixed.
  const spread = (next, from, slope, fixed, least = 0) => {
    const out = new Map(), heap = new Heap();
    const reach = (n, h) => {
      if (h <= least || h <= (out.get(n) ?? least) + 0.005) return;
      out.set(n, h);
      heap.push(h, n);
    };
    for (const [n, h] of from) if (!fixed?.has(n)) reach(n, h);
    if (fixed) for (const [n, h] of fixed) reach(n, h);
    while (heap.a.length) {
      const [h, n] = heap.pop();
      if (h < out.get(n)) continue;
      const l = next.get(n);
      if (l) for (let k = 0; k < l.length; k += 3) if (!fixed?.has(l[k])) reach(l[k], h - l[k + 1] * (slope || l[k + 2]));
    }
    return (n) => out.get(n) ?? least;
  };
  // The same upwards: how high can a road be that starts at the fixed points?
  const rise = (next, fixed, slope) => {
    const depth = spread(next, [...fixed].map(([n, h]) => [n, -h]), slope, null, -40);
    return (n) => -depth(n);
  };

  for (const car of [true, false]) {
    const next = links(car);
    const must = needs.filter((q) => q[2] === car && (car || !road[q[0]]));
    let room = spread(next, must, car ? STEEP : STAIRS);
    const fixed = new Map(); // on the ground, or as high as the road they meet
    if (car) {
      for (const n of next.keys()) if (all[n] > 2 && (small[n] ? low[n] > 1 : street[n] > 1)) fixed.set(n, room(n));
    } else {
      for (const n of next.keys()) if (road[n]) fixed.set(n, H[n]);
      const top = rise(next, fixed, STAIRS), wish = room;
      room = (n) => Math.min(wish(n), top(n));
      for (const n of next.keys()) if (!road[n] && (flat[n] > 2 || (flat[n] === 2 && (deck[n] > 0) !== (stairs[n] > 0)))) fixed.set(n, room(n));
    }
    const gentle = spread(next, starts[car ? 'car' : 'foot'], 0, fixed), top = rise(next, fixed, car ? STEEP : STAIRS);
    for (const n of next.keys()) if (car || !road[n]) H[n] = fixed.get(n) ?? Math.max(Math.min(gentle(n), top(n)), room(n));
  }

  // ---------- junctions ----------

  const degree = new Uint8Array(X.length);
  const wide = new Float32Array(X.length); // widest road at a node, then the next widest
  const wide2 = new Float32Array(X.length);
  for (const w of ways) {
    if (w.cls > DRIVE) continue;
    w.nodes.forEach((n, i) => {
      degree[n] = Math.min(250, degree[n] + (i === 0 || i === w.nodes.length - 1 ? 1 : 2));
      const half = w.width / 2;
      if (half > wide[n]) {
        wide2[n] = wide[n];
        wide[n] = half;
      } else if (half > wide2[n]) wide2[n] = half;
    });
  }

  // ---------- split at junctions and tile borders ----------

  const tiles = new Map();
  let cutId = X.length;
  const put = (x, z, edge) => {
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    if (!inWorld(tx, tz)) return;
    const k = tileKey(tx, tz);
    (tiles.get(k) ?? tiles.set(k, []).get(k)).push(edge);
  };
  const trim = (w, n) => {
    if (degree[n] < 3 || w.cls > DRIVE) return 0;
    const half = w.width / 2;
    return Math.max(1.5, half >= wide[n] - 0.01 ? wide2[n] || half : wide[n]);
  };

  function emit(w, nodes) {
    // Points along this stretch, with an extra one where a ramp touches the ground.
    const pts = [[X[nodes[0]], Z[nodes[0]], H[nodes[0]]]];
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1], c = nodes[i];
      const d = dist(a, c);
      if (d < 0.02) continue;
      const lo = Math.min(H[a], H[c]), hi = Math.max(H[a], H[c]);
      const run = hi / SLOPE[w.cls], climb = (hi - lo) / STAIRS;
      if (w.level && w.cls > DRIVE && hi - lo > 0.3 && climb < d * 0.85) {
        // A footbridge stays up as long as possible.
        const t = H[a] > H[c] ? 1 - climb / d : climb / d;
        pts.push([X[a] + (X[c] - X[a]) * t, Z[a] + (Z[c] - Z[a]) * t, hi]);
      } else if (lo < 0.02 && hi > 0.3 && run < d * 0.8) {
        const t = H[a] > H[c] ? run / d : 1 - run / d;
        pts.push([X[a] + (X[c] - X[a]) * t, Z[a] + (Z[c] - Z[a]) * t, 0]);
      }
      pts.push([X[c], Z[c], H[c]]);
    }
    if (pts.length < 2) return;
    let part = [pts[0]];
    let from = nodes[0];
    let trimFrom = trim(w, nodes[0]);
    let steep = false; // stairs from here on?
    const flush = (to, trimTo) => {
      if (part.length > 1) {
        const mid = part.length >> 1;
        const mx = (part[mid - 1][0] + part[mid][0]) / 2, mz = (part[mid - 1][1] + part[mid][1]) / 2;
        put(mx, mz, { ...w, cls: steep ? STEPS : w.cls, pts: part, a: from, b: to, ta: trimFrom, tb: trimTo });
      }
    };
    for (let i = 1; i < pts.length; i++) {
      const [ax, az, ah] = pts[i - 1], [bx, bz, bh] = pts[i];
      const climb = Math.abs(bh - ah);
      if (w.cls > DRIVE && w.cls !== STEPS && (climb > 0.3 && climb > Math.hypot(bx - ax, bz - az) * 0.28) !== steep) {
        flush(cutId++, 0);
        part = [pts[i - 1]];
        steep = !steep;
      }
      const cuts = [];
      for (let k = Math.floor(Math.min(ax, bx) / TILE) + 1; k * TILE < Math.max(ax, bx); k++) cuts.push((k * TILE - ax) / (bx - ax));
      for (let k = Math.floor(Math.min(az, bz) / TILE) + 1; k * TILE < Math.max(az, bz); k++) cuts.push((k * TILE - az) / (bz - az));
      for (const t of cuts.sort((p, q) => p - q)) {
        const at = [ax + (bx - ax) * t, az + (bz - az) * t, ah + (bh - ah) * t];
        part.push(at);
        const id = cutId++;
        flush(id, 0);
        part = [at];
        from = id;
        trimFrom = 0;
      }
      part.push(pts[i]);
    }
    const last = nodes[nodes.length - 1];
    flush(last, trim(w, last));
  }

  for (const w of ways) {
    if (w.cls > DRIVE) {
      emit(w, w.nodes);
      continue;
    }
    let start = 0;
    for (let i = 1; i < w.nodes.length; i++) {
      if (i === w.nodes.length - 1 || degree[w.nodes[i]] >= 3) {
        emit(w, w.nodes.slice(start, i + 1));
        start = i;
      }
    }
  }
  return { tiles, lifted: lifted.length, ways, tall: [...groups.values()].filter((g) => g.tall).length, low: [...groups.values()].filter((g) => !g.tall).length };
}
