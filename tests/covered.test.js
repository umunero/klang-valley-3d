// Footbridges and walks of the map that have a roof (`covered` in shared/stations.js): the roof is there, high enough to walk
// under, and also seen from far away. Without the key nothing is added.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SITES } from '../shared/stations.js';
import { buildRoads } from '../src/world/roads.js';
import { tileAt } from './map.js';
import { terrain } from './place.js';

test('covered walks of the map have a roof', () => {
  const sites = SITES.filter((s) => s.covered);
  assert.ok(sites.length >= 2);
  for (const { id, covered: [x, z] } of sites) {
    const tile = tileAt(Math.floor(x / 1000), Math.floor(z / 1000)), roofed = tile.roads.filter((e) => e.roofed);
    assert.ok(roofed.length, `${id}: no path is covered`);
    for (const [detail, plain] of [[2, false], [2, true], [0, false]]) {
      const count = () => buildRoads(tile, terrain, detail, null, plain).mesh.idx.length;
      const with_ = count();
      for (const e of roofed) e.roofed = false;
      const without = count();
      for (const e of roofed) e.roofed = true;
      assert.ok(with_ > without, `${id}: no roof with detail ${detail}`);
    }
    // Nothing of it is lower than a head: what is added lies 2.7 m above the floor, or is a post at the side.
    const walls = (on) => { const list = []; for (const e of roofed) e.roofed = on; buildRoads(tile, terrain, 2, list); for (const e of roofed) e.roofed = true; return list.length; };
    assert.equal(walls(true), walls(false), `${id}: the roof changes where one can walk`);
  }
});
