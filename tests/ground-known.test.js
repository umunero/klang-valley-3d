// The points of the ground that are put right in shared/terrain.js, because satellites saw roofs there.

import assert from 'node:assert/strict';
import test from 'node:test';
import { KNOWN } from '../shared/terrain.js';
import { land, terrain } from './shapes.js';

test('every known point is one of the grid, and it is used', () => {
  assert.ok(KNOWN.length > 0);
  for (const [x, z, y] of KNOWN) {
    for (const v of [(x - terrain.x0) / terrain.step, (z - terrain.z0) / terrain.step]) assert.ok(Number.isInteger(v), `${x}, ${z} lies between the points of the grid`);
    assert.ok(Math.abs(land(x, z) - y) < 0.051, `${x}, ${z}: ${land(x, z)}`);
  }
  assert.equal(new Set(KNOWN.map(([x, z]) => `${x} ${z}`)).size, KNOWN.length, 'a point stands there twice');
});

test('Jalan Hang Lekir is flat, as in photos', () => {
  const line = Array.from({ length: 18 }, (_, i) => land(-1755 + i * 5, 1493.6));
  assert.ok(Math.max(...line) - Math.min(...line) < 0.35, `${Math.min(...line).toFixed(2)} to ${Math.max(...line).toFixed(2)}`);
});

test('nothing jumps at the edge of what was put right', () => {
  // To the next points of the map in all four directions: no steeper than what lies around, which goes up by 3.5 m for each step of the grid.
  for (const [x, z] of KNOWN) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const step = Math.abs(land(x + dx * terrain.step, z + dz * terrain.step) - land(x, z));
    assert.ok(step < 3.6, `${step.toFixed(1)} m from ${x}, ${z} to the next point`);
  }
});
