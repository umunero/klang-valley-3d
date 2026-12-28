// Finds the fastest ways across the Klang Valley by train and on foot, with the time each part takes.
// All times are in seconds. It only reads the network, so it runs without the game.

import { behind, mallDoors } from '../../shared/doors.js';
import { STAIRS } from '../../shared/footways.js';
import { FLOOR, exitShape, stationLayout, toWorld } from '../../shared/station.js';
import { passageBetween, passages } from './passage.js';

export const WALK = 1.35; // walking speed, metres per second
export const DETOUR = 1.3; // streets and passages are longer than the straight line
const DOORS_SHUT = 6; // the doors close this long before a train leaves
const INSIDE = { under: 150, high: 105, ground: 75 }; // between the street and the platform
const TO_DOOR = { under: 90, high: 75 }; // between the platform and the gates, or a door of the hall above the street
const NEAREST = 7; // stations looked at around both ends
const WALK_LIMIT = 25 * 60; // longest walk that is offered instead of a train
const SILLY = 1.6; // routes this many times longer than the best are left out
const TRAIPSE = 10 * 60; // nor ones with this much more walking and no fewer changes

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const mod = (a, b) => ((a % b) + b) % b;
const streetTime = (a, b) => (far(a, b) * DETOUR) / WALK;

// Of these routes the one that goes the same way as another: the same lines, on and off at the same stations. Else the other one itself:
// with the same lines one can still change somewhere else, and pay another number of times.
export function sameWay(route, found) {
  const rides = (r) => r.legs.filter((g) => g.kind === 'ride').map((g) => [g.line, g.stations[0], g.stations.at(-1)]).join();
  const want = rides(route);
  return found.find((r) => rides(r) === want) ?? route;
}

export class Planner {
  constructor(network) {
    this.network = network;
    this.passages = passages(network.stations); // changes that can be walked in the game
    this.stops = network.lines.flatMap((line) => line.stops.flat());
    this.id = new Map(this.stops.map((q, i) => [q, i]));
    this.first = new Map(); // number of the first stop of each line and direction
    for (const [i, q] of this.stops.entries()) if (q.i === 0) this.first.set(q.line.stops[q.d], i);
    this.atStation = network.stations.map((st) => this.stops.filter((q) => q.station === st));
    this.exits = network.stations.map((st) => streetExits(st));
    this.doors = network.stations.map((st) => mallDoors(st)); // to malls, over a bridge or through a tunnel
    // Ampang and Sri Petaling trains that stop at the same platform edge.
    this.twins = this.stops.map((q) => this.atStation[q.station.id].find((o) => o.line !== q.line && o.d === q.d && o.track === q.track));
    this.changes = this.stops.map((q) => this.changesFrom(q).map((c) => ({ ...c, id: this.id.get(c.to) })));
  }

  // Riding time from the first stop of a line to each of its stops.
  along(line, d) {
    const list = (typeof line === 'number' ? this.network.lines[line] : line).stops[d];
    return list.map((q, i) => ({ station: q.station.id, seconds: i ? this.network.ride(list[0], q) : 0 }));
  }

  // from / to: { x, z, name? } or { station: id, platform?: already standing on the platform }.
  // from may also be { aboard: { line, d, i: next stop, left: seconds until there }, x, z }.
  // trains: only ways with a train, also when walking is quicker.
  routes(from, to, { typical = false, max = 3, trains = false } = {}) {
    const start = this.spot(from, 'Start'), end = this.spot(to, 'Destination');
    const trip = { from, to, start, end, typical, seeds: this.seeds(from, start), ends: this.ends(to, end) };
    const found = [];
    const add = (route) => route && found.push(route);
    const best = this.search(trip, {});
    add(best);
    if (best) {
      add(this.search(trip, { penalty: 900 })); // as few changes as possible
      add(this.search(trip, { walking: 2.5 })); // as little walking as possible
      const used = new Set(best.legs.filter((g) => g.kind === 'ride').map((g) => g.line));
      for (const line of used) add(this.search(trip, { without: line }));
    }
    if (trains && best?.legs.some((g) => g.kind === 'ride')) return this.pick(found.filter((r) => r.legs.some((g) => g.kind === 'ride')), max);
    const walk = from.aboard ? null : this.walkRoute(trip);
    const fastest = Math.min(Infinity, ...found.map((r) => r.total));
    if (walk && (!found.length || (walk.total < fastest && walk.total < WALK_LIMIT))) found.push(walk);
    // A train is pointless if it leaves more to walk than going on foot all the way.
    const useful = walk ? found.filter((r) => r === walk || onFoot(r) < walk.total) : found;
    return this.pick(useful.length ? useful : found, max);
  }

