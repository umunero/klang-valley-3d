// Timetable, route planner and guide, checked against published times. Run: node --test tests/planner.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { Network } from '../src/transit/network.js';
import { Guide } from '../src/transit/guide.js';
import { Planner, platformAt } from '../src/transit/planner.js';
import { slowness } from './slowness.js';

const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url))));
const fresh = () => {
  const network = new Network(data);
  return { network, planner: new Planner(network) };
};
const { network, planner } = fresh();

const line = (id) => network.lines.find((l) => l.id === id);
const station = (name, code) => {
  const st = network.stations.find((s) => s.name === name && (!code || s.codes[code] !== undefined));
  assert.ok(st, `station ${name} ${code ?? ''}`);
  return st;
};
const rides = (route) => route.legs.filter((g) => g.kind === 'ride');
const sum = (legs) => legs.reduce((s, g) => s + g.seconds, 0);

// Riding time between two stations of one line, in minutes.
function rideTime(id, from, to) {
  for (const list of line(id).stops) {
    const a = list.find((q) => q.station.name === from), b = list.find((q) => q.station.name === to);
    if (a && b && a.i < b.i) return network.ride(a, b) / 60;
  }
  return NaN;
}

// Published riding times in minutes (sources: see the planner notes), end to end.
const WHOLE = [
  ['KJ', 'Gombak', 'Putra Heights', 85],
  ['AG', 'Sentul Timur', 'Ampang', 36],
  ['SP', 'Sentul Timur', 'Putra Heights', 65],
  ['SA', 'Bandar Utama', 'Johan Setia', 68],
  ['KG', 'Kwasa Damansara', 'Kajang', 88],
  ['PY', 'Kwasa Damansara', 'Putrajaya Sentral', 84],
  ['KT', 'KL Sentral', 'KLIA T2', 39],
  ['MR', 'KL Sentral', 'Titiwangsa', 24],
];

// Pairs of stations: line code at both ends, published minutes.
const PAIRS = [
  ['KJ', 'KL Sentral', 'KLCC', 12],
  ['KJ', 'KL Sentral', 'Masjid Jamek', 5],
  ['KJ', 'Pasar Seni', 'KLCC', 8],
  ['KJ', 'Subang Jaya', 'KL Sentral', 33],
  ['KJ', 'KL Sentral', 'Putra Heights', 53],
  ['KJ', 'Gombak', 'KLCC', 22],
  ['SP', 'Bandar Tasik Selatan', 'Masjid Jamek', 17],
  ['KG', 'Bukit Bintang', 'Muzium Negara', 7],
  ['KG', 'Bukit Bintang', 'Kajang', 45],
  ['KG', 'Muzium Negara', 'Kajang', 55],
  ['KG', 'Tun Razak Exchange', 'Kajang', 42],
  ['SA', 'Bandar Utama', 'Stadium Shah Alam', 23],
  ['KT', 'KL Sentral', 'KLIA T1', 36],
  ['KT', 'KL Sentral', 'Salak Tinggi', 29],
  ['KT', 'KL Sentral', 'Putrajaya & Cyberjaya', 19],
  ['MR', 'KL Sentral', 'Bukit Bintang', 11],
];

test('whole lines take the published time', () => {
  for (const [id, a, b, minutes] of WHOLE) {
    for (const [from, to] of [[a, b], [b, a]]) {
      const got = rideTime(id, from, to);
      assert.ok(Math.abs(got / minutes - 1) < 0.05, `${id} ${from} to ${to}: ${got.toFixed(1)} min, published ${minutes}`);
    }
  }
});

test('trains stop, start and run like real ones', () => {
  for (const l of network.lines) {
    assert.ok(l.dwell >= 20 && l.dwell <= 45, `${l.id} dwell ${l.dwell}`);
    for (const g of l.legs) {
      assert.ok(Math.max(...g.V) <= l.vmax + 0.01, `${l.id} too fast`);
      for (let i = 1; i < g.V.length; i++) {
        const a = (g.V[i] ** 2 - g.V[i - 1] ** 2) / (2 * (g.S[i] - g.S[i - 1]));
        assert.ok(a < 1.11 && a > -1.11, `${l.id} acceleration ${a}`);
      }
    }
  }
});

