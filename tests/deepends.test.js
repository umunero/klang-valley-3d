// `inside.deep`: how far the places at the end walls of a hall reach into it, so that a hall on the ground can have a counter.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endsOf } from '../src/transit/turns.js';
import { built } from './built.js';

test('the places at the ends of a hall can be deeper', () => {
  const places = (inside) => endsOf(built('KJ4', () => {}, { codes: [], inside })).map((e) => e.deep);
  assert.ok(places({}).every((d) => d === 1.2));
  assert.ok(places({ deep: 2.4 }).every((d) => d === 2.4) && places({ deep: 2.4 }).length > 0);
});