  // Keeps the fastest routes that are really different from each other.
  pick(found, max) {
    // Two ways to the same train arrive together: the one with less walking comes first.
    const feet = (r) => r.walk + r.change;
    found.sort((a, b) => Math.round(a.total) - Math.round(b.total) || feet(a) - feet(b));
    const kept = [];
    for (const r of found) {
      if (kept.length >= max || r.total > found[0].total * SILLY + 60) continue;
      // The same lines in the same order, or an extra train that gains nothing.
      // Walking all the way does not make a train pointless.
      const mine = this.lineList(r);
      const worse = kept.some((k) => {
        const theirs = this.lineList(k);
        if (String(theirs) === String(mine)) return true;
        if (onFoot(r) > onFoot(k) + TRAIPSE && r.changes >= k.changes) return true;
        return theirs.length > 0 && theirs.every((l) => mine.includes(l)) && k.changes <= r.changes && k.walk <= r.walk + 60;
      });
      if (!worse) kept.push(r);
    }
    return kept;
  }

  // The lines of a route in order. Ampang and Sri Petaling count as one on the track they share.
  lineList(route) {
    const shared = (id) => this.network.stations[id].codes.AG !== undefined && this.network.stations[id].codes.SP !== undefined;
    return route.legs.filter((g) => g.kind === 'ride').map((g) => (shared(g.stations[0]) && shared(g.stations.at(-1)) ? 'AG or SP' : g.line));
  }

  spot(p, name) {
    if (p.station === undefined) return { x: p.x, z: p.z, name: p.name ?? name };
    const st = this.network.stations[p.station];
    return { x: st.x, z: st.z, name: st.name, station: st.id };
  }

  platformSpot(st) {
    return { x: st.x, z: st.z, name: st.name, station: st.id };
  }

  // The stations to think about: the nearest ones and everything joined to them.
  around(p) {
    const away = this.network.stations.map((st) => this.exits[st.id].reduce((m, e) => Math.min(m, reachOf(e, p, this.exits[st.id])), far(st, p)));
    const near = [...this.network.stations].sort((a, b) => away[a.id] - away[b.id]).slice(0, NEAREST);
    return [...new Set(near.flatMap((st) => this.network.hubs.get(st.hub)))];
  }

  nearestExit(st, p) {
    const list = this.exits[st.id];
    let best = 0;
    for (let i = 1; i < list.length; i++) if (reachOf(list[i], p, list) < reachOf(list[best], p, list)) best = i;
    return this.exitSpot(st, best);
  }

  // bridge: it is the foot of a footbridge to a door of the hall, see shared/footways.js. Those come after the exits with stairs.
  exitSpot(st, exit) {
    const { x, z, way, through } = this.exits[st.id][exit];
    return { x, z, name: st.name, station: st.id, exit, ...(way && { bridge: true, through }) };
  }

  insideTime(st, exit) {
    if (exit.bridge) return TO_DOOR.high + this.exits[st.id][exit.exit].metres / WALK;
    const base = INSIDE[st.kind === 'under' ? 'under' : st.kind === 'ground' || st.sunken ? 'ground' : 'high'];
    return Math.min(180, base + Math.max(0, far(st, exit) - 80) * 0.5);
  }

  // Walking between the street and a platform, in either direction.
  inOut(st, place, part, exit = this.nearestExit(st, place)) {
    const platform = this.platformSpot(st);
    const [from, to] = part === 'in' ? [exit, platform] : [platform, exit];
    return { exit, leg: { kind: 'walk', part, seconds: this.insideTime(st, exit), metres: exit.bridge ? this.exits[st.id][exit.exit].inside : far(exit, st) * DETOUR, from, to } };
  }

  // The way out of a station that needs no street: through a door of its hall to a place behind it. Null where there is none.
  byDoor(st, end) {
    const door = this.doors[st.id].find((d) => behind(d, end));
    if (!door) return null;
    const { x, z, metres, i } = door;
    return { kind: 'walk', part: 'out', seconds: TO_DOOR[st.kind] + metres / WALK, metres, from: this.platformSpot(st), to: { x, z, name: door.name, station: st.id, door: i } };
  }

  street(from, to) {
    return { kind: 'walk', part: 'street', seconds: streetTime(from, to), metres: far(from, to) * DETOUR, from, to };
  }

