// What is hidden goes to the graphics chip before somebody walks to where it shows: src/world/ahead.js. With a chip that only counts.
// Run: node --test tests/ahead.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { Ahead } from '../src/world/ahead.js';

const shape = () => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)).setIndex([0, 1, 2]);

// A world with streets that show and rooms that do not, and a chip that draws what three.js would draw of it.
function world() {
  const known = new Map(), sent = [], renderer = {
    properties: { get: (o) => known.get(o) ?? known.set(o, {}).get(o) },
    initTexture(map) { this.properties.get(map).__version = map.version; sent.push(map); },
  };
  const all = new THREE.Group(), streets = new THREE.Group(), rooms = new THREE.Group();
  all.add(streets, rooms);
  rooms.visible = false;
  const ahead = new Ahead(renderer, all);
  const surface = (made = true) => { const m = new THREE.MeshBasicMaterial(); if (made) renderer.properties.get(m).currentProgram = {}; return m; };
  const thing = (group, material = surface(), geometry = shape()) => { const mesh = new THREE.Mesh(geometry, material); group.add(mesh); return mesh; };
  // One picture: the porter is drawn if it shows. Gives the shapes and pictures that went over.
  const picture = (drawn = true) => {
    sent.length = 0;
    ahead.next();
    const { porter } = ahead, { geometry, material } = porter;
    if (!drawn || !porter.visible) return [...sent];
    for (const m of [material].flat()) assert.ok(renderer.properties.get(m).currentProgram, 'its program is there, or the page would wait for it');
    porter.onBeforeRender(renderer, null, null, geometry, material, null);
    assert.deepEqual([geometry.drawRange.start, geometry.drawRange.count], [0, 0], 'nothing of it is seen');
    porter.onAfterRender(renderer, null, null, geometry, material, null);
    return [...sent, geometry];
  };
  const pictures = (n) => Array.from({ length: n }, () => picture());
  return { ahead, all, streets, rooms, surface, thing, picture, pictures };
}

test('what is hidden goes over one after the other, each with a picture of its own, and only once', () => {
  const { streets, rooms, thing, pictures } = world(), seen = thing(streets), hidden = Array.from({ length: 5 }, () => thing(rooms));
  hidden[2].geometry.setDrawRange(3, 7);
  const went = pictures(200);
  assert.ok(went.every((list) => list.length < 2), 'never two in one picture');
  assert.deepEqual(new Set(went.flat()), new Set(hidden.map((m) => m.geometry)));
  assert.equal(went.flat().length, 5);
  assert.ok(!went.flat().includes(seen.geometry), 'what shows goes over by itself');
  assert.deepEqual([hidden[2].geometry.drawRange.start, hidden[2].geometry.drawRange.count], [3, 7], 'and afterwards it is drawn as before');
  assert.equal(hidden[0].geometry.drawRange.count, Infinity);
});

// On the stairs both are there, and one of them is left out of a picture that shows nothing of it, see src/transit/inview.js.
test('what is there but was not in the last picture goes over as well', () => {
  const { ahead, streets, rooms, thing, pictures } = world(), seen = thing(streets), hidden = Array.from({ length: 3 }, () => thing(rooms)), next = ahead.next.bind(ahead);
  rooms.visible = true;
  assert.deepEqual(pictures(100), Array(100).fill([]), 'what shows goes over by itself');
  ahead.next = () => next([rooms]);
  const went = pictures(150).flat();
  assert.deepEqual(new Set(went), new Set(hidden.map((m) => m.geometry)));
  assert.ok(went.length === 3 && !went.includes(seen.geometry));
});

test('its picture goes first, and what the chip has already does not go again', () => {
  const { rooms, thing, surface, pictures } = world(), map = new THREE.DataTexture(new Uint8Array(4), 1, 1), painted = surface();
  painted.map = map;
  map.needsUpdate = true;
  const [a, b] = [thing(rooms, painted), thing(rooms, painted)];
  const went = pictures(150).flat();
  assert.equal(went[0], map);
  assert.deepEqual(new Set(went.slice(1)), new Set([a.geometry, b.geometry]));
  assert.equal(went.length, 3);
});

test('a picture that does not get to the chip holds up nothing', () => {
  const { ahead, rooms, thing, surface, pictures } = world(), broken = surface();
  broken.map = Object.assign(new THREE.Texture({ width: 1, height: 1 }), { needsUpdate: true });
  const mesh = thing(rooms, broken);
  let asked = 0;
  ahead.renderer.initTexture = () => asked++;
  assert.deepEqual(pictures(50).flat(), [mesh.geometry]);
  assert.equal(asked, 1);
});

test('what is built later goes too, what hides by itself or is gone does not', () => {
  const { rooms, thing, picture, pictures } = world(), first = thing(rooms), spare = thing(rooms);
  spare.visible = false;
  assert.deepEqual(pictures(10).flat(), [first.geometry]);
  const later = thing(rooms), tile = new THREE.Group(), gone = thing(tile);
  rooms.add(tile);
  // It is found, and thrown away before its turn comes.
  let went = [];
  for (let n = 0; n < 200 && !went.length; n++) went = picture();
  const other = went[0] === later.geometry ? gone : later;
  if (other === gone) rooms.remove(tile);
  assert.deepEqual(pictures(200).flat(), other === gone ? [] : [later.geometry]);
});

test('a thing whose program is not there yet waits for it, not the page', () => {
  const { ahead, rooms, thing, surface, pictures } = world(), late = surface(false), mesh = thing(rooms, late), whole = thing(rooms, [surface(), surface()]);
  whole.geometry.addGroup(0, 3, 0);
  // Three.js draws nothing of these two. Nobody may wait for that.
  thing(rooms, [surface(), surface()]);
  thing(rooms).material.visible = false;
  assert.deepEqual(pictures(200).flat(), [whole.geometry]);
  ahead.renderer.properties.get(late).currentProgram = {};
  assert.deepEqual(pictures(200).flat(), [mesh.geometry]);
});

test('while nothing is drawn, as under the map, nothing counts as sent', () => {
  const { ahead, rooms, thing, picture, pictures } = world(), [a, b] = [thing(rooms), thing(rooms)];
  for (let n = 0; n < 50; n++) assert.deepEqual(picture(false), []);
  assert.deepEqual(new Set(pictures(100).flat()), new Set([a.geometry, b.geometry]));
  // Away from such stairs it holds on to nothing.
  thing(rooms);
  while (!ahead.list.length && !ahead.porter.visible) ahead.next();
  ahead.clear();
  assert.ok(!ahead.list.length && !ahead.thing && !ahead.porter.visible && !ahead.porter.geometry.attributes.position);
});

test('where the rooms show and the streets are hidden, it is the streets that go over', () => {
  const { streets, rooms, thing, pictures } = world(), house = thing(streets), hall = thing(rooms);
  streets.visible = false;
  rooms.visible = true;
  const went = pictures(100).flat();
  assert.ok(went.includes(house.geometry) && !went.includes(hall.geometry));
});
