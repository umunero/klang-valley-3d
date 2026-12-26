// Masjid Jamek with the looks of its lines (src/stations/lines/) in its two halls. Run: node --test tests/jameklines.test.js

import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { knowLine } from '../src/stations/index.js';

const folder = new URL('../src/stations/lines/', import.meta.url);
for (const f of readdirSync(folder)) if (f.endsWith('.js') && f !== 'parts.js') knowLine((await import(new URL(f, folder))).default);
// For a line without a look: one that fills every place it gets.
knowLine({
  lines: ['KJ', 'AG', 'SP'],
  inside: { *ends({ stand }, { wide, deep }) { stand(-wide / 2, wide / 2, 0, deep, 2); }, *tickets({ stand }, { wide, deep }) { stand(-wide / 2, wide / 2, 0, deep, 2); } },
  platform: { *stands({ stand }, { wide, deep, island }) { stand(-wide / 2, wide / 2, island ? -deep / 2 : 0, island ? deep / 2 : deep, 2); } },
});
// They build the stations at once, so the looks have to be known before.
const { AG, stations } = await import('./jamek.js'), { fromAnywhere } = await import('./walker.js');

test('nobody is stopped by what the look of a line puts into the halls', () => {
  assert.ok(stations.list[AG.id].stands.length > 0, 'something stands there');
  const { walks, lost } = fromAnywhere();
  assert.ok(walks > 150, `${walks} walks`);
  assert.deepEqual(lost, []);
});