  // The ways of getting from the start onto a platform: { stop, legs }.
  seeds(from, start) {
    if (from.aboard) return [];
    const own = from.station === undefined ? null : this.network.stations[from.station];
    const stations = own ? this.network.hubs.get(own.hub) : this.around(start);
    const enter = own && !from.platform ? [this.inOut(own, start, 'in').leg] : [];
    return stations.flatMap((st) => {
      if (own && st !== own) return this.atStation[st.id].map((stop) => ({ stop, legs: [...enter, this.changeLeg(own, st, own, stop)] }));
      let legs = enter;
      if (!own) {
        const { exit, leg } = this.inOut(st, start, 'in');
        legs = [this.street(start, exit), leg];
      }
      return this.atStation[st.id].map((stop) => ({ stop, legs }));
    });
  }

  // The ways from a platform to the destination, per station id.
  ends(to, end) {
    const own = to.station === undefined ? null : this.network.stations[to.station];
    const stations = own ? this.network.hubs.get(own.hub) : this.around(end);
    return new Map(stations.map((st) => {
      if (own) {
        const { leg } = this.inOut(own, end, 'out');
        return [st.id, st === own ? [leg] : [this.changeLeg(st, own), leg]];
      }
      const door = this.byDoor(st, end);
      if (door) return [st.id, [door]];
      const { exit, leg } = this.inOut(st, end, 'out');
      return [st.id, [leg, this.street(exit, end)]];
    }));
  }

  // Walking from one station to another station of the same hub. from, to: the stops, where it matters which
  // platform it is and the way is known.
  changeLeg(a, b, from = a, to = b) {
    const known = this.walked(a, b, from, to);
    if (known) return { kind: 'change', ...known, from: this.platformSpot(a), to: this.platformSpot(b) };
    const metres = far(a, b) * DETOUR;
    const stairs = 90 + (a.kind === 'under' || b.kind === 'under' ? 30 : 0);
    return { kind: 'change', seconds: metres / WALK + stairs, metres, from: this.platformSpot(a), to: this.platformSpot(b) };
  }

  // The real length of a change, where the game has the rooms for it.
  walked(a, b, from, to) {
    return passageBetween(this.passages, a.id, b.id)?.walk(from, to) ?? null;
  }

  // The platforms you can walk to after getting off at a stop.
  changesFrom(q) {
    const st = q.station;
    return this.network.hubs.get(st.hub).flatMap((other) => this.atStation[other.id]
      .filter((o) => o !== q && !(o.line === q.line && o.d === q.d) && o.i < o.line.stops[o.d].length - 1)
      .map((to) => {
        if (other !== st) return { to, leg: this.changeLeg(st, other, q, to) };
        const same = to.track === q.track; // both trains use one platform edge
        const known = same ? null : this.walked(st, st, q, to);
        const seconds = same ? 0 : known?.seconds ?? (st.island && !st.stacked ? 30 : 90);
        const spot = this.platformSpot(st);
        return { to, leg: { kind: 'change', seconds, metres: known?.metres ?? (seconds && 40), from: spot, to: spot, same } };
      }));
  }

  // Seconds from now until a train that can still be boarded after `at` seconds leaves.
  departs(stop, at) {
    const { line } = stop;
    return at + mod(stop.leave - DOORS_SHUT - this.network.clock - at - line.offset, line.headway) + DOORS_SHUT;
  }

  // The trains that can be taken from a platform, with the wait for each. The other line that uses
  // the same platform edge counts for the stops both lines serve.
  boarding(stop, time, typical, without) {
    const twin = this.twins[this.id.get(stop)];
    const one = (q, share) => q && q.line.index !== without
      ? { stop: q, wait: typical ? q.line.headway / 2 / share : this.departs(q, time) - time }
      : null;
    const solo = one(stop, 1);
    if (!twin || twin.station.codes[stop.line.id] === undefined || stop.station.codes[twin.line.id] === undefined) return { solo };
    const a = one(stop, 2), b = one(twin, 2);
    const both = a && b ? (b.wait < a.wait ? { ...b, any: [twin, stop] } : { ...a, any: [stop, twin] }) : null;
    return { solo, both, shared: (q) => q.station.codes[twin.line.id] !== undefined };
  }

