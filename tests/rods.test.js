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

test('under a roof that a file draws the rods are as long as its height says', () => {
  for (const [high, at] of [[undefined, () => 3.35], [4.2, () => 4.2], [(u, v) => 3.4 + Math.abs(v) / 10, (v) => 3.4 + Math.abs(v) / 10]]) {
    const s = built('KJ33', undefined, { shell: { high, *roof() { yield; } } }), { tx, tz } = s.st;
    let count = 0;
    for (const { geometry: { attributes: { position: p, aGone } } } of s.inner.objects) {
      for (let i = 0; aGone && i < p.count; i++) {
        const up = p.getY(i) - FLOOR, v = p.getZ(i) * tx - p.getX(i) * tz;
        if (up < 3.3 || up > 9) continue; // the boards themselves are lower, also those on the walls
        count++;
        assert.ok(Math.abs(up - at(v)) < 0.01, `${up.toFixed(2)} m high at ${v.toFixed(1)}, not ${at(v).toFixed(2)}`);
      }
    }
    assert.ok(count > 100, `${count} corners`);
  }
});
