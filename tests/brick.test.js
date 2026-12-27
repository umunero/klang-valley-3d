// `brick` in shared/stations.js: ground of red brick, painted into the picture of the ground.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { EARTH } from '../shared/palette.js';
import { mend } from '../shared/stations.js';
import { paintGround } from '../src/world/paint.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };

test('brick ground is painted red', () => {
  const tile = { tx: 0, tz: 0, ox: 0, oz: 0, areas: [], roads: [], buildings: [], rivers: [], trees: [], beyond: { fields: [], roads: [], buildings: [] } };
  mend(tile, [{ brick: [[[100, 100], [900, 100], [900, 900], [100, 900]]] }]);
  assert.equal(tile.areas.length, 1);
  assert.ok(tile.areas[0].brick);
  const picture = paintGround(tile, 100, 0);
  const c = picture.getContext ? picture : picture.image;
  const rgb = [...c.getContext('2d').getImageData(50, 50, 1, 1).data.slice(0, 3)];
  assert.deepEqual(rgb, [1, 3, 5].map((i) => parseInt(EARTH.brick.slice(i, i + 2), 16)));
});
