// The other stations of a hub: a station knows them, and its drawn line map marks them as places to change.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { built } from './built.js';

test('stations to change to on foot are known', () => {
  const s = built('KJ13'); // Masjid Jamek
  assert.ok(s.others.length >= 1);
  assert.ok(s.others.every((o) => o.hub === s.st.hub && o !== s.st && o.hubbed));
  assert.ok(s.st.hubbed);
  assert.equal(built('PY01').others.length, 0);
});
