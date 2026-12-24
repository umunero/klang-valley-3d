// Changing trains on foot at Masjid Jamek, played with the real walls, floors and stairs: once led by the
// guide, once by nothing but the signs. Run: node --test tests/passage.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { toWorld } from '../shared/station.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Player } from '../src/life/player.js';
import { Guide } from '../src/transit/guide.js';
import { lesson } from '../src/transit/lesson.js';
import { Network } from '../src/transit/network.js';
import { OnFoot } from '../src/transit/onfoot.js';
import { platformNo } from '../src/transit/passage.js';
import { Planner } from '../src/transit/planner.js';
import { Stations } from '../src/transit/stations.js';
import { Solids } from '../src/world/solids.js';

globalThis.document ??= { createElement: () => createCanvas(8, 8) };

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
const planner = new Planner(network);
const by = (code) => network.stations.find((st) => Object.values(st.codes).includes(code));
const KJ = by('KJ13'), AG = by('AG7');
const line = (id) => network.lines.find((l) => l.id === id);
const stop = (id, d, st) => line(id).stops[d].find((q) => q.station === st);

// Just enough of a city to build the two stations in.
const world = { terrain, keepClear() {}, tiles: new Map(), holes: new Map(), surface: new THREE.Group(), group: new THREE.Group(), finished() {}, underground: false, chores: {
  add(work, { done }) { for (const _ of work); done(); return { over: true }; }, finish() {}, cancel() {} } };
world.solids = new Solids(world);
const stations = new Stations(network, world, { keepClear() {} }, { shadows: false, shells: 100, halls: 100 });
for (const st of [KJ, AG]) stations.need(stations.list[st.id]);
const passage = stations.passages.get(KJ.id);

// Is a train with open doors at a platform edge?
const standing = (edge) => {
  for (const q of edge.stops) {
    for (let k = 0; k < q.line.count; k++) {
      const t = network.train(q.line, k, {});
      if (t.stop === q && t.doors > 0.5) return { line: q.line, stop: q };
    }
  }
  return null;
};

