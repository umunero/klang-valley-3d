// All ways on foot between stations together: how they are worked out when the page starts. Run: node --test tests/passages.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';
import { passages, waysOneByOne } from '../src/transit/passage.js';

const network = () => new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));

test('the ways are worked out one by one, so that the page can answer in between, and only once', () => {
  const { stations } = network(), sizes = [];
  for (const ways of waysOneByOne(stations)) sizes.push(new Set(ways.values()).size);
  assert.deepEqual(sizes, [1, 2, 3, 4]);
  const ways = passages(stations);
  assert.equal(new Set(ways.values()).size, 4);
  assert.equal(passages(stations), ways);
  // The start of the page: nothing is left to do for the planner.
  const net = network();
  for (const _ of waysOneByOne(net.stations));
  assert.equal(new Planner(net).passages, passages(net.stations));
});

test('no station has two ways on foot: the second one would take the place of the first', () => {
  const ways = passages(network().stations);
  assert.equal(ways.size, new Set(ways.values()).size * 2);
});

test('an exit of a way is the same object every time, because the guide asks for it at every picture', () => {
  for (const passage of new Set(passages(network().stations).values())) {
    const exits = Object.keys(passage.plan.goals).filter((goal) => passage.exitOf(goal));
    assert.ok(exits.length >= 2, `${exits}`);
    for (const goal of exits) assert.equal(passage.exitOf(goal), passage.exitOf(goal), goal);
    for (const goal of Object.keys(passage.plan.goals)) if (!exits.includes(goal)) assert.equal(passage.exitOf(goal), null, goal);
  }
});