test('Ampang and Sri Petaling trains take turns on the shared track', () => {
  const ag = line('AG'), sp = line('SP');
  let checked = 0;
  for (const d of [0, 1]) {
    for (const a of ag.stops[d]) {
      const b = sp.stops[d].find((q) => q.station === a.station);
      if (!b || a.i === ag.stops[d].length - 1 || a.i === 0) continue;
      const gap = Math.abs((planner.departs(a, 0) - planner.departs(b, 0)) % 360);
      const apart = Math.min(gap, 360 - gap);
      assert.ok(Math.abs(apart - 180) < 1, `${a.station.name} d${d}: ${apart.toFixed(0)} s apart`);
      checked++;
    }
  }
  assert.ok(checked >= 16);
});

test('known pairs are within 10 % of the published time', () => {
  for (const [id, from, to, minutes] of PAIRS) {
    const routes = planner.routes({ station: station(from, id).id }, { station: station(to, id).id }, { typical: true });
    const direct = routes.find((r) => rides(r).length === 1 && network.lines[rides(r)[0].line].id === id);
    assert.ok(direct, `no direct ${id} route ${from} to ${to}`);
    // The KLIA timetable gives departures, so the stop at the far end belongs to it.
    const extra = id === 'KT' && to !== 'KLIA T1' ? line('KT').dwell : 0;
    const got = (rides(direct)[0].seconds + extra) / 60;
    assert.ok(Math.abs(got - minutes) <= Math.max(0.1 * minutes, 0.5), `${id} ${from} to ${to}: ${got.toFixed(1)} min, published ${minutes}`);
  }
});

// The same forty stations every time: all interchanges first, then spread over every line.
function mixed() {
  const out = new Set(['KL Sentral', 'KLCC', 'Masjid Jamek', 'Pasar Seni', 'Bukit Bintang', 'KLIA T1', 'KLIA T2', 'Gombak', 'Ampang', 'Kajang', 'Johan Setia', 'Putra Heights'].map((n) => station(n).id));
  for (let i = 3; out.size < 40; i = (i + 37) % network.stations.length) out.add(i);
  return [...out];
}

// Each leg starts where the one before it ended, and rides only go forwards.
function checkRoute(r, label) {
  assert.ok(Math.abs(r.total - sum(r.legs)) < 0.01, `${label}: total`);
  for (const kind of ['walk', 'wait', 'ride', 'change']) assert.ok(Math.abs(r[kind] - sum(r.legs.filter((g) => g.kind === kind))) < 0.01, `${label}: ${kind}`);
  assert.equal(r.changes, Math.max(0, rides(r).length - 1));
  let at = null;
  for (const g of r.legs) {
    assert.ok(g.seconds >= 0, `${label}: negative ${g.kind}`);
    if (g.kind === 'walk' || g.kind === 'change') {
      if (at) assert.equal(g.from.station, at.station, `${label}: ${g.kind} starts elsewhere`);
      if (at) assert.ok(Math.hypot(g.from.x - at.x, g.from.z - at.z) < 0.01, `${label}: gap before ${g.kind}`);
      at = g.to;
    } else if (g.kind === 'wait') {
      if (at) assert.equal(g.station, at.station, `${label}: waits at another station`);
      at = { ...network.stations[g.station], station: g.station };
    } else {
      const list = network.lines[g.line].stops[g.d];
      assert.ok(g.j > g.i || r.from.aboard, `${label}: ride goes nowhere`);
      assert.deepEqual(g.stations, list.slice(g.i, g.j + 1).map((q) => q.station.id), `${label}: wrong direction`);
      assert.equal(g.towards, network.lines[g.line].ends[g.d]);
      if (at) assert.equal(g.stations[0], at.station, `${label}: rides from elsewhere`);
      const end = g.stations.at(-1);
      at = { ...network.stations[end], station: end };
    }
  }
}

test('every pair of 40 stations has a sound route, about the same both ways', () => {
  const ids = mixed();
  const best = new Map();
  for (const a of ids) {
    for (const b of ids) {
      if (a === b) continue;
      const routes = planner.routes({ station: a }, { station: b }, { typical: true });
      const label = `${network.stations[a].name} to ${network.stations[b].name}`;
      assert.ok(routes.length >= 1 && routes.length <= 3, `${label}: ${routes.length} routes`);
      routes.forEach((r) => checkRoute(r, label));
      for (let i = 1; i < routes.length; i++) {
        assert.ok(routes[i].total >= routes[i - 1].total - 1, `${label}: order`);
        assert.ok(routes[i].total <= routes[0].total * 1.6 + 60, `${label}: silly route`);
      }
      best.set(`${a} ${b}`, routes[0].total);
    }
  }
  for (const a of ids) {
    for (const b of ids) {
      if (a >= b) continue;
      const there = best.get(`${a} ${b}`), back = best.get(`${b} ${a}`);
      assert.ok(Math.abs(there - back) <= Math.max(240, 0.12 * there), `${network.stations[a].name} / ${network.stations[b].name}: ${(there / 60).toFixed(1)} and ${(back / 60).toFixed(1)} min`);
    }
  }
});

