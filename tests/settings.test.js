// What the page remembers in the browser, when Klang Valley 3D is open in several tabs. Run: node --test tests/settings.test.js

import assert from 'node:assert/strict';
import test from 'node:test';

let count = 0;
const tab = () => import(`../src/core/settings.js?tab=${++count}`);
const browser = (value) => Object.defineProperty(globalThis, 'localStorage', { value, configurable: true });

test('a tab only writes what was changed in it, and takes over what it asks for', async () => {
  const memory = new Map();
  browser({ getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) });
  const old = await tab(), other = await tab();
  assert.equal(other.save({ trips: ['a'], level: 'high' }), true);
  old.save({ sound: false });
  const { settings } = await tab();
  assert.deepEqual([settings.trips, settings.level, settings.sound], [['a'], 'high', false]);
  assert.deepEqual([old.takeOver('trips', 'push'), old.settings.trips, old.settings.level], [true, ['a'], 'auto']);
  assert.equal(old.takeOver('trips', 'push'), false, 'nothing new');
  memory.clear();
  assert.deepEqual([old.takeOver('trips'), old.settings.trips], [true, undefined], 'somebody has cleared it');
});

test('a browser that keeps nothing, or something broken, does no harm', async () => {
  const no = () => { throw new Error('not allowed'); };
  browser({ getItem: no, setItem: no });
  const { save, settings, takeOver } = await tab();
  assert.deepEqual([save({ trips: ['a'] }), settings.trips, settings.level, takeOver('trips'), settings.trips], [false, ['a'], 'auto', false, ['a']]);
  let text = '{"level":';
  browser({ getItem: () => text, setItem: (key, value) => (text = value) });
  const after = await tab();
  assert.deepEqual([after.settings.level, after.save({ level: 'low' }), text], ['auto', true, '{"level":"low"}']);
});
