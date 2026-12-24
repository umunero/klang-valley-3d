// Is everything drawn where it was put? People, lamps and trees follow the player, and once they all
// stood at the twin towers instead, because nobody handed over their new place.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { misplaced, settle } from '../src/core/settle.js';
import { manyPeople, peopleMaterials } from '../src/life/people.js';
import { Lamps } from '../src/world/lamps.js';

const placeOf = (o) => o.matrixWorld.elements.slice(12, 15);

test('things and what belongs to them get their place', () => {
  const scene = new THREE.Scene(), group = new THREE.Group(), part = new THREE.Mesh();
  scene.add(group);
  group.add(part);
  group.position.set(10, 0, 5);
  part.position.set(1, 2, 3);
  settle(scene);
  assert.deepEqual(placeOf(part), [11, 2, 8]);
  // Hidden things wait, and are right as soon as they are shown again.
  group.visible = false;
  group.position.x = 20;
  settle(scene);
  assert.equal(misplaced(scene), 0);
  group.visible = true;
  settle(scene);
  assert.deepEqual(placeOf(part), [21, 2, 8]);
});

test('the check finds what stands in the wrong place', () => {
  const scene = new THREE.Scene(), thing = new THREE.Mesh();
  thing.matrixAutoUpdate = false;
  scene.add(thing);
  settle(scene);
  assert.equal(misplaced(scene), 0);
  thing.position.set(200, 0, 226);
  settle(scene);
  assert.equal(misplaced(scene), 1);
});

test('street lamps stand around the player', () => {
  const scene = new THREE.Scene(), lamps = new Lamps(scene, { lamps: 100, plain: true });
  lamps.update(1230, 450, [{ ox: 1000, oz: 0, lamps: Float32Array.of(240, 45, 460, 0) }]);
  settle(scene);
  assert.equal(misplaced(scene), 0);
  assert.deepEqual(placeOf(lamps.mesh), [1230, 0, 450]);
  lamps.update(1290, 470, [{ ox: 1000, oz: 0, lamps: Float32Array.of(240, 45, 460, 0) }]);
  settle(scene);
  assert.deepEqual(placeOf(lamps.mesh), [1290, 0, 470]);
});

test('people stand where they are', () => {
  const scene = new THREE.Scene(), crowds = manyPeople(scene, 8, peopleMaterials(), { shadows: false });
  for (const c of crowds) {
    c.mesh.position.set(-60, 40, 1270);
    c.set(0, 1, 0, 2, 0);
    c.show(1);
  }
  settle(scene);
  assert.equal(misplaced(scene), 0);
  for (const c of crowds) assert.deepEqual(placeOf(c.mesh), [-60, 40, 1270]);
});
