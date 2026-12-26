// The lesson: real fares, where you pay again, and the steps of a trip. Run: node --test tests/lesson.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { fare, inside, lesson, sections, stepAt } from '../src/transit/lesson.js';
import { Network } from '../src/transit/network.js';
import { Planner, sameWay } from '../src/transit/planner.js';

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
const planner = new Planner(network);
const by = (code) => {
  const st = network.stations.find((s) => Object.values(s.codes).includes(code));
  assert.ok(st, `station ${code}`);
  return st;
};
const best = (a, b) => planner.routes({ station: by(a).id }, { station: by(b).id }, { typical: true })[0];

test('fares are those of the official tables', () => {
  // [from, to, token, card]
  const KNOWN = [['KJ15', 'KJ10', 2.4, 2.1], ['KJ15', 'KJ14', 1.3, 1.2], ['KJ15', 'KJ13', 1.6, 1.5], ['KJ1', 'KJ2', 1.3, 1.2], ['KJ1', 'KJ15', 4.1, 3.6]];
  for (const [a, b, cash, card] of KNOWN) {
    assert.deepEqual(fare('rapid', by(a), by(b)), { cash, card }, `${a} to ${b}`);
    assert.deepEqual(fare('rapid', by(b), by(a)), { cash, card }, `${b} to ${a}`);
  }
  assert.deepEqual(fare('shah', by('SA1'), by('SA26')), { cash: 4.9, card: 4.3 });
  assert.deepEqual(fare('klia', by('KT1'), by('KT5')), { cash: 55, card: 55 });
  assert.deepEqual(fare('klia', by('KT3'), by('KT2')), { cash: 8, card: 8 });
});

test('every pair of stations of one company has a fare', () => {
  for (const system of ['rapid', 'shah', 'klia']) {
    const list = network.stations.filter((s) => (s.codes.KT ? 'klia' : s.codes.SA ? 'shah' : 'rapid') === system);
    for (const a of list) {
      for (const b of list) {
        if (a === b) continue;
        const f = fare(system, a, b);
        assert.ok(f && f.cash >= 0.8 && f.cash <= 55 && f.card <= f.cash && f.card >= 0.7, `${a.name} to ${b.name}: ${JSON.stringify(f)}`);
      }
    }
  }
});

test('changing behind the gates or outside them', () => {
  assert.ok(inside(by('KJ13'), by('AG7')), 'Masjid Jamek');
  assert.ok(inside(by('AG8'), by('KG17')), 'Plaza Rakyat and Merdeka');
  assert.ok(inside(by('MR11'), by('PY17')), 'Titiwangsa');
  assert.ok(!inside(by('KJ15'), by('MR1')), 'KL Sentral');
  assert.ok(!inside(by('KJ15'), by('KG15')), 'Muzium Negara');
  assert.ok(!inside(by('KJ9'), by('PY20')), 'Ampang Park');
  assert.ok(!inside(by('KG18A'), by('MR6')), 'Bukit Bintang');
  // Places behind the same gates cost the least fare in the official table, so both must agree.
  for (const a of network.stations) {
    for (const b of network.stations) {
      if (a.id >= b.id || a.hub !== b.hub || !inside(a, b)) continue;
      assert.equal(fare('rapid', a, b)?.cash, 0.8, `${a.name} to ${b.name}`);
    }
  }
});

test('one ride: ticket, gate, platform, ride, gate, walk', () => {
  const route = best('KJ10', 'KJ15');
  const { steps, price, parts } = lesson(network, route, 'token');
  assert.deepEqual(steps.map((s) => s.kind), ['walk', 'ticket', 'in', 'platform', 'ride', 'out', 'walk']);
  assert.equal(parts.length, 1);
  assert.deepEqual(price, { cash: 2.4, card: 2.1 });
  const all = steps.map((s) => [s.title, ...s.text].join(' ')).join(' ');
  assert.match(all, /RM2\.40/);
  assert.match(all, /Putra Heights/);
  assert.match(all, /Ride 5 stops to KL Sentral/);
  assert.match(lesson(network, route, 'card').steps.map((s) => s.text.join(' ')).join(' '), /RM2\.10/);
});

test('a change behind the gates keeps the token, one outside costs a new one', () => {
  const free = lesson(network, best('KJ10', 'AG8')); // change at Masjid Jamek
  assert.equal(free.parts.length, 1);
  assert.ok(free.steps.some((s) => s.kind === 'change'));
  const paid = lesson(network, best('KJ14', 'SA6')); // then the Shah Alam Line
  assert.ok(paid.parts.length >= 2);
  assert.equal(paid.steps.filter((s) => s.kind === 'ticket').length, paid.parts.length);
  assert.ok(paid.price.cash > paid.parts[0].fare.cash);
});

test('a way on foot outside the gates is told step by step, from the gate you go out by to the gate you go in by', () => {
  const steps = (a, b) => lesson(network, best(a, b)).steps, walk = (a, b) => steps(a, b).find((s, i, all) => s.kind === 'walk' && all[i - 1]?.kind === 'out' && all[i + 1]?.kind === 'ticket').text;
  assert.deepEqual(walk('KG12', 'KJ20').slice(1), [
    'Follow number 5 to KL Sentral.', 'Go along the passage to KL Sentral.', 'Go up the escalators.', 'Go over the walkway to KL Sentral.',
    'Go through the main hall to the LRT.', 'Go up the stairs to the LRT.',
  ]);
  assert.deepEqual(walk('KJ20', 'KG12').slice(1), [
    'Go on to the stairs down.', 'Go down the stairs to the main hall.', 'Go through the main hall to the walkway.', 'Go over the walkway to Muzium Negara.',
    'Go down the escalators.', 'Go along the passage to the MRT.',
  ]);
  for (const [a, b] of [['KG12', 'KJ20'], ['KJ20', 'KG12']]) assert.match(walk(a, b)[0], /^(KL Sentral|Muzium Negara) is 4\d0 m from .*, about \d minutes on foot\. Follow the signs for number [59]\.$/);
  // Where the game has no such way, the signs have to do.
  assert.match(walk('KG12', 'MR3').join(' '), /Follow the signs\. Look for the sign of/);
});

