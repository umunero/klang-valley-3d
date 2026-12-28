import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { SOLID, MODELS } from '../src/life/carshapes.js';
import { Fleet } from '../src/life/fleet.js';

// Which red the graphics chip gets for a colour: 2 more says that the paint is metallic.
function redOf(color) {
  const fleet = new Fleet(new THREE.Group(), { inside: 0, shape: 0, shadows: false }, [], 1);
  fleet.add('myvi', 0, 0, 0, 0, 0, { color });
  return fleet.queue[13];
}

test('silver is metallic, white is plain paint, and the colour itself stays the same', () => {
  assert.equal(redOf(0xaab0b3), 2 + 0xaa / 255);
  assert.equal(redOf(0xe4e2dc), 0xe4 / 255);
});

test('every plain colour is one that a vehicle has', () => {
  const used = new Set(Object.values(MODELS).flatMap((m) => m.colors.map(([c]) => c)));
  for (const c of SOLID) assert.ok(used.has(c), c.toString(16));
});