test('routes between places, at the real next trains', () => {
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const place = () => ({ x: -18000 + random() * 27000, z: -8000 + random() * 34000 });
  for (let n = 0; n < 60; n++) {
    network.clock = random() * 5000;
    const from = place(), to = place();
    const routes = planner.routes(from, to);
    assert.ok(routes.length, 'no route');
    for (const r of routes) {
      checkRoute(r, `place ${n}`);
      // A train really stands there when the wait is over.
      let t = 0;
      for (const g of r.legs) {
        t += g.seconds;
        if (g.kind !== 'wait') continue;
        const l = network.lines[g.line];
        const stop = l.stops[g.d].find((q) => q.station.id === g.station);
        const now = network.clock;
        network.clock = now + t - 7;
        const there = Array.from({ length: l.count }, (_, k) => network.train(l, k, {})).some((tr) => tr.stop === stop && tr.doors > 0.5);
        network.clock = now;
        assert.ok(there, `no ${l.id} train at ${stop.station.name} after ${t.toFixed(0)} s`);
      }
    }
  }
  network.clock = 0;
});

test('no silly alternatives', () => {
  const at = (name, code) => ({ station: station(name, code).id });
  // Either train does on the shared track, so one of them alone is not another route.
  assert.equal(planner.routes(at('Masjid Jamek', 'AG'), at('Chan Sow Lin', 'AG'), { typical: true }).length, 1);
  // A train that leaves more walking than the whole way on foot.
  assert.equal(planner.routes(at('KLCC', 'KJ'), at('Persiaran KLCC', 'PY'), { typical: true }).length, 1);
  for (const r of planner.routes({ x: 330, z: 420 }, { x: -3300, z: 3900 }, { typical: true })) assert.ok(r.walk + r.change < 35 * 60);
});

test('a short walk is not a train ride', () => {
  for (const name of ['KLCC', 'KL Sentral', 'Masjid Jamek', 'Gombak', 'Bukit Bintang']) {
    const st = station(name);
    const [route] = planner.routes({ x: st.x + 40, z: st.z }, { x: st.x + 40, z: st.z + 300 });
    assert.equal(rides(route).length, 0, `near ${name}`);
    assert.ok(Math.abs(route.total - (300 * 1.3) / 1.35) < 1);
  }
});

test('riding times along a line', () => {
  for (const l of network.lines) {
    for (const d of [0, 1]) {
      const list = planner.along(l.index, d);
      assert.equal(list.length, l.stops[d].length);
      assert.equal(list[0].seconds, 0);
      for (let i = 1; i < list.length; i++) assert.ok(list[i].seconds > list[i - 1].seconds, `${l.id} ${d} ${i}`);
    }
  }
});

test('a search is quick', async () => {
  const ids = mixed();
  const times = [];
  for (let n = 0; n < 120; n++) {
    const a = ids[n % 40], b = ids[(n * 7 + 3) % 40];
    const t = performance.now();
    planner.routes({ station: a }, { station: b });
    times.push(performance.now() - t);
  }
  times.sort((x, y) => x - y);
  assert.ok(times[60] < 15 * (await slowness()), `median ${times[60].toFixed(1)} ms`);
});

// ---------- the guide, with a make-believe game ----------

class Ride {
  constructor(network, line, k) {
    Object.assign(this, { network, line, k });
  }

  get now() {
    return this.network.train(this.line, this.k, {});
  }

  nextStop(t = this.now) {
    if (!t.stop) return t.next;
    const list = this.line.stops[t.d];
    return list[Math.min(t.stop.i + 1, list.length - 1)];
  }

  untilNext(t = this.now) {
    if (!t.stop) return t.left;
    const to = this.nextStop(t);
    return to === t.stop ? 0 : t.left + (this.line.legs.find((g) => g.to === to)?.time ?? 0);
  }
}