  // Dijkstra. A state is a stop, either waiting on its platform (even) or just got off there (odd).
  search(trip, { penalty = 60, walking = 1, without = -1 }) {
    const labels = new Array(this.stops.length * 2);
    const heap = new Heap();
    const reach = (state, time, cost, prev, step) => {
      if (labels[state] && labels[state].cost <= cost) return;
      labels[state] = { state, time, cost, prev, step };
      heap.push(cost, labels[state]);
    };
    for (const { stop, legs } of trip.seeds) {
      const time = sumOf(legs);
      reach(this.id.get(stop) * 2, time, time * walking, null, { legs });
    }
    if (trip.from.aboard) this.aboard(trip.from.aboard, reach);

    let best = null;
    while (heap.size) {
      const label = heap.pop();
      if (label !== labels[label.state]) continue;
      if (best && label.cost >= best.cost) break;
      const stop = this.stops[label.state >> 1];
      if (label.state & 1) {
        const out = trip.ends.get(stop.station.id);
        const cost = out && label.cost + sumOf(out) * walking;
        if (out && (!best || cost < best.cost)) best = { cost, label, out };
        for (const { id, leg } of this.changes[label.state >> 1]) {
          const next = label.cost + leg.seconds * walking;
          if (!(labels[id * 2]?.cost <= next)) reach(id * 2, label.time + leg.seconds, next, label, { legs: [leg] });
        }
        continue;
      }
      const { solo, both, shared } = this.boarding(stop, label.time, trip.typical, without);
      const list = stop.line.stops[stop.d], first = this.first.get(list);
      for (let j = stop.i + 1; j < list.length; j++) {
        const to = list[j];
        const go = both && shared(to) ? both : solo;
        if (!go) continue;
        const seconds = this.network.ride(stop, to);
        const took = go.wait + seconds;
        // The other line numbers its stops differently.
        const k = go.stop === stop ? j : go.stop.line.stops[stop.d].findIndex((q) => q.station === to.station);
        const state = (first + j) * 2 + 1, cost = label.cost + took + penalty;
        if (labels[state]?.cost <= cost || cost >= best?.cost) continue;
        reach(state, label.time + took, cost, label, { ride: { ...go, j: k, seconds } });
      }
    }
    return best && this.route(trip, best);
  }

  // Already in a train: every stop it will still reach, also on the way back from the end.
  aboard({ line, d, i, left }, reach) {
    const l = this.network.lines[line];
    const next = l.stops[d][i];
    for (const list of [l.stops[d].slice(i), l.stops[1 - d].slice(1)]) {
      for (const q of list) {
        const seconds = left + mod(q.arrive - next.arrive, l.loop);
        const from = q.d === d ? Math.max(0, i - 1) : 0;
        reach(this.id.get(q) * 2 + 1, seconds, seconds, null, { ride: { stop: l.stops[q.d][from], wait: 0, j: q.i, seconds, aboard: true } });
      }
    }
  }

  // Turns the chain of labels into legs.
  route(trip, { label, out }) {
    const steps = [];
    for (let l = label; l; l = l.prev) steps.unshift(l.step);
    const legs = [];
    for (const step of steps) {
      if (!step.ride) {
        legs.push(...step.legs);
        continue;
      }
      const { stop, wait, any, j, seconds, aboard } = step.ride;
      const { line, d, i } = stop;
      const towards = line.ends[d];
      const other = any && any.map((q) => ({ line: q.line.index, d: q.d, towards: q.line.ends[q.d] }));
      const extra = other ? { any: other } : {};
      if (!aboard) legs.push({ kind: 'wait', seconds: wait, station: stop.station.id, line: line.index, d, towards, headway: line.headway, ...extra });
      const stations = line.stops[d].slice(i, j + 1).map((q) => q.station.id);
      legs.push({ kind: 'ride', seconds, line: line.index, d, i, j, stations, towards, ...extra });
    }
    legs.push(...out);
    return this.total(trip, legs);
  }

  // Walking all the way, leaving the platform first if that is where the trip starts. To a station it
  // leads to the closest entrance, or over the way on foot between the two where there is one.
  walkRoute(trip) {
    const { from, to, start, end } = trip, { stations } = this.network, a = stations[from.station], b = stations[to.station];
    const passage = a && b && a !== b ? passageBetween(this.passages, a.id, b.id) : null;
    if (passage) return this.total(trip, [{ ...this.changeLeg(a, b), ...passage.over(a, b, from.platform) }]);
    const goal = (place) => (to.station === undefined ? end : this.nearestExit(stations[to.station], place));
    if (!from.platform) return this.total(trip, [this.street(start, goal(start))]);
    const door = to.station === undefined && this.byDoor(a, end);
    if (door) return this.total(trip, [door]);
    const { exit, leg } = this.inOut(stations[from.station], end, 'out');
    return this.total(trip, [leg, this.street(exit, goal(exit))]);
  }