// A player with a guide, but without a city, pictures or trains to ride in.
class Walk {
  constructor(st, u, v, y) {
    const player = Object.create(Player.prototype);
    Object.assign(player, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: 0, step: 0, stride: 0, sit: 0, air: 0, ground: true });
    const [x, z] = toWorld(st, u, v);
    player.place(x, y, z);
    this.player = player;
    this.game = { player, world, terrain, stations, network, follow: {}, trains: { standing }, travel: { room: null, at: null } };
    this.travel = this.game.travel;
    this.travel.foot = new OnFoot(this.game);
    this.guide = new Guide(this.game, planner);
    this.said = [];
    this.parts = [];
    this.seconds = 0;
    this.metres = 0;
    this.look();
  }

  // As Travel does at every step.
  look() {
    const { travel, player } = this;
    travel.room = travel.foot.update(travel.room);
    travel.at = stations.locate(player.x, player.y, player.z);
    const { part, look } = travel.foot;
    assert.ok(part, `off the way at ${player.x.toFixed(1)}, ${player.y.toFixed(1)}, ${player.z.toFixed(1)}`);
    assert.ok(look.deep || look.open, `nothing to see in ${part.id}`);
    if (this.parts.at(-1) !== part.id) this.parts.push(part.id);
  }

  // Where the player is, in the coordinates of the part they are in.
  get place() {
    const { player } = this, { part } = this.travel.foot, st = passage.stations[part.f], dx = player.x - st.x, dz = player.z - st.z;
    return `${part.id} ${(dx * st.tx + dz * st.tz).toFixed(1)}, ${(-dx * st.tz + dz * st.tx).toFixed(1)}`;
  }

  step(x, z, dt = 1 / 30) {
    const { player } = this, dx = x - player.x, dz = z - player.z, l = Math.hypot(dx, dz);
    const from = { ...player };
    player.walk(dt, l > 0.12 ? { x: 0, y: 0.5 } : { x: 0, y: 0 }, Math.atan2(-dx, -dz), { solids: world.solids });
    assert.ok(player.ground, `falls at ${this.parts.at(-1)}`);
    assert.ok(Math.hypot(player.x - from.x, player.y - from.y, player.z - from.z) < 0.6, `jumps at ${this.parts.at(-1)}`);
    this.metres += Math.hypot(player.x - from.x, player.z - from.z);
    this.seconds += dt;
    network.clock += dt;
    this.look();
  }

  // Follows the guide until it says to take the train at the platform.
  led(route) {
    const { guide } = this;
    guide.start(route);
    while (this.seconds < 400) {
      guide.update(1 / 30);
      if (this.said.at(-1) !== guide.text) this.said.push(guide.text);
      const { target, leg } = guide;
      if (leg.kind === 'wait' && this.travel.at?.on && guide.away(target) < 0.5) return;
      if (target) this.step(target.x, target.z);
    }
    assert.fail(`stuck at ${this.place} after ${this.parts.slice(-12).join(', ')}: ${guide.text}`);
  }

  // Follows the signs that show one of the goals, like somebody who looks around: to the next sign, then
  // the way its arrow shows, until another one can be read or something is in the way.
  bySigns(goals, end) {
    const { player } = this, read = new Set();
    let way = null, sign = null;
    while (this.seconds < 500) {
      const { part } = this.travel.foot;
      if (part.id === end) return;
      const seen = this.see(goals, way, read);
      if (seen && seen !== sign) sign = seen;
      let [x, z] = sign ? sign.at : [player.x + way[0], player.z + way[1]];
      if (sign && Math.hypot(x - player.x, z - player.z) < 0.5) {
        const st = passage.stations[sign.f], arrow = sign.rows.find((r) => goals.includes(r.goal)).arrow;
        const [a, b] = sign.face, [u, v] = { left: [b, -a], right: [-b, a], back: [-a, -b] }[arrow] ?? [a, b];
        way = [st.tx * u - st.tz * v, st.tz * u + st.tx * v];
        read.add(sign);
        this.read = [...(this.read ?? []), `${sign.part} ${arrow} (${sign.u.toFixed(0)}, ${sign.v.toFixed(0)})`];
        sign = null;
        [x, z] = [player.x + way[0], player.z + way[1]];
      }
      this.step(x, z);
    }
    assert.fail(`lost at ${this.place} after ${this.parts.join(', ')} by ${this.read?.join(', ')}`);
  }

  see(goals, way, read) {
    const { x, y, z } = this.player;
    let best = null, near = 32;
    for (const s of passage.signs) {
      if (read.has(s) || !s.rows.some((r) => goals.includes(r.goal))) continue;
      const st = passage.stations[s.f];
      s.at ??= toWorld(st, s.u, s.v);
      const dx = s.at[0] - x, dz = s.at[1] - z, l = Math.hypot(dx, dz) || 1, up = s.floor + 2.6 - y - 1.6;
      if (l >= near || Math.abs(up) > 2 + l * 0.7) continue;
      const fx = st.tx * s.face[0] - st.tz * s.face[1], fz = st.tz * s.face[0] + st.tx * s.face[1];
      if ((dx * fx + dz * fz) / l < 0.5 || (way && (dx * way[0] + dz * way[1]) / l < 0.1)) continue;
      if (world.solids.clear(x, y + 1.6, z, s.at[0] - (dx / l) * 0.2, s.floor + 2.6, s.at[1] - (dz / l) * 0.2) < 1) continue;
      [best, near] = [s, l];
    }
    return best;
  }
}

// A route with a change at Masjid Jamek, from the moment the first train has stopped there.
function change(from, to, id, d) {
  const routes = planner.routes({ station: by(from).id }, { station: by(to).id }, { max: 5 });
  const rides = (r) => r.legs.filter((g) => g.kind === 'ride');
  const route = routes.find((r) => rides(r).length === 2 && (rides(r)[1].any ?? [rides(r)[1]]).some((c) => line(id).index === c.line && c.d === d));
  assert.ok(route, `${from} to ${to}`);
  const at = route.legs.findIndex((g) => g.kind === 'change');
  assert.equal(network.stations[route.legs[at].from.station].name, 'Masjid Jamek');
  return { ...route, legs: route.legs.slice(at) };
}

const low = KJ.y + 1.05, high = AG.y + 1.05;
const TRIPS = [
  { name: 'Kelana Jaya to Ampang', route: () => change('KJ10', 'AG18', 'AG', 0), start: [KJ, -30, 4, low], end: 'platform2', goals: ['both', 'ampang'], over: 'plaza' },
  { name: 'Kelana Jaya to Sentul Timur', route: () => change('KJ10', 'AG1', 'AG', 1), start: [KJ, 26, -4, low], end: 'platform1', goals: ['both', 'sentul'], over: 'tunnel' },
  { name: 'Ampang trains to Gombak', route: () => change('AG18', 'KJ1', 'KJ', 0), start: [AG, -40, 5, high], end: 'platformK', goals: ['kelana'], over: 'tunnel' },
  { name: 'Sentul Timur trains to Gombak', route: () => change('AG1', 'KJ1', 'KJ', 0), start: [AG, 35, -5, high], end: 'platformK', goals: ['kelana'], over: 'plaza' },
];

