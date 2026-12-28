// Chooses the streets on which the cars of the jams drive in the 3D city: the jammed roads themselves, and where one of them ends a way on for the
// cars, so that they do not come out of nothing or vanish where somebody stands and looks.

import { TILE } from '../../shared/geo.js';
import { AISLE, LINK, ONEWAY, ROAD } from '../../shared/kinds.js';
import { angle, costOf, heading, lanesOf, lengthOf } from '../../src/roads/pieces.js';

const CRUMB = 0.6; // metres: shorter pieces were left over where the map was cut into tiles
const CORNER = 2.1; // radians: nobody drives around a sharper one
const AWAY = 600, FAR = 2200; // metres that the way goes on behind the end of a road, at least and at most
const QUIET = 380; // metres from a station where it may end

// The streets of all tiles as one network. Give it tile after tile.
export class Streets {
  constructor() {
    this.edges = [];
    this.counts = new Map(); // how many streets for cars each tile has. Paths are not counted: they are mended often, see shared/links.js
    this.same = []; // node -> a node that is the same place, or itself
    this.borders = new Map();
  }

  node(n) {
    while (this.same[n] !== n) n = this.same[n] = this.same[this.same[n]];
    return n;
  }

  add(key, tile) {
    const ids = new Map(), node = (id) => ids.get(id) ?? ids.set(id, this.same.push(this.same.length) - 1).get(id);
    const cars = tile.roads.filter((e) => e.cls <= ROAD.street);
    this.counts.set(key, cars.length);
    cars.forEach((e, index) => {
      if (e.flags & AISLE) return;
      const length = lengthOf(e), a = node(e.a), b = node(e.b);
      if (length < CRUMB) this.same[this.node(a)] = this.node(b);
      else {
        const { cls, flags, lanes, n } = e, pts = Array.from(e.pts, (v, i) => v + (i % 2 ? tile.oz : tile.ox));
        this.edges.push({ key, index, cls, flags, lanes, n, pts, a, b, length, name: tile.names[e.name], ways: new Map() });
      }
      this.border(a, e.pts[0], e.pts[1], e.lift?.[0] ?? 0, tile);
      this.border(b, e.pts[e.n * 2 - 2], e.pts[e.n * 2 - 1], e.lift?.[e.n - 1] ?? 0, tile);
    });
  }

  // At the edge of a tile a street goes on in the next one.
  border(n, x, z, lift, { ox, oz }) {
    if (Math.min(x, z) > 1 && Math.max(x, z) < TILE - 1) return;
    x += ox;
    z += oz;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const o of this.borders.get(`${Math.floor(x / 2) + i}_${Math.floor(z / 2) + j}`) ?? []) {
        if (o.ox === ox && o.oz === oz || Math.abs(o.x - x) > 1.2 || Math.abs(o.z - z) > 1.2 || Math.abs(o.lift - lift) > 1.5) continue;
        this.same[this.node(n)] = this.node(o.n);
      }
    }
    const cell = `${Math.floor(x / 2)}_${Math.floor(z / 2)}`;
    this.borders.set(cell, [...(this.borders.get(cell) ?? []), { n, x, z, lift, ox, oz }]);
  }

  // Which ways of driving leave a place, and which lead to it
  connect() {
    this.leaving = new Map();
    this.coming = new Map();
    const note = (map, n, way) => (map.has(n) ? map.get(n).push(way) : map.set(n, [way]));
    for (const e of this.edges) {
      for (const dir of e.flags & ONEWAY ? [1] : [1, -1]) {
        const way = { e, dir, from: this.node(dir > 0 ? e.a : e.b), to: this.node(dir > 0 ? e.b : e.a), road: -1, beyond: false };
        e.ways.set(dir, way);
        note(this.leaving, way.from, way);
        note(this.coming, way.to, way);
      }
    }
  }

  // The best way to go on from the end of one, or back from its start
  onward(way, back) {
    const own = heading(way.e, way.dir, !back);
    let best, least = Infinity;
    for (const to of (back ? this.coming.get(way.from) : this.leaving.get(way.to)) ?? []) {
      const turn = angle(own, heading(to.e, to.dir, back)), cost = costOf(way.e, to.e, turn, to.road === way.road && !to.beyond) - (to.road >= 0 ? 0.3 : 0);
      if (to.e !== way.e && Math.abs(turn) < CORNER && cost < least) [best, least] = [to, cost];
    }
    return best;
  }
}

const inside = (pts, [x0, z0, x1, z1]) => pts.some((x, i) => i % 2 === 0 && x > x0 && x < x1 && pts[i + 1] > z0 && pts[i + 1] < z1);

// roads: [{ names, box }], in the order of their numbers. stations: [{ x, z }].
// Gives a Map: key of a tile -> its ways, [{ index, dir, road, beyond }], dir 0 for both ways.
export function jamWays(streets, roads, stations) {
  streets.connect();
  const chosen = [];
  const take = (way, road, beyond) => {
    Object.assign(way, { road, beyond });
    chosen.push(way);
  };
  const numbers = new Map(roads.flatMap(({ names }, i) => names.map((n) => [n, i])));
  for (const e of streets.edges) {
    const road = numbers.get(e.name);
    if (road === undefined || e.flags & LINK || e.cls > ROAD.secondary || (roads[road].box && !inside(e.pts, roads[road].box))) continue;
    for (const way of e.ways.values()) take(way, road, false);
  }
  // A narrow piece that leaves a wide road of the same name, or leads to it, is a place to turn around.
  const small = chosen.filter((w) => w.e.lanes === 1 && w.e.flags & ONEWAY && [...streets.leaving.get(w.from) ?? [], ...streets.coming.get(w.to) ?? [], ...streets.coming.get(w.from) ?? [], ...streets.leaving.get(w.to) ?? []]
    .some((o) => o.road === w.road && lanesOf(o.e) > 1));
  for (const way of small) way.road = -1;

  const alone = (x, z) => stations.every((s) => Math.hypot(s.x - x, s.z - z) > QUIET);
  const follow = (start, back) => {
    for (let way = start, gone = 0; gone < FAR; ) {
      const to = streets.onward(way, back);
      if (!to || to.road >= 0) return; // nothing goes on, or it has reached another one
      take(to, start.road, true);
      way = to;
      gone += to.e.length;
      const i = to.dir > 0 === back ? 0 : to.e.n - 1;
      if (gone > AWAY && alone(to.e.pts[i * 2], to.e.pts[i * 2 + 1])) return;
    }
  };
  for (const way of chosen.filter((w) => w.road >= 0)) {
    follow(way, false);
    follow(way, true);
  }

  const out = new Map();
  for (const { e, dir, road, beyond } of chosen) {
    if (road < 0) continue;
    const list = out.get(e.key) ?? out.set(e.key, []).get(e.key), twin = list.find((w) => w.index === e.index && w.road === road && w.beyond === beyond);
    if (twin) twin.dir = 0;
    else list.push({ index: e.index, dir, road, beyond });
  }
  for (const list of out.values()) list.sort((p, q) => p.road - q.road || p.beyond - q.beyond || p.index - q.index);
  return out;
}
