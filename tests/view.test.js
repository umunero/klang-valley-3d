// What the camera behind the player sees on the way between the two stations of Masjid Jamek: it stays in the rooms, and
// nothing that is drawn there comes between it and the player. Run: node --test tests/view.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { Signs } from '../src/transit/signs.js';
import { behind } from './behind.js';
import { AG, KJ, passage } from './jamek.js';

const WAYS = [['w0', 'ampang'], ['e0', 'ampang'], ['w0', 'sentul'], ['e0', 'sentul'], ['aw', 'kelana'], ['ae', 'kelana'], ['bw', 'kelana'], ['be', 'kelana']];
const camera = behind({ low: KJ, high: AG, passage });
const some = (bad, what = 'places') => assert.equal(bad.length, 0, `${bad.length} ${what}, such as ${bad.slice(0, 4).join(' | ')}`);

for (const way of WAYS) {
  test(`nothing comes between the camera and somebody who walks from ${way[0]} to ${way[1]}`, () => some(camera.between(way)));
  test(`the camera moves evenly behind somebody who walks from ${way[0]} to ${way[1]}`, () => some(camera.jumps(way), 'jumps'));
}

test('all that the camera sees on the way is drawn: the rooms below the ground, and those above it', () => assert.deepEqual(camera.empty(WAYS), []));

test('nothing that cannot be seen hangs from the ceiling of the stairs', () => some(camera.unseen()));

for (const way of [1, -1]) {
  test(`a board over the way is gone while the camera goes ${way > 0 ? 'forwards' : 'backwards'} through it, and only then`, () => {
    const signs = new Signs(), dt = 1 / 60, pace = 1.7;
    signs.hang(() => {
      signs.add([[0.06, 2.3, 1], [0.06, 2.3, -1], [0.06, 2.8, -1], [0.06, 2.8, 1]], [0, 0, 1, 1]);
      signs.case((...p) => p, -0.05, 0.05, 2.27, 2.83, -1.03, 1.03, [0, 0]);
    });
    const { geometry, userData: { hanging } } = signs.mesh(new THREE.MeshBasicMaterial()), gone = geometry.attributes.aGone;
    for (let x = -6; x < 6; x += pace * dt) {
      const eye = x - 3.4;
      hanging.update(dt, true, eye * way, 2.4, 0.3, x * way, 0, 0);
      if (x < -0.1 || eye > 0.6) assert.equal(gone.getX(0), 0, `the player ${x.toFixed(2)} m behind it, the camera ${eye.toFixed(2)} m`);
      if (Math.abs(eye) < 0.2) assert.ok(gone.getX(0) > 0.9, `the camera ${eye.toFixed(2)} m behind it: ${gone.getX(0).toFixed(2)}`);
    }
  });
}

test('the rods a board hangs on go with it, but they alone are not in the way', () => {
  const signs = new Signs(), box = (...size) => signs.case((...p) => p, ...size, [0, 0]);
  signs.hang(() => box(-0.05, 0.05, 2.3, 2.8, -1, 1), () => box(-0.015, 0.015, 2.8, 6, -0.7, -0.67));
  const { geometry, userData: { hanging } } = signs.mesh(new THREE.MeshBasicMaterial()), gone = geometry.attributes.aGone;
  const look = (...eye) => { for (let i = 0; i < 60; i++) hanging.update(1 / 60, true, ...eye); return [gone.getX(0), gone.getX(gone.count - 1)]; };
  assert.equal(gone.count, 48, 'a board and a rod');
  assert.deepEqual(look(-2, 6.4, 0, 2, 3.2, 0), [0, 0], 'from the stairs above one looks over the board');
  assert.deepEqual(look(-0.1, 2.4, 0.3, 3, 0, 0), [1, 1], 'the camera is in the board');
});

test('every board at Masjid Jamek hangs on two rods that go with it', () => {
  const { bad, count } = camera.loose();
  assert.deepEqual(bad, []);
  assert.ok(count > 40, `${count} boards`);
});
