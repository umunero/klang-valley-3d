// Long jobs in small pieces: order, time limit, and finishing at once.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chores } from '../src/core/chores.js';

// A job of n pieces that take ms each on a clock of our own.
function setup() {
  let time = 0;
  const log = [];
  const chores = new Chores(() => time);
  const job = function* (name, n, ms) {
    for (let i = 0; i < n; i++) {
      time += ms;
      log.push(`${name}${i}`);
      yield;
    }
  };
  return { chores, job, log, spent: () => time };
}

test('stops soon after the time is up and goes on later', () => {
  const { chores, job, log, spent } = setup();
  let done = 0;
  chores.add(job('a', 10, 1), { done: () => done++ });
  chores.run(3);
  assert.equal(log.length, 3);
  assert.equal(spent(), 3);
  assert.equal(done, 0);
  chores.run(100);
  assert.equal(log.length, 10);
  assert.equal(done, 1);
  assert.equal(chores.busy, false);
});

test('a slow piece still gets done, one per call', () => {
  const { chores, job, log } = setup();
  chores.add(job('a', 3, 50));
  chores.run(2);
  chores.run(2);
  assert.deepEqual(log, ['a0', 'a1']);
});

test('urgent jobs go first, equal ones in turn', () => {
  const { chores, job, log } = setup();
  chores.add(job('late', 1, 1), { rank: 5 });
  chores.add(job('one', 1, 1), { rank: 1 });
  chores.add(job('two', 1, 1), { rank: 1 });
  chores.add(job('now', 1, 1), { rank: 0 });
  chores.run(100);
  assert.deepEqual(log, ['now0', 'one0', 'two0', 'late0']);
});

test('finish does one job at once, cancel forgets it', () => {
  const { chores, job, log } = setup();
  let done = 0;
  const a = chores.add(job('a', 5, 1), { done: () => done++ }), b = chores.add(job('b', 5, 1), { done: () => done++ });
  chores.run(2);
  chores.finish(b);
  assert.equal(b.over, true);
  assert.equal(done, 1);
  chores.finish(b); // twice does no harm
  chores.cancel(a);
  chores.run(100);
  assert.equal(done, 1);
  assert.equal(log.filter((x) => x.startsWith('b')).length, 5);
  assert.equal(log.filter((x) => x.startsWith('a')).length, 2);
});

test('a job that waits for the next picture lets the others go on', () => {
  const { chores, log } = setup();
  const slow = function* () {
    log.push('s0');
    yield 'frame';
    log.push('s1');
    yield 'frame';
    log.push('s2');
  };
  const quick = function* () {
    log.push('q0');
    yield;
    log.push('q1');
  };
  chores.add(slow());
  chores.add(quick(), { rank: 1 });
  chores.run(100);
  assert.deepEqual(log, ['s0', 'q0', 'q1']);
  chores.run(100);
  chores.run(100);
  assert.deepEqual(log, ['s0', 'q0', 'q1', 's1', 's2']);
  assert.equal(chores.busy, false);
});

test('a job that breaks does not stop the others', (t) => {
  const { chores, job, log } = setup();
  t.mock.method(console, 'error', () => {});
  let done = 0;
  chores.add((function* () { yield; throw new Error('broken'); })(), { done: () => done++ });
  chores.add(job('a', 2, 1), { rank: 1 });
  chores.run(100);
  assert.deepEqual(log, ['a0', 'a1']);
  assert.equal(done, 0);
  assert.equal(chores.busy, false);
});
