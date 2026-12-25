// Masjid Jamek with the guide, from every point of the way. Run: node --test tests/guided.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { fromAnywhere } from './walker.js';

test('from any corner of the way the guide leads to every platform', () => {
  const { walks, lost } = fromAnywhere();
  assert.ok(walks > 150, `${walks} walks`);
  assert.deepEqual(lost, []);
});