// A player who simply does what the guide says.
class World {
  constructor(start) {
    Object.assign(this, fresh());
    this.game = { network: this.network, player: { x: start.x, y: 0, z: start.z }, mode: null, busy: false, travel: { ride: null, room: null, at: null } };
    this.guide = new Guide(this.game, this.planner);
    this.texts = [];
    this.routes = new Set();
    this.seconds = 0;
  }

  standing(stop) {
    const l = stop.line;
    for (let k = 0; k < l.count; k++) {
      const t = this.network.train(l, k, {});
      if (t.stop === stop && t.doors > 0.55) return new Ride(this.network, l, k);
    }
    return null;
  }

  platform(stop) {
    const edges = [{ stops: this.network.lines.flatMap((l) => l.stops.flat()).filter((q) => q.station === stop.station && q.track === stop.track) }];
    return { s: { id: stop.station.id }, on: true, edges };
  }

  walk(to) {
    if (!to) return false; // a new route is coming
    const { player } = this.game;
    const dx = to.x - player.x, dz = to.z - player.z;
    const d = Math.hypot(dx, dz);
    const go = Math.min(d, 4);
    if (d) {
      player.x += (dx / d) * go;
      player.z += (dz / d) * go;
    }
    return d < 4.5;
  }

  act(habits) {
    const { game, guide } = this;
    const { travel } = game;
    const leg = guide.leg;
    if (travel.ride) {
      const now = travel.ride.now;
      Object.assign(game.player, platformAt(now.stop ?? now.next));
      if (now.stop && now.doors > 0.55 && guide.text.startsWith('Get off at') && !habits.stayOn?.(now.stop)) {
        // As in the game: travel.at still shows the old station until the next frame.
        travel.ride = null;
        this.pending = this.platform(now.stop);
      }
      return;
    }
    if (leg.kind === 'wait') {
      this.walk(guide.target);
      const wanted = guide.stopsFor(leg);
      const stop = habits.board?.(wanted) ?? wanted.find((q) => this.standing(q));
      const ride = stop && this.standing(stop);
      if (ride) travel.ride = ride;
      return;
    }
    if (!this.walk(guide.target)) return;
    const wait = guide.coming();
    const stopAt = (id) => (wait && wait.station === id ? guide.stopsFor(wait)[0] : this.network.lines.flatMap((l) => l.stops.flat()).find((q) => q.station.id === id));
    if (leg.kind === 'change') {
      const id = leg.to.station;
      if (travel.at?.s.id !== id) {
        travel.at = { s: { id }, on: false };
        Object.assign(game.player, platformAt(stopAt(id)));
      } else travel.at = this.platform(stopAt(id));
    } else if (leg.part === 'in') {
      travel.at = travel.at ? this.platform(stopAt(leg.to.station)) : { s: { id: leg.to.station }, on: false };
    } else if (leg.part === 'out') {
      travel.at = null;
    }
  }

  // Plays until the guide is done, or for at most `limit` seconds.
  play(habits = {}, limit = 4 * 3600) {
    while (this.guide.route && !this.guide.done && this.seconds < limit) {
      this.network.clock++;
      this.seconds++;
      this.guide.update(1);
      if (this.pending) {
        this.game.travel.at = this.pending;
        this.pending = null;
        continue;
      }
      if (this.guide.done) break;
      const { text, left, metres } = this.guide;
      assert.ok(text && !text.includes('undefined') && !this.guide.next.includes('undefined'), `text "${text}" "${this.guide.next}"`);
      assert.ok(Number.isFinite(left) && Number.isFinite(metres), `left ${left} metres ${metres}`);
      if (text !== this.texts.at(-1)) this.texts.push(text);
      this.routes.add(this.guide.route);
      habits.each?.(this);
      this.act(habits);
    }
    return this.guide.done;
  }
}

const near = (st) => ({ x: st.x + 120, z: st.z + 90, name: `near ${st.name}` });