test('steps follow the route for trips all over the network', () => {
  const pick = network.stations.filter((_, i) => i % 9 === 4);
  for (const a of pick) {
    for (const b of pick) {
      if (a === b) continue;
      const [route] = planner.routes({ station: a.id }, { station: b.id }, { typical: true });
      const parts = sections(network, route);
      for (const pay of ['token', 'card']) {
        const { steps, price } = lesson(network, route, pay);
        const rides = route.legs.filter((g) => g.kind === 'ride').length;
        assert.equal(steps.filter((s) => s.kind === 'ride').length, rides);
        assert.equal(steps.filter((s) => s.kind === 'in').length, parts.length);
        assert.equal(steps.filter((s) => s.kind === 'out').length, parts.length);
        if (rides) assert.ok(price.cash >= price.card, `${a.name} to ${b.name}`);
        for (let i = 1; i < steps.length; i++) assert.ok(steps[i].leg >= steps[i - 1].leg, `${a.name} to ${b.name}: legs in order`);
        for (const s of steps) {
          assert.ok(s.title && s.text.length, 'words');
          assert.doesNotMatch([s.title, ...s.text, s.tip ?? ''].join(' '), /undefined|NaN|null|\bRM0\.00/, `${a.name} to ${b.name}: ${s.title}`);
        }
      }
    }
  }
});

test('the step on the way follows where the player is', () => {
  const route = best('KJ14', 'SA6');
  const { steps } = lesson(network, route, 'token');
  const legs = route.legs;
  const rides = legs.map((g, i) => (g.kind === 'ride' ? i : -1)).filter((i) => i >= 0);
  const kind = (index, at, done) => steps[stepAt(network, steps, route, index, at, done)].kind;
  const first = legs[rides[0]], second = legs[rides[1]];
  const a = first.stations[0], b = first.stations.at(-1), c = second.stations[0], end = second.stations.at(-1);
  assert.equal(kind(0, { street: true }), 'walk');
  assert.equal(kind(0, { station: a }), 'ticket');
  assert.equal(kind(0, { station: a }, (s) => s.kind === 'ticket'), 'in');
  assert.equal(kind(0, { station: a }, () => true), 'platform');
  assert.equal(kind(1, { station: a, platform: true }), 'platform');
  assert.equal(kind(rides[0], { ride: {} }), 'ride');
  assert.equal(kind(rides[0] + 1, { station: b, platform: true }), 'out');
  assert.equal(kind(rides[0] + 1, { street: true }), 'walk');
  assert.equal(kind(rides[0] + 1, { station: c }), 'ticket');
  assert.equal(kind(rides[1] + 1, { station: end, platform: true }), 'out');
  assert.equal(kind(rides[1] + 1, { station: end, platform: true }, () => true), 'walk');
  assert.equal(kind(legs.length - 1, { street: true }), 'walk');
  // Changing behind the gates.
  const free = best('KJ10', 'AG8');
  const f = lesson(network, free).steps;
  const r = free.legs.findIndex((g) => g.kind === 'ride');
  const arrive = free.legs[r].stations.at(-1);
  assert.equal(f[stepAt(network, f, free, r + 1, { station: arrive, platform: true })].kind, 'change');
  // Where the trip ends at the other station behind the same gates one walks over first, and goes out there.
  const last = best('KJ10', 'AG7'), l = lesson(network, last).steps, to = last.legs.findLastIndex((g) => g.kind === 'ride');
  const over = (code) => l[stepAt(network, l, last, to + 1, { station: by(code).id, platform: false, gates: 'behind' })].kind;
  assert.deepEqual([over('KJ13'), over('AG7')], ['walk', 'out']);
});

test('the practice trip changes trains where the lesson says it', () => {
  const rides = (r) => r.legs.filter((g) => g.kind === 'ride'), lines = (r) => rides(r).map((g) => g.line).join(), places = (r) => rides(r).map((g) => `${g.stations[0]} ${g.stations.at(-1)}`).join();
  let now = 0;
  for (const [from, to] of [['KG14', 'KJ16'], ['KG05', 'PY22']]) {
    let astray = 0;
    const taught = best(from, to), before = network.clock;
    for (let hour = 7; hour <= 21; hour += 0.25) {
      network.clock = hour * 3600;
      const found = planner.routes({ station: by(from).id }, { station: by(to).id }, { trains: true, max: 9 }), route = sameWay(taught, found);
      assert.equal(places(route), places(taught), `${from} to ${to} at ${hour}`);
      assert.equal(lines(route), lines(taught));
      assert.equal(sections(network, route).length, sections(network, taught).length, 'so many tickets');
      const same = found.find((r) => lines(r) === lines(taught)); // the same lines alone are not enough
      if (same && places(same) !== places(taught)) astray++;
      if (route !== taught) now++;
    }
    network.clock = before;
    assert.ok(astray > 0, `${from} to ${to} does have another way with the same lines`);
  }
  assert.ok(now > 0, 'and where it is the same way, it is the one with the trains of now');
});
