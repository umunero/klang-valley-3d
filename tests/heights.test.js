// The heights that satellites saw, see scripts/lib/heights.mjs, and that they are in the finished map.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { STYLE } from '../shared/kinds.js';
import { FLOOR, Heights, packList, readHeights, readTowers, seenAs } from '../scripts/lib/heights.mjs';
import { tileAt } from './map.js';

const near = (x, z) => {
  const { buildings, ox, oz } = tileAt(Math.floor(x / 1000), Math.floor(z / 1000));
  const far = ({ rings: [r] }) => {
    let mx = 0, mz = 0;
    for (let i = 0; i < r.length; i += 2) {
      mx += (r[i] * 2) / r.length;
      mz += (r[i + 1] * 2) / r.length;
    }
    return Math.hypot(mx + ox - x, mz + oz - z);
  };
  return buildings.filter((b) => !b.min).sort((a, b) => far(a) - far(b))[0];
};

test('a height is found by the middle of the building, not by that of its neighbour', () => {
  const h = new Heights([[10, 10, 30], [11.5, 10, 50], [-0.1, -0.1, 7]]);
  assert.equal(h.at(10.2, 10), 30);
  assert.equal(h.at(11.4, 10.1), 50);
  assert.equal(h.at(0.1, 0.1), 7, 'also across the edge of a cell');
  assert.equal(h.at(12.5, 10), 0);
});

test('packing keeps the places and the heights', () => {
  const list = [[-39999.9, 12.3, 40], [15999.9, -15000.1, 8], [0, 0, 115]], file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'heights-')), 'h.bin');
  fs.writeFileSync(file, packList(list));
  const h = readHeights(file);
  assert.equal(h.size, 3);
  for (const [x, z, m] of list) assert.equal(h.at(x, z), m);
});

test('a building gets whole floors and the look that belongs to its height', () => {
  assert.deepEqual(seenAs('house', 60).kind, 'flat');
  assert.deepEqual(seenAs('shop', 90).kind, 'office');
  assert.deepEqual(seenAs('shop', 20).kind, 'shop');
  for (const kind of ['house', 'shop', 'flat', 'office', 'civic', 'mall']) {
    for (const m of [3, 12, 47, 100]) {
      const { kind: now, h } = seenAs(kind, m);
      assert.ok(Math.abs(h - m) < 3.8, `${kind} of ${m} m`);
      assert.equal(seenAs(now, m).h, h, 'the same again when it runs twice');
    }
  }
});

test('towers that stood in the map as shops of two to four floors are towers', () => {
  for (const [name, x, z] of [['Menara MBSB', -5080, 552], ['Menara I&P', -5078, 594], ['Plaza Zurich', -5304, 774]]) {
    const b = near(x, z);
    assert.ok(b.h > 80 && b.h < 135, `${name}: ${b.h} m`);
    assert.equal(b.style, STYLE.office, name);
  }
});

test('what has a recorded height keeps it', () => {
  for (const [name, x, z, h] of [['Menara 3 Petronas', -97, 108, 267]]) assert.ok(tileAt(Math.floor(x / 1000), Math.floor(z / 1000)).buildings.some((b) => Math.abs(b.h - h) < 1), name);
});

test('the far towers are those of the map', () => {
  const sky = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/skyline.bin', import.meta.url))));
  let far = false;
  for (let i = 0; i < sky.length; i += 8) far ||= Math.hypot(sky[i] + 5080, sky[i + 1] - 552) < 15 && sky[i + 5] > 80;
  assert.ok(far, 'Menara MBSB can be seen from far away');
});

test('a published height comes before that of the satellites', () => {
  const h = new Heights([[10, 10, 90], [50, 10, 90]], [{ x: 10.1, z: 10, kind: 'office', metres: 145 }, { x: 30, z: 10, kind: 'flat', floors: 40 }]);
  assert.deepEqual(h.look('shop', 10, 10), { kind: 'office', h: 145 });
  assert.deepEqual(h.look('shop', 30, 10), { kind: 'flat', h: 40 * FLOOR.flat + 0.4 });
  assert.deepEqual(h.look('flat', 50, 10), seenAs('flat', 90));
  assert.equal(h.look('flat', 70, 10), null);
});

test('every published tower has a source and stands in the map with its height', () => {
  const towers = readTowers();
  for (const { name, x, z, kind, floors, metres, source } of towers) {
    assert.ok(/^https:/.test(source) && FLOOR[kind] && !floors !== !metres, name);
    const b = near(x, z), h = metres ?? floors * FLOOR[kind] + 0.4;
    assert.ok(Math.abs(b.h - h) < 0.1, `${name}: ${b.h} m, not ${h} m`);
    assert.equal(b.style, STYLE[kind], name);
  }
});