test('the guide leads through a whole trip with a change', () => {
  const from = near(station('KL Sentral', 'KJ')), to = near(station('Kajang'));
  const world = new World(from);
  const [route] = world.planner.routes(from, to);
  world.guide.start(route);
  const promised = world.guide.left;
  assert.ok(Math.abs(promised - route.total) < 90, `left ${promised.toFixed(0)}, route ${route.total.toFixed(0)}`);
  let last = promised;
  assert.ok(world.play({
    each: (w) => {
      // Missing a train may add the wait for the next one, never more.
      assert.ok(w.guide.left < last + 300, `time left jumped from ${last.toFixed(0)} to ${w.guide.left.toFixed(0)}`);
      last = w.guide.left;
    },
  }), `not there: ${world.guide.text}`);
  assert.equal(world.routes.size, 1, `new route although the player did as told: ${world.texts.join(' | ')}`);
  assert.ok(world.seconds < promised * 1.15 + 120, `took ${world.seconds} s, promised ${promised.toFixed(0)}`);
  assert.match(world.texts.join(' | '), /Walk to .*exit.*Take the train to Kajang.*Get off at Kajang.*Walk to near Kajang/);
});

test('who only wants to come to a station has arrived on its platform: the way out does not count in the time that is left', () => {
  // whole: a practice trip, it goes on to the street, but not for those who come to the station on foot, outside its gates
  for (const [to, whole, walks] of [[station('Kajang'), false, []], [station('KLCC'), false, []], [station('KLCC'), true, ['out']], [station('KL Sentral', 'MR'), false, ['change']], [station('KL Sentral', 'MR'), true, ['change']]]) {
    const world = new World(near(station('Kelana Jaya'))), { guide } = world, seen = [], [route] = world.planner.routes(world.game.player, { station: to.id }), out = route.legs.at(-1), how = `to ${to.name}${whole ? ', a practice trip' : ''}`;
    assert.ok(out.part === 'out' && out.seconds > 60, how);
    const after = route.legs.slice(route.legs.findLastIndex((g) => g.kind === 'ride') + 1).filter((g) => walks.includes(g.part ?? g.kind)), rest = after.reduce((s, g) => s + g.seconds, 0), total = route.total - (whole && !walks.includes('change') ? 0 : out.seconds);
    assert.equal(after.length, walks.length, how);
    guide.start(route, { whole });
    assert.ok(Math.abs(guide.left - total) < 60, `${guide.left.toFixed(0)} s at the start ${how}, it should be about ${total.toFixed(0)}`);
    assert.ok(Math.abs(guide.route.total - total) < 1e-6, `the bar at the top is ${guide.route.total.toFixed(0)} s long ${how}`);
    assert.ok(world.play({ each: ({ seconds, guide: { leg, left } }) => seen.push([leg.kind, seconds, left]) }), how);
    const [, at, left] = seen.filter(([kind]) => kind === 'ride').at(-1);
    assert.ok(Math.abs(left - rest) < 5, `${left.toFixed(0)} s when the doors open ${how}, it should be ${rest.toFixed(0)}`);
    if (!walks.length) assert.ok(world.seconds - at < 5, `arrived ${world.seconds - at} s later ${how}`);
  }
});

test('the guide counts the arrival and then switches itself off', () => {
  const world = new World(near(station('KLCC')));
  const [route] = world.planner.routes(world.game.player, near(station('Ampang Park', 'KJ')));
  world.guide.start(route);
  assert.ok(world.play());
  assert.match(world.guide.text, /^You have arrived/);
  for (let i = 0; i < 10; i++) world.guide.update(1);
  assert.equal(world.guide.route, null);
  assert.equal(world.guide.done, false);
});

test('either train will do on the shared Ampang and Sri Petaling track', () => {
  const from = { station: station('Sentul Timur').id }, to = { station: station('Pudu', 'AG').id };
  for (const id of ['AG', 'SP']) {
    const world = new World(network.stations[from.station]);
    const [route] = world.planner.routes(from, to);
    world.guide.start(route);
    assert.ok(world.play({ board: (wanted) => wanted.find((q) => q.line.id === id) }), `${id}: ${world.guide.text}`);
    assert.equal(world.routes.size, 1, `${id}: ${world.texts.join(' | ')}`);
  }
});

test('the guide makes a new route after the wrong train', () => {
  const from = { station: station('KL Sentral', 'KJ').id }, to = { station: station('KLCC').id };
  const world = new World(network.stations[from.station]);
  const [route] = world.planner.routes(from, to);
  world.guide.start(route);
  let wrong = true;
  assert.ok(world.play({
    board: (wanted) => {
      const w = wanted[0];
      const back = w.line.stops[1 - w.d].find((q) => q.station === w.station);
      if (!wrong) return null;
      if (!world.standing(back)) return false; // wait here for the wrong train
      wrong = false;
      return back;
    },
  }), `not there: ${world.texts.join(' | ')}`);
  assert.equal(wrong, false, 'the wrong train never came');
  assert.ok(world.routes.size > 1);
  assert.match(world.texts.join(' | '), /Get off at KL Sentral|Get off at Bangsar/);
});

