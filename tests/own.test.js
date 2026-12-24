// What the shared code in src/transit/stations.js does with things a station brings of its own (see src/stations/README.md),
// and what it does where they are missing. Run: node --test tests/own.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Network } from '../src/transit/network.js';
import { Stations } from '../src/transit/stations.js';
import { Solids } from '../src/world/solids.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin')), transit = zlib.gunzipSync(data('transit.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));

// A station with everything in it, in just enough of a city. change: what is different about it.
function built(code, change = () => {}) {
  const network = new Network(JSON.parse(transit)), st = network.stations.find((s) => Object.values(s.codes).includes(code));
  change(st);
  const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, finished() {}, chores: {
    add(work, { done }) { for (const _ of work); done(); return { over: true }; }, finish() {}, cancel() {} } };
  world.solids = new Solids(world);
  const stations = new Stations(network, world, { keepClear() {} }, { shadows: false, shells: 100, halls: 100 });
  const s = stations.list[st.id];
  stations.need(s);
  return s;
}

// How many corners each of its things has.
const corners = (s) => [...s.outer.objects, ...s.inner.objects].map((o) => o.geometry.attributes.position.count);

test('an exit that names a board gets the usual sign as long as its station has no file', () => {
  const named = built('KJ35', (st) => (st.exits = st.exits.map((e) => ({ ...e, board: 'mall' }))));
  assert.ok(named.exits.every((e) => e.board === 'mall') && !named.own);
  assert.deepEqual(corners(named), corners(built('KJ35')));
});