for (const t of TRIPS) {
  test(`${t.name} with the guide`, () => {
    const walk = new Walk(...t.start), route = t.route();
    walk.led(route);
    assert.equal(walk.parts.at(-1), t.end);
    assert.ok(walk.parts.includes(t.over), walk.parts.join(', '));
    const want = walk.guide.stopsFor(walk.guide.leg)[0];
    assert.ok(walk.travel.at.edges.some((e) => e.track === want.track), 'at the right platform');
    // One short step at a time, and no step comes back.
    assert.ok(walk.said.length >= 4, walk.said.join(' | '));
    assert.equal(new Set(walk.said).size, walk.said.length, walk.said.join(' | '));
    for (const s of walk.said) assert.ok(s.length < 80, s);
    const { seconds, metres } = route.legs[0];
    assert.ok(walk.metres > metres * 0.75 && walk.metres < metres * 1.35, `${walk.metres.toFixed(0)} m, the planner says ${metres.toFixed(0)}`);
    assert.ok(seconds > 100 && seconds < 240, `${seconds} s`);
  });

  test(`${t.name} by the signs alone`, () => {
    const walk = new Walk(...t.start);
    walk.bySigns(t.goals, t.end);
    assert.ok(walk.parts.includes(t.over), walk.parts.join(', '));
  });
}

test('from any corner of the way the guide leads to every platform', () => {
  let seed = 7, walks = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lost = [];
  for (const part of passage.parts) {
    if (part.id === 'out') continue; // nobody is led there
    const st = passage.stations[part.f];
    for (let n = 0; n < 4; n++) {
      const u = part.u0 + 0.6 + (part.id === 'plaza' ? 2 : 0) + random() * (part.u1 - part.u0 - (part.id === 'plaza' ? 3.2 : 1.2)), v = part.v0 + 0.6 + random() * (part.v1 - part.v0 - 1.2), [x, z] = toWorld(st, u, v);
      world.underground = !!part.deep;
      const y = world.solids.floor(x, z, (part.y2 === undefined ? part.y : Math.max(part.y, part.y2)) + 0.2, 0.1);
      if (part.id === 'platformK' && Math.abs(v) < 1.6 && Math.abs(u) > 8 && Math.abs(u) < 17.7) continue; // closed off below the escalators
      if (y === -Infinity || passage.part(x, y, z) !== part || world.solids.floor(x, z, y, part.side === undefined ? 1.6 : 6.4) > y + 0.7 || world.solids.push(x, z, 0.35, y + 0.45, y + 1.7).hit) continue;
      for (const [d, id, to] of [[0, 'AG', 'AG18'], [1, 'AG', 'AG1'], [0, 'KJ', 'KJ1']]) {
        const walk = new Walk(st, u, v, y), here = id === 'KJ' ? KJ : AG, q = stop(id, d, here);
        const wait = { kind: 'wait', station: here.id, line: q.line.index, d, towards: q.line.ends[d], seconds: 60 };
        const ride = { kind: 'ride', line: q.line.index, d, stations: q.line.stops[d].slice(q.i).map((o) => o.station.id), seconds: 600 };
        const change = { kind: 'change', seconds: 120, metres: 100, from: planner.platformSpot(here === KJ ? AG : KJ), to: planner.platformSpot(here) };
        const spot = `${part.id} ${u.toFixed(1)}, ${v.toFixed(1)} to ${to}`;
        try {
          walk.led({ legs: [change, wait, ride], to: { station: by(to).id }, end: { name: by(to).name }, total: 1000 });
          assert.ok(walk.travel.at.edges.some((e) => e.track === q.track), 'wrong platform');
        } catch (err) {
          lost.push(`${spot}: ${err.message}`);
        }
        walks++;
      }
    }
  }
  assert.ok(walks > 150, `${walks} walks`);
  assert.deepEqual(lost, []);
});