test('the guide makes a new route after a missed stop', () => {
  const from = { station: station('KL Sentral', 'KJ').id }, to = { station: station('KLCC').id };
  const world = new World(network.stations[from.station]);
  const [route] = world.planner.routes(from, to);
  world.guide.start(route);
  let missed = 0;
  assert.ok(world.play({ stayOn: (stop) => stop.station.name === 'KLCC' && missed++ < 60 }), `not there: ${world.texts.join(' | ')}`);
  assert.ok(missed > 0 && world.routes.size > 1, 'no new route');
});

test('the guide starts again when the player walks away, and waits while they drive', () => {
  const from = near(station('Masjid Jamek')), to = near(station('Gombak'));
  const world = new World(from);
  const [route] = world.planner.routes(from, to);
  world.guide.start(route);
  world.game.mode = {};
  world.guide.update(1);
  assert.match(world.guide.text, /car/);
  assert.equal(world.guide.target, null);
  world.game.mode = null;
  world.guide.update(1);
  const bangsar = station('Bangsar');
  Object.assign(world.game.player, { x: bangsar.x + 60, z: bangsar.z });
  world.guide.update(1);
  assert.notEqual(world.guide.route, route);
  assert.equal(world.guide.route.start.name, 'Here');
  assert.ok(world.play(), `not there: ${world.texts.join(' | ')}`);
});

test('the guide starts again from a place that somebody was brought to at once, also when another entrance is next from there', () => {
  const park = { x: 197, z: 183, name: 'KLCC Park' }, merdeka = { x: -1995, z: 1080 };
  const world = new World(park), { guide, game } = world;
  const [route] = world.planner.routes(park, { station: station('KL Sentral', 'KJ').id });
  guide.start(route);
  guide.update(1);
  const first = guide.route;
  assert.match(guide.text, /KLCC/);
  game.busy = true;
  Object.assign(game.player, merdeka);
  guide.moved();
  guide.update(1);
  assert.equal(guide.route, first, 'not while it is dark');
  game.busy = false;
  guide.update(1);
  assert.equal(guide.route.start.name, 'Here');
  assert.doesNotMatch(guide.text, /KLCC/);
  assert.ok(guide.metres < 800, `${guide.metres} m to the first station`);
  assert.ok(world.play(), `not there: ${world.texts.join(' | ')}`);
});

test('the guide says to leave the station before a walk', () => {
  const klcc = station('KLCC', 'KJ');
  const world = new World(klcc);
  const [route] = world.planner.routes({ x: klcc.x + 30, z: klcc.z }, { x: klcc.x + 30, z: klcc.z + 400, name: 'the park' });
  world.game.travel.room = { id: klcc.id };
  world.guide.start(route);
  assert.equal(world.guide.text, 'Leave KLCC, then walk to the park');
  world.game.travel.room = null;
  world.guide.update(1);
  assert.equal(world.guide.text, 'Walk to the park');
});

