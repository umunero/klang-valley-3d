// The two lines with two kinds of trains: which train is of which kind, that it stays it, and that riding in the newer kind
// needs nothing of its own. How the cars are built is checked for every kind in trains.test.js.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { familyOf, kindOf, kindsOf, LOOKS, SECOND } from '../src/transit/cars.js';
import { DOORWAYS, Network } from '../src/transit/network.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };
const { buildCar } = await import('../src/transit/cars.js');
const { Trains, trainShapes } = await import('../src/transit/trains.js');

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
for (const line of network.lines) for (const stops of line.stops) for (const stop of stops) stop.edge = {}; // as the stations do
const shapes = await trainShapes(network, { make: async (_, options) => buildCar(options) });

test('Kelana Jaya and KLIA Transit have two kinds of trains, some of each, and no other line', () => {
  assert.deepEqual(SECOND, { KJ: 'KJ300', KT: 'KTE' });
  for (const line of network.lines) {
    const family = familyOf(line.id), kinds = new Set(Array.from({ length: line.count }, (_, k) => kindOf(family, k)));
    assert.deepEqual([...kinds].sort(), [...kindsOf(family)].sort(), `${line.id}: ${line.count} trains`);
    assert.equal(kinds.size, line.id === 'KJ' || line.id === 'KT' ? 2 : 1, line.id);
  }
  assert.deepEqual(Object.keys(shapes).sort(), ['AG', 'KG', 'KJ', 'KJ300', 'KT', 'KTE', 'MR', 'PY', 'SA']);
});

// travel.js and crowd.js ask the look of the line for these, whatever kind the train is.
test('the newer kind has the same inside and the same length of the nose as the first one, only another face', () => {
  for (const [family, second] of Object.entries(SECOND)) {
    const { face: a, ...first } = LOOKS[family], { face: b, ...newer } = LOOKS[second];
    assert.deepEqual(newer, first, `${second}: all but the face is ${family}`);
    assert.ok(a && b, `${second} has a wall behind its nose, like ${family}`);
    assert.notDeepEqual(b, a, `${second} looks different`);
  }
});

test('the two kinds of a line share their middle cars: one shape and one list', () => {
  for (const [family, second] of Object.entries(SECOND)) {
    assert.equal(shapes[second].mid, shapes[family].mid);
    assert.notEqual(shapes[second].end, shapes[family].end);
    const line = network.lines.find((l) => familyOf(l.id) === family);
    const make = (look) => buildCar({ len: line.carLen, width: line.width, doors: DOORWAYS[line.id], look: LOOKS[look], end: false });
    assert.deepEqual(make(second), make(family), `${second}: a middle car of its own would be the same`);
  }
});

test('a train is drawn with the shapes of its kind, also the other way round and after it was out of sight', () => {
  const group = new THREE.Group(), world = { group, surface: { visible: true }, showDeep: true };
  const trains = new Trains(network, world, { view: 3000, lines: 1, seats: 12, windows: 60, shadows: false }, shapes);
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 4000), at = [0, 0, 0];
  const count = (list) => list.reduce((n, fleet) => n + (fleet.meshes[0].visible ? fleet.meshes[0].geometry.instanceCount : 0), 0);
  // The end cars by kind, and the middle cars, which both kinds of a line have in one list.
  const counts = () => ({
    ends: Object.entries(trains.fleets).map(([kind, f]) => [kind, count(f.end)]).filter(([, n]) => n > 0),
    mids: Object.entries(trains.fleets).filter(([kind]) => !Object.values(SECOND).includes(kind)).map(([kind, f]) => [kind, count(f.mid)]).filter(([, n]) => n > 0),
  });
  for (const line of network.lines.filter((l) => SECOND[familyOf(l.id)])) {
    const family = familyOf(line.id);
    for (let k = 0; k < line.count; k++) {
      const ways = new Set();
      // A whole round trip in eight steps, each a long jump: from train to train the camera sees it anew.
      for (let step = 0; step < 8; step++) {
        network.clock = 8 * 3600 + (line.loop * step) / 8;
        const t = network.train(line, k, {});
        ways.add(t.d);
        line.paths[t.d].at(t.s, at);
        // Right above the train, looking down, and only this train is asked for.
        camera.position.set(at[0], at[1] + 300, at[2]);
        camera.rotation.set(-Math.PI / 2, 0, 0, 'YXZ');
        camera.updateMatrixWorld();
        for (const l of network.lines) l.next.fill(l === line ? 0 : Infinity);
        line.next.fill(Infinity);
        line.next[k] = 0;
        trains.last = { x: at[0], z: at[2], clock: network.clock, view: trains.view };
        trains.update(camera);
        assert.deepEqual(counts(), { ends: [[kindOf(family, k), 2]], mids: [[family, line.cars - 2]] }, `${line.id}, train ${k}, step ${step}`);
      }
      assert.equal(ways.size, 2, `${line.id}, train ${k} was seen going both ways`);
    }
  }
});