test('the guide warns about trains to the wrong end, and says so inside one', () => {
  const walk = new Walk(...TRIPS[0].start), { guide } = walk;
  walk.led(TRIPS[0].route());
  const said = new Set(), taken = new Set();
  for (let t = 0; t < 1500; t += 2) {
    network.clock += 2;
    guide.update(0.1);
    const train = standing(walk.travel.at.edges[0]);
    if (!train) continue;
    said.add(guide.text);
    assert.equal(guide.warns(train), /^This train/.test(guide.text)); // the button "Get on"
    taken.add(train.line.ends[0]);
  }
  assert.deepEqual([...taken].sort(), ['Ampang', 'Putra Heights']);
  assert.deepEqual([...said].sort(), ['Take the Ampang Line to Ampang', 'This train goes to Putra Heights. Wait for the one to Ampang']);
  // In it all the same: a new route, and the reason for it.
  const sp = line('SP'), now = network.train(sp, 0, {});
  while (!(network.train(sp, 0, now).d === 0 && now.next?.station === by('AG8'))) network.clock += 5;
  walk.travel.ride = { now, line: sp, nextStop: () => now.next, untilNext: () => 60 };
  guide.cool = 0;
  guide.update(0.1);
  assert.match(guide.text, /^Wrong train, it goes to Putra Heights\. /);
  guide.slip = 0;
  guide.update(0.1);
  assert.doesNotMatch(guide.text, /Wrong/);
});

test('both names where Ampang and Sri Petaling trains share the platform', () => {
  const route = change('KJ10', 'AG1', 'AG', 1), wait = route.legs.find((g) => g.kind === 'wait');
  const walk = new Walk(...TRIPS[1].start);
  walk.led(route);
  assert.equal(wait.any?.length, 2);
  assert.equal(walk.guide.text, 'Take the Ampang or Sri Petaling Line to Sentul Timur');
  assert.ok(walk.said.includes('Go up to platform 1: Ampang or Sri Petaling Line to Sentul Timur'), walk.said.join(' | '));
});

test('platform numbers are the ones on the real signs', () => {
  assert.deepEqual([platformNo(AG, 0), platformNo(AG, 1)], [2, 1]); // 2 to Ampang and Putra Heights, 1 to Sentul Timur
  assert.deepEqual([platformNo(KJ, 0), platformNo(KJ, 1)], [1, 2]);
  // Platform 2 is on the north side of the street, on the way from the plaza.
  assert.ok(toWorld(AG, 0, stations.list[AG.id].L.platforms[0].a(0))[1] < AG.z);
});

test('the lesson shows the same steps as the guide', () => {
  const [route] = planner.routes({ station: by('KJ10').id }, { station: by('AG18').id }), { steps } = lesson(network, route);
  const step = steps.find((s) => s.kind === 'change'), walk = new Walk(...TRIPS[0].start);
  walk.led(TRIPS[0].route());
  const shown = step.text.slice(1, -1).map((s) => s.replace(/\.$/, ''));
  assert.equal(shown.length, 5, step.text.join(' | '));
  assert.deepEqual(shown, walk.said.slice(0, shown.length));
  assert.match(step.text.at(-1), /Do not go out through a gate/);
  assert.match(steps[steps.indexOf(step) + 1].text[0], /platform 2, Ampang Line/);
});

test('people from the street are sent to the entrance of their platform', () => {
  const suits = (d) => AG.exits.map((_, i) => passage.suits(AG, i, stop('AG', d, AG)));
  assert.deepEqual(AG.exits.map((e) => e.name), ['C', 'B']);
  assert.deepEqual(suits(0), [false, true]);
  assert.deepEqual(suits(1), [true, false]);
});

test('no sign hides behind another one or cuts through it', () => {
  const hidden = [];
  for (const s of passage.signs) {
    for (const o of passage.signs) {
      if (o === s || o.f !== s.f || Math.abs(o.floor - s.floor) > 0.6) continue;
      if (Math.abs(o.face[0] * s.face[0] + o.face[1] * s.face[1]) < 0.5) {
        // Seen from the side it is thin, but the two must not cut through each other.
        const half = (q, k) => (q.face[k] ? 0.05 : q.wide / 2);
        if (Math.abs(s.u - o.u) < half(s, 0) + half(o, 0) && Math.abs(s.v - o.v) < half(s, 1) + half(o, 1)) hidden.push(`${s.part} ${s.u.toFixed(1)}, ${s.v.toFixed(1)} through ${o.part} ${o.u.toFixed(1)}, ${o.v.toFixed(1)}`);
        continue;
      }
      // How far the other one hangs before this one, for somebody who walks towards it.
      const du = s.u - o.u, dv = s.v - o.v, before = du * s.face[0] + dv * s.face[1], aside = Math.abs(du * s.face[1] - dv * s.face[0]);
      if (before > 0.05 && before < 3 && aside < 1.5) hidden.push(`${s.part} ${s.u.toFixed(1)}, ${s.v.toFixed(1)} behind ${o.part} ${o.u.toFixed(1)}, ${o.v.toFixed(1)}`);
    }
  }
  assert.deepEqual(hidden, []);
});