  total(trip, all) {
    const legs = all.filter((g) => g.kind !== 'walk' || g.seconds > 0.5 || all.length === 1).map((g) => ({ ...g }));
    const of = (kind) => sumOf(legs.filter((g) => g.kind === kind));
    const rides = legs.filter((g) => g.kind === 'ride');
    const walk = of('walk'), wait = of('wait'), ride = of('ride'), change = of('change');
    return {
      total: walk + wait + ride + change, walk, wait, ride, change,
      metres: legs.reduce((s, g) => s + (g.metres ?? 0), 0),
      stops: rides.reduce((s, g) => s + g.stations.length - 1, 0),
      changes: Math.max(0, rides.length - 1),
      legs,
      from: trip.from, to: trip.to, start: trip.start, end: trip.end,
    };
  }
}

// How far an exit is from a place, with what the way over a footbridge is longer than by usual stairs (more). Straight lines do not know the rivers and railways: at the
// foot of a footbridge the real way in the street is known, and to a place nearer to it than to the stairs, the way to those cannot be much shorter.
function reachOf(exit, p, all) {
  let least = far(exit, p) + (exit.more ?? 0) / DETOUR;
  if (!exit.way) for (const e of all) if (e.way && far(e, p) < far(exit, p)) least = Math.max(least, (e.street - STAIRS) / DETOUR - far(e, p));
  return least;
}
const sumOf = (legs) => legs.reduce((s, g) => s + g.seconds, 0);
const onFoot = (route) => route.walk + route.change;

// Where the ways into a station reach the street. Heights of the ground are not known here, so for
// stations above ground the length of the stairs is estimated.
function streetExits(st) {
  if (!st.exits?.length) return [{ x: st.x, z: st.z }];
  if (st.kind === 'under') return st.exits.map((e) => ({ x: e.x, z: e.z, name: e.name }));
  const L = stationLayout(st);
  const drop = st.sunken ? 0.3 : st.kind === 'high' ? 7 : 6.5;
  const stairs = st.exits.map((e) => {
    const { foot, step } = exitShape(L, e, drop);
    const [x, z] = toWorld(st, foot[0] + step[0] * 1.5, foot[1] + step[1] * 1.5);
    return { x, z, name: e.name };
  });
  return [...stairs, ...(st.footways ?? []).map(({ u, side, metres, street, way }) => {
    const [x, z] = way.at(-1);
    return { x, z, way, metres, street, through: st.exits.find((e) => e.open && e.u === u && e.side === side)?.name, more: metres - STAIRS, inside: metres + Math.hypot(u, side > 0 ? L.v1 : L.v0) * DETOUR }; // inside: from the platform
  })];
}

// Where to stand on the platform for the trains of a stop.
export function platformAt(stop) {
  const st = stop.station;
  const L = stationLayout(st);
  for (const [n, p] of L.platforms.entries()) {
    const k = p.edges.indexOf(stop.track);
    if (k < 0) continue;
    const [x, z] = toWorld(st, 0, k ? p.b(0) - 1.2 : p.a(0) + 1.2);
    return { x, z, y: (st.stacked ? st.ys[n] : st.y) + FLOOR };
  }
  return { x: st.x, z: st.z, y: st.y + FLOOR };
}

// A small priority queue, lowest cost first.
class Heap {
  constructor() {
    this.cost = [];
    this.item = [];
  }

  get size() {
    return this.item.length;
  }

  push(cost, item) {
    const c = this.cost, v = this.item;
    let i = v.length;
    while (i) {
      const up = (i - 1) >> 1;
      if (c[up] <= cost) break;
      c[i] = c[up];
      v[i] = v[up];
      i = up;
    }
    c[i] = cost;
    v[i] = item;
  }

  pop() {
    const c = this.cost, v = this.item;
    const top = v[0];
    const cost = c.pop(), item = v.pop();
    const n = v.length;
    if (!n) return top;
    let i = 0;
    for (;;) {
      let down = i * 2 + 1;
      if (down >= n) break;
      if (down + 1 < n && c[down + 1] < c[down]) down++;
      if (c[down] >= cost) break;
      c[i] = c[down];
      v[i] = v[down];
      i = down;
    }
    c[i] = cost;
    v[i] = item;
    return top;
  }
}
