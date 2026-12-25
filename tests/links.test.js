// Parts of stations that the map only knows as buildings on columns: the covered footbridges are drawn as footbridges, and what the
// game draws itself is gone. Run: node --test tests/links.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { mendLinks } from '../shared/links.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { buildBuildings } from '../src/world/buildings.js';
import { decode } from '../src/world/tile.js';
import { terrain } from './built.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const files = new Set(JSON.parse(data('ground.json')).files);
const tileOf = (tx, tz) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz))), tx, tz);

test('the footbridges at seven stations are found in the map', () => {
  const found = [[-29, 10], [3, 7], [-8, 3], [-12, -5], [-4, -5], [-6, 19]].map(([tx, tz]) => tileOf(tx, tz).buildings.filter((b) => b.bridge).length);
  assert.deepEqual(found, [1, 2, 1, 1, 1, 1]);
});

test('what the game draws itself is taken out of the map, nothing else', () => {
  const square = (x, z, min) => ({ style: 1, pitched: false, h: 12, min, rings: [Float64Array.from([x - 5, z - 5, x + 5, z - 5, x + 5, z + 5, x - 5, z + 5])] });
  const tile = { ox: 3000, oz: 7000, buildings: [square(191.6, 356.6, 5.4), square(191.6, 356.6, 0), square(300, 300, 5.4)] };
  assert.deepEqual(mendLinks(tile).buildings.map((b) => [b.min, b.bridge]), [[0, undefined], [5.4, undefined]]);
  assert.equal(tileOf(3, 7).buildings.filter((b) => b.min === 5.4 && b.h === 7.8 && b.rings[0].length === 12).length, 0, 'the hall of Taman Mutiara');
});

test('a footbridge is open above its solid sides', () => {
  const bridge = { style: 7, bridge: true, pitched: false, min: 5.4, h: 9.3, rings: [Float64Array.from([10, 10, 10, 60, 18, 60, 18, 10])] };
  const { pos, idx } = buildBuildings({ ox: 0, oz: 0, buildings: [bridge] }, { at: () => 0 }, 2, null, false), at = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
  let open = 0, wide = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(idx[t + k])), low = Math.min(a[1], b[1], c[1]), high = Math.max(a[1], b[1], c[1]);
    if (low > 8 || high < 7.8 || high - low < 1.5) continue;
    open++;
    wide = Math.max(wide, ...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[2] - q[2])));
  }
  assert.ok(open > 40, 'thin posts hold the roof');
  assert.ok(wide < 0.5, `nothing wider than a post between the sides and the roof, but ${wide.toFixed(2)} m`);
});
