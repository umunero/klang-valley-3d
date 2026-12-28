// Saved trips: they come back as they were, also with a new map, and what is broken does no harm.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOST, keyOf, opened, packed, sameTrip, tidy } from '../src/transit/saved.js';

const group = (name, ids, codes) => ({ name, ids, codes, x: 1, z: 2 });
const finderOf = (list) => ({
  groups: { list, of: new Map(list.flatMap((g) => g.ids.map((id) => [id, g]))) },
  byCode: (code) => list.find((g) => g.codes.some((c) => c[1] === code)),
  value: (g) => ({ kind: 'station', name: g.name, ids: g.ids, x: g.x, z: g.z }),
});
const old = finderOf([group('Putra Heights', [3, 4], [['KJ', 'KJ37'], ['SP', 'SP31']]), group('KL Sentral', [7], [['KJ', 'KJ15']])]);
const value = (f, i) => f.value(f.groups.list[i]);

test('a trip comes back, also when the stations have other numbers', () => {
  const trip = JSON.parse(JSON.stringify(packed(value(old, 0), value(old, 1), ['KJ'], old)));
  assert.deepEqual(trip, { from: { name: 'Putra Heights', code: 'KJ37' }, to: { name: 'KL Sentral', code: 'KJ15' }, lines: ['KJ'] });
  const now = finderOf([group('KL Sentral', [1], [['KJ', 'KJ15']]), group('Putra Heights', [8, 9], [['SP', 'SP31'], ['KJ', 'KJ37']])]);
  assert.deepEqual(opened(trip, now), { from: value(now, 1), to: value(now, 0) });
  assert.equal(opened({ ...trip, to: { name: 'Gone', code: 'XX1' } }, now), null);
});

test('a place that is no station comes back, too', () => {
  const home = { kind: 'point', name: 'Point in Bangsar', x: 10.4, z: -20.6 }, trip = packed(home, value(old, 1), ['KJ'], old);
  assert.deepEqual(opened(trip, old).from, { ...home, x: 10, z: -21 });
});

test('the way back is another trip', () => {
  const [a, b] = [value(old, 0), value(old, 1)], there = packed(a, b, ['KJ'], old);
  assert.ok(sameTrip(there, packed(a, b, ['SP'], old)) && !sameTrip(there, packed(b, a, ['KJ'], old)));
});

test('what is broken in the memory of the browser is left out', () => {
  const good = packed(value(old, 0), value(old, 1), ['KJ'], old);
  assert.deepEqual(tidy([null, {}, { from: good.from }, { from: { name: 'x' }, to: good.to }, good]), [good]);
  for (const list of [undefined, null, 'no', {}]) assert.deepEqual(tidy(list), []);
  assert.equal(tidy(Array(20).fill(good)).length, MOST);
});

test('a notice is new again when it begins or is changed', () => {
  const n = { kind: 'official', what: 'down', line: 'KJ', text: 'a', from: '2027-01-03 23:00', soon: true };
  assert.equal(keyOf(n), keyOf({ ...n, start: 5 }));
  assert.equal(new Set([n, { ...n, soon: false }, { ...n, text: 'b' }, { ...n, to: '2027-01-04 05:00' }].map(keyOf)).size, 4);
});
