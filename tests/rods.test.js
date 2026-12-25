// The boards that hang from the roofs and ceilings of the usual stations, at one station of each kind.

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR } from '../shared/station.js';
import { built } from './built.js';
import { look } from './drawn.js';
import { by, stations } from './place.js';
import { rods } from './rods.js';

// Raised, on the ground, half-sunken and below the ground, with a roof over each platform or one over all, with platforms between or
// beside the tracks.
const KINDS = ['KJ37', 'KJ31', 'KJ33', 'AG18', 'AG12', 'KJ4', 'SA5', 'SA10', 'KG31', 'PY15', 'KT5', 'MR7', 'KJ12', 'KG20', 'PY20'];

for (const code of KINDS) {
  test(`${code}: every board hangs on two rods that end at what is above it`, () => {
    const st = by(code), s = stations.list[st.id];
    for (const other of stations.list) other.away = Infinity;
    const { bad, count } = rods([st], look([st], { glass: true }));
    for (const part of ['inner', 'outer']) stations.drop(s, part);
    assert.deepEqual(bad, []);
    assert.ok(count > 8, `${count} boards`);
  });
}

test('under a roof that a file draws they end at that roof', () => {
  // A slope: 3.4 m above the platforms in the middle, and higher to both sides.
  const high = (v) => FLOOR + 3.4 + Math.abs(v) / 10, half = 12;
  const slope = (b, k) => b.use(0xffffff).face([[-60, high(0), 0], [60, high(0), 0], [60, high(half), k * half], [-60, high(half), k * half]]);
  const s = built('KJ33', undefined, { shell: { *roof({ b }) { yield slope(b, 1); slope(b, -1); } } }), { tx, tz } = s.st;
  let count = 0;
  for (const { geometry: { attributes: { position: p, aGone } } } of s.inner.objects) {
    for (let i = 0; aGone && i < p.count; i++) {
      const y = p.getY(i), v = p.getZ(i) * tx - p.getX(i) * tz;
      if (y < FLOOR + 3.3 || y > FLOOR + 9) continue; // the boards themselves are lower
      count++;
      assert.ok(Math.abs(y - high(v)) < 0.02, `a rod ends ${y.toFixed(2)} m high at ${v.toFixed(1)}, the roof is ${high(v).toFixed(2)} m high`);
    }
  }
  assert.ok(count > 100, `${count} corners`);
});
