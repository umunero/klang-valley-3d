// A picture that leaves something out, see src/world/without.js. Run: node --test tests/without.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { Without } from '../src/world/without.js';

// The part of three.js that draws the shadows, and a renderer that works in the same order as the real one.
function world() {
  const street = { visible: true }, rooms = { visible: true }, log = [], shadows = {
    autoUpdate: true,
    render(lights, scene, camera) {
      if (this.autoUpdate) log.push(['shadows', street.visible, rooms.visible, lights, scene, camera].slice(0, 3));
      assert.deepEqual([lights, scene, camera], ['sun', 'city', 'eye']);
    },
  };
  const without = new Without(shadows), draw = () => { const shown = [street.visible, rooms.visible]; shadows.render('sun', 'city', 'eye'); log.push(['picture', ...shown, street.visible, rooms.visible]); };
  return { street, rooms, shadows, without, draw, log };
}

test('what is left out of a picture still throws its shadow into it', () => {
  const { street, rooms, without, draw, log } = world();
  without.begin([street]);
  draw();
  without.end();
  assert.deepEqual(log, [['shadows', true, true], ['picture', false, true, false, true]]);
  assert.deepEqual([street.visible, rooms.visible], [true, true], 'afterwards everything is there again');
});

test('nothing changes for pictures that leave nothing out, nor for those that others draw in between', () => {
  const { street, rooms, without, draw, log } = world();
  without.begin([]);
  draw();
  without.end();
  rooms.visible = false; // as in the street, far from every stair
  draw();
  assert.deepEqual(log, [['shadows', true, true], ['picture', true, true, true, true], ['shadows', true, false], ['picture', true, false, true, false]]);
  assert.deepEqual([street.visible, rooms.visible], [true, false]);
});

test('three.js still chooses what a picture shows before it draws the shadows, and asks for them where they can be changed', () => {
  const source = fs.readFileSync(new URL('../node_modules/three/src/renderers/WebGLRenderer.js', import.meta.url), 'utf8'), at = (text) => { const i = source.indexOf(text); assert.ok(i > 0, text); return i; };
  assert.ok(at('projectObject( scene, camera, 0, _this.sortObjects );') < at('shadowMap.render( shadowsArray, scene, camera );'));
  assert.ok(at('shadowMap.render( shadowsArray, scene, camera );') < at('const opaqueObjects = currentRenderList.opaque;'));
  assert.ok(at('shadowMap = new WebGLShadowMap(') < at('_this.shadowMap = shadowMap;'));
});
