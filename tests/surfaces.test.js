// The surfaces that the programs for the graphics chip hold: richMaterial() in src/world/materials.js takes the names of those that its things have, so that the
// chip has less to read. What is missing there looks plain. The rooms of the MRT station Bukit Bintang are in bukitbintang-platforms.test.js, the standing buses in
// standing.test.js. Run: npm test -- tests/surfaces.test.js

import assert from 'node:assert/strict';
import fs, { readdirSync } from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { SHARED, codeOf, holds, used } from './material.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };
const { MODEL_IDS, carShape } = await import('../src/life/carshapes.js');
const { Fleet } = await import('../src/life/fleet.js');
const { buildCar } = await import('../src/transit/cars.js');
const { Network } = await import('../src/transit/network.js');
const { trainShapes, trainSurfaces } = await import('../src/transit/trains.js');
const { Build, KIND } = await import('../src/world/build.js');
const { richMaterial } = await import('../src/world/materials.js');

test('a program holds the surfaces that are named, and no others', () => {
  // The surfaces that the code still asks for when the marks have done their work.
  const asks = (material) => {
    const marks = new Set(holds(material)), all = new Set();
    let open = true;
    for (const row of codeOf(material).split('\n')) {
      if (row.startsWith('#if')) open = [...row.matchAll(/HAS_(\w+)/g)].some(([, name]) => marks.has(name.toLowerCase()));
      else if (row.startsWith('#endif')) open = true;
      else if (open) for (const [, kind] of row.matchAll(/\bkind == (\d+)/g)) all.add(+kind);
    }
    return SHARED.filter((name) => all.has(KIND[name])).sort();
  };
  const together = [['paint', 'screen'], ['brick', 'stone']]; // these share their code
  for (const name of SHARED) assert.deepEqual(asks(richMaterial('one', { surfaces: [name] })), together.find((list) => list.includes(name)) ?? [name]);
  assert.deepEqual(asks(richMaterial('none', { surfaces: [] })), []);
  assert.deepEqual(asks(richMaterial('all')), [...SHARED].sort(), 'without a list it has all');
});

test('every famous building names the surfaces that it has', async () => {
  const files = readdirSync(new URL('../src/landmarks/', import.meta.url)).filter((f) => f.endsWith('.js') && !['index.js', 'models.js', 'worker.js'].includes(f));
  for (const file of files) {
    const { default: model } = await import(`../src/landmarks/${file}`), solids = ['near', 'far'].map((detail) => {
      const solid = new Build();
      (model[detail] ?? model.near).call(model, solid, { ground: () => 0, glass: new Build() });
      return solid.info;
    });
    assert.deepEqual([...model.surfaces].sort(), used(...solids), model.id);
  }
});

test('the program of the cars and that of the trains hold what these have', async () => {
  const fleet = new Fleet(new THREE.Group(), { inside: 0, shape: 0, shadows: false }, [], 1);
  assert.deepEqual(holds(fleet.materials.solid), used(...MODEL_IDS.flatMap((id) => [0, 1, 2].map((lod) => carShape({ id, lod }).solid.info))));
  const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url))))), cars = [];
  await trainShapes(network, { make: async (_, options) => {
    const car = buildCar(options);
    cars.push(car.solid.info);
    return car;
  } });
  assert.ok(cars.length > 10);
  assert.deepEqual(holds(trainSurfaces().solid), used(...cars));
});

test('the programs of the cars can be made before their shapes are there', () => {
  const fleet = new Fleet(new THREE.Group(), { inside: 10, shape: 40, shadows: true }, [], 1), early = fleet.surfaces(), all = new Set();
  fleet.fill(MODEL_IDS.flatMap((id) => [0, 1, 2].map((lod) => (id === 'myvi' ? carShape({ id, lod }) : {}))));
  fleet.group.traverse((o) => {
    if (!o.isMesh) return;
    const one = early.find((e) => e.material === o.material);
    assert.ok(one, 'a surface that was not there before');
    if (o.castShadow) assert.ok(one.castShadow && one.customDepthMaterial === o.customDepthMaterial, 'and its shadow');
    all.add(o.material);
  });
  assert.equal(all.size, early.length);
});