// A guide at a platform where a train stands, or on that train.
function beside(route, st, train) {
  const player = { x: st.x, y: 0, z: st.z }, own = stations.list[st.id];
  const guide = new Guide({ player, network, travel: { at: { s: own, on: true, platform: 0, u: 0, edges: own.edges } }, trains: { standing: () => train } }, planner);
  guide.route = route;
  guide.index = 0;
  return guide;
}

test('a train at the end of its line is not a wrong one, it goes back', () => {
  const PH = by('KJ37'), [route] = planner.routes({ station: PH.id, platform: true }, { station: by('KJ1').id });
  const kj = line('KJ'), now = {};
  assert.equal(PH.name, 'Putra Heights');
  const legs = route.legs.slice(route.legs.findIndex((g) => g.kind === 'wait' && g.line === kj.index));
  // Just arrived, so it still has the direction it came in.
  while (!(network.train(kj, 0, now).stop?.station === PH && now.d === 1 && now.doors > 0.5)) network.clock += 2;
  const guide = beside({ ...route, legs }, PH, { line: kj, stop: now.stop });
  assert.equal(guide.wrongTrain(legs[0], guide.where()), null);
  const ride = { now, line: kj, nextStop: () => now.next, untilNext: () => 60 };
  guide.inTrain(ride);
  assert.equal(guide.slip > 0, false);
  assert.equal(guide.leg.kind, 'ride');
  assert.match(guide.rideWords(ride, guide.leg), /^Stay on for \d+ stops to Gombak$/);
});

test('on the shared track the train of the other line is not a wrong one', () => {
  const st = by('AG9'), goal = by('AG4'), ag = line('AG'), sp = line('SP');
  const stops = ag.stops[1], from = stops.findIndex((q) => q.station === st), to = stops.findIndex((q) => q.station === goal);
  const legs = [
    { kind: 'wait', station: st.id, line: ag.index, d: 1, towards: ag.ends[1], seconds: 60 },
    { kind: 'ride', line: ag.index, d: 1, stations: stops.slice(from, to + 1).map((q) => q.station.id), seconds: 600 },
  ];
  const guide = beside({ legs, to: { station: goal.id }, end: { name: goal.name } }, st, { line: sp, stop: stop('SP', 1, st) });
  assert.equal(guide.wrongTrain(legs[0], guide.where()), null);
});

test('a route that starts in a hall leads straight to the other line', () => {
  for (const [where, to, end, not] of [['w1', 'AG1', 'platform1', 'platformK'], ['nl', 'KJ1', 'platformK', 'platform2']]) {
    const p = passage.at.get(where), f = where === 'w1' ? 0 : 1, st = passage.stations[f];
    const dx = p.x - st.x, dz = p.z - st.z, walk = new Walk(st, dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx, p.y);
    const [route] = planner.routes({ station: st.id, platform: false }, { station: by(to).id });
    walk.led(route);
    assert.equal(walk.parts.at(-1), end);
    assert.ok(!walk.parts.includes(not), walk.parts.join(', '));
  }
});

test('the exit that is named is the one the arrows lead to', () => {
  for (const [v, planned, led] of [[-5, 0, 'exit B'], [5, 1, 'exit C']]) {
    const walk = new Walk(AG, -30, v, high), { guide } = walk, e = planner.exits[AG.id][planned];
    guide.start({ legs: [{ kind: 'walk', part: 'out', from: { station: AG.id }, to: { ...e, station: AG.id, exit: planned }, seconds: 60, metres: 60 },
      { kind: 'walk', part: 'street', from: { ...e }, to: { x: AG.x, z: AG.z, name: 'the river' }, seconds: 60, metres: 60 }], to: { x: AG.x, z: AG.z }, end: { name: 'the river' }, total: 120 });
    guide.update(0.1);
    assert.equal(guide.text, `Leave Masjid Jamek by ${led}`);
  }
});
