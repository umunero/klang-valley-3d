// The boards that hang from the roofs and ceilings of the usual stations, at one station of each kind.

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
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