test('the guide leads along the streets once the way is known', async () => {
  const klcc = station('KLCC', 'KJ'), here = { x: klcc.x + 900, z: klcc.z + 900 }, park = { x: here.x + 200, z: here.z, name: 'the park' };
  const world = new World(here), { guide, game } = world, asked = [];
  const soon = () => new Promise((done) => setImmediate(done));
  // A long house is in between: around it on the south side.
  const around = (from) => ({ open: true, goal: 0, points: Float32Array.from([from.x, here.z + 60, 0, here.x + 100, here.z + 60, 0, park.x, here.z + 60, 0]) });
  game.world = { solids: { version: 1, news: () => false, sweep: () => 1, dry: () => 1 }, findWay: async (from) => around(asked[asked.push({ ...from }) - 1]) };
  const [route] = world.planner.routes(here, park);
  assert.equal(route.legs.length, 1);
  guide.start(route);
  assert.equal(guide.target.x, park.x); // straight on for a moment
  await soon();
  guide.update(0.1);
  assert.ok(Math.hypot(guide.target.x - here.x, guide.target.z - here.z - 60) < 0.1);
  assert.ok(Math.abs(guide.metres - 320) < 1, `${guide.metres} m`);
  assert.ok(Math.abs(guide.left - 320 / 1.35) < 2, `${guide.left} s`);
  // Off the way a new one is needed, but not a new route.
  game.player.z -= 45;
  guide.update(4);
  await soon();
  assert.equal(asked.length, 2);
  for (let i = 0; i < 200 && !guide.done; i++) {
    if (guide.target) world.walk(guide.target);
    guide.update(1);
  }
  assert.ok(guide.done);
  assert.equal(asked.length, 2);
  // Without a way: straight towards the place.
  Object.assign(game.player, here);
  game.world.findWay = async () => null;
  guide.start(route);
  await soon();
  guide.update(0.1);
  assert.equal(guide.target.x, park.x);
  assert.ok(Math.abs(guide.metres - 200) < 1);
  // The place is deep inside a mall: arrived where the way ends.
  Object.assign(game.player, here);
  game.world.findWay = async () => ({ open: false, goal: 0, points: Float32Array.from([here.x + 60, here.z, 0, here.x + 120, here.z, 0]) });
  guide.start(route);
  await soon();
  for (let i = 0; i < 60 && !guide.done; i++) {
    guide.update(1);
    if (guide.target) world.walk(guide.target);
  }
  assert.ok(guide.done && Math.abs(game.player.x - here.x - 120) < 8, `${game.player.x - here.x} m`);
});

test('the guide takes the entrance with the shortest way', async () => {
  const klcc = station('KLCC', 'KJ'), from = { x: klcc.x + 300, z: klcc.z + 200, name: 'Here' }, bangsar = station('Bangsar');
  const world = new World(from), { guide, game } = world;
  let asked = null;
  game.world = { solids: { version: 1, news: () => false, sweep: () => 1, dry: () => 1 }, findWay: async (_, doors) => ((asked = doors), { open: true, goal: doors.length - 1, points: new Float32Array(0) }) };
  const [route] = world.planner.routes(from, { station: bangsar.id });
  guide.start(route);
  await new Promise((done) => setImmediate(done));
  guide.update(0.1);
  assert.equal(asked.length, klcc.exits.length);
  const last = klcc.exits.length - 1, [walk, into] = guide.route.legs;
  assert.deepEqual([walk.to.exit, into.from.exit], [last, last]);
  assert.match(guide.text, new RegExp(`^Walk to KLCC, exit ${klcc.exits[last].name}$`));
  assert.ok(Math.hypot(guide.target.x - klcc.exits[last].x, guide.target.z - klcc.exits[last].z) < 0.1);
  assert.ok(world.play(), world.texts.join(' | '));
});

test('a walk to a station leads to an entrance, not to its middle', () => {
  const klcc = station('KLCC', 'KJ'), from = { x: klcc.x + 300, z: klcc.z + 200, name: 'Here' };
  const [route] = planner.routes(from, { station: klcc.id });
  assert.equal(route.legs.length, 1);
  const { to } = route.legs[0];
  assert.equal(to.station, klcc.id);
  assert.ok(klcc.exits.some((e) => Math.hypot(e.x - to.x, e.z - to.z) < 0.1));
  const world = new World(from);
  world.guide.start(route);
  assert.match(world.guide.text, /^Walk to KLCC, exit /);
  assert.ok(world.play());
});

test('the guide manages trips all over the network', () => {
  const names = [['Ampang', 'Gombak'], ['Putra Heights', 'KLIA T1'], ['Johan Setia', 'Titiwangsa'], ['Bukit Bintang', 'Putrajaya Sentral'], ['KLCC', 'Bandar Tasik Selatan'], ['Kajang', 'Sentul Timur']];
  for (const [a, b] of names) {
    const from = near(station(a)), to = near(station(b));
    const world = new World(from);
    world.network.clock = 1234;
    const [route] = world.planner.routes(from, to);
    world.guide.start(route);
    assert.ok(world.play(), `${a} to ${b} stuck: ${world.texts.slice(-4).join(' | ')}`);
    assert.equal(world.routes.size, 1, `${a} to ${b}: ${world.texts.join(' | ')}`);
    // The make-believe player walks faster than planned, so may catch an earlier train but not be much later.
    assert.ok(world.seconds < route.total * 1.1 + 120 && world.seconds > route.ride, `${a} to ${b}: took ${world.seconds}, said ${route.total.toFixed(0)}`);
  }
});
