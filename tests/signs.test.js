// The blue signs on the way between two stations: somebody who follows nothing else has to find the right train.
// Run: node --test tests/signs.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { AG, KJ, boards, line, passage, sight } from './jamek.js';
import { signsOf } from './onway.js';

const signs = signsOf({ passage, boards, sight });

test('a board that hangs can be read from both sides', () => assert.deepEqual(signs.blank(), []));

test('every arrow shows where the way goes on', () => assert.deepEqual(signs.wrong(), []));

// Each way with a change: from where to where, and what the signs call it.
const WAYS = [
  ...['w0', 'e0'].flatMap((from) => [[from, 'ampang', ['both', 'ampang']], [from, 'sentul', ['both', 'sentul']]]),
  ...['aw', 'ae', 'bw', 'be', 'am', 'bm'].map((from) => [from, 'kelana', ['kelana']]),
  ...['k0', 'k1', 'k2', 'k3', 'p-42 -3', 'p-42 3', 'p42 -3', 'p42 3'].map((from) => [from, 'both', ['both']]),
];

test('every corner is announced by a sign before it', () => assert.deepEqual(signs.corners(WAYS), []));

test('no sign sticks in a ceiling, hangs in the way or cuts through another board', () => assert.deepEqual(signs.stuck(), []));

test('nothing hangs in front of a sign', () => assert.deepEqual(signs.hidden(), []));

test('who comes to a platform reads on which side the trains leave', () => {
  assert.equal(line('KJ').ends[0], 'Gombak');
  assert.deepEqual(signs.sides([
    ...[['w1', 'w0'], ['e1', 'e0']].map(([a, b]) => [a, b, KJ, [['gombak', 0, 0], ['putra', 0, 1]]]),
    ...[['nw', 'aw'], ['ne', 'ae']].map(([a, b]) => [a, b, AG, [['ampang', 0, 0]]]),
    ...[['sw1', 'bw'], ['se1', 'be']].map(([a, b]) => [a, b, AG, [['sentul', 1, 1]]]),
  ]), []);
});

test('a sign for a train points to its track', () => {
  assert.deepEqual(signs.tracks({ gombak: [KJ, 'KJ', 0], putra: [KJ, 'KJ', 1], ampang: [AG, 'AG', 0], sentul: [AG, 'AG', 1] }), []);
  // The numbers and names on them are those of the platforms and exits.
  const { boards: text, numbers } = passage.plan;
  assert.deepEqual([text.gombak, text.putra, text.ampang, text.sentul].map((b) => b.title), [...numbers[0], ...numbers[1]].map((n) => `Platform ${n}`));
  assert.deepEqual(AG.exits.map((e) => e.name), [text.x0.exit, text.x1.exit]);
});
