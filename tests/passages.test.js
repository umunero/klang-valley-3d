// All ways on foot together, between stations and through a single one: how they are worked out when the page starts. Run: node --test tests/passages.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { Guide } from '../src/transit/guide.js';
import { Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';
import { PLACES, passages, waysOneByOne } from '../src/transit/passage.js';

const network = () => new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));

test('the ways are worked out one by one, so that the page can answer in between, and only once', () => {
  const { stations } = network(), sizes = [];
  for (const ways of waysOneByOne(stations)) sizes.push(new Set(ways.values()).size);
  assert.deepEqual(sizes, [1, 2, 3, 4, 5, 6]);
  const ways = passages(stations);
  assert.equal(new Set(ways.values()).size, 6);
  assert.equal(passages(stations), ways);
  // The start of the page: nothing is left to do for the planner.
  const net = network();
  for (const _ of waysOneByOne(net.stations));
  assert.equal(new Planner(net).passages, passages(net.stations));
});

test('a station is in one place only: all its ways on foot belong into that one, and a second place is refused', () => {
  const ways = passages(network().stations);
  assert.equal(ways.size, [...new Set(ways.values())].reduce((n, { stations }) => n + stations.length, 0));
  // Before, the second one took the place of the first without a word.
  const [first] = PLACES;
  assert.throws(() => { for (const _ of waysOneByOne(network().stations, [...PLACES, first])); }, /is in two places/);
});

test('the guide does not look for the exit of one place at the next one', () => {
  const { stations } = network(), ways = [...new Set(passages(stations).values())], wrong = new Set();
  for (const rooms of ways) {
    for (const passage of ways) {
      if (passage === rooms) continue;
      for (const goal of Object.keys(rooms.plan.goals)) {
        const exit = rooms.exitOf(goal);
        if (!exit) continue;
        for (const part of passage.parts) {
          const [{ x, y, z }] = part.points, station = passage.stations[part.home ?? part.f].id, guide = Object.assign(Object.create(Guide.prototype), { game: { player: { x, y, z } }, path: { goal, exit, rooms, lefts: [] } });
          guide.index = 0;
          guide.route = { legs: [{ kind: 'walk', part: 'out', from: { station }, to: { station, exit: 0, x, z } }] };
          if (!passage.plan.goals[guide.inside({ passage, part, station })]) wrong.add(`${goal} of ${rooms.stations.at(-1).name} at ${passage.stations.at(-1).name}`);
        }
      }
    }
  }
  assert.deepEqual([...wrong], []);
});

test('an exit of a way is the same object every time, because the guide asks for it at every picture', () => {
  for (const passage of new Set(passages(network().stations).values())) {
    const exits = Object.keys(passage.plan.goals).filter((goal) => passage.exitOf(goal));
    assert.ok(exits.length >= 2, `${exits}`);
    for (const goal of exits) assert.equal(passage.exitOf(goal), passage.exitOf(goal), goal);
    for (const goal of Object.keys(passage.plan.goals)) if (!exits.includes(goal)) assert.equal(passage.exitOf(goal), null, goal);
  }
});

test('from one of two joined stations to the other the planner leads over the way between them, not through the street', () => {
  const net = network(), planner = new Planner(net);
  for (const passage of new Set(planner.passages.values())) for (const [a, b] of passage.stations[1] ? [passage.stations, [...passage.stations].reverse()] : []) {
    const [far, near] = [true, false].map((platform) => planner.routes({ station: a.id, platform }, { station: b.id })), all = passage.walk(a, b), how = `${a.name} to ${b.name}`;
    for (const [route, ...more] of [far, near]) {
      assert.deepEqual([route.legs.map((g) => g.kind), more], [['change'], []], how);
      assert.deepEqual([route.legs[0].from.station, route.legs[0].to.station], [a.id, b.id], how);
      // People come from a platform or from the hall, and have arrived in the first room of the other station.
      assert.ok(route.total > 30 && route.total < all.seconds - 15 && route.metres > 40 && route.metres < all.metres - 10, `${how}: ${route.total} s, ${route.metres} m`);
    }
    assert.ok(near[0].total < far[0].total - 10, `${how}: from the hall it is shorter`);
  }
});
