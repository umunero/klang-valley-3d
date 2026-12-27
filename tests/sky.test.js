// The light for every time of the day, see src/world/sky.js.
// Run: node --test tests/sky.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { shared } from '../src/world/shade.js';
import { Sky } from '../src/world/sky.js';

// Only what set() needs: no scene, no clouds, no picture.
const sky = Object.assign(Object.create(Sky.prototype), {
  view: 6400, stars: { value: 0 }, fog: { density: 0 }, was: {},
  sun: Object.assign(new THREE.DirectionalLight(), { castShadow: false }), hemi: new THREE.HemisphereLight(),
});
const LIGHTS = ['uSunPower', 'uSkyPower', 'uEarthPower', 'uZenith', 'uHorizon', 'uGlow'];
const light = (hours, inside) => { sky.inside = inside; sky.set(hours); return [...LIGHTS.flatMap((k) => shared[k].value.toArray()), shared.uNight.value, sky.fog.density].map((v) => +v.toFixed(9)); };

test('at night the lamps of the city are on, by day they are off', () => {
  light(22, 0);
  assert.equal(shared.uNight.value, 1);
  light(12, 0);
  assert.equal(shared.uNight.value, 0);
});

test('deep below the ground it is as bright at night as by day', () => {
  const noon = light(12, 1);
  for (const hours of [6.9, 19.4, 22, 3]) assert.deepEqual(light(hours, 1), noon, `at ${hours}`);
  assert.equal(sky.night, 1, 'the city itself still knows that it is night');
});
